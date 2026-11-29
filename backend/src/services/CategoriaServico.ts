import {
    categoriaBuscar as categoriaModelBuscar,
    categoriaContar,
    categoriaCriar as categoriaModelCriar,
    categoriaListar as categoriaModelListar,
    type OCategoria
} from "../models/categoriaModel.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

const mCoresCategoria = ["#5C5CFF", "#F5A524", "#8B7CFF", "#1FA971", "#F0445A"];

class CategoriaServico {
    static oInstancia: CategoriaServico | null = null;

    static obterInstancia(): CategoriaServico {
        if (!CategoriaServico.oInstancia) {
            CategoriaServico.oInstancia = new CategoriaServico();
        }

        return CategoriaServico.oInstancia;
    }

    async categoriaListar(nUsuarioId: number): Promise<OCategoria[]> {
        return categoriaModelListar(nUsuarioId);
    }

    async categoriaCriar(nUsuarioId: number, cNome: string): Promise<OCategoria> {
        const cNomeLimpo = cNome.trim();

        if (!cNomeLimpo) {
            throw new ErroAplicacao(400, "Informe o nome da categoria.", "cNome");
        }

        const nQuantidade = await categoriaContar(nUsuarioId);
        const cCor = mCoresCategoria[nQuantidade % mCoresCategoria.length];

        return categoriaModelCriar(nUsuarioId, cNomeLimpo, cCor);
    }

    async categoriaGarantir(nUsuarioId: number, nCategoriaId: number): Promise<OCategoria> {
        const oCategoria = await categoriaModelBuscar(nUsuarioId, nCategoriaId);

        if (!oCategoria) {
            throw new ErroAplicacao(404, "Categoria não encontrada.");
        }

        return oCategoria;
    }
}

export const oCategoriaServico = CategoriaServico.obterInstancia();
