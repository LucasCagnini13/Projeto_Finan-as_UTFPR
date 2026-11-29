import type { OPagamento } from "../models/pagamentoModel.js";

export function pagamentoListaFormatar(mPagamentos: OPagamento[]) {
    return {
        lSucesso: true,
        mDados: mPagamentos
    };
}

export function pagamentoFormatar(oPagamento: OPagamento) {
    return {
        lSucesso: true,
        oDado: oPagamento
    };
}
