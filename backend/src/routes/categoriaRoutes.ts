import { Router } from "express";
import { categoriaCriar, categoriaListar } from "../controllers/categoriaController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.get("/categorias", sessaoExigir, categoriaListar);
oRota.post("/categorias", sessaoExigir, categoriaCriar);

export { oRota as oCategoriaRota };
