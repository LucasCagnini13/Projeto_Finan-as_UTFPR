import { Prisma } from "@prisma/client";
import { ErroAplicacao } from "../services/ErroAplicacao.js";
import { oPrisma } from "../services/PrismaServico.js";

export type OCategoria = {
    nId: number;
    cNome: string;
    cCor: string;
};

function categoriaDeLinha(oLinha: { id: number; nome: string; cor: string }): OCategoria {
    return {
        nId: oLinha.id,
        cNome: oLinha.nome,
        cCor: oLinha.cor
    };
}

function categoriaDuplicidadeTratar(oErro: unknown): never {
    if (oErro instanceof Prisma.PrismaClientKnownRequestError && oErro.code === "P2002") {
        throw new ErroAplicacao(409, "Esta categoria já existe.", "cNome");
    }

    throw oErro;
}

export async function categoriaListar(nUsuarioId: number): Promise<OCategoria[]> {
    const mLinhas = await oPrisma.categoria.findMany({
        where: { usuarioId: nUsuarioId },
        orderBy: { id: "asc" }
    });

    return mLinhas.map(categoriaDeLinha);
}

export async function categoriaBuscar(nUsuarioId: number, nId: number): Promise<OCategoria | null> {
    const oLinha = await oPrisma.categoria.findFirst({
        where: { id: nId, usuarioId: nUsuarioId }
    });

    return oLinha ? categoriaDeLinha(oLinha) : null;
}

export async function categoriaContar(nUsuarioId: number): Promise<number> {
    return oPrisma.categoria.count({ where: { usuarioId: nUsuarioId } });
}

export async function categoriaCriar(nUsuarioId: number, cNome: string, cCor: string): Promise<OCategoria> {
    try {
        const oLinha = await oPrisma.categoria.create({
            data: {
                usuarioId: nUsuarioId,
                nome: cNome,
                cor: cCor
            }
        });

        return categoriaDeLinha(oLinha);
    } catch (oErro) {
        return categoriaDuplicidadeTratar(oErro);
    }
}
