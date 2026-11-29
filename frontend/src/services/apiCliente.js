function bundleHostObter() {
    try {
        const oModulo = require("react-native/Libraries/NativeModules/specs/NativeSourceCode");
        const oCodigo = oModulo.default || oModulo;
        const cScript = oCodigo.getConstants().scriptURL || "";
        return (String(cScript).match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^:/]+)/) || [])[1] || "";
    } catch (oErro) {
        return "";
    }
}

function apiUrlMontar() {
    const cConfigurada = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
    const lConfigLocal = /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(cConfigurada);

    if (!lConfigLocal) {
        return cConfigurada;
    }

    const cHost = bundleHostObter();

    if (!cHost || cHost === "localhost" || cHost === "127.0.0.1") {
        return cConfigurada;
    }

    const cPorta = (cConfigurada.match(/:(\d+)\/?$/) || [])[1] || "3000";
    return `http://${cHost}:${cPorta}`;
}

const cApiUrl = apiUrlMontar();

let cTokenSessao = "";

export function sessaoTokenDefinir(cToken) {
    cTokenSessao = cToken || "";
}

export function sessaoTokenLimpar() {
    cTokenSessao = "";
}

export function sessaoTokenObter() {
    return cTokenSessao;
}

function erroMontar(cMensagem, cCampo, nStatus) {
    const oErro = new Error(cMensagem);
    oErro.cCampo = cCampo || "";
    oErro.nStatus = nStatus || 0;
    return oErro;
}

export async function apiChamar(cCaminho, oOpcoes = {}) {
    const oCabecalhos = {
        "content-type": "application/json"
    };

    if (cTokenSessao && !oOpcoes.lPublico) {
        oCabecalhos.authorization = `Bearer ${cTokenSessao}`;
    }

    let oResposta;

    try {
        oResposta = await fetch(`${cApiUrl}${cCaminho}`, {
            method: oOpcoes.cMetodo || "GET",
            headers: oCabecalhos,
            body: oOpcoes.oCorpo === undefined ? undefined : JSON.stringify(oOpcoes.oCorpo)
        });
    } catch (oErro) {
        throw erroMontar("Não foi possível falar com a API.");
    }

    let oJson = {};

    try {
        oJson = await oResposta.json();
    } catch (oErro) {
        oJson = {};
    }

    if (!oResposta.ok || oJson.lSucesso === false) {
        throw erroMontar(oJson.cMensagem || "Não foi possível concluir a operação.", oJson.cCampo, oResposta.status);
    }

    return oJson;
}

export async function apiArquivoEnviar(cCaminho, oDados, cMetodo = "PATCH") {
    const oCabecalhos = {};

    if (cTokenSessao) {
        oCabecalhos.authorization = `Bearer ${cTokenSessao}`;
    }

    let oResposta;

    try {
        oResposta = await fetch(`${cApiUrl}${cCaminho}`, {
            method: cMetodo,
            headers: oCabecalhos,
            body: oDados
        });
    } catch (oErro) {
        throw erroMontar("Não foi possível falar com a API.");
    }

    let oJson = {};

    try {
        oJson = await oResposta.json();
    } catch (oErro) {
        oJson = {};
    }

    if (!oResposta.ok || oJson.lSucesso === false) {
        throw erroMontar(oJson.cMensagem || "Não foi possível concluir a operação.", oJson.cCampo, oResposta.status);
    }

    return oJson;
}

export async function apiArquivoBaixar(cCaminho) {
    const oCabecalhos = {};

    if (cTokenSessao) {
        oCabecalhos.authorization = `Bearer ${cTokenSessao}`;
    }

    let oResposta;

    try {
        oResposta = await fetch(`${cApiUrl}${cCaminho}`, { headers: oCabecalhos });
    } catch (oErro) {
        throw erroMontar("Não foi possível falar com a API.");
    }

    if (!oResposta.ok) {
        let oJson = {};

        try {
            oJson = await oResposta.json();
        } catch (oErro) {
            oJson = {};
        }

        throw erroMontar(oJson.cMensagem || "Não foi possível abrir o comprovante.", oJson.cCampo, oResposta.status);
    }

    const oBlob = await oResposta.blob();
    return URL.createObjectURL(oBlob);
}

export function erroResultado(oErro) {
    return {
        lSucesso: false,
        cCampo: oErro.cCampo || "",
        cMensagem: oErro.message || "Não foi possível concluir a operação."
    };
}
