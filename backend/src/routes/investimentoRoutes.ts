import { Router } from "express";
import { investimentoAutorizar, investimentoBuscar, investimentoListar } from "../controllers/investimentoController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.get("/investimentos", sessaoExigir, investimentoListar);
oRota.put("/investimentos/autorizacao", sessaoExigir, investimentoAutorizar);
oRota.get("/investimentos/:nId", sessaoExigir, investimentoBuscar);

export { oRota as oInvestimentoRota };
