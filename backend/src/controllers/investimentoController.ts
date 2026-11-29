import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oInvestimentoServico } from "../services/InvestimentoServico.js";
import { erroFormatar } from "../views/erroView.js";
import {
    investimentoAutorizacaoFormatar,
    investimentoFormatar,
    investimentoListaFormatar
} from "../views/investimentoView.js";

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
        throw new ErroAplicacao(404, "Ativo não encontrado.");
    }

    return nId;
}

function corpoObter(oRequisicao: Request): Record<string, unknown> {
    if (!oRequisicao.body || typeof oRequisicao.body !== "object") {
        return {};
    }

    return oRequisicao.body as Record<string, unknown>;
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

export function investimentoListar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oLista = await oInvestimentoServico.investimentoListar(oSessao.nId);
        return investimentoListaFormatar(oLista);
    });
}

export function investimentoBuscar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oInvestimento = await oInvestimentoServico.investimentoBuscar(oSessao.nId, nIdObter(oRequisicao));
        return investimentoFormatar(oInvestimento);
    });
}

export function investimentoAutorizar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oAutorizacao = await oInvestimentoServico.investimentoAutorizar(
            oSessao.nId,
            oCorpo.lBancoCentral as boolean,
            oCorpo.lB3 as boolean
        );
        return investimentoAutorizacaoFormatar(oAutorizacao);
    });
}
