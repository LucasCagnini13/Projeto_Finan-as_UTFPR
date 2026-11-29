import type { NextFunction, Request, Response } from "express";
import { oSaudeServico } from "../services/SaudeServico.js";
import { saudeFormatar } from "../views/saudeView.js";

export async function saudeVerificar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    try {
        const oSaude = await oSaudeServico.saudeVerificar();
        const oCorpo = saudeFormatar(oSaude);
        const nStatus = oCorpo.lSucesso ? 200 : 503;

        return oResposta.status(nStatus).json(oCorpo);
    } catch (oErro) {
        return proximo(oErro);
    }
}
