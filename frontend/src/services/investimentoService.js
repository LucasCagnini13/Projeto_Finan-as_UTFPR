import { apiChamar } from "./apiCliente";

const mSincronizarFalhar = {};

export function investimentoSincronizarFalharDefinir(nUsuarioId, lFalhar) {
    mSincronizarFalhar[nUsuarioId] = lFalhar;
}

function sincronizarFalharConsumir(nUsuarioId) {
    if (!mSincronizarFalhar[nUsuarioId]) {
        return false;
    }

    mSincronizarFalhar[nUsuarioId] = false;
    return true;
}

export async function investimentoAutorizar(nUsuarioId, oAutorizacao) {
    const oJson = await apiChamar("/investimentos/autorizacao", {
        cMetodo: "PUT",
        oCorpo: {
            lBancoCentral: oAutorizacao.lBancoCentral,
            lB3: oAutorizacao.lB3
        }
    });

    return oJson.oDado;
}

export async function investimentoListar(nUsuarioId) {
    if (sincronizarFalharConsumir(nUsuarioId)) {
        throw new Error("Não foi possível sincronizar com a instituição.");
    }

    const oJson = await apiChamar("/investimentos");
    return oJson.oDado;
}

export async function investimentoBuscar(nUsuarioId, nInvestimentoId) {
    const oJson = await apiChamar(`/investimentos/${nInvestimentoId}`);
    return oJson.oDado;
}
