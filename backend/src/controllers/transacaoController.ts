import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oTransacaoServico, type OTransacaoEntrada } from "../services/TransacaoServico.js";
import { erroFormatar } from "../views/erroView.js";
import { transacaoFormatar, transacaoListaFormatar, transacaoOperacaoFormatar } from "../views/transacaoView.js";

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
        throw new ErroAplicacao(404, "Lançamento não encontrado.");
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

function entradaLer(oCorpo: Record<string, unknown>): OTransacaoEntrada {
    return {
        cDescricao: textoObter(oCorpo.cDescricao),
        nValor: numeroObter(oCorpo.nValor),
        lEntrada: oCorpo.lEntrada as boolean,
        cData: textoObter(oCorpo.cData),
        cLocal: textoObter(oCorpo.cLocal),
        nCategoriaId: numeroObter(oCorpo.nCategoriaId)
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

export function transacaoListar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const mTransacoes = await oTransacaoServico.transacaoListar(oSessao.nId, filtroLer(oRequisicao));
        return transacaoListaFormatar(mTransacoes);
    });
}

export function transacaoBuscar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oTransacao = await oTransacaoServico.transacaoBuscar(oSessao.nId, nIdObter(oRequisicao));
        return transacaoFormatar(oTransacao);
    });
}

export function transacaoCriar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 201, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oTransacao = await oTransacaoServico.transacaoCriar(oSessao.nId, entradaLer(oCorpo));
        return transacaoFormatar(oTransacao);
    });
}

export function transacaoAtualizar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oTransacao = await oTransacaoServico.transacaoAtualizar(oSessao.nId, nIdObter(oRequisicao), entradaLer(oCorpo));
        return transacaoFormatar(oTransacao);
    });
}

export function transacaoExcluir(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        await oTransacaoServico.transacaoExcluir(oSessao.nId, nIdObter(oRequisicao));
        return transacaoOperacaoFormatar();
    });
}

function consultaTexto(oRequisicao: Request, cNome: string): string {
    const oValor = oRequisicao.query[cNome];
    const cTexto = Array.isArray(oValor) ? oValor[0] : oValor;
    return typeof cTexto === "string" ? cTexto.trim() : "";
}

function consultaNumero(cTexto: string): number | null {
    if (!cTexto) {
        return null;
    }

    return Number(cTexto.replace(",", "."));
}

function filtroLer(oRequisicao: Request) {
    const cTipo = consultaTexto(oRequisicao, "cTipo");
    const cCategoria = consultaTexto(oRequisicao, "nCategoriaId");

    return {
        cPeriodoInicio: consultaTexto(oRequisicao, "cPeriodoInicio"),
        cPeriodoFim: consultaTexto(oRequisicao, "cPeriodoFim"),
        nCategoriaId: cCategoria ? Number(cCategoria) : null,
        cTipo,
        nValorMin: consultaNumero(consultaTexto(oRequisicao, "nValorMin")),
        nValorMax: consultaNumero(consultaTexto(oRequisicao, "nValorMax"))
    };
}

type OArquivoRecebido = {
    buffer: Buffer;
    mimetype: string;
    size: number;
};

export function transacaoComprovanteAnexar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oArquivo = (oRequisicao as Request & { file?: OArquivoRecebido }).file;

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);

        if (!oArquivo) {
            throw new ErroAplicacao(400, "Informe o comprovante.", "cArquivo");
        }

        const oTransacao = await oTransacaoServico.transacaoComprovanteAnexar(oSessao.nId, nIdObter(oRequisicao), oArquivo);
        return transacaoFormatar(oTransacao);
    });
}

export async function transacaoComprovanteObter(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    try {
        const oSessao = sessaoLer(oRequisicao);
        const oArquivo = await oTransacaoServico.transacaoComprovanteLer(oSessao.nId, nIdObter(oRequisicao));
        return oResposta.type(oArquivo.cTipo).sendFile(oArquivo.cCaminho);
    } catch (oErro) {
        if (oErro instanceof ErroAplicacao) {
            return oResposta.status(oErro.nStatus).json(erroFormatar(oErro));
        }

        return proximo(oErro);
    }
}
