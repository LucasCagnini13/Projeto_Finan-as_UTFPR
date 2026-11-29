import { oPrisma } from "../services/PrismaServico.js";
import { dataHojeIso } from "../services/dataIso.js";

export type OPagamento = {
    nId: number;
    cDescricao: string;
    nValor: number;
    cVencimento: string;
    cPeriodicidade: string;
    nLembreteDias: number;
    lPago: boolean;
    cIcone: string;
};

type OPagamentoLinha = {
    id: number;
    descricao: string;
    valor: { toNumber: () => number };
    vencimento: string;
    periodicidade: string;
    lembreteDias: number;
    pago: boolean;
    icone: string;
};

function pagamentoDeLinha(oLinha: OPagamentoLinha): OPagamento {
    return {
        nId: oLinha.id,
        cDescricao: oLinha.descricao,
        nValor: oLinha.valor.toNumber(),
        cVencimento: oLinha.vencimento,
        cPeriodicidade: oLinha.periodicidade,
        nLembreteDias: oLinha.lembreteDias,
        lPago: oLinha.pago,
        cIcone: oLinha.icone
    };
}

export async function pagamentoListar(nUsuarioId: number): Promise<OPagamento[]> {
    const mLinhas = await oPrisma.pagamento.findMany({
        where: { usuarioId: nUsuarioId },
        orderBy: { id: "asc" }
    });

    return mLinhas.map(pagamentoDeLinha);
}

export async function pagamentoBuscar(nUsuarioId: number, nId: number): Promise<OPagamento | null> {
    const oLinha = await oPrisma.pagamento.findFirst({
        where: { id: nId, usuarioId: nUsuarioId }
    });

    return oLinha ? pagamentoDeLinha(oLinha) : null;
}

export async function pagamentoCriar(nUsuarioId: number, oPagamento: {
    cDescricao: string;
    nValor: number;
    cVencimento: string;
    cPeriodicidade: string;
    nLembreteDias: number;
}): Promise<OPagamento> {
    const oLinha = await oPrisma.pagamento.create({
        data: {
            usuarioId: nUsuarioId,
            descricao: oPagamento.cDescricao,
            valor: oPagamento.nValor.toFixed(2),
            vencimento: oPagamento.cVencimento,
            periodicidade: oPagamento.cPeriodicidade,
            lembreteDias: oPagamento.nLembreteDias,
            pago: false,
            icone: "receipt-outline"
        }
    });

    return pagamentoDeLinha(oLinha);
}

export async function pagamentoQuitar(nUsuarioId: number, nId: number): Promise<OPagamento | null> {
    return oPrisma.$transaction(async (oTransacaoPrisma) => {
        const oMarcacao = await oTransacaoPrisma.pagamento.updateMany({
            where: { id: nId, usuarioId: nUsuarioId, pago: false },
            data: { pago: true }
        });

        if (oMarcacao.count === 0) {
            return null;
        }

        const oLinha = await oTransacaoPrisma.pagamento.findFirst({
            where: { id: nId, usuarioId: nUsuarioId }
        });

        if (!oLinha) {
            return null;
        }

        await oTransacaoPrisma.transacao.create({
            data: {
                usuarioId: nUsuarioId,
                pagamentoId: oLinha.id,
                descricao: oLinha.descricao,
                valor: oLinha.valor,
                entrada: false,
                data: dataHojeIso(),
                local: ""
            }
        });

        return pagamentoDeLinha(oLinha);
    });
}
