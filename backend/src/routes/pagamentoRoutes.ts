import { Router } from "express";
import { pagamentoBuscar, pagamentoCriar, pagamentoListar, pagamentoQuitar } from "../controllers/pagamentoController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.get("/pagamentos", sessaoExigir, pagamentoListar);
oRota.post("/pagamentos", sessaoExigir, pagamentoCriar);
oRota.get("/pagamentos/:nId", sessaoExigir, pagamentoBuscar);
oRota.post("/pagamentos/:nId/quitar", sessaoExigir, pagamentoQuitar);

export { oRota as oPagamentoRota };
