import type { OSaude } from "../services/SaudeServico.js";

export type OSaudeResposta = {
    lSucesso: boolean;
    cMensagem: string;
    oDado: {
        lBanco: boolean;
        lRedis: boolean;
    };
};

function saudeMensagemMontar(lBanco: boolean, lRedis: boolean): string {
    if (lBanco && lRedis) {
        return "Banco e Redis alcançáveis.";
    }

    if (!lBanco && !lRedis) {
        return "Banco e Redis não responderam.";
    }

    if (!lBanco) {
        return "O banco não respondeu.";
    }

    return "O Redis não respondeu.";
}

export function saudeFormatar(oSaude: OSaude): OSaudeResposta {
    const lBanco = Boolean(oSaude.lBanco);
    const lRedis = Boolean(oSaude.lRedis);

    return {
        lSucesso: lBanco && lRedis,
        cMensagem: saudeMensagemMontar(lBanco, lRedis),
        oDado: {
            lBanco,
            lRedis
        }
    };
}
