import "dotenv/config";
import { PrismaClient } from "@prisma/client";

class PrismaServico {
    static oInstancia: PrismaClient | null = null;

    static obterInstancia(): PrismaClient {
        if (!PrismaServico.oInstancia) {
            PrismaServico.oInstancia = new PrismaClient();
        }

        return PrismaServico.oInstancia;
    }
}

export const oPrisma = PrismaServico.obterInstancia();
