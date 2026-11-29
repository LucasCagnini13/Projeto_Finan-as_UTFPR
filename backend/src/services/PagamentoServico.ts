import {
    pagamentoBuscar as pagamentoModelBuscar,
    pagamentoCriar as pagamentoModelCriar,
    pagamentoListar as pagamentoModelListar,
    pagamentoQuitar as pagamentoModelQuitar,
    type OPagamento
} from "../models/pagamentoModel.js";
import { dataIsoDeTexto } from "./dataIso.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

const mPeriodicidades = ["Semanal", "Mensal", "Anual"];

export type OPagamentoEntrada = {
    cDescricao: string;
    nValor: number;
    cVencimento: string;
    cPeriodicidade: string;
    nLembreteDias: number;
};

class PagamentoServico {
    static oInstancia: PagamentoServico | null = null;

    static obterInstancia(): PagamentoServico {
        if (!PagamentoServico.oInstancia) {
            PagamentoServico.oInstancia = new PagamentoServico();
        }

        return PagamentoServico.oInstancia;
    }

    async pagamentoListar(nUsuarioId: number): Promise<OPagamento[]> {
        return pagamentoModelListar(nUsuarioId);
    }

    async pagamentoBuscar(nUsuarioId: number, nId: number): Promise<OPagamento> {
        const oPagamento = await pagamentoModelBuscar(nUsuarioId, nId);

        if (!oPagamento) {
            throw new ErroAplicacao(404, "Pagamento não encontrado.");
        }

        return oPagamento;
    }

    async pagamentoCriar(nUsuarioId: number, oEntrada: OPagamentoEntrada): Promise<OPagamento> {
        const cDescricao = oEntrada.cDescricao.trim();
        const cVencimento = dataIsoDeTexto(oEntrada.cVencimento);

        if (!cDescricao) {
            throw new ErroAplicacao(400, "Informe a descrição.", "cDescricao");
        }

        if (!Number.isFinite(oEntrada.nValor) || oEntrada.nValor <= 0) {
            throw new ErroAplicacao(400, "Informe um valor maior que zero.", "nValor");
        }

        if (!mPeriodicidades.includes(oEntrada.cPeriodicidade)) {
            throw new ErroAplicacao(400, "Informe a periodicidade.", "cPeriodicidade");
        }

        if (!cVencimento) {
            throw new ErroAplicacao(400, "Informe uma data válida.", "cVencimento");
        }

        if (!Number.isInteger(oEntrada.nLembreteDias) || oEntrada.nLembreteDias < 0) {
            throw new ErroAplicacao(400, "Informe os dias do lembrete.", "nLembreteDias");
        }

        return pagamentoModelCriar(nUsuarioId, {
            cDescricao,
            nValor: oEntrada.nValor,
            cVencimento,
            cPeriodicidade: oEntrada.cPeriodicidade,
            nLembreteDias: oEntrada.nLembreteDias
        });
    }

    async pagamentoQuitar(nUsuarioId: number, nId: number): Promise<OPagamento> {
        const oPagamento = await pagamentoModelBuscar(nUsuarioId, nId);

        if (!oPagamento) {
            throw new ErroAplicacao(404, "Pagamento não encontrado.");
        }

        if (oPagamento.lPago) {
            throw new ErroAplicacao(400, "Este pagamento já foi registrado.");
        }

        const oQuitado = await pagamentoModelQuitar(nUsuarioId, nId);

        if (!oQuitado) {
            throw new ErroAplicacao(400, "Este pagamento já foi registrado.");
        }

        return oQuitado;
    }
}

export const oPagamentoServico = PagamentoServico.obterInstancia();
