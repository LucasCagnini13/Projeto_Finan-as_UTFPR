import { apiChamar, erroResultado, sessaoTokenDefinir, sessaoTokenLimpar } from "./apiCliente";
import {
    usuarioCpfValidar,
    usuarioEmailValidar,
    usuarioNomeValidar,
    usuarioSenhaValidar
} from "./usuarioValidar";

export async function usuarioAutenticar(cEmail, cSenha) {
    if (!usuarioEmailValidar(cEmail)) {
        return {
            lSucesso: false,
            cCampo: "cEmail",
            cMensagem: "Informe um e-mail válido."
        };
    }

    if (!usuarioSenhaValidar(cSenha)) {
        return {
            lSucesso: false,
            cCampo: "cSenha",
            cMensagem: "Informe uma senha."
        };
    }

    try {
        const oJson = await apiChamar("/usuarios/autenticar", {
            cMetodo: "POST",
            lPublico: true,
            oCorpo: { cEmail, cSenha }
        });

        sessaoTokenDefinir(oJson.cToken);

        return {
            lSucesso: true,
            cToken: oJson.cToken,
            oUsuario: oJson.oUsuario
        };
    } catch (oErro) {
        return erroResultado(oErro);
    }
}

export async function usuarioCriar(oNovoUsuario) {
    if (!usuarioNomeValidar(oNovoUsuario.cNome)) {
        return {
            lSucesso: false,
            cCampo: "cNome",
            cMensagem: "Informe nome e sobrenome."
        };
    }

    if (!usuarioEmailValidar(oNovoUsuario.cEmail)) {
        return {
            lSucesso: false,
            cCampo: "cEmail",
            cMensagem: "Informe um e-mail válido."
        };
    }

    if (!usuarioCpfValidar(oNovoUsuario.cCpf)) {
        return {
            lSucesso: false,
            cCampo: "cCpf",
            cMensagem: "Informe um CPF válido."
        };
    }

    if (!usuarioSenhaValidar(oNovoUsuario.cSenha)) {
        return {
            lSucesso: false,
            cCampo: "cSenha",
            cMensagem: "Informe uma senha."
        };
    }

    try {
        const oJson = await apiChamar("/usuarios", {
            cMetodo: "POST",
            lPublico: true,
            oCorpo: oNovoUsuario
        });

        sessaoTokenDefinir(oJson.cToken);

        return {
            lSucesso: true,
            cToken: oJson.cToken,
            oUsuario: oJson.oUsuario
        };
    } catch (oErro) {
        return erroResultado(oErro);
    }
}

export async function usuarioRecuperarSolicitar(cEmail) {
    if (!usuarioEmailValidar(cEmail)) {
        return {
            lSucesso: false,
            cCampo: "cEmail",
            cMensagem: "Informe um e-mail válido."
        };
    }

    try {
        const oJson = await apiChamar("/usuarios/senha/recuperar", {
            cMetodo: "POST",
            lPublico: true,
            oCorpo: { cEmail }
        });

        return {
            lSucesso: true,
            cMensagem: oJson.cMensagem,
            cEmail: oJson.cEmail
        };
    } catch (oErro) {
        return erroResultado(oErro);
    }
}

export async function usuarioAtualObter() {
    const oJson = await apiChamar("/usuarios/atual");
    return oJson.oUsuario;
}

export async function usuarioAtualizar(nUsuarioId, oDados) {
    if (!usuarioNomeValidar(oDados.cNome)) {
        return {
            lSucesso: false,
            cCampo: "cNome",
            cMensagem: "Informe nome e sobrenome."
        };
    }

    if (!usuarioEmailValidar(oDados.cEmail)) {
        return {
            lSucesso: false,
            cCampo: "cEmail",
            cMensagem: "Informe um e-mail válido."
        };
    }

    if (!usuarioSenhaValidar(oDados.cSenha)) {
        return {
            lSucesso: false,
            cCampo: "cSenha",
            cMensagem: "Informe uma senha."
        };
    }

    try {
        const oJson = await apiChamar("/usuarios/atual", {
            cMetodo: "PUT",
            oCorpo: oDados
        });

        return {
            lSucesso: true,
            oUsuario: oJson.oUsuario
        };
    } catch (oErro) {
        return erroResultado(oErro);
    }
}

export async function usuarioSair() {
    try {
        await apiChamar("/usuarios/sair", { cMetodo: "POST" });
    } catch (oErro) {
        sessaoTokenLimpar();
        return { lSucesso: true };
    }

    sessaoTokenLimpar();
    return { lSucesso: true };
}

export async function usuarioSenhaRedefinir(cToken, cSenha) {
    if (!cToken) {
        return {
            lSucesso: false,
            cMensagem: "O link de redefinição não é válido."
        };
    }

    if (!usuarioSenhaValidar(cSenha)) {
        return {
            lSucesso: false,
            cCampo: "cSenha",
            cMensagem: "Informe uma senha."
        };
    }

    try {
        await apiChamar("/usuarios/senha/redefinir", {
            cMetodo: "POST",
            lPublico: true,
            oCorpo: { cToken, cSenha }
        });

        return { lSucesso: true };
    } catch (oErro) {
        return erroResultado(oErro);
    }
}
