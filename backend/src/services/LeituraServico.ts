import { createRequire } from "node:module";
import { decode as jpegDecodificar } from "jpeg-js";
import { PNG } from "pngjs";

const qrDecodificar = createRequire(import.meta.url)("jsqr") as (
    oDados: Uint8ClampedArray,
    nLargura: number,
    nAltura: number,
    oOpcoes?: { inversionAttempts?: "attemptBoth" }
) => { data: string } | null;
import { oCategoriaServico } from "./CategoriaServico.js";
import { dataHojeIso, dataIsoDeTexto } from "./dataIso.js";
import { ErroAplicacao } from "./ErroAplicacao.js";

const nImagemMaximo = 2 * 1024 * 1024;
const nDescricaoMaximo = 180;
const mPeriodicidades = ["Semanal", "Mensal", "Anual"];

export type OLeituraArquivo = {
    oBuffer: Buffer;
    cTipo: string;
    nTamanho: number;
};

export type OLeituraProposta = {
    cAcao: "pagamento" | "entrada" | "saida" | "nenhuma";
    cDescricao: string;
    nValor: number;
    cData: string;
    cVencimento: string;
    cLocal: string;
    nCategoriaId: number | null;
    cPeriodicidade: string;
    nLembreteDias: number;
    cMensagem: string;
};

type OImagemRgba = {
    oDados: Uint8ClampedArray;
    nLargura: number;
    nAltura: number;
};

function propostaVazia(cMensagem: string): OLeituraProposta {
    return {
        cAcao: "nenhuma",
        cDescricao: "",
        nValor: 0,
        cData: "",
        cVencimento: "",
        cLocal: "",
        nCategoriaId: null,
        cPeriodicidade: "Mensal",
        nLembreteDias: 1,
        cMensagem
    };
}

function propostaPagamento(cDescricao: string, nValor: number, cVencimento: string, cPeriodicidade: string, nLembreteDias: number): OLeituraProposta {
    return {
        cAcao: "pagamento",
        cDescricao,
        nValor,
        cData: "",
        cVencimento,
        cLocal: "",
        nCategoriaId: null,
        cPeriodicidade,
        nLembreteDias,
        cMensagem: "Confira os dados antes de salvar."
    };
}

function imagemTipoValidar(oArquivo: OLeituraArquivo): "image/jpeg" | "image/png" {
    if (!oArquivo.oBuffer.length || oArquivo.nTamanho > nImagemMaximo) {
        throw new ErroAplicacao(400, "A imagem deve ter no máximo 2 MB.", "cArquivo");
    }

    const lJpeg = oArquivo.oBuffer[0] === 0xff && oArquivo.oBuffer[1] === 0xd8 && oArquivo.oBuffer[2] === 0xff;
    const lPng = oArquivo.oBuffer[0] === 0x89 && oArquivo.oBuffer[1] === 0x50 && oArquivo.oBuffer[2] === 0x4e && oArquivo.oBuffer[3] === 0x47;
    const lTipoJpeg = oArquivo.cTipo === "image/jpeg" || oArquivo.cTipo === "image/jpg";
    const lTipoPng = oArquivo.cTipo === "image/png";

    if (lJpeg && lTipoJpeg) {
        return "image/jpeg";
    }

    if (lPng && lTipoPng) {
        return "image/png";
    }

    throw new ErroAplicacao(400, "Envie uma imagem JPEG ou PNG de até 2 MB.", "cArquivo");
}

function imagemDecodificar(oBuffer: Buffer, cTipo: "image/jpeg" | "image/png"): OImagemRgba {
    try {
        if (cTipo === "image/png") {
            const oPng = PNG.sync.read(oBuffer);
            return {
                oDados: new Uint8ClampedArray(oPng.data),
                nLargura: oPng.width,
                nAltura: oPng.height
            };
        }

        const oJpeg = jpegDecodificar(oBuffer, { useTArray: true, formatAsRGBA: true });
        return {
            oDados: new Uint8ClampedArray(oJpeg.data),
            nLargura: oJpeg.width,
            nAltura: oJpeg.height
        };
    } catch {
        throw new ErroAplicacao(400, "Envie uma imagem JPEG ou PNG de até 2 MB.", "cArquivo");
    }
}

