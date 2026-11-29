import { apiChamar } from "./apiCliente";

export async function rendaListar() {
    const oJson = await apiChamar("/rendas");
    return oJson.mDados || [];
}

export async function rendaCriar(nUsuarioId, oRenda) {
    if (!oRenda.cDescricao || !oRenda.cDescricao.trim()) {
        throw new Error("Informe a descrição.");
    }

    if (!oRenda.nValor || oRenda.nValor <= 0) {
        throw new Error("Informe um valor maior que zero.");
    }

    const oJson = await apiChamar("/rendas", {
        cMetodo: "POST",
        oCorpo: {
            cDescricao: oRenda.cDescricao,
            nValor: oRenda.nValor,
            lRecorrente: Boolean(oRenda.lRecorrente)
        }
    });

    return oJson.oDado;
}
