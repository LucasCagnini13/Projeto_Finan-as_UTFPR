import type { OLeituraProposta } from "../services/LeituraServico.js";

export function leituraFormatar(oProposta: OLeituraProposta) {
    return {
        lSucesso: true,
        cMensagem: oProposta.cMensagem,
        oDado: {
            cAcao: oProposta.cAcao,
            cDescricao: oProposta.cDescricao,
            nValor: oProposta.nValor,
            cData: oProposta.cData,
            cVencimento: oProposta.cVencimento,
            cLocal: oProposta.cLocal,
            nCategoriaId: oProposta.nCategoriaId,
            cPeriodicidade: oProposta.cPeriodicidade,
            nLembreteDias: oProposta.nLembreteDias
        }
    };
}