function imagemReduzir(oImagem: OImagemRgba, nFator: number): OImagemRgba {
    const nLargura = Math.floor(oImagem.nLargura / nFator);
    const nAltura = Math.floor(oImagem.nAltura / nFator);
    const oDados = new Uint8ClampedArray(nLargura * nAltura * 4);

    for (let nY = 0; nY < nAltura; nY += 1) {
        for (let nX = 0; nX < nLargura; nX += 1) {
            const nOrigem = ((nY * nFator) * oImagem.nLargura + (nX * nFator)) * 4;
            const nDestino = (nY * nLargura + nX) * 4;
            oDados[nDestino] = oImagem.oDados[nOrigem];
            oDados[nDestino + 1] = oImagem.oDados[nOrigem + 1];
            oDados[nDestino + 2] = oImagem.oDados[nOrigem + 2];
            oDados[nDestino + 3] = oImagem.oDados[nOrigem + 3];
        }
    }

    return { oDados, nLargura, nAltura };
}

function qrLer(oImagem: OImagemRgba): string {
    const mTentativas = [oImagem];

    if (oImagem.nLargura > 1200) {
        mTentativas.push(imagemReduzir(oImagem, 2));
    }

    for (const oTentativa of mTentativas) {
        const oCodigo = qrDecodificar(oTentativa.oDados, oTentativa.nLargura, oTentativa.nAltura, { inversionAttempts: "attemptBoth" });

        if (oCodigo?.data) {
            return oCodigo.data;
        }
    }

    return "";
}

function emvMapa(cTexto: string): Map<string, string> {
    const oMapa = new Map<string, string>();
    let nIndice = 0;

    while (nIndice + 4 <= cTexto.length) {
        const cId = cTexto.slice(nIndice, nIndice + 2);
        const cTamanho = cTexto.slice(nIndice + 2, nIndice + 4);
        const nTamanho = Number(cTamanho);

        if (!/^\d{2}$/.test(cId) || !/^\d{2}$/.test(cTamanho)) {
            break;
        }

        const nFim = nIndice + 4 + nTamanho;

        if (nFim > cTexto.length) {
            break;
        }

        oMapa.set(cId, cTexto.slice(nIndice + 4, nFim));
        nIndice = nFim;
    }

    return oMapa;
}

function pixDeTexto(cTexto: string): OLeituraProposta | null {
    if (!cTexto.toLowerCase().includes("br.gov.bcb.pix")) {
        return null;
    }

    const oCampos = emvMapa(cTexto);
    const cNome = (oCampos.get("59") || "").trim().slice(0, nDescricaoMaximo);
    const nValor = Math.round(Number(oCampos.get("54") || "") * 100) / 100;

    if (!cNome || !Number.isFinite(nValor) || nValor <= 0 || nValor > 9999999999.99) {
        return null;
    }

    return propostaPagamento(cNome, nValor, "", "Mensal", 1);
}

function numeroLer(oValor: unknown): number {
    if (typeof oValor === "number") {
        return oValor;
    }

    if (typeof oValor !== "string" || !oValor.trim()) {
        return Number.NaN;
    }

    const cTexto = oValor.trim();

    if (cTexto.includes(",")) {
        return Number(cTexto.replace(/\./g, "").replace(",", "."));
    }

    return Number(cTexto);
}

