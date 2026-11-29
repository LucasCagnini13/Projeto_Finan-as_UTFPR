import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BotaoLeitura } from "../molecules/BotaoLeitura";
import { audioGravacaoIniciar } from "../../services/audioGravar";
import { leituraAudioEnviar } from "../../services/leituraService";
import { oCores } from "../../theme/cores";

export function BotaoGravacao({ navigation, lLinha }) {
    const [lGravando, setLGravando] = useState(false);
    const [lEnviando, setLEnviando] = useState(false);
    const [oGravacao, setOGravacao] = useState(null);
    const [cFalha, setCFalha] = useState("");
    const [cAviso, setCAviso] = useState("");

    async function gravacaoIniciar() {
        setCFalha("");
        setCAviso("");

        try {
            const oControle = await audioGravacaoIniciar();
            setOGravacao(oControle);
            setLGravando(true);
        } catch (oErro) {
            setCFalha(oErro.message || "Não foi possível gravar o áudio.");
        }
    }

    async function gravacaoParar() {
        if (!oGravacao) {
            return;
        }

        setLGravando(false);
        setLEnviando(true);
        setCFalha("");
        setCAviso("");

        try {
            const oAudio = await oGravacao.parar();

            if (!oAudio || (!oAudio.oBlob && !oAudio.cUri)) {
                setCFalha("Não foi possível gravar o áudio.");
                return;
            }

            const oProposta = await leituraAudioEnviar(oAudio);

            if (oProposta?.cAcao === "pagamento") {
                navigation.navigate("PagamentoCriar", { oProposta });
                return;
            }

            if (oProposta?.cAcao === "entrada" || oProposta?.cAcao === "saida") {
                navigation.navigate("LancamentoCriar", { oProposta, lEntrada: oProposta.cAcao === "entrada" });
                return;
            }

            setCAviso("Não foi possível entender o áudio.");
        } catch (oErro) {
            setCFalha(oErro.message || "Não foi possível ouvir o áudio.");
        } finally {
            setOGravacao(null);
            setLEnviando(false);
        }
    }

    return (
        <View style={[estilos.bloco, lLinha && estilos.linha]}>
            <BotaoLeitura
                cIcone={lGravando ? "stop-circle-outline" : "mic-outline"}
                cTitulo={lGravando ? "Parar" : "Falar"}
                lAtivo={lGravando}
                lCarregando={lEnviando}
                aoPressionar={lGravando ? gravacaoParar : gravacaoIniciar}
            />
            {lGravando ? <Text style={estilos.aviso}>Ouvindo. Toque de novo para encerrar. O limite é 30 segundos.</Text> : null}
            {lEnviando ? <Text style={estilos.aviso}>Ouvindo o áudio.</Text> : null}
            {cFalha ? <Text style={estilos.erro}>{cFalha}</Text> : null}
            {cAviso ? <Text style={estilos.aviso}>{cAviso}</Text> : null}
        </View>
    );
}

const estilos = StyleSheet.create({
    bloco: {
        alignSelf: "stretch"
    },
    linha: {
        flex: 1
    },
    aviso: {
        color: oCores.cTextoSuave,
        fontSize: 14,
        lineHeight: 20,
        marginTop: 8,
        textAlign: "center"
    },
    erro: {
        color: oCores.cErro,
        fontSize: 14,
        lineHeight: 20,
        marginTop: 8,
        textAlign: "center"
    }
});