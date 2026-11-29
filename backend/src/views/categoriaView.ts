import type { OCategoria } from "../models/categoriaModel.js";

export function categoriaListaFormatar(mCategorias: OCategoria[]) {
    return {
        lSucesso: true,
        mDados: mCategorias
    };
}

export function categoriaFormatar(oCategoria: OCategoria) {
    return {
        lSucesso: true,
        oDado: oCategoria
    };
}
