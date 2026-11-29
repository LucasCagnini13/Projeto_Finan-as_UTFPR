import type { OSaldo } from "../services/SaldoServico.js";

export function saldoFormatar(oSaldo: OSaldo) {
    return {
        lSucesso: true,
        oDado: oSaldo
    };
}
