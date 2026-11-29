import { oPrisma } from "../services/PrismaServico.js";

export type OInvestimento = {
    nId: number;
    cAtivo: string;
    nQuantidade: number;
    nValorInvestido: number;
    nValorAtual: number;
    cInstituicao: string;
};

export type OAutorizacao = {
    lBancoCentral: boolean;
    lB3: boolean;
};

const oAutorizacaoVazia: OAutorizacao = {
    lBancoCentral: false,
    lB3: false
};

function investimentoDeLinha(oLinha: {
    id: number;
    ativo: string;
    quantidade: { toNumber: () => number };
    valorInvestido: { toNumber: () => number };
    valorAtual: { toNumber: () => number };
    instituicao: string;
}): OInvestimento {
    return {
        nId: oLinha.id,
        cAtivo: oLinha.ativo,
        nQuantidade: oLinha.quantidade.toNumber(),
        nValorInvestido: oLinha.valorInvestido.toNumber(),
        nValorAtual: oLinha.valorAtual.toNumber(),
        cInstituicao: oLinha.instituicao
    };
}

export function autorizacaoInstituicoes(oAutorizacao: OAutorizacao): string[] {
    const mInstituicoes: string[] = [];

    if (oAutorizacao.lBancoCentral) {
        mInstituicoes.push("Banco Central");
    }

    if (oAutorizacao.lB3) {
        mInstituicoes.push("B3");
    }

    return mInstituicoes;
}

export async function autorizacaoBuscar(nUsuarioId: number): Promise<OAutorizacao> {
    const oLinha = await oPrisma.autorizacao.findUnique({ where: { usuarioId: nUsuarioId } });

    if (!oLinha) {
        return oAutorizacaoVazia;
    }

    return {
        lBancoCentral: oLinha.bancoCentral,
        lB3: oLinha.b3
    };
}

export async function autorizacaoDefinir(nUsuarioId: number, oAutorizacao: OAutorizacao): Promise<OAutorizacao> {
    const oLinha = await oPrisma.autorizacao.upsert({
        where: { usuarioId: nUsuarioId },
        update: {
            bancoCentral: oAutorizacao.lBancoCentral,
            b3: oAutorizacao.lB3
        },
        create: {
            usuarioId: nUsuarioId,
            bancoCentral: oAutorizacao.lBancoCentral,
            b3: oAutorizacao.lB3
        }
    });

    return {
        lBancoCentral: oLinha.bancoCentral,
        lB3: oLinha.b3
    };
}

export async function investimentoExemploGarantir(nUsuarioId: number): Promise<void> {
    const nQuantidade = await oPrisma.investimento.count({ where: { usuarioId: nUsuarioId } });

    if (nQuantidade > 0) {
        return;
    }

    await oPrisma.investimento.createMany({
        data: [
            {
                usuarioId: nUsuarioId,
                ativo: "Tesouro Selic 2029",
                quantidade: "1.5000",
                valorInvestido: "1500.00",
                valorAtual: "1620.00",
                instituicao: "Banco Central"
            },
            {
                usuarioId: nUsuarioId,
                ativo: "CDB 110% do CDI",
                quantidade: "1.0000",
                valorInvestido: "3000.00",
                valorAtual: "3180.00",
                instituicao: "Banco Central"
            },
            {
                usuarioId: nUsuarioId,
                ativo: "PETR4",
                quantidade: "100.0000",
                valorInvestido: "3200.00",
                valorAtual: "3450.00",
                instituicao: "B3"
            },
            {
                usuarioId: nUsuarioId,
                ativo: "IVVB11",
                quantidade: "8.0000",
                valorInvestido: "2000.00",
                valorAtual: "2140.00",
                instituicao: "B3"
            },
            {
                usuarioId: nUsuarioId,
                ativo: "Fundo de índice com nome muito longo para testar o limite da linha da carteira de exemplo",
                quantidade: "1.0000",
                valorInvestido: "9999999.99",
                valorAtual: "9999999.99",
                instituicao: "B3"
            }
        ]
    });
}

export async function investimentoListar(nUsuarioId: number, mInstituicoes: string[]): Promise<OInvestimento[]> {
    if (mInstituicoes.length === 0) {
        return [];
    }

    const mLinhas = await oPrisma.investimento.findMany({
        where: { usuarioId: nUsuarioId, instituicao: { in: mInstituicoes } },
        orderBy: { id: "asc" }
    });

    return mLinhas.map(investimentoDeLinha);
}

export async function investimentoBuscar(nUsuarioId: number, nId: number, mInstituicoes: string[]): Promise<OInvestimento | null> {
    if (mInstituicoes.length === 0) {
        return null;
    }

    const oLinha = await oPrisma.investimento.findFirst({
        where: {
            id: nId,
            usuarioId: nUsuarioId,
            instituicao: { in: mInstituicoes }
        }
    });

    return oLinha ? investimentoDeLinha(oLinha) : null;
}
