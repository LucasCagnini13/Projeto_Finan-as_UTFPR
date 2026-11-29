import type { NextFunction, Request, Response } from "express";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oUsuarioServico } from "../services/UsuarioServico.js";
import { erroFormatar } from "../views/erroView.js";
import {
    usuarioAtualFormatar,
    usuarioOperacaoFormatar,
    usuarioRecuperarFormatar,
    usuarioSessaoFormatar
} from "../views/usuarioView.js";

function textoObter(oValor: unknown): string {
    return typeof oValor === "string" ? oValor : "";
}

function corpoObter(oRequisicao: Request): Record<string, unknown> {
    if (!oRequisicao.body || typeof oRequisicao.body !== "object") {
        return {};
    }

    return oRequisicao.body as Record<string, unknown>;
}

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

export function usuarioCriar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 201, async () => {
        const oSessao = await oUsuarioServico.usuarioCriar(
            textoObter(oCorpo.cNome),
            textoObter(oCorpo.cEmail),
            textoObter(oCorpo.cCpf),
            textoObter(oCorpo.cSenha)
        );

        return usuarioSessaoFormatar(oSessao.cToken, oSessao.oUsuario);
    });
}

export function usuarioAutenticar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = await oUsuarioServico.usuarioAutenticar(
            textoObter(oCorpo.cEmail),
            textoObter(oCorpo.cSenha)
        );

        return usuarioSessaoFormatar(oSessao.cToken, oSessao.oUsuario);
    });
}

export function usuarioAtualObter(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oUsuario = await oUsuarioServico.usuarioAtualObter(oSessao.nId);
        return usuarioAtualFormatar(oUsuario);
    });
}

export function usuarioAtualizar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oSessao = sessaoLer(oRequisicao);
        const oUsuario = await oUsuarioServico.usuarioAtualizar(
            oSessao.nId,
            textoObter(oCorpo.cNome),
            textoObter(oCorpo.cEmail),
            textoObter(oCorpo.cSenha)
        );

        return usuarioAtualFormatar(oUsuario);
    });
}

export function usuarioSair(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    return respostaEnviar(oResposta, proximo, 200, async () => {
        await oUsuarioServico.usuarioSair(sessaoLer(oRequisicao));
        return usuarioOperacaoFormatar();
    });
}

export function usuarioRecuperarSolicitar(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        const oRecuperacao = await oUsuarioServico.usuarioRecuperarSolicitar(textoObter(oCorpo.cEmail));
        return usuarioRecuperarFormatar(oRecuperacao.cEmail);
    });
}

export function usuarioSenhaRedefinir(oRequisicao: Request, oResposta: Response, proximo: NextFunction) {
    const oCorpo = corpoObter(oRequisicao);

    return respostaEnviar(oResposta, proximo, 200, async () => {
        await oUsuarioServico.usuarioSenhaRedefinir(textoObter(oCorpo.cToken), textoObter(oCorpo.cSenha));
        return usuarioOperacaoFormatar();
    });
}