function propostaDeModelo(oJson: unknown): OLeituraProposta {
    if (!oJson || typeof oJson !== "object") {
        throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
    }

    const oCorpo = oJson as Record<string, unknown>;
    const cAcao = typeof oCorpo.cAcao === "string" ? oCorpo.cAcao.trim().toLowerCase() : "";

    if (cAcao !== "pagamento" && cAcao !== "nenhuma") {
        throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
    }

    if (cAcao === "nenhuma") {
        return propostaVazia("Não foi possível ler o valor nessa imagem.");
    }

    const cDescricaoBruta = typeof oCorpo.cDescricao === "string" ? oCorpo.cDescricao.trim().slice(0, nDescricaoMaximo) : "";
    const nValor = Math.round(numeroLer(oCorpo.nValor) * 100) / 100;
    const cDataBruta = typeof oCorpo.cVencimento === "string" ? oCorpo.cVencimento : "";
    const cVencimento = dataIsoDeTexto(cDataBruta);
    const cPeriodicidadeBruta = typeof oCorpo.cPeriodicidade === "string" ? oCorpo.cPeriodicidade.trim() : "";
    const cPeriodicidade = mPeriodicidades.includes(cPeriodicidadeBruta) ? cPeriodicidadeBruta : "Mensal";
    const nLembreteBruto = numeroLer(oCorpo.nLembreteDias);
    const nLembreteDias = Number.isInteger(nLembreteBruto) && nLembreteBruto >= 0 && nLembreteBruto <= 60 ? nLembreteBruto : 1;

    if (!Number.isFinite(nValor) || nValor <= 0 || nValor > 9999999999.99) {
        return propostaVazia("Não foi possível ler o valor nessa imagem.");
    }

    return propostaPagamento(cDescricaoBruta || "Conta a pagar", nValor, cVencimento, cPeriodicidade, nLembreteDias);
}

function jsonExtrair(cTexto: string): unknown {
    const cLimpo = cTexto.trim().replace(/^```json\s*/i, "").replace(/```$/, "").trim();

    try {
        return JSON.parse(cLimpo);
    } catch {
        const nInicio = cLimpo.indexOf("{");
        const nFim = cLimpo.lastIndexOf("}");

        if (nInicio >= 0 && nFim > nInicio) {
            try {
                return JSON.parse(cLimpo.slice(nInicio, nFim + 1));
            } catch {
                throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
            }
        }

        throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
    }
}

const mTiposAudio = new Set([
    "audio/webm",
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/aac",
    "audio/ogg"
]);

function audioTipoValidar(oArquivo: OLeituraArquivo, nDuracao: number): string {
    if (!oArquivo.oBuffer.length) {
        throw new ErroAplicacao(400, "Informe o áudio.", "cArquivo");
    }

    if (!Number.isFinite(nDuracao) || nDuracao <= 0) {
        throw new ErroAplicacao(400, "Não foi possível medir o áudio.", "nDuracao");
    }

    if (nDuracao > 30) {
        throw new ErroAplicacao(400, "O áudio deve ter no máximo 30 segundos.", "nDuracao");
    }

    const cTipo = oArquivo.cTipo.split(";")[0].trim().toLowerCase();

    if (!mTiposAudio.has(cTipo)) {
        throw new ErroAplicacao(400, "Envie um áudio gravado no aplicativo.", "cArquivo");
    }

    return cTipo;
}

function categoriaIdPorNome(mCategorias: { nId: number; cNome: string }[], cNome: string): number | null {
    const cBusca = cNome.trim().toLowerCase();

    if (!cBusca) {
        return null;
    }

    const oCategoria = mCategorias.find((oItem) => oItem.cNome.trim().toLowerCase() === cBusca);
    return oCategoria ? oCategoria.nId : null;
}

