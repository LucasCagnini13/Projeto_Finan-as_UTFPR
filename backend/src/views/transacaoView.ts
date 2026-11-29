import { comprovanteChaveValidar } from "../services/ComprovanteServico.js";
import type { OTransacao } from "../models/transacaoModel.js";

function transacaoExibir(oTransacao: OTransacao) {
    const lTemComprovante = comprovanteChaveValidar(oTransacao.cComprovanteUri);

    return {
        nId: oTransacao.nId,
        cDescricao: oTransacao.cDescricao,
        nValor: oTransacao.nValor,
        lEntrada: oTransacao.lEntrada,
        cData: oTransacao.cData,
        cLocal: oTransacao.cLocal,
        nCategoriaId: oTransacao.nCategoriaId,
        cCategoria: oTransacao.cCategoria,
        cComprovanteUri: lTemComprovante ? "" : oTransacao.cComprovanteUri,
        lTemComprovante,
        lSomenteExibicao: oTransacao.lSomenteExibicao
    };
}

export function transacaoFormatar(oTransacao: OTransacao) {
    return {
        lSucesso: true,
        oDado: transacaoExibir(oTransacao)
    };
}

export function transacaoListaFormatar(mTransacoes: OTransacao[]) {
    return {
        lSucesso: true,
        mDados: mTransacoes.map(transacaoExibir)
    };
}

export function transacaoOperacaoFormatar() {
    return {
        lSucesso: true
    };
}
