import type { Prisma } from "@prisma/client";
import { oPrisma } from "../services/PrismaServico.js";

export type OTransacao = {
    nId: number;
    nUsuarioId: number;
    nCategoriaId: number | null;
    cDescricao: string;
    nValor: number;
    lEntrada: boolean;
    cData: string;
    cLocal: string;
    cCategoria: string;
    cComprovanteUri: string;
    lSomenteExibicao: boolean;
};

type OTransacaoLinha = Prisma.TransacaoGetPayload<{
    include: { categoria: true };
}>;

function transacaoDeLinha(oLinha: OTransacaoLinha): OTransacao {
    return {
        nId: oLinha.id,
        nUsuarioId: oLinha.usuarioId,
        nCategoriaId: oLinha.categoriaId,
        cDescricao: oLinha.descricao,
        nValor: oLinha.valor.toNumber(),
        lEntrada: oLinha.entrada,
        cData: oLinha.data,
        cLocal: oLinha.local,
        cCategoria: oLinha.categoria?.nome ?? (oLinha.entrada ? "Renda" : ""),
        cComprovanteUri: oLinha.comprovanteUri,
        lSomenteExibicao: oLinha.somenteExibicao
    };
}

export type OTransacaoGravacao = {
    cDescricao: string;
    nValor: number;
    lEntrada: boolean;
    cData: string;
    cLocal: string;
    nCategoriaId: number;
};

export type OTransacaoFiltro = {
    cPeriodoInicio: string;
    cPeriodoFim: string;
    nCategoriaId: number | null;
    cTipo: string;
    nValorMin: number | null;
    nValorMax: number | null;
};

export async function transacaoListar(nUsuarioId: number, oFiltro?: OTransacaoFiltro): Promise<OTransacao[]> {
    const oWhere: Prisma.TransacaoWhereInput = { usuarioId: nUsuarioId };

    if (oFiltro?.cPeriodoInicio || oFiltro?.cPeriodoFim) {
        oWhere.data = {
            gte: oFiltro.cPeriodoInicio || undefined,
            lte: oFiltro.cPeriodoFim || undefined
        };
    }

    if (oFiltro?.nCategoriaId) {
        oWhere.categoriaId = oFiltro.nCategoriaId;
    }

    if (oFiltro?.cTipo === "entrada") {
        oWhere.entrada = true;
    }

    if (oFiltro?.cTipo === "saida") {
        oWhere.entrada = false;
    }

    if (oFiltro && (oFiltro.nValorMin !== null || oFiltro.nValorMax !== null)) {
        oWhere.valor = {
            gte: oFiltro.nValorMin ?? undefined,
            lte: oFiltro.nValorMax ?? undefined
        };
    }

    const mLinhas = await oPrisma.transacao.findMany({
        where: oWhere,
        include: { categoria: true },
        orderBy: [{ data: "desc" }, { id: "desc" }]
    });

    return mLinhas.map(transacaoDeLinha);
}

export async function transacaoBuscar(nUsuarioId: number, nId: number): Promise<OTransacao | null> {
    const oLinha = await oPrisma.transacao.findFirst({
        where: {
            id: nId,
            usuarioId: nUsuarioId
        },
        include: { categoria: true }
    });

    return oLinha ? transacaoDeLinha(oLinha) : null;
}

export async function transacaoCriar(nUsuarioId: number, oTransacao: OTransacaoGravacao): Promise<OTransacao> {
    const oLinha = await oPrisma.transacao.create({
        data: {
            usuarioId: nUsuarioId,
            categoriaId: oTransacao.nCategoriaId,
            descricao: oTransacao.cDescricao,
            valor: oTransacao.nValor.toFixed(2),
            entrada: oTransacao.lEntrada,
            data: oTransacao.cData,
            local: oTransacao.cLocal,
            somenteExibicao: false
        },
        include: { categoria: true }
    });

    return transacaoDeLinha(oLinha);
}

export async function transacaoAtualizar(nUsuarioId: number, nId: number, oTransacao: OTransacaoGravacao): Promise<OTransacao | null> {
    const oExistente = await oPrisma.transacao.findFirst({
        where: { id: nId, usuarioId: nUsuarioId }
    });

    if (!oExistente) {
        return null;
    }

    const oLinha = await oPrisma.transacao.update({
        where: { id: nId },
        data: {
            categoriaId: oTransacao.nCategoriaId,
            descricao: oTransacao.cDescricao,
            valor: oTransacao.nValor.toFixed(2),
            entrada: oTransacao.lEntrada,
            data: oTransacao.cData,
            local: oTransacao.cLocal
        },
        include: { categoria: true }
    });

    return transacaoDeLinha(oLinha);
}

export async function transacaoExcluir(nUsuarioId: number, nId: number): Promise<boolean> {
    await oPrisma.renda.updateMany({
        where: { usuarioId: nUsuarioId, lancamentoId: nId },
        data: { lancamentoId: null }
    });

    const oResultado = await oPrisma.transacao.deleteMany({
        where: { id: nId, usuarioId: nUsuarioId }
    });

    return oResultado.count > 0;
}

export async function transacaoComprovanteDefinir(nUsuarioId: number, nId: number, cComprovanteUri: string): Promise<OTransacao | null> {
    const oExistente = await oPrisma.transacao.findFirst({
        where: { id: nId, usuarioId: nUsuarioId }
    });

    if (!oExistente) {
        return null;
    }

    const oLinha = await oPrisma.transacao.update({
        where: { id: nId },
        data: { comprovanteUri: cComprovanteUri },
        include: { categoria: true }
    });

    return transacaoDeLinha(oLinha);
}
