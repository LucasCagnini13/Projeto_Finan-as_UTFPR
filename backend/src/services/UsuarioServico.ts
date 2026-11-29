import bcrypt from "bcryptjs";
import {
    usuarioAtualizar as usuarioModelAtualizar,
    usuarioBuscarPorCpf,
    usuarioBuscarPorEmail,
    usuarioBuscarPorId,
    usuarioCriar as usuarioModelCriar,
    type OUsuario
} from "../models/usuarioModel.js";
import { investimentoExemploGarantir } from "../models/investimentoModel.js";
import { oEmailServico } from "./EmailServico.js";
import { ErroAplicacao } from "./ErroAplicacao.js";
import { oSessaoServico, type OSessao } from "./SessaoServico.js";
import {
    usuarioCpfDigitosObter,
    usuarioCpfValidar,
    usuarioEmailNormalizar,
    usuarioEmailValidar,
    usuarioNomeValidar,
    usuarioSenhaValidar
} from "./usuarioValidar.js";

const nSenhaRodadas = 10;

export type OUsuarioSessao = {
    cToken: string;
    oUsuario: OUsuario;
};

function usuarioPublico(oUsuario: OUsuario): OUsuario {
    return {
        nId: oUsuario.nId,
        cNome: oUsuario.cNome,
        cEmail: oUsuario.cEmail,
        cCpf: oUsuario.cCpf
    };
}

class UsuarioServico {
    static oInstancia: UsuarioServico | null = null;

    static obterInstancia(): UsuarioServico {
        if (!UsuarioServico.oInstancia) {
            UsuarioServico.oInstancia = new UsuarioServico();
        }

        return UsuarioServico.oInstancia;
    }

    async usuarioCriar(cNome: string, cEmail: string, cCpf: string, cSenha: string): Promise<OUsuarioSessao> {
        if (!usuarioNomeValidar(cNome)) {
            throw new ErroAplicacao(400, "Informe nome e sobrenome.", "cNome");
        }

        if (!usuarioEmailValidar(cEmail)) {
            throw new ErroAplicacao(400, "Informe um e-mail válido.", "cEmail");
        }

        if (!usuarioCpfValidar(cCpf)) {
            throw new ErroAplicacao(400, "Informe um CPF válido.", "cCpf");
        }

        if (!usuarioSenhaValidar(cSenha)) {
            throw new ErroAplicacao(400, "Informe uma senha.", "cSenha");
        }

        const cEmailNormalizado = usuarioEmailNormalizar(cEmail);
        const cCpfDigitos = usuarioCpfDigitosObter(cCpf);

        if (await usuarioBuscarPorEmail(cEmailNormalizado)) {
            throw new ErroAplicacao(409, "Este e-mail já está cadastrado.", "cEmail");
        }

        if (await usuarioBuscarPorCpf(cCpfDigitos)) {
            throw new ErroAplicacao(409, "Este CPF já está cadastrado.", "cCpf");
        }

        const cSenhaHash = await bcrypt.hash(cSenha, nSenhaRodadas);
        const oUsuario = await usuarioModelCriar({
            cNome: cNome.trim(),
            cEmail: cEmailNormalizado,
            cCpf: cCpfDigitos,
            cSenhaHash
        });
        await investimentoExemploGarantir(oUsuario.nId);
        const cToken = await oSessaoServico.sessaoEmitir(oUsuario.nId);

        return {
            cToken,
            oUsuario: usuarioPublico(oUsuario)
        };
    }

    async usuarioAutenticar(cEmail: string, cSenha: string): Promise<OUsuarioSessao> {
        const oUsuario = usuarioEmailValidar(cEmail)
            ? await usuarioBuscarPorEmail(usuarioEmailNormalizar(cEmail))
            : null;
        const lSenhaConfere = oUsuario ? await bcrypt.compare(cSenha, oUsuario.cSenhaHash) : false;

        if (!oUsuario || !lSenhaConfere) {
            throw new ErroAplicacao(401, "E-mail ou senha incorretos.", "cSenha");
        }

        const cToken = await oSessaoServico.sessaoEmitir(oUsuario.nId);

        return {
            cToken,
            oUsuario: usuarioPublico(oUsuario)
        };
    }

