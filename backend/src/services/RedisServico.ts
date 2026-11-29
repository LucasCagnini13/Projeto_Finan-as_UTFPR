import "dotenv/config";
import { Redis } from "ioredis";

class RedisServico {
    static oInstancia: Redis | null = null;

    static obterInstancia(): Redis {
        if (!RedisServico.oInstancia) {
            const cRedisUrl = process.env.REDIS_URL || "redis://localhost:6379";

            RedisServico.oInstancia = new Redis(cRedisUrl, {
                connectTimeout: 2000,
                maxRetriesPerRequest: 1,
                enableOfflineQueue: false,
                lazyConnect: true,
                retryStrategy: () => null
            });

            RedisServico.oInstancia.on("error", () => {});
        }

        return RedisServico.oInstancia;
    }
}

export const oRedis = RedisServico.obterInstancia();
