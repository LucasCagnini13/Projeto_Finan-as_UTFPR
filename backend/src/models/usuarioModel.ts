import { Prisma } from "@prisma/client";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oPrisma } from "../services/PrismaServico.js";

export type OUsuario = {
    nId: number;
    cNome: string;
    cEmail: string;
    cCpf: string;
};

export type OUsuarioInterno = OUsuario & {
    cSenhaHash: string;
};

type OUsuarioLinha = {
    id: number;
    nome: string;
    email: string;
    cpf: string;
    senhaHash: string;
};

function usuarioDeLinha(oLinha: OUsuarioLinha): OUsuarioInterno {
    return {
        nId: oLinha.id,
        cNome: oLinha.nome,
        cEmail: oLinha.email,
        cCpf: oLinha.cpf,
        cSenhaHash: oLinha.senhaHash
    };
}

function usuarioDuplicidadeTratar(oErro: unknown): never {
    if (oErro instanceof Prisma.PrismaClientKnownRequestError && oErro.code === "P2002") {
        const cAlvo = JSON.stringify(oErro.meta?.target ?? "");

        if (cAlvo.includes("email")) {
            throw new ErroAplicacao(409, "Este e-mail já está cadastrado.", "cEmail");
        }

        if (cAlvo.includes("cpf")) {
            throw new ErroAplicacao(409, "Este CPF já está cadastrado.", "cCpf");
        }
    }

    throw oErro;
}

export async function usuarioBuscarPorId(nId: number): Promise<OUsuarioInterno | null> {
    const oLinha = await oPrisma.usuario.findUnique({ where: { id: nId } });
    return oLinha ? usuarioDeLinha(oLinha) : null;
}

export async function usuarioBuscarPorEmail(cEmail: string): Promise<OUsuarioInterno | null> {
    const oLinha = await oPrisma.usuario.findUnique({ where: { email: cEmail } });
    return oLinha ? usuarioDeLinha(oLinha) : null;
}

export async function usuarioBuscarPorCpf(cCpf: string): Promise<OUsuarioInterno | null> {
    const oLinha = await oPrisma.usuario.findUnique({ where: { cpf: cCpf } });
    return oLinha ? usuarioDeLinha(oLinha) : null;
}

export async function usuarioCriar(oUsuario: {
    cNome: string;
    cEmail: string;
    cCpf: string;
    cSenhaHash: string;
}): Promise<OUsuarioInterno> {
    try {
        const oLinha = await oPrisma.usuario.create({
            data: {
                nome: oUsuario.cNome,
                email: oUsuario.cEmail,
                cpf: oUsuario.cCpf,
                senhaHash: oUsuario.cSenhaHash
            }
        });

        return usuarioDeLinha(oLinha);
    } catch (oErro) {
        return usuarioDuplicidadeTratar(oErro);
    }
}

export async function usuarioAtualizar(nId: number, oUsuario: {
    cNome: string;
    cEmail: string;
    cSenhaHash: string;
}): Promise<OUsuarioInterno> {
    try {
        const oLinha = await oPrisma.usuario.update({
            where: { id: nId },
            data: {
                nome: oUsuario.cNome,
                email: oUsuario.cEmail,
                senhaHash: oUsuario.cSenhaHash
            }
        });

        return usuarioDeLinha(oLinha);
    } catch (oErro) {
        return usuarioDuplicidadeTratar(oErro);
    }
}
