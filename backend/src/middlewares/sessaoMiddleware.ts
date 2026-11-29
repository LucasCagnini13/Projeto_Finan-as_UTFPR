import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oSessaoServico } from "../services/SessaoServico.js";
import { erroFormatar } from "../views/erroView.js";

export async function sessaoExigir(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    try {
        const cAutorizacao = oRequisicao.header("authorization") || "";
        const cToken = cAutorizacao.startsWith("Bearer ") ? cAutorizacao.slice("Bearer ".length).trim() : "";

        if (!cToken) {
            throw new ErroAplicacao(401, "Sessão ausente.");
        }

        oRequisicao.usuario = await oSessaoServico.sessaoValidar(cToken);
        return proximo();
    } catch (oErro) {
        if (oErro instanceof ErroAplicacao) {
            return oResposta.status(oErro.nStatus).json(erroFormatar(oErro));
        }

        return proximo(oErro);
    }
}
