import { rendaCriar as rendaModelCriar, rendaListar as rendaModelListar, type ORenda } from "../models/rendaModel.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

export type ORendaEntrada = {
    cDescricao: string;
    nValor: number;
    lRecorrente: boolean;
};

class RendaServico {
    static oInstancia: RendaServico | null = null;

    static obterInstancia(): RendaServico {
        if (!RendaServico.oInstancia) {
            RendaServico.oInstancia = new RendaServico();
        }

        return RendaServico.oInstancia;
    }

    async rendaListar(nUsuarioId: number): Promise<ORenda[]> {
        return rendaModelListar(nUsuarioId);
    }

    async rendaCriar(nUsuarioId: number, oEntrada: ORendaEntrada): Promise<ORenda> {
        const cDescricao = oEntrada.cDescricao.trim();

        if (!cDescricao) {
            throw new ErroAplicacao(400, "Informe a descrição.", "cDescricao");
        }

        if (!Number.isFinite(oEntrada.nValor) || oEntrada.nValor <= 0) {
            throw new ErroAplicacao(400, "Informe um valor maior que zero.", "nValor");
        }

        if (typeof oEntrada.lRecorrente !== "boolean") {
            throw new ErroAplicacao(400, "Informe se a renda é recorrente.", "lRecorrente");
        }

        return rendaModelCriar(nUsuarioId, {
            cDescricao,
            nValor: oEntrada.nValor,
            lRecorrente: oEntrada.lRecorrente
        });
    }
}

export const oRendaServico = RendaServico.obterInstancia();
