import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { erroTratar, rotaNaoEncontrada } from "./middlewares/erroMiddleware.js";
import { oCategoriaRota } from "./routes/categoriaRoutes.js";
import { oInvestimentoRota } from "./routes/investimentoRoutes.js";
import { oLeituraRota } from "./routes/leituraRoutes.js";
import { oPagamentoRota } from "./routes/pagamentoRoutes.js";
import { oRendaRota } from "./routes/rendaRoutes.js";
import { oSaldoRota } from "./routes/saldoRoutes.js";
import { oSaudeRota } from "./routes/saudeRoutes.js";
import { oTransacaoRota } from "./routes/transacaoRoutes.js";
import { oUsuarioRota } from "./routes/usuarioRoutes.js";

export function aplicacaoCriar(): Express {
    const oAplicacao = express();

    oAplicacao.use((oRequisicao: Request, oResposta: Response, proximo: NextFunction) => {
        oResposta.setHeader("Access-Control-Allow-Origin", "*");
        oResposta.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        oResposta.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");

        if (oRequisicao.method === "OPTIONS") {
            oResposta.sendStatus(204);
            return;
        }

        proximo();
    });
    oAplicacao.use(express.json());
    oAplicacao.use(oSaudeRota);
    oAplicacao.use(oUsuarioRota);
    oAplicacao.use(oCategoriaRota);
    oAplicacao.use(oSaldoRota);
    oAplicacao.use(oPagamentoRota);
    oAplicacao.use(oRendaRota);
    oAplicacao.use(oTransacaoRota);
    oAplicacao.use(oInvestimentoRota);
    oAplicacao.use(oLeituraRota);
    oAplicacao.use(rotaNaoEncontrada);
    oAplicacao.use(erroTratar);

    return oAplicacao;
}
