import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oPagamentoServico, type OPagamentoEntrada } from "../services/PagamentoServico.js";
import { erroFormatar } from "../views/erroView.js";
import { pagamentoFormatar, pagamentoListaFormatar } from "../views/pagamentoView.js";

function sessaoLer(oRequisicao: Request) {
    if (!oRequisicao.usuario) {
        throw new ErroAplicacao(401, "Sessão ausente.");
    }

    return oRequisicao.usuario;
}

function nIdObter(oRequisicao: Request): number {
    const cId = oRequisicao.params.nId;
    const cTexto = Array.isArray(cId) ? cId[0] : cId;
    const nId = Number(cTexto);

    if (!Number.isInteger(nId) || nId <= 0) {
        throw new ErroAplicacao(404, "Pagamento não encontrado.");
    }

    return nId;
}

function textoObter(oValor: unknown): string {
    return typeof oValor === "string" ? oValor : "";
}

function numeroObter(oValor: unknown): number {
    if (typeof oValor === "number") {
        return oValor;
    }

    if (typeof oValor === "string" && oValor.trim()) {
        return Number(oValor);
    }

    return Number.NaN;
}

function corpoObter(oRequisicao: Request): Record<string, unknown> {
    if (!oRequisicao.body || typeof oRequisicao.body !== "object") {
        return {};
    }

    return oRequisicao.body as Record<string, unknown>;
}

function entradaLer(oCorpo: Record<string, unknown>): OPagamentoEntrada {
    return {
        cDescricao: textoObter(oCorpo.cDescricao),
        nValor: numeroObter(oCorpo.nValor),
        cVencimento: textoObter(oCorpo.cVencimento),
        cPeriodicidade: textoObter(oCorpo.cPeriodicidade),
        nLembreteDias: numeroObter(oCorpo.nLembreteDias)
    };
}

async function respostaEnviar(oResposta: Response, proximo: NextFunction, nStatus: number, oAcao: () => Promise<unknown>) {
    try {
        const oCorpo = await oAcao();
        return oResposta.status(nStatus).json(oCorpo);
    } catch (oErro) {
        if (oErro instanceof ErroAplicacao) {
            return oResposta.status(oErro.nStatus).json(erroFormatar(oErro));
        }

        return proximo(oErro);
    }
}

export function pagamentoListar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const mPagamentos = await oPagamentoServico.pagamentoListar(oSessao.nId);
        return pagamentoListaFormatar(mPagamentos);
    });
}

export function pagamentoBuscar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oPagamento = await oPagamentoServico.pagamentoBuscar(oSessao.nId, nIdObter(oRequisicao));
        return pagamentoFormatar(oPagamento);
    });
}

export function pagamentoCriar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 201, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oPagamento = await oPagamentoServico.pagamentoCriar(oSessao.nId, entradaLer(oCorpo));
        return pagamentoFormatar(oPagamento);
    });
}

export function pagamentoQuitar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oPagamento = await oPagamentoServico.pagamentoQuitar(oSessao.nId, nIdObter(oRequisicao));
        return pagamentoFormatar(oPagamento);
    });
}
