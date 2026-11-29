import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { ErroAplicacao } from "./ErroAplicacao.js";

const nTamanhoMaximo = 2 * 1024 * 1024;
const cPasta = path.resolve(process.cwd(), "uploads");

export type OComprovanteArquivo = {
    buffer: Buffer;
    mimetype: string;
    size: number;
};

export type OComprovanteLido = {
    cCaminho: string;
    cTipo: string;
};

function comprovanteExtensao(cTipo: string): string {
    if (cTipo === "image/png") {
        return "png";
    }

    if (cTipo === "image/jpeg" || cTipo === "image/jpg") {
        return "jpg";
    }

    return "";
}

export function comprovanteChaveValidar(cChave: string): boolean {
    return /^\d+\/\d+\.(jpg|png)$/.test(cChave);
}

class ComprovanteServico {
    static oInstancia: ComprovanteServico | null = null;

    static obterInstancia(): ComprovanteServico {
        if (!ComprovanteServico.oInstancia) {
            ComprovanteServico.oInstancia = new ComprovanteServico();
        }

        return ComprovanteServico.oInstancia;
    }

    async comprovanteGravar(nUsuarioId: number, nId: number, oArquivo: OComprovanteArquivo): Promise<string> {
        const cExtensao = comprovanteExtensao(oArquivo.mimetype);

        if (!cExtensao) {
            throw new ErroAplicacao(400, "Envie uma imagem JPEG ou PNG.", "cArquivo");
        }

        if (!oArquivo.buffer?.length) {
            throw new ErroAplicacao(400, "Informe o comprovante.", "cArquivo");
        }

        if (oArquivo.size > nTamanhoMaximo || oArquivo.buffer.length > nTamanhoMaximo) {
            throw new ErroAplicacao(400, "A imagem deve ter no máximo 2 MB.", "cArquivo");
        }

        const cRelativo = `${nUsuarioId}/${nId}.${cExtensao}`;
        const cDiretorio = path.join(cPasta, String(nUsuarioId));
        await mkdir(cDiretorio, { recursive: true });
        await unlink(path.join(cDiretorio, `${nId}.jpg`)).catch(() => undefined);
        await unlink(path.join(cDiretorio, `${nId}.png`)).catch(() => undefined);
        await writeFile(path.join(cDiretorio, `${nId}.${cExtensao}`), oArquivo.buffer);
        return cRelativo;
    }

    async comprovanteLer(cChave: string): Promise<OComprovanteLido | null> {
        if (!comprovanteChaveValidar(cChave)) {
            return null;
        }

        const cCaminho = path.resolve(cPasta, cChave);

        if (!cCaminho.startsWith(cPasta + path.sep)) {
            return null;
        }

        try {
            await access(cCaminho);
        } catch {
            return null;
        }

        return {
            cCaminho,
            cTipo: cChave.endsWith(".png") ? "image/png" : "image/jpeg"
        };
    }
}

export const oComprovanteServico = ComprovanteServico.obterInstancia();
