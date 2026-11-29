import type { OAutorizacao, OInvestimento } from "../models/investimentoModel.js";
import type { OInvestimentoLista } from "../services/InvestimentoServico.js";

export function investimentoAutorizacaoFormatar(oAutorizacao: OAutorizacao) {
    return {
        lSucesso: true,
        oDado: oAutorizacao
    };
}

export function investimentoListaFormatar(oLista: OInvestimentoLista) {
    return {
        lSucesso: true,
        oDado: oLista
    };
}

export function investimentoFormatar(oInvestimento: OInvestimento) {
    return {
        lSucesso: true,
        oDado: oInvestimento
    };
}
