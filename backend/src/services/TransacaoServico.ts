import {
    transacaoAtualizar as transacaoModelAtualizar,
    transacaoBuscar as transacaoModelBuscar,
    transacaoComprovanteDefinir,
    transacaoCriar as transacaoModelCriar,
    transacaoExcluir as transacaoModelExcluir,
    transacaoListar as transacaoModelListar,
    type OTransacao,
    type OTransacaoFiltro,
    type OTransacaoGravacao
} from "../models/transacaoModel.js";
import { oCategoriaServico } from "./CategoriaServico.js";
import { oComprovanteServico, type OComprovanteArquivo, type OComprovanteLido } from "./ComprovanteServico.js";
import { dataIsoValidar } from "./dataIso.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

export type OTransacaoEntrada = {
    cDescricao: string;
    nValor: number;
    lEntrada: boolean;
    cData: string;
    cLocal: string;
    nCategoriaId: number;
};

function transacaoValidar(oTransacao: OTransacaoEntrada): OTransacaoGravacao {
    const cDescricao = oTransacao.cDescricao.trim();
    const cLocal = oTransacao.cLocal.trim();

    if (!cDescricao) {
        throw new ErroAplicacao(400, "Informe a descrição.", "cDescricao");
    }

    if (!Number.isFinite(oTransacao.nValor) || oTransacao.nValor <= 0) {
        throw new ErroAplicacao(400, "Informe um valor maior que zero.", "nValor");
    }

    if (!dataIsoValidar(oTransacao.cData)) {
        throw new ErroAplicacao(400, "Informe uma data válida.", "cData");
    }

    if (!cLocal) {
        throw new ErroAplicacao(400, "Informe o local.", "cLocal");
    }

    if (!Number.isInteger(oTransacao.nCategoriaId) || oTransacao.nCategoriaId <= 0) {
        throw new ErroAplicacao(400, "Escolha uma categoria.", "nCategoriaId");
    }

    if (typeof oTransacao.lEntrada !== "boolean") {
        throw new ErroAplicacao(400, "Informe se é entrada ou saída.", "lEntrada");
    }

    return {
        cDescricao,
        nValor: oTransacao.nValor,
        lEntrada: oTransacao.lEntrada,
        cData: oTransacao.cData,
        cLocal,
        nCategoriaId: oTransacao.nCategoriaId
    };
}

class TransacaoServico {
    static oInstancia: TransacaoServico | null = null;

    static obterInstancia(): TransacaoServico {
        if (!TransacaoServico.oInstancia) {
            TransacaoServico.oInstancia = new TransacaoServico();
        }

        return TransacaoServico.oInstancia;
    }

    async transacaoListar(nUsuarioId: number, oFiltro?: OTransacaoFiltro): Promise<OTransacao[]> {
        const oConsulta = oFiltro || {
            cPeriodoInicio: "",
            cPeriodoFim: "",
            nCategoriaId: null,
            cTipo: "" as const,
            nValorMin: null,
            nValorMax: null
        };

        return transacaoModelListar(nUsuarioId, filtroValidar(oConsulta));
    }

    async transacaoBuscar(nUsuarioId: number, nId: number): Promise<OTransacao> {
        const oTransacao = await transacaoModelBuscar(nUsuarioId, nId);

        if (!oTransacao) {
            throw new ErroAplicacao(404, "Lançamento não encontrado.");
        }

        return oTransacao;
    }

    async transacaoCriar(nUsuarioId: number, oEntrada: OTransacaoEntrada): Promise<OTransacao> {
        const oTransacao = transacaoValidar(oEntrada);
        await oCategoriaServico.categoriaGarantir(nUsuarioId, oTransacao.nCategoriaId);
        return transacaoModelCriar(nUsuarioId, oTransacao);
    }

    async transacaoAtualizar(nUsuarioId: number, nId: number, oEntrada: OTransacaoEntrada): Promise<OTransacao> {
        const oTransacao = transacaoValidar(oEntrada);
        await oCategoriaServico.categoriaGarantir(nUsuarioId, oTransacao.nCategoriaId);
        const oAtualizada = await transacaoModelAtualizar(nUsuarioId, nId, oTransacao);

        if (!oAtualizada) {
            throw new ErroAplicacao(404, "Lançamento não encontrado.");
        }

        return oAtualizada;
    }

    async transacaoExcluir(nUsuarioId: number, nId: number): Promise<void> {
        const lExcluiu = await transacaoModelExcluir(nUsuarioId, nId);

        if (!lExcluiu) {
            throw new ErroAplicacao(404, "Lançamento não encontrado.");
        }
    }

    async transacaoComprovanteAnexar(nUsuarioId: number, nId: number, oArquivo: OComprovanteArquivo): Promise<OTransacao> {
        await this.transacaoBuscar(nUsuarioId, nId);
        const cChave = await oComprovanteServico.comprovanteGravar(nUsuarioId, nId, oArquivo);
        const oTransacao = await transacaoComprovanteDefinir(nUsuarioId, nId, cChave);

        if (!oTransacao) {
            throw new ErroAplicacao(404, "Lançamento não encontrado.");
        }

        return oTransacao;
    }

    async transacaoComprovanteLer(nUsuarioId: number, nId: number): Promise<OComprovanteLido> {
        const oTransacao = await this.transacaoBuscar(nUsuarioId, nId);
        const oArquivo = await oComprovanteServico.comprovanteLer(oTransacao.cComprovanteUri);

        if (!oArquivo) {
            throw new ErroAplicacao(404, "Comprovante não encontrado.");
        }

        return oArquivo;
    }
}

function filtroValidar(oFiltro: OTransacaoFiltro): OTransacaoFiltro {
    if (oFiltro.cPeriodoInicio && !dataIsoValidar(oFiltro.cPeriodoInicio)) {
        throw new ErroAplicacao(400, "Informe uma data válida.", "cPeriodoInicio");
    }

    if (oFiltro.cPeriodoFim && !dataIsoValidar(oFiltro.cPeriodoFim)) {
        throw new ErroAplicacao(400, "Informe uma data válida.", "cPeriodoFim");
    }

    if (oFiltro.cPeriodoInicio && oFiltro.cPeriodoFim && oFiltro.cPeriodoInicio > oFiltro.cPeriodoFim) {
        throw new ErroAplicacao(400, "O período inicial não pode ser depois do final.", "cPeriodoInicio");
    }

    if (oFiltro.cTipo && oFiltro.cTipo !== "entrada" && oFiltro.cTipo !== "saida") {
        throw new ErroAplicacao(400, "Informe o tipo da movimentação.", "cTipo");
    }

    if (oFiltro.nValorMin !== null && !Number.isFinite(oFiltro.nValorMin)) {
        throw new ErroAplicacao(400, "Informe um valor válido.", "nValorMin");
    }

    if (oFiltro.nValorMax !== null && !Number.isFinite(oFiltro.nValorMax)) {
        throw new ErroAplicacao(400, "Informe um valor válido.", "nValorMax");
    }

    if (oFiltro.nValorMin !== null && oFiltro.nValorMax !== null && oFiltro.nValorMin > oFiltro.nValorMax) {
        throw new ErroAplicacao(400, "O valor mínimo não pode ser maior que o máximo.", "nValorMin");
    }

    if (oFiltro.nCategoriaId !== null && (!Number.isInteger(oFiltro.nCategoriaId) || oFiltro.nCategoriaId <= 0)) {
        throw new ErroAplicacao(400, "Escolha uma categoria.", "nCategoriaId");
    }

    return oFiltro;
}

export const oTransacaoServico = TransacaoServico.obterInstancia();
