import type { OCategoria } from "../models/categoriaModel.js";
import type { OTransacao } from "../models/transacaoModel.js";
import { oCategoriaServico } from "./CategoriaServico.js";
import { oTransacaoServico } from "./TransacaoServico.js";

export type OSaldoCategoria = {
    nId: number;
    cNome: string;
    nValor: number;
    cCor: string;
    nPercentual: number;
};

export type OSaldo = {
    nSaldo: number;
    nEntradas: number;
    nSaidas: number;
    nTotalCategorias: number;
    cAtualizado: string;
    mCategorias: OSaldoCategoria[];
};

function centavosDeNumero(nValor: number): number {
    return Math.round(nValor * 100);
}

function numeroDeCentavos(nCentavos: number): number {
    return nCentavos / 100;
}

function saldoPercentualMontar(mCategorias: OSaldoCategoria[]): OSaldoCategoria[] {
    const mComValor = mCategorias.filter((oCategoria) => oCategoria.nValor > 0).map((oCategoria) => ({ ...oCategoria }));
    const nTotal = mComValor.reduce((nSoma, oCategoria) => nSoma + oCategoria.nValor, 0);
    let nAcumulado = 0;

    mComValor.forEach((oCategoria, nIndice) => {
        if (nTotal <= 0 || nIndice === mComValor.length - 1) {
            oCategoria.nPercentual = Math.max(0, Math.round((100 - nAcumulado) * 10) / 10);
            return;
        }

        const nPercentual = Math.round((oCategoria.nValor / nTotal) * 1000) / 10;
        oCategoria.nPercentual = nPercentual;
        nAcumulado = Math.round((nAcumulado + nPercentual) * 10) / 10;
    });

    return mComValor;
}

export function saldoCalcular(mTransacoes: OTransacao[], mCategorias: OCategoria[]): OSaldo {
    const mPorId = new Map(mCategorias.map((oCategoria) => [oCategoria.nId, oCategoria]));
    const mOrdem = [...mTransacoes].sort((oA, oB) => oA.nId - oB.nId);
    let nEntradasCentavos = 0;
    let nSaidasCentavos = 0;
    const mFatias = new Map<number, number>();
    const mOrdemCategorias: number[] = [];

    for (const oTransacao of mOrdem) {
        if (oTransacao.lSomenteExibicao) {
            continue;
        }

        const nCentavos = centavosDeNumero(oTransacao.nValor);

        if (oTransacao.lEntrada) {
            nEntradasCentavos += nCentavos;
            continue;
        }

        nSaidasCentavos += nCentavos;

        if (!oTransacao.nCategoriaId || !mPorId.has(oTransacao.nCategoriaId)) {
            continue;
        }

        if (!mFatias.has(oTransacao.nCategoriaId)) {
            mFatias.set(oTransacao.nCategoriaId, 0);
            mOrdemCategorias.push(oTransacao.nCategoriaId);
        }

        mFatias.set(oTransacao.nCategoriaId, (mFatias.get(oTransacao.nCategoriaId) || 0) + nCentavos);
    }

    const mGrafico = mOrdemCategorias.map((nCategoriaId) => {
        const oCategoria = mPorId.get(nCategoriaId)!;

        return {
            nId: oCategoria.nId,
            cNome: oCategoria.cNome,
            nValor: numeroDeCentavos(mFatias.get(nCategoriaId) || 0),
            cCor: oCategoria.cCor,
            nPercentual: 0
        };
    });
    const mComPercentual = saldoPercentualMontar(mGrafico);
    const nTotalCentavos = mComPercentual.reduce((nSoma, oCategoria) => nSoma + centavosDeNumero(oCategoria.nValor), 0);
    const lTemMovimento = nEntradasCentavos > 0 || nSaidasCentavos > 0;

    return {
        nSaldo: numeroDeCentavos(nEntradasCentavos - nSaidasCentavos),
        nEntradas: numeroDeCentavos(nEntradasCentavos),
        nSaidas: numeroDeCentavos(nSaidasCentavos),
        nTotalCategorias: numeroDeCentavos(nTotalCentavos),
        cAtualizado: lTemMovimento ? "Atualizado agora" : "Sem movimentação",
        mCategorias: mComPercentual
    };
}

class SaldoServico {
    static oInstancia: SaldoServico | null = null;

    static obterInstancia(): SaldoServico {
        if (!SaldoServico.oInstancia) {
            SaldoServico.oInstancia = new SaldoServico();
        }

        return SaldoServico.oInstancia;
    }

    async saldoObter(nUsuarioId: number): Promise<OSaldo> {
        const mTransacoes = await oTransacaoServico.transacaoListar(nUsuarioId);
        const mCategorias = await oCategoriaServico.categoriaListar(nUsuarioId);
        return saldoCalcular(mTransacoes, mCategorias);
    }
}

export const oSaldoServico = SaldoServico.obterInstancia();
