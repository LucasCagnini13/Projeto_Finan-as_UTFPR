import { oPrisma } from "./PrismaServico.js";
import { oRedis } from "./RedisServico.js";

export type OSaude = {
    lBanco: boolean;
    lRedis: boolean;
};

class SaudeServico {
    static oInstancia: SaudeServico | null = null;

    static obterInstancia(): SaudeServico {
        if (!SaudeServico.oInstancia) {
            SaudeServico.oInstancia = new SaudeServico();
        }

        return SaudeServico.oInstancia;
    }

    async saudeVerificar(): Promise<OSaude> {
        const lBanco = await this.saudeBancoVerificar();
        const lRedis = await this.saudeRedisVerificar();

        return { lBanco, lRedis };
    }

    async saudeBancoVerificar(): Promise<boolean> {
        try {
            await oPrisma.$queryRaw`SELECT 1`;
            return true;
        } catch {
            return false;
        }
    }

    async saudeRedisVerificar(): Promise<boolean> {
        try {
            if (oRedis.status === "end" || oRedis.status === "close") {
                await oRedis.connect();
            }

            const cResposta = await oRedis.ping();
            return cResposta === "PONG";
        } catch {
            return false;
        }
    }
}

export const oSaudeServico = SaudeServico.obterInstancia();
