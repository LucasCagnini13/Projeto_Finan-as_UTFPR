import multer from "multer";
import { Router } from "express";
import {
    transacaoAtualizar,
    transacaoBuscar,
    transacaoComprovanteAnexar,
    transacaoComprovanteObter,
    transacaoCriar,
    transacaoExcluir,
    transacaoListar
} from "../controllers/transacaoController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();
const oUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }
});

oRota.get("/transacoes", sessaoExigir, transacaoListar);
oRota.post("/transacoes", sessaoExigir, transacaoCriar);
oRota.get("/transacoes/:nId/comprovante", sessaoExigir, transacaoComprovanteObter);
oRota.get("/transacoes/:nId", sessaoExigir, transacaoBuscar);
oRota.put("/transacoes/:nId", sessaoExigir, transacaoAtualizar);
oRota.delete("/transacoes/:nId", sessaoExigir, transacaoExcluir);
oRota.patch("/transacoes/:nId/comprovante", sessaoExigir, (oRequisicao, oResposta, proximo) => {
    oUpload.single("cArquivo")(oRequisicao, oResposta, (oErro) => {
        if (oErro) {
            return oResposta.status(400).json({
                lSucesso: false,
                cMensagem: "A imagem deve ter no máximo 2 MB.",
                cCampo: "cArquivo"
            });
        }

        return transacaoComprovanteAnexar(oRequisicao, oResposta, proximo);
    });
});

export { oRota as oTransacaoRota };
