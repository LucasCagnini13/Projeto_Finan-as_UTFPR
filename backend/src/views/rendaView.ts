import type { ORenda } from "../models/rendaModel.js";

export function rendaListaFormatar(mRendas: ORenda[]) {
    return {
        lSucesso: true,
        mDados: mRendas
    };
}

export function rendaFormatar(oRenda: ORenda) {
    return {
        lSucesso: true,
        oDado: oRenda
    };
}
