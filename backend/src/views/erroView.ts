import { ErroAplicacao } from "../services/ErroAplicacao.js";

export function erroFormatar(oErro: ErroAplicacao) {
    const oCorpo: {
        lSucesso: false;
        cMensagem: string;
        cCampo?: string;
    } = {
        lSucesso: false,
        cMensagem: oErro.cMensagem
    };

    if (oErro.cCampo) {
        oCorpo.cCampo = oErro.cCampo;
    }

    return oCorpo;
}
