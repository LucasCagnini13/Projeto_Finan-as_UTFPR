import { Platform } from "react-native";
import { apiChamar } from "./apiCliente";
import { dataIsoMontar } from "./transacaoService";

export async function pagamentoListar() {
    const oJson = await apiChamar("/pagamentos");
    return oJson.mDados || [];
}

export async function pagamentoBuscar(nUsuarioId, nPagamentoId) {
    const oJson = await apiChamar(`/pagamentos/${nPagamentoId}`);
    return oJson.oDado;
}

export async function pagamentoCriar(nUsuarioId, oPagamento) {
    if (!oPagamento.cDescricao || !oPagamento.cDescricao.trim()) {
        throw new Error("Informe a descrição.");
    }

    if (!oPagamento.nValor || oPagamento.nValor <= 0) {
        throw new Error("Informe um valor maior que zero.");
    }

    if (!oPagamento.cPeriodicidade) {
        throw new Error("Informe a periodicidade.");
    }

    const cVencimentoIso = dataIsoMontar(oPagamento.cVencimento || "");

    if (!cVencimentoIso) {
        throw new Error("Informe uma data válida.");
    }

    if (oPagamento.nLembreteDias === null || oPagamento.nLembreteDias < 0) {
        throw new Error("Informe os dias do lembrete.");
    }

    const oJson = await apiChamar("/pagamentos", {
        cMetodo: "POST",
        oCorpo: {
            cDescricao: oPagamento.cDescricao,
            nValor: oPagamento.nValor,
            cVencimento: cVencimentoIso,
            cPeriodicidade: oPagamento.cPeriodicidade,
            nLembreteDias: oPagamento.nLembreteDias
        }
    });

    return oJson.oDado;
}

export async function pagamentoQuitar(nUsuarioId, nPagamentoId) {
    const oJson = await apiChamar(`/pagamentos/${nPagamentoId}/quitar`, { cMetodo: "POST" });
    return oJson.oDado;
}

export function pagamentoLembreteAberto(oPagamento) {
    if (!oPagamento || oPagamento.lPago || !/^\d{4}-\d{2}-\d{2}$/.test(oPagamento.cVencimento || "")) {
        return false;
    }

    const [nAno, nMes, nDia] = oPagamento.cVencimento.split("-").map(Number);
    const oVencimento = new Date(nAno, nMes - 1, nDia);
    const oHoje = new Date();
    oHoje.setHours(0, 0, 0, 0);
    oVencimento.setHours(0, 0, 0, 0);
    const nDias = Math.round((oVencimento.getTime() - oHoje.getTime()) / 86400000);
    const nLembrete = Number(oPagamento.nLembreteDias);

    if (!Number.isInteger(nLembrete) || nLembrete < 0) {
        return false;
    }

    return nDias >= 0 && nDias <= nLembrete;
}

function pagamentoLembreteData(oPagamento) {
    const [nAno, nMes, nDia] = oPagamento.cVencimento.split("-").map(Number);
    const oData = new Date(nAno, nMes - 1, nDia);
    oData.setDate(oData.getDate() - Number(oPagamento.nLembreteDias || 0));
    oData.setHours(9, 0, 0, 0);
    return oData;
}

export async function pagamentoLembreteAgendar(oPagamento) {
    if (Platform.OS === "web" || !oPagamento?.nId || !oPagamento.cVencimento || oPagamento.lPago) {
        return;
    }

    try {
        const Notifications = require("expo-notifications");
        const oPermissao = await Notifications.getPermissionsAsync();
        const oConcedida = oPermissao.granted ? oPermissao : await Notifications.requestPermissionsAsync();

        if (!oConcedida.granted) {
            return;
        }

        const oData = pagamentoLembreteData(oPagamento);

        if (oData.getTime() <= Date.now()) {
            return;
        }

        await Notifications.scheduleNotificationAsync({
            identifier: `pagamento-${oPagamento.nId}`,
            content: {
                title: "Lembrete de pagamento",
                body: oPagamento.cDescricao
            },
            trigger: {
                type: "date",
                date: oData
            }
        });
    } catch (oErro) {
        return;
    }
}

export async function pagamentoLembreteCancelar(nPagamentoId) {
    if (Platform.OS === "web" || !nPagamentoId) {
        return;
    }

    try {
        const Notifications = require("expo-notifications");
        await Notifications.cancelScheduledNotificationAsync(`pagamento-${nPagamentoId}`);
    } catch (oErro) {
        return;
    }
}
