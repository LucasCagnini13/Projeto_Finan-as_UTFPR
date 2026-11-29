import { Router } from "express";
import { rendaCriar, rendaListar } from "../controllers/rendaController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.get("/rendas", sessaoExigir, rendaListar);
oRota.post("/rendas", sessaoExigir, rendaCriar);

export { oRota as oRendaRota };
