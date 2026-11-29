import { Router } from "express";
import { saudeVerificar } from "../controllers/saudeController.js";

const oRota = Router();

oRota.get("/saude", saudeVerificar);

export { oRota as oSaudeRota };
