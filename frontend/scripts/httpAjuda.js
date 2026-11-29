const fs = require("fs");
const path = require("path");

const cBase = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

function envLer(cChave) {
    const cTexto = fs.readFileSync(path.join(__dirname, "..", "..", "backend", ".env"), "utf8");
    const cLinha = cTexto.split(/\r?\n/).find((cItem) => cItem.startsWith(`${cChave}=`));

    if (!cLinha) {
        return "";
    }

    return cLinha.slice(cChave.length + 1).trim().replace(/^["']|["']$/g, "");
}

function cpfMontar(nBase) {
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

    if (/^(\d)\1+$/.test(cCpf)) {
        return cpfMontar(nBase + 1);
    }

    return cCpf;
}

function conferir(lCondicao, cMensagem) {
    if (!lCondicao) {
        throw new Error(cMensagem);
    }
}

async function chamada(cCaminho, oOpcoes = {}) {
    const oCabecalhos = { "content-type": "application/json" };

    if (oOpcoes.cToken) {
        oCabecalhos.authorization = `Bearer ${oOpcoes.cToken}`;
    }

    const oResposta = await fetch(`${cBase}${cCaminho}`, {
        method: oOpcoes.cMetodo || "GET",
        headers: oCabecalhos,
        body: oOpcoes.oCorpo === undefined ? undefined : JSON.stringify(oOpcoes.oCorpo)
    });
    const oJson = await oResposta.json();
    return { nStatus: oResposta.status, oJson };
}

async function contaApagar(cEmail) {
    process.env.DATABASE_URL = envLer("DATABASE_URL");
    const { PrismaClient } = require(path.join(__dirname, "..", "..", "backend", "node_modules", "@prisma", "client"));
    const oPrisma = new PrismaClient();

    await oPrisma.renda.deleteMany({ where: { usuario: { email: cEmail } } });
    await oPrisma.transacao.deleteMany({ where: { usuario: { email: cEmail } } });
    await oPrisma.pagamento.deleteMany({ where: { usuario: { email: cEmail } } });
    await oPrisma.categoria.deleteMany({ where: { usuario: { email: cEmail } } });
    await oPrisma.autorizacao.deleteMany({ where: { usuario: { email: cEmail } } });
    await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
    await oPrisma.$disconnect();
}

module.exports = {
    chamada,
    conferir,
    contaApagar,
    cpfMontar
};
