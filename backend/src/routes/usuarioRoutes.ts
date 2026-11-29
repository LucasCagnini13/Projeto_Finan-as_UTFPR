import { Router } from "express";
import {
    usuarioAtualizar,
    usuarioAtualObter,
    usuarioAutenticar,
    usuarioCriar,
    usuarioRecuperarSolicitar,
    usuarioSair,
    usuarioSenhaRedefinir
} from "../controllers/usuarioController.js";
import { sessaoExigir } from "../middlewares/sessaoMiddleware.js";

const oRota = Router();

oRota.post("/usuarios", usuarioCriar);
oRota.post("/usuarios/autenticar", usuarioAutenticar);
oRota.post("/usuarios/senha/recuperar", usuarioRecuperarSolicitar);
oRota.post("/usuarios/senha/redefinir", usuarioSenhaRedefinir);
oRota.get("/usuarios/atual", sessaoExigir, usuarioAtualObter);
oRota.put("/usuarios/atual", sessaoExigir, usuarioAtualizar);
oRota.post("/usuarios/sair", sessaoExigir, usuarioSair);

export { oRota as oUsuarioRota };
