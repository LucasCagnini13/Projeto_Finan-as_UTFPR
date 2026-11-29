import { randomBytes, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { ErroAplicacao } from "./ErroAplicacao.js";
import { oRedis } from "./RedisServico.js";

const nSenhaTokenSegundos = 60 * 15;

export type OSessao = {
    nId: number;
    cJti: string;
    nExpiraEm: number;
};

function sessaoSegredoObter(): string {
    const cSegredo = process.env.JWT_SECRET;

    if (!cSegredo) {
        throw new ErroAplicacao(500, "Configuração de sessão ausente.");
    }

    return cSegredo;
}

function sessaoExpiraObter(): jwt.SignOptions["expiresIn"] {
    return (process.env.JWT_EXPIRA || "8h") as jwt.SignOptions["expiresIn"];
}

async function redisGarantir() {
    if (oRedis.status === "wait" || oRedis.status === "end" || oRedis.status === "close") {
        await oRedis.connect();
    }

    return oRedis;
}

class SessaoServico {
    static oInstancia: SessaoServico | null = null;

    static obterInstancia(): SessaoServico {
        if (!SessaoServico.oInstancia) {
            SessaoServico.oInstancia = new SessaoServico();
        }

        return SessaoServico.oInstancia;
    }

    async sessaoEmitir(nUsuarioId: number): Promise<string> {
        return jwt.sign({ nId: nUsuarioId }, sessaoSegredoObter(), {
            expiresIn: sessaoExpiraObter(),
            jwtid: randomUUID()
        });
    }

    async sessaoValidar(cToken: string): Promise<OSessao> {
        let oPayload: jwt.JwtPayload;

        try {
            const oVerificado = jwt.verify(cToken, sessaoSegredoObter());

            if (typeof oVerificado === "string") {
                throw new ErroAplicacao(401, "Sessão inválida.");
            }

            oPayload = oVerificado;
        } catch (oErro) {
            if (oErro instanceof ErroAplicacao) {
                throw oErro;
            }

            throw new ErroAplicacao(401, "Sessão inválida.");
        }

        if (typeof oPayload.nId !== "number" || !oPayload.jti || typeof oPayload.exp !== "number") {
            throw new ErroAplicacao(401, "Sessão inválida.");
        }

        const oCliente = await redisGarantir();
        const cBloqueio = await oCliente.get(`sessao:bloqueio:${oPayload.jti}`);

        if (cBloqueio) {
            throw new ErroAplicacao(401, "Sessão encerrada.");
        }

        return {
            nId: oPayload.nId,
            cJti: oPayload.jti,
            nExpiraEm: oPayload.exp
        };
    }

    async sessaoEncerrar(oSessao: OSessao): Promise<void> {
        const nAgora = Math.floor(Date.now() / 1000);
        const nSegundos = oSessao.nExpiraEm - nAgora;

        if (nSegundos <= 0) {
            return;
        }

        const oCliente = await redisGarantir();
        await oCliente.set(`sessao:bloqueio:${oSessao.cJti}`, "1", "EX", nSegundos);
    }

    async senhaTokenCriar(nUsuarioId: number): Promise<string> {
        const cToken = randomBytes(32).toString("hex");
        const oCliente = await redisGarantir();
        await oCliente.set(`senha:token:${cToken}`, String(nUsuarioId), "EX", nSenhaTokenSegundos);
        return cToken;
    }

    async senhaTokenConsultar(cToken: string): Promise<number> {
        const oCliente = await redisGarantir();
        const cValor = await oCliente.get(`senha:token:${cToken}`);

        if (!cValor) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        const nUsuarioId = Number(cValor);

        if (!Number.isInteger(nUsuarioId)) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        return nUsuarioId;
    }

    async senhaTokenConsumir(cToken: string): Promise<number> {
        const oCliente = await redisGarantir();
        const cValor = await oCliente.getdel(`senha:token:${cToken}`);

        if (!cValor) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        const nUsuarioId = Number(cValor);

        if (!Number.isInteger(nUsuarioId)) {
            throw new ErroAplicacao(400, "O link de redefinição não é válido.");
        }

        return nUsuarioId;
    }

    async senhaTokenPrazoObter(cToken: string): Promise<number> {
        const oCliente = await redisGarantir();
        return oCliente.ttl(`senha:token:${cToken}`);
    }
}

export const oSessaoServico = SessaoServico.obterInstancia();