function propostaDeAudio(oJson: unknown, mCategorias: { nId: number; cNome: string }[]): OLeituraProposta {
    if (!oJson || typeof oJson !== "object") {
        throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
    }

    const oCorpo = oJson as Record<string, unknown>;
    const cAcao = typeof oCorpo.cAcao === "string" ? oCorpo.cAcao.trim().toLowerCase() : "";

    if (cAcao !== "entrada" && cAcao !== "saida" && cAcao !== "pagamento" && cAcao !== "nenhuma") {
        throw new ErroAplicacao(400, "A leitura não veio em um formato utilizável.");
    }

    if (cAcao === "nenhuma") {
        return propostaVazia("Não foi possível entender o áudio.");
    }

    const cDescricaoBruta = typeof oCorpo.cDescricao === "string" ? oCorpo.cDescricao.trim().slice(0, nDescricaoMaximo) : "";
    const nValor = Math.round(numeroLer(oCorpo.nValor) * 100) / 100;
    const cLocal = typeof oCorpo.cLocal === "string" ? oCorpo.cLocal.trim().slice(0, nDescricaoMaximo) : "";
    const cCategoria = typeof oCorpo.cCategoria === "string" ? oCorpo.cCategoria : "";
    const nCategoriaId = categoriaIdPorNome(mCategorias, cCategoria);

    if (!Number.isFinite(nValor) || nValor <= 0 || nValor > 9999999999.99) {
        return propostaVazia("Não foi possível entender o áudio.");
    }

    if (cAcao === "pagamento") {
        const cVencimento = dataIsoDeTexto(typeof oCorpo.cVencimento === "string" ? oCorpo.cVencimento : "");
        const cPeriodicidadeBruta = typeof oCorpo.cPeriodicidade === "string" ? oCorpo.cPeriodicidade.trim() : "";
        const cPeriodicidade = mPeriodicidades.includes(cPeriodicidadeBruta) ? cPeriodicidadeBruta : "Mensal";
        const nLembreteBruto = numeroLer(oCorpo.nLembreteDias);
        const nLembreteDias = Number.isInteger(nLembreteBruto) && nLembreteBruto >= 0 && nLembreteBruto <= 60 ? nLembreteBruto : 1;
        const oProposta = propostaPagamento(cDescricaoBruta || "Conta a pagar", nValor, cVencimento, cPeriodicidade, nLembreteDias);
        oProposta.cLocal = cLocal;
        return oProposta;
    }

    const cData = dataIsoDeTexto(typeof oCorpo.cData === "string" ? oCorpo.cData : "") || dataHojeIso();

    return {
        cAcao,
        cDescricao: cDescricaoBruta || "Lançamento falado",
        nValor,
        cData,
        cVencimento: "",
        cLocal,
        nCategoriaId,
        cPeriodicidade: "Mensal",
        nLembreteDias: 1,
        cMensagem: "Confira os dados antes de salvar."
    };
}

class LeituraServico {
    static oInstancia: LeituraServico | null = null;

    static obterInstancia(): LeituraServico {
        if (!LeituraServico.oInstancia) {
            LeituraServico.oInstancia = new LeituraServico();
        }

        return LeituraServico.oInstancia;
    }

    async leituraImagem(oArquivo: OLeituraArquivo): Promise<OLeituraProposta> {
        const cTipo = imagemTipoValidar(oArquivo);
        const oImagem = imagemDecodificar(oArquivo.oBuffer, cTipo);
        const oPix = pixDeTexto(qrLer(oImagem));

        if (oPix) {
            return oPix;
        }

        return this.modeloConsultar(oArquivo.oBuffer, cTipo);
    }

    async leituraAudio(nUsuarioId: number, oArquivo: OLeituraArquivo, nDuracao: number): Promise<OLeituraProposta> {
        const cTipo = audioTipoValidar(oArquivo, nDuracao);
        const mCategorias = await oCategoriaServico.categoriaListar(nUsuarioId);
        const cNomes = mCategorias.map((oCategoria) => oCategoria.cNome).join(", ") || "nenhuma";
        const cInstrucao = [
            "Você ouve um pedido curto em português para lançar finanças.",
            "Responda somente JSON, sem texto fora dele.",
            "cAcao é entrada quando a pessoa recebeu dinheiro.",
            "cAcao é saida quando a pessoa pagou ou gastou.",
            "cAcao é pagamento quando a pessoa tem uma conta a pagar no futuro.",
            "cAcao é nenhuma quando não houver uma única ação com valor.",
            "Não faça duas ações e não converse.",
            "cDescricao é o assunto, curto.",
            "nValor é um número com ponto decimal. Use 0 se não houver valor.",
            `Hoje é ${dataHojeIso()}. cData é AAAA-MM-DD do fato. Se disser hoje, use essa data.`,
            "cVencimento é AAAA-MM-DD só quando cAcao for pagamento. Nos outros casos, deixe vazio.",
            "cLocal é o lugar dito, ou vazio.",
            `cCategoria é um destes nomes, ou vazio: ${cNomes}.`,
            "cPeriodicidade é Mensal quando não disser. nLembreteDias é 1 quando não disser.",
            "Não invente valor."
        ].join(" ");
        const cTexto = await this.modeloTexto(
            cInstrucao,
            oArquivo.oBuffer,
            cTipo,
            "Não foi possível ouvir o áudio. Tente de novo.",
            {
                type: "OBJECT",
                properties: {
                    cAcao: { type: "STRING" },
                    cDescricao: { type: "STRING" },
                    nValor: { type: "NUMBER" },
                    cData: { type: "STRING" },
                    cVencimento: { type: "STRING" },
                    cLocal: { type: "STRING" },
                    cCategoria: { type: "STRING" },
                    cPeriodicidade: { type: "STRING" },
                    nLembreteDias: { type: "NUMBER" }
                },
                required: ["cAcao", "nValor"]
            }
        );

        if (!cTexto.trim()) {
            return propostaVazia("Não foi possível entender o áudio.");
        }

        return propostaDeAudio(jsonExtrair(cTexto), mCategorias);
    }

