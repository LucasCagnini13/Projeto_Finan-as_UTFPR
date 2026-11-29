import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { oPrisma } from "../src/services/PrismaServico.js";
import { ErroAplicacao } from "../src/services/ErroAplicacao.js";
import { oLeituraServico } from "../src/services/LeituraServico.js";
import { usuarioCpfValidar } from "../src/services/usuarioValidar.js";

const cBase = "http://localhost:3000";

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

function wavSilencio(): Buffer {
    const nTaxa = 8000;
    const oDados = Buffer.alloc(nTaxa * 2);
    const oCabecalho = Buffer.alloc(44);
    oCabecalho.write("RIFF", 0);
    oCabecalho.writeUInt32LE(36 + oDados.length, 4);
    oCabecalho.write("WAVE", 8);
    oCabecalho.write("fmt ", 12);
    oCabecalho.writeUInt32LE(16, 16);
    oCabecalho.writeUInt16LE(1, 20);
    oCabecalho.writeUInt16LE(1, 22);
    oCabecalho.writeUInt32LE(nTaxa, 24);
    oCabecalho.writeUInt32LE(nTaxa * 2, 28);
    oCabecalho.writeUInt16LE(2, 32);
    oCabecalho.writeUInt16LE(16, 34);
    oCabecalho.write("data", 36);
    oCabecalho.writeUInt32LE(oDados.length, 40);
    return Buffer.concat([oCabecalho, oDados]);
}

function falaGerar(cFrase: string): Buffer {
    const cPasta = mkdtempSync(join(tmpdir(), "fala-"));
    const cArquivo = join(cPasta, "fala.wav");
    const cComando = `
Add-Type -AssemblyName System.Speech
$sintetizador = New-Object System.Speech.Synthesis.SpeechSynthesizer
$sintetizador.SetOutputToWaveFile('${cArquivo.replace(/'/g, "''")}')
$sintetizador.Speak('${cFrase.replace(/'/g, "''")}')
$sintetizador.Dispose()
`;
    execFileSync("powershell.exe", ["-NoProfile", "-Command", cComando], { stdio: "pipe" });
    const oBuffer = readFileSync(cArquivo);
    rmSync(cPasta, { recursive: true, force: true });
    return oBuffer;
}

async function chamada(cCaminho: string, oOpcoes: { cMetodo: string; cToken?: string }) {
    const oCabecalhos: Record<string, string> = {};

    if (oOpcoes.cToken) {
        oCabecalhos.authorization = `Bearer ${oOpcoes.cToken}`;
    }

    const oResposta = await fetch(`${cBase}${cCaminho}`, { method: oOpcoes.cMetodo, headers: oCabecalhos });
    const oJson = await oResposta.json() as Record<string, unknown>;
    return { nStatus: oResposta.status, oJson };
}

async function audioEnviar(cToken: string, oBytes: Buffer, nDuracao: number) {
    const oDados = new FormData();
    oDados.append("cArquivo", new Blob([new Uint8Array(oBytes)], { type: "audio/wav" }), "fala.wav");
    oDados.append("nDuracao", String(nDuracao));
    const oResposta = await fetch(`${cBase}/leituras/audio`, {
        method: "POST",
        headers: { authorization: `Bearer ${cToken}` },
        body: oDados
    });
    const oJson = await oResposta.json() as Record<string, unknown>;
    return { nStatus: oResposta.status, oJson };
}

async function listasContar(cToken: string) {
    const oTransacoes = await chamada("/transacoes", { cMetodo: "GET", cToken });
    const oPagamentos = await chamada("/pagamentos", { cMetodo: "GET", cToken });
    return {
        nTransacoes: (oTransacoes.oJson.mDados as unknown[]).length,
        nPagamentos: (oPagamentos.oJson.mDados as unknown[]).length
    };
}

const nMarca = Date.now() % 100000000;
const cEmail = `audio.${nMarca}@teste.local`;
const oConta = await fetch(`${cBase}/usuarios`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
        cNome: "Conta Audio",
        cEmail,
        cCpf: cpfMontar(800000000 + (nMarca % 100000000)),
        cSenha: "123456"
    })
});
const oContaJson = await oConta.json() as Record<string, unknown>;
conferir(oConta.status === 201, "a conta deveria ser criada");
const cToken = String(oContaJson.cToken || "");

const oSemSessao = await fetch(`${cBase}/leituras/audio`, { method: "POST" });
conferir(oSemSessao.status === 401, "o áudio sem token deveria recusar");

const oLongo = await audioEnviar(cToken, wavSilencio(), 31);
conferir(oLongo.nStatus === 400, "um áudio acima de 30 segundos deveria ser recusado");

const oAntes = await listasContar(cToken);
const oSilencio = await audioEnviar(cToken, wavSilencio(), 1);
const oSilencioDado = oSilencio.oJson.oDado as { cAcao?: string };
conferir(
    oSilencio.nStatus === 200 && oSilencioDado.cAcao === "nenhuma",
    `um áudio sem pedido deveria responder que não houve leitura (${oSilencio.nStatus} ${String(oSilencio.oJson.cMensagem || "")})`
);

const oSaida = await audioEnviar(cToken, falaGerar("paguei 40 reais no mercado hoje"), 4);
const oSaidaDado = oSaida.oJson.oDado as { cAcao: string; nValor: number };
conferir(
    oSaida.nStatus === 200 && oSaidaDado.cAcao === "saida" && oSaidaDado.nValor === 40,
    `pagar 40 reais deveria abrir uma saída (${oSaida.nStatus} ${JSON.stringify(oSaida.oJson.oDado || oSaida.oJson.cMensagem)})`
);

const oEntrada = await audioEnviar(cToken, falaGerar("recebi 1500 de salário"), 4);
const oEntradaDado = oEntrada.oJson.oDado as { cAcao: string; nValor: number };
conferir(
    oEntrada.nStatus === 200 && oEntradaDado.cAcao === "entrada" && oEntradaDado.nValor === 1500,
    `receber 1500 deveria abrir uma entrada (${JSON.stringify(oEntrada.oJson.oDado || oEntrada.oJson.cMensagem)})`
);

const oContaPagar = await audioEnviar(cToken, falaGerar("tenho um boleto de 200 reais no dia 10"), 5);
const oContaDado = oContaPagar.oJson.oDado as { cAcao: string; nValor: number; cVencimento: string };
conferir(
    oContaPagar.nStatus === 200 && oContaDado.cAcao === "pagamento" && oContaDado.nValor === 200 && /-10$/.test(oContaDado.cVencimento || ""),
    `o boleto de 200 deveria abrir uma conta (${JSON.stringify(oContaPagar.oJson.oDado || oContaPagar.oJson.cMensagem)})`
);

const oDepois = await listasContar(cToken);
conferir(
    oDepois.nTransacoes === oAntes.nTransacoes && oDepois.nPagamentos === oAntes.nPagamentos,
    "ouvir o áudio não deveria gravar lançamento nem conta"
);

const cChave = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = "";

try {
    await oLeituraServico.leituraAudio(1, {
        oBuffer: wavSilencio(),
        cTipo: "audio/wav",
        nTamanho: wavSilencio().length
    }, 1);
    throw new Error("sem chave a leitura deveria falhar");
} catch (oErro) {
    conferir(oErro instanceof ErroAplicacao && oErro.nStatus === 503, "sem chave a leitura de áudio deveria responder 503");
} finally {
    process.env.GEMINI_API_KEY = cChave || "";
}

await oPrisma.pagamento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.transacao.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.investimento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
await oPrisma.$disconnect();

console.log("áudio conferido");
