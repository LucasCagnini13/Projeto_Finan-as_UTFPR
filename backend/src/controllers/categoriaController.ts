import type { NextFunction, Request, Response } from "express";
import { oCategoriaServico } from "../services/CategoriaServico.js";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { categoriaFormatar, categoriaListaFormatar } from "../views/categoriaView.js";
import { erroFormatar } from "../views/erroView.js";

function sessaoLer(oRequisicao: Request) {
    if (!oRequisicao.usuario) {
        throw new ErroAplicacao(401, "Sessão ausente.");
    }

    return oRequisicao.usuario;
}

function textoObter(oValor: unknown): string {
    return typeof oValor === "string" ? oValor : "";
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

export function categoriaListar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const mCategorias = await oCategoriaServico.categoriaListar(oSessao.nId);
        return categoriaListaFormatar(mCategorias);
    });
}

export function categoriaCriar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = oRequisicao.body && typeof oRequisicao.body === "object"
        ? oRequisicao.body as Record<string, unknown>
        : {};

    return respostaEnviar(oResposta, proximo, 201, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oCategoria = await oCategoriaServico.categoriaCriar(oSessao.nId, textoObter(oCorpo.cNome));
        return categoriaFormatar(oCategoria);
    });
}
