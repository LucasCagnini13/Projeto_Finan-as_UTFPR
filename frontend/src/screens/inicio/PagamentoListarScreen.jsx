import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { BotaoPrimario } from "../../components/atoms/BotaoPrimario";
import { BotaoLeitura } from "../../components/molecules/BotaoLeitura";
import { BotaoGravacao } from "../../components/organisms/BotaoGravacao";
import { EstadoCarregando } from "../../components/atoms/EstadoCarregando";
import { EstadoErro } from "../../components/atoms/EstadoErro";
import { EstadoVazio } from "../../components/atoms/EstadoVazio";
import { PagamentoLista } from "../../components/organisms/PagamentoLista";
import { pagamentoChaveListar } from "../../services/chavesConsulta";
import { leituraImagemEnviar } from "../../services/leituraService";
import { pagamentoListar } from "../../services/pagamentoService";
import { sessaoUsuarioObter } from "../../store/sessaoSlice";
import { oCores } from "../../theme/cores";

export function PagamentoListarScreen({ navigation }) {
    const nUsuarioId = useSelector(sessaoUsuarioObter)?.nId;
    const [lLendo, setLLendo] = useState(false);
    const [cFalhaLeitura, setCFalhaLeitura] = useState("");
    const [cAvisoLeitura, setCAvisoLeitura] = useState("");
    const [oArquivoLeitura, setOArquivoLeitura] = useState(null);
    const oPagamentos = useQuery({
        queryKey: pagamentoChaveListar(nUsuarioId),
        queryFn: () => pagamentoListar(nUsuarioId),
        enabled: nUsuarioId !== undefined && nUsuarioId !== null
    });
    const mAbertos = (oPagamentos.data || []).filter((oPagamento) => !oPagamento.lPago);

    async function leituraEnviar(oAsset) {
        setLLendo(true);
        setCFalhaLeitura("");
        setCAvisoLeitura("");
        setOArquivoLeitura(oAsset);

        try {
            const oProposta = await leituraImagemEnviar(oAsset);

            if (oProposta?.cAcao === "pagamento") {
                navigation.navigate("PagamentoCriar", { oProposta });
                return;
            }

            setCAvisoLeitura("Não foi possível ler o valor nessa imagem.");
        } catch (oErro) {
            setCFalhaLeitura(oErro.message || "Não foi possível ler a imagem.");
        } finally {
            setLLendo(false);
        }
    }

    async function fotoEscolher() {
        const oPermissao = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!oPermissao.granted) {
            Alert.alert("Fotos", "Permita o acesso às fotos para ler o boleto ou o PIX.");
            return;
        }

        const oResultado = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.7
        });

        if (!oResultado.canceled && oResultado.assets?.[0]?.uri) {
            await leituraEnviar(oResultado.assets[0]);
        }
    }

    return (
        <ScrollView contentContainerStyle={estilos.conteudo} style={estilos.tela}>
            <Text style={estilos.titulo}>Pagamentos</Text>
            <Text style={estilos.descricao}>Contas em aberto. Toque em uma para ver o vencimento ou marcar como paga. A leitura da foto preenche a conta e só grava quando você salva.</Text>
            <View style={estilos.acao}>
                <View style={estilos.par}>
                    <BotaoLeitura
                        cIcone="scan-outline"
                        cTitulo="Boleto ou PIX"
                        lCarregando={lLendo}
                        aoPressionar={fotoEscolher}
                    />
                    <BotaoGravacao lLinha navigation={navigation} />
                </View>
                <BotaoPrimario cTitulo="CADASTRAR CONTA" lDesabilitado={lLendo} aoPressionar={() => navigation.navigate("PagamentoCriar")} />
            </View>
            {oPagamentos.isPending ? <EstadoCarregando cTitulo="Carregando pagamentos" /> : null}
            {oPagamentos.isError ? (
                <EstadoErro
                    cTitulo="Não foi possível carregar os pagamentos"
                    cDescricao="A consulta falhou. Você pode tentar de novo."
                    aoTentarNovamente={oPagamentos.refetch}
                />
            ) : null}
            {!oPagamentos.isError && oPagamentos.data && mAbertos.length === 0 ? (
                <EstadoVazio
                    cTitulo="Nenhum pagamento"
                    cDescricao="Cadastre uma conta recorrente para ver os próximos vencimentos."
                />
            ) : null}
            {!oPagamentos.isError && mAbertos.length > 0 ? (
                <PagamentoLista
                    mPagamentos={mAbertos}
                    aoPressionar={(nPagamentoId) => navigation.navigate("PagamentoDetalhe", { nPagamentoId })}
                />
            ) : null}
            {lLendo ? <EstadoCarregando cTitulo="Lendo a imagem" /> : null}
            {cFalhaLeitura ? (
                <EstadoErro
                    cTitulo="Não foi possível ler a imagem"
                    cDescricao={cFalhaLeitura}
                    aoTentarNovamente={oArquivoLeitura ? () => leituraEnviar(oArquivoLeitura) : fotoEscolher}
                />
            ) : null}
            {cAvisoLeitura ? <Text style={estilos.aviso}>{cAvisoLeitura}</Text> : null}
        </ScrollView>
    );
}

const estilos = StyleSheet.create({
    tela: {
        backgroundColor: oCores.cFundoSuave,
        flex: 1
    },
    conteudo: {
        padding: 20
    },
    titulo: {
        color: oCores.cTexto,
        fontSize: 22,
        fontWeight: "700"
    },
    descricao: {
        color: oCores.cTextoSuave,
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 16,
        marginTop: 6
    },
    acao: {
        marginBottom: 32,
        marginTop: 4
    },
    par: {
        flexDirection: "row",
        gap: 12,
        marginBottom: 16
    },
    aviso: {
        color: oCores.cTextoSuave,
        fontSize: 14,
        lineHeight: 20,
        marginTop: 8,
        textAlign: "center"
    }
});