    private async modeloConsultar(oBuffer: Buffer, cTipo: "image/jpeg" | "image/png"): Promise<OLeituraProposta> {
        const cInstrucao = [
            "Você lê um boleto ou um comprovante PIX brasileiro.",
            "Responda somente JSON, sem texto fora dele.",
            "cAcao é pagamento quando houver valor maior que zero. Caso contrário, nenhuma.",
            "cDescricao é o nome de quem recebe ou o título da conta.",
            "nValor é um número maior que zero, com ponto decimal. Use 0 se não houver valor.",
            "cVencimento é AAAA-MM-DD, ou vazio se a imagem não mostrar a data.",
            "cPeriodicidade é Semanal, Mensal ou Anual. Use Mensal quando a folha não disser.",
            "nLembreteDias é 1 quando a folha não disser os dias.",
            "Não invente valor, nome ou data. Não use entrada nem saida."
        ].join(" ");
        const cTexto = await this.modeloTexto(cInstrucao, oBuffer, cTipo, "Não foi possível ler a imagem. Tente de novo.");

        if (!cTexto.trim()) {
            return propostaVazia("Não foi possível ler o valor nessa imagem.");
        }

        return propostaDeModelo(jsonExtrair(cTexto));
    }

    private async modeloTexto(cInstrucao: string, oBuffer: Buffer, cTipo: string, cFalha: string, oSchema?: object): Promise<string> {
        const cChave = process.env.GEMINI_API_KEY || "";
        const cModelo = process.env.GEMINI_MODELO || "gemini-3.5-flash-lite";

        if (!cChave.trim()) {
            throw new ErroAplicacao(503, "A leitura não está configurada.");
        }

        let oResposta: Response;

        try {
            oResposta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cModelo)}:generateContent`, {
                method: "POST",
                headers: {
                    "content-type": "application/json",
                    "x-goog-api-key": cChave
                },
                body: JSON.stringify({
                    contents: [{
                        role: "user",
                        parts: [
                            { text: cInstrucao },
                            { inlineData: { mimeType: cTipo, data: oBuffer.toString("base64") } }
                        ]
                    }],
                    generationConfig: {
                        temperature: 0,
                        responseMimeType: "application/json",
                        ...(oSchema ? { responseSchema: oSchema } : {})
                    }
                }),
                signal: AbortSignal.timeout(30000)
            });
        } catch {
            throw new ErroAplicacao(502, cFalha);
        }

        if (oResposta.status === 429) {
            throw new ErroAplicacao(503, "A cota de leitura acabou. Tente de novo em instantes.");
        }

        if (!oResposta.ok) {
            console.error(`leitura recusada: ${oResposta.status}`);
            throw new ErroAplicacao(502, cFalha);
        }

        const oCorpo = await oResposta.json() as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        return oCorpo.candidates?.[0]?.content?.parts?.map((oParte) => oParte.text || "").join("") || "";
    }
}

export const oLeituraServico = LeituraServico.obterInstancia();
