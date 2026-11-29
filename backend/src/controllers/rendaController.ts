import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oRendaServico, type ORendaEntrada } from "../services/RendaServico.js";
import { erroFormatar } from "../views/erroView.js";
import { rendaFormatar, rendaListaFormatar } from "../views/rendaView.js";

function sessaoLer(oRequisicao: Request) {
    if (!oRequisicao.usuario) {
        throw new ErroAplicacao(401, "Sessão ausente.");
    }

    return oRequisicao.usuario;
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

function entradaLer(oCorpo: Record<string, unknown>): ORendaEntrada {
    return {
        cDescricao: textoObter(oCorpo.cDescricao),
        nValor: numeroObter(oCorpo.nValor),
        lRecorrente: oCorpo.lRecorrente as boolean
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

export function rendaListar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const mRendas = await oRendaServico.rendaListar(oSessao.nId);
        return rendaListaFormatar(mRendas);
    });
}

export function rendaCriar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 201, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oRenda = await oRendaServico.rendaCriar(oSessao.nId, entradaLer(oCorpo));
        return rendaFormatar(oRenda);
    });
}
