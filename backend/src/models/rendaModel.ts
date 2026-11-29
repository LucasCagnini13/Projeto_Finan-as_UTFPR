import { oPrisma } from "../services/PrismaServico.js";
import { dataHojeIso } from "../services/dataIso.js";

export type ORenda = {
    nId: number;
    cDescricao: string;
    nValor: number;
    lRecorrente: boolean;
    nLancamentoId: number | null;
};

export async function rendaListar(nUsuarioId: number): Promise<ORenda[]> {
    const mLinhas = await oPrisma.renda.findMany({
        where: { usuarioId: nUsuarioId },
        orderBy: { id: "asc" }
    });

    return mLinhas.map((oLinha) => ({
        nId: oLinha.id,
        cDescricao: oLinha.descricao,
        nValor: oLinha.valor.toNumber(),
        lRecorrente: oLinha.recorrente,
        nLancamentoId: oLinha.lancamentoId
    }));
}

export async function rendaCriar(nUsuarioId: number, oRenda: {
    cDescricao: string;
    nValor: number;
    lRecorrente: boolean;
}): Promise<ORenda> {
    return oPrisma.$transaction(async (oTransacaoPrisma) => {
        const oLancamento = await oTransacaoPrisma.transacao.create({
            data: {
                usuarioId: nUsuarioId,
                descricao: oRenda.cDescricao,
                valor: oRenda.nValor.toFixed(2),
                entrada: true,
                data: dataHojeIso(),
                local: "Renda cadastrada"
            }
        });
        const oLinha = await oTransacaoPrisma.renda.create({
            data: {
                usuarioId: nUsuarioId,
                lancamentoId: oLancamento.id,
                descricao: oRenda.cDescricao,
                valor: oRenda.nValor.toFixed(2),
                recorrente: oRenda.lRecorrente
            }
        });

        return {
            nId: oLinha.id,
            cDescricao: oLinha.descricao,
            nValor: oLinha.valor.toNumber(),
            lRecorrente: oLinha.recorrente,
            nLancamentoId: oLinha.lancamentoId
        };
    });
}
