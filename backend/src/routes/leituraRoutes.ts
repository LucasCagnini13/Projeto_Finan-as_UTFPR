import multer from "multer";
import { Router } from "express";
import { leituraImagem } from "../controllers/leituraController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();
const oUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }
});

oRota.post("/leituras/imagem", sessaoExigir, (oRequisicao, oResposta, proximo) => {
    oUpload.single("cArquivo")(oRequisicao, oResposta, (oErro) => {
        if (oErro) {
            return oResposta.status(400).json({
                lSucesso: false,
                cMensagem: "A imagem deve ter no máximo 2 MB.",
                cCampo: "cArquivo"
            });
        }

        return leituraImagem(oRequisicao, oResposta, proximo);
    });
});

export { oRota as oLeituraRota };
