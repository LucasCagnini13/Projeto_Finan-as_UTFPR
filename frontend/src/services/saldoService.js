import { apiChamar } from "./apiCliente";

export async function saldoObter() {
    const oJson = await apiChamar("/saldo");
    return oJson.oDado;
}
