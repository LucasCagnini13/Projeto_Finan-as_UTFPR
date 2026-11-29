import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oSaldoServico } from "../services/SaldoServico.js";
import { erroFormatar } from "../views/erroView.js";
import { saldoFormatar } from "../views/saldoView.js";

export async function saldoObter(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    try {
        if (!oRequisicao.usuario) {
            throw new ErroAplicacao(401, "Sessão ausente.");
        }

        const oSaldo = await oSaldoServico.saldoObter(oRequisicao.usuario.nId);
        return oResposta.status(200).json(saldoFormatar(oSaldo));
    } catch (oErro) {
        if (oErro instanceof ErroAplicacao) {
            return oResposta.status(oErro.nStatus).json(erroFormatar(oErro));
        }

        return proximo(oErro);
    }
}
