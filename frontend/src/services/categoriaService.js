import { apiChamar } from "./apiCliente";

export async function categoriaListar() {
    const oJson = await apiChamar("/categorias");
    return oJson.mDados || [];
}

export async function categoriaCriar(nUsuarioId, cNome) {
    if (!cNome || !cNome.trim()) {
        throw new Error("Informe o nome da categoria.");
    }

    const oJson = await apiChamar("/categorias", {
        cMetodo: "POST",
        oCorpo: { cNome }
    });

    return oJson.oDado;
}
