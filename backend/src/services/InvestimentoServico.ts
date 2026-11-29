import {
    autorizacaoBuscar,
    autorizacaoDefinir,
    autorizacaoInstituicoes,
    investimentoBuscar as investimentoModelBuscar,
    investimentoListar as investimentoModelListar,
    type OAutorizacao,
    type OInvestimento
} from "../models/investimentoModel.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

export type OInvestimentoLista = {
    lBancoCentral: boolean;
    lB3: boolean;
    mInvestimentos: OInvestimento[];
};

class InvestimentoServico {
    static oInstancia: InvestimentoServico | null = null;

    static obterInstancia(): InvestimentoServico {
        if (!InvestimentoServico.oInstancia) {
            InvestimentoServico.oInstancia = new InvestimentoServico();
        }

        return InvestimentoServico.oInstancia;
    }

    async investimentoAutorizar(nUsuarioId: number, lBancoCentral: boolean, lB3: boolean): Promise<OAutorizacao> {
        if (typeof lBancoCentral !== "boolean") {
            throw new ErroAplicacao(400, "Informe a autorização do Banco Central.", "lBancoCentral");
        }

        if (typeof lB3 !== "boolean") {
            throw new ErroAplicacao(400, "Informe a autorização da B3.", "lB3");
        }

        return autorizacaoDefinir(nUsuarioId, { lBancoCentral, lB3 });
    }

    async investimentoListar(nUsuarioId: number): Promise<OInvestimentoLista> {
        const oAutorizacao = await autorizacaoBuscar(nUsuarioId);
        const mInvestimentos = await investimentoModelListar(nUsuarioId, autorizacaoInstituicoes(oAutorizacao));

        return {
            lBancoCentral: oAutorizacao.lBancoCentral,
            lB3: oAutorizacao.lB3,
            mInvestimentos
        };
    }

    async investimentoBuscar(nUsuarioId: number, nId: number): Promise<OInvestimento> {
        const oAutorizacao = await autorizacaoBuscar(nUsuarioId);
        const oInvestimento = await investimentoModelBuscar(nUsuarioId, nId, autorizacaoInstituicoes(oAutorizacao));

        if (!oInvestimento) {
            throw new ErroAplicacao(404, "Ativo não encontrado.");
        }

        return oInvestimento;
    }
}

export const oInvestimentoServico = InvestimentoServico.obterInstancia();