    async usuarioAtualObter(nUsuarioId: number): Promise<OUsuario> {
        const oUsuario = await usuarioBuscarPorId(nUsuarioId);

        if (!oUsuario) {
            throw new ErroAplicacao(404, "Não foi possível carregar o perfil.");
        }

        return usuarioPublico(oUsuario);
    }

    async usuarioAtualizar(nUsuarioId: number, cNome: string, cEmail: string, cSenha: string): Promise<OUsuario> {
        const oUsuario = await usuarioBuscarPorId(nUsuarioId);

        if (!oUsuario) {
            throw new ErroAplicacao(404, "Não foi possível salvar o perfil.");
        }

        if (!usuarioNomeValidar(cNome)) {
            throw new ErroAplicacao(400, "Informe nome e sobrenome.", "cNome");
        }

        if (!usuarioEmailValidar(cEmail)) {
            throw new ErroAplicacao(400, "Informe um e-mail válido.", "cEmail");
        }

        if (!usuarioSenhaValidar(cSenha)) {
            throw new ErroAplicacao(400, "Informe uma senha.", "cSenha");
        }

        const cEmailNormalizado = usuarioEmailNormalizar(cEmail);
        const oOutro = await usuarioBuscarPorEmail(cEmailNormalizado);

        if (oOutro && oOutro.nId !== oUsuario.nId) {
            throw new ErroAplicacao(409, "Este e-mail já está cadastrado.", "cEmail");
        }

        const cSenhaHash = await bcrypt.hash(cSenha, nSenhaRodadas);
        const oAtualizado = await usuarioModelAtualizar(nUsuarioId, {
            cNome: cNome.trim(),
            cEmail: cEmailNormalizado,
            cSenhaHash
        });

        return usuarioPublico(oAtualizado);
    }

    async usuarioSair(oSessao: OSessao): Promise<void> {
        await oSessaoServico.sessaoEncerrar(oSessao);
    }

    async usuarioRecuperarSolicitar(cEmail: string): Promise<{ cEmail: string }> {
        if (!usuarioEmailValidar(cEmail)) {
            throw new ErroAplicacao(400, "Informe um e-mail válido.", "cEmail");
        }

        const oUsuario = await usuarioBuscarPorEmail(usuarioEmailNormalizar(cEmail));

        if (!oUsuario) {
            throw new ErroAplicacao(404, "Não encontramos uma conta com este e-mail.", "cEmail");
        }

        const cToken = await oSessaoServico.senhaTokenCriar(oUsuario.nId);
        await oEmailServico.emailSenhaEnviar(oUsuario.cEmail, cToken);

        return {
            cEmail: oUsuario.cEmail
        };
    }

    async usuarioSenhaRedefinir(cToken: string, cSenha: string): Promise<void> {
        const nUsuarioId = await oSessaoServico.senhaTokenConsultar(cToken);

        if (!usuarioSenhaValidar(cSenha)) {
            throw new ErroAplicacao(400, "Informe uma senha.", "cSenha");
        }

        const nConsumido = await oSessaoServico.senhaTokenConsumir(cToken);

        if (nConsumido !== nUsuarioId) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        const oUsuario = await usuarioBuscarPorId(nUsuarioId);

        if (!oUsuario) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        const cSenhaHash = await bcrypt.hash(cSenha, nSenhaRodadas);
        await usuarioModelAtualizar(nUsuarioId, {
            cNome: oUsuario.cNome,
            cEmail: oUsuario.cEmail,
            cSenhaHash
        });
    }
}

export const oUsuarioServico = UsuarioServico.obterInstancia();
