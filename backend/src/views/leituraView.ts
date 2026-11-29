import type { OLeituraProposta } from "../services/LeituraServico.js";

export function leituraFormatar(oProposta: OLeituraProposta) {
    return {
        lSucesso: true,
        cMensagem: oProposta.cMensagem,
        oDado: {
            cAcao: oProposta.cAcao,
            cDescricao: oProposta.cDescricao,
            nValor: oProposta.nValor,
            cVencimento: oProposta.cVencimento,
            cPeriodicidade: oProposta.cPeriodicidade,
            nLembreteDias: oProposta.nLembreteDias
        }
    };
}
