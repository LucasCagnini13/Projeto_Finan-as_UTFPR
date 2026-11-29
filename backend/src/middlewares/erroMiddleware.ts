import type { NextFunction, Request, Response } from "express";

export function rotaNaoEncontrada(oRequisicao: Request, oResposta: Response) {
    return oResposta.status(404).json({
        lSucesso: false,
        cMensagem: "Rota não encontrada."
    });
}

export function erroTratar(oErro: unknown, oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    if (oResposta.headersSent) {
        return proximo(oErro);
    }

    return oResposta.status(500).json({
        lSucesso: false,
        cMensagem: "Erro interno."
    });
}
