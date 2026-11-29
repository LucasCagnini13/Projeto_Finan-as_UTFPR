import { Router } from "express";
import { saldoObter } from "../controllers/saldoController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.get("/saldo", sessaoExigir, saldoObter);

export { oRota as oSaldoRota };
