import type { OUsuario } from "../models/usuarioModel.js";

export function usuarioSessaoFormatar(cToken: string, oUsuario: OUsuario) {
    return {
        lSucesso: true,
        cToken,
        oUsuario
    };
}

export function usuarioAtualFormatar(oUsuario: OUsuario) {
    return {
        lSucesso: true,
        oUsuario
    };
}

export function usuarioRecuperarFormatar(cEmail: string) {
    return {
        lSucesso: true,
        cMensagem: "Enviamos o código para o e-mail informado.",
        cEmail
    };
}

export function usuarioOperacaoFormatar() {
    return {
        lSucesso: true
    };
}
