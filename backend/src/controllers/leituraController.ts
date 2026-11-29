import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oLeituraServico } from "../services/LeituraServico.js";
import { erroFormatar } from "../views/erroView.js";
import { leituraFormatar } from "../views/leituraView.js";

function sessaoLer(oRequisicao: Request) {
    if (!oRequisicao.usuario) {
        throw new ErroAplicacao(401, "Sessão ausente.");
    }

    return oRequisicao.usuario;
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

export function leituraImagem(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        sessaoLer(oRequisicao);
        const oArquivo = oRequisicao.file;

        if (!oArquivo) {
            throw new ErroAplicacao(400, "Informe a imagem.", "cArquivo");
        }

        const oProposta = await oLeituraServico.leituraImagem({
            oBuffer: oArquivo.buffer,
            cTipo: oArquivo.mimetype,
            nTamanho: oArquivo.size
        });

        return leituraFormatar(oProposta);
    });
}

export function leituraAudio(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oArquivo = oRequisicao.file;

        if (!oArquivo) {
            throw new ErroAplicacao(400, "Informe o áudio.", "cArquivo");
        }

        const oCorpo = oRequisicao.body as { nDuracao?: unknown } | undefined;
        const nDuracao = Number(oCorpo?.nDuracao);
        const oProposta = await oLeituraServico.leituraAudio(oSessao.nId, {
            oBuffer: oArquivo.buffer,
            cTipo: oArquivo.mimetype,
            nTamanho: oArquivo.size
        }, nDuracao);

        return leituraFormatar(oProposta);
    });
}
