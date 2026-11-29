function erroMicrofone(oErro) {
    const cNome = oErro?.name || "";
    const cMensagem = oErro?.message || "";

    if (cNome === "NotAllowedError" || cNome === "SecurityError" || /permiss|denied|microfone/i.test(cMensagem)) {
        return new Error("Permita o microfone para falar o lançamento.");
    }

    return new Error(cMensagem || "Não foi possível gravar o áudio.");
}

function gravacaoWebIniciar() {
    return new Promise((resolve, reject) => {
        navigator.mediaDevices.getUserMedia({ audio: true }).then((oStream) => {
            const lWebm = typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm");
            const oGravador = lWebm ? new MediaRecorder(oStream, { mimeType: "audio/webm" }) : new MediaRecorder(oStream);
            const mPecas = [];
            const nInicio = Date.now();
            let lEncerrado = false;
            let oResolver = () => {};
            const oResultado = new Promise((resolver) => {
                oResolver = resolver;
            });

            oGravador.ondataavailable = (oEvento) => {
                if (oEvento.data && oEvento.data.size) {
                    mPecas.push(oEvento.data);
                }
            };
            oGravador.onstop = () => {
                oStream.getTracks().forEach((oFaixa) => oFaixa.stop());
                const nDuracao = Math.min(30, Math.max(1, Math.round((Date.now() - nInicio) / 1000)));
                const cTipo = (oGravador.mimeType || "audio/webm").split(";")[0];
                oResolver({
                    oBlob: new Blob(mPecas, { type: cTipo }),
                    nDuracao,
                    cTipo,
                    cNome: cTipo.includes("mp4") ? "fala.m4a" : "fala.webm"
                });
            };
            oGravador.onerror = () => {
                oStream.getTracks().forEach((oFaixa) => oFaixa.stop());
                oResolver(null);
            };

            const oTimer = setTimeout(() => {
                encerrar();
            }, 30000);

            function encerrar() {
                if (lEncerrado) {
                    return oResultado;
                }

                lEncerrado = true;
                clearTimeout(oTimer);

                if (oGravador.state === "recording") {
                    oGravador.stop();
                } else {
                    oResolver(null);
                }

                return oResultado;
            }

            oGravador.start();
            resolve({ parar: encerrar });
        }).catch((oErro) => reject(erroMicrofone(oErro)));
    });
}

async function gravacaoNativaIniciar() {
    const { AudioModule, RecordingPresets, setAudioModeAsync } = await import("expo-audio");
    const oPermissao = await AudioModule.requestRecordingPermissionsAsync();

    if (!oPermissao.granted) {
        throw new Error("Permita o microfone para falar o lançamento.");
    }

    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    const oGravador = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
    await oGravador.prepareToRecordAsync();
    const nInicio = Date.now();
    let lEncerrado = false;
    let oResolver = () => {};
    const oResultado = new Promise((resolver) => {
        oResolver = resolver;
    });
    const oTimer = setTimeout(() => {
        encerrar();
    }, 30000);

    async function encerrar() {
        if (lEncerrado) {
            return oResultado;
        }

        lEncerrado = true;
        clearTimeout(oTimer);

        if (oGravador.isRecording) {
            await oGravador.stop();
        }

        const nDuracao = Math.min(30, Math.max(1, Math.round((Date.now() - nInicio) / 1000)));
        oResolver({
            cUri: oGravador.uri,
            nDuracao,
            cTipo: "audio/m4a",
            cNome: "fala.m4a"
        });
        return oResultado;
    }

    oGravador.record({ forDuration: 30 });
    return { parar: encerrar };
}

export function audioGravacaoIniciar() {
    const lNavegador = typeof navigator !== "undefined" && navigator.mediaDevices && typeof MediaRecorder !== "undefined";

    if (lNavegador) {
        return gravacaoWebIniciar();
    }

    return gravacaoNativaIniciar();
}
