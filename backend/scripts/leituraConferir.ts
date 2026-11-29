import QRCode from "qrcode";
import { oPrisma } from "../src/services/PrismaServico.js";
import { ErroAplicacao } from "../src/services/ErroAplicacao.js";
import { oLeituraServico } from "../src/services/LeituraServico.js";
import { usuarioCpfValidar } from "../src/services/usuarioValidar.js";

const cBase = "http://localhost:3000";
const cPix = "00020126370014br.gov.bcb.pix0115teste@email.com520400005303986540510.505802BR5915Padaria Central6009SAO PAULO6304ABCD";
const cPngVazio = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function cpfMontar(nBase: number): string {
    const cNove = String(nBase).padStart(9, "0").slice(-9);
    const mNumeros = cNove.split("").map(Number);
    let nSoma = 0;

    for (let nIndice = 0; nIndice < 9; nIndice += 1) {
        nSoma += mNumeros[nIndice] * (10 - nIndice);
    }

    let nResto = (nSoma * 10) % 11;
    const nDigito1 = nResto === 10 ? 0 : nResto;
    nSoma = 0;
    const mComDigito = [...mNumeros, nDigito1];

    for (let nIndice = 0; nIndice < 10; nIndice += 1) {
        nSoma += mComDigito[nIndice] * (11 - nIndice);
    }

    nResto = (nSoma * 10) % 11;
    const nDigito2 = nResto === 10 ? 0 : nResto;
    const cCpf = `${cNove}${nDigito1}${nDigito2}`;

    if (/^(\d)\1+$/.test(cCpf) || !usuarioCpfValidar(cCpf)) {
        return cpfMontar(nBase + 1);
    }

    return cCpf;
}

function conferir(lCondicao: boolean, cMensagem: string) {
    if (!lCondicao) {
        throw new Error(cMensagem);
    }
}

async function chamada(cCaminho: string, oOpcoes: { cMetodo: string; oCorpo?: unknown; cToken?: string }) {
    const oCabecalhos: Record<string, string> = { "content-type": "application/json" };

    if (oOpcoes.cToken) {
        oCabecalhos.authorization = `Bearer ${oOpcoes.cToken}`;
    }

    const oResposta = await fetch(`${cBase}${cCaminho}`, {
        method: oOpcoes.cMetodo,
        headers: oCabecalhos,
        body: oOpcoes.oCorpo === undefined ? undefined : JSON.stringify(oOpcoes.oCorpo)
    });
    const oJson = await oResposta.json() as Record<string, unknown>;
    return { nStatus: oResposta.status, oJson };
}

async function imagemEnviar(cToken: string, oBytes: Buffer, cTipo: string, cNome: string) {
    const oDados = new FormData();
    oDados.append("cArquivo", new Blob([new Uint8Array(oBytes)], { type: cTipo }), cNome);
    const oResposta = await fetch(`${cBase}/leituras/imagem`, {
        method: "POST",
        headers: { authorization: `Bearer ${cToken}` },
        body: oDados
    });
    const oJson = await oResposta.json() as Record<string, unknown>;
    return { nStatus: oResposta.status, oJson };
}

const nMarca = Date.now() % 100000000;
const cEmail = `leitura.${nMarca}@teste.local`;
const oConta = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: {
        cNome: "Conta Leitura",
        cEmail,
        cCpf: cpfMontar(700000000 + (nMarca % 200000000)),
        cSenha: "123456"
    }
});
conferir(oConta.nStatus === 201, "a conta deveria ser criada");
const cToken = String(oConta.oJson.cToken || "");

const oSemSessao = await fetch(`${cBase}/leituras/imagem`, { method: "POST" });
conferir(oSemSessao.status === 401, "a leitura sem token deveria recusar");

const oTipo = await imagemEnviar(cToken, Buffer.from("nao e imagem"), "text/plain", "nota.txt");
conferir(oTipo.nStatus === 400, "um arquivo que não é imagem deveria ser recusado");

const oGrande = Buffer.alloc(2 * 1024 * 1024 + 20);
oGrande[0] = 0xff;
oGrande[1] = 0xd8;
oGrande[2] = 0xff;
const oTamanho = await imagemEnviar(cToken, oGrande, "image/jpeg", "grande.jpg");
conferir(oTamanho.nStatus === 400, "uma imagem acima de 2 MB deveria ser recusada");

const oQr = await QRCode.toBuffer(cPix, { type: "png", width: 360, errorCorrectionLevel: "M", margin: 2 });
const oPix = await imagemEnviar(cToken, oQr, "image/png", "pix.png");
const oProposta = oPix.oJson.oDado as { cAcao: string; cDescricao: string; nValor: number; cPeriodicidade: string; nLembreteDias: number };
conferir(
    oPix.nStatus === 200 && oProposta.cAcao === "pagamento" && oProposta.cDescricao === "Padaria Central" && oProposta.nValor === 10.5,
    "o QR de PIX deveria propor a conta com nome e valor"
);
conferir(oProposta.cPeriodicidade === "Mensal" && oProposta.nLembreteDias === 1, "a proposta deveria sugerir periodicidade mensal e um dia de lembrete");

const oLista = await chamada("/pagamentos", { cMetodo: "GET", cToken });
conferir(Array.isArray(oLista.oJson.mDados) && (oLista.oJson.mDados as unknown[]).length === 0, "a leitura não deveria gravar a conta");

const oSemValor = await imagemEnviar(cToken, Buffer.from(cPngVazio, "base64"), "image/png", "vazio.png");
const oSemValorDado = oSemValor.oJson.oDado as { cAcao?: string };
conferir(
    oSemValor.nStatus === 200 && oSemValorDado.cAcao === "nenhuma",
    `uma imagem sem valor deveria responder que não houve leitura (${oSemValor.nStatus} ${String(oSemValor.oJson.cMensagem || "")})`
);

const oListaDepois = await chamada("/pagamentos", { cMetodo: "GET", cToken });
conferir((oListaDepois.oJson.mDados as unknown[]).length === 0, "a imagem sem valor não deveria criar conta");

const cChave = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = "";

try {
    await oLeituraServico.leituraImagem({
        oBuffer: Buffer.from(cPngVazio, "base64"),
        cTipo: "image/png",
        nTamanho: Buffer.from(cPngVazio, "base64").length
    });
    throw new Error("sem chave a leitura deveria falhar");
} catch (oErro) {
    conferir(oErro instanceof ErroAplicacao && oErro.nStatus === 503, "sem chave a leitura deveria responder 503");
} finally {
    process.env.GEMINI_API_KEY = cChave || "";
}

await oPrisma.pagamento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.investimento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
await oPrisma.$disconnect();

console.log("leitura conferida");
