export class ErroAplicacao extends Error {
    nStatus: number;
    cMensagem: string;
    cCampo: string;

    constructor(nStatus: number, cMensagem: string, cCampo = "") {
        super(cMensagem);
        this.name = "ErroAplicacao";
        this.nStatus = nStatus;
        this.cMensagem = cMensagem;
        this.cCampo = cCampo;
    }
}
