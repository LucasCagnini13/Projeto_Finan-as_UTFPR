import { oPrisma } from "../src/services/PrismaServico.js";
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

type OAtivo = {
    nId: number;
    cAtivo: string;
    cInstituicao: string;
    nQuantidade: number;
};

type OLista = {
    lBancoCentral: boolean;
    lB3: boolean;
    mInvestimentos: OAtivo[];
};

const nMarca = Date.now() % 100000000;
const cEmail = `carteira.${nMarca}@teste.local`;
const oConta = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: {
        cNome: "Conta Carteira",
        cEmail,
        cCpf: cpfMontar(700000000 + (nMarca % 200000000)),
        cSenha: "123456"
    }
});
conferir(oConta.nStatus === 201, "a conta deveria ser criada");
const cToken = String(oConta.oJson.cToken || "");

const oSemToken = await chamada("/investimentos", { cMetodo: "GET" });
conferir(oSemToken.nStatus === 401, "sem token a carteira deveria responder 401");

const oVazia = await chamada("/investimentos", { cMetodo: "GET", cToken });
const oListaVazia = oVazia.oJson.oDado as OLista;
conferir(
    oVazia.nStatus === 200 && oListaVazia.mInvestimentos.length === 0 && !oListaVazia.lBancoCentral && !oListaVazia.lB3,
    "sem autorização a lista deveria vir vazia"
);

const oAmbas = await chamada("/investimentos/autorizacao", {
    cMetodo: "PUT",
    cToken,
    oCorpo: { lBancoCentral: true, lB3: true }
});
conferir(oAmbas.nStatus === 200, "autorizar as duas instituições deveria gravar");

const oCompleta = await chamada("/investimentos", { cMetodo: "GET", cToken });
const mCompleta = (oCompleta.oJson.oDado as OLista).mInvestimentos;
const oTesouro = mCompleta.find((oAtivo) => oAtivo.cAtivo === "Tesouro Selic 2029");
const oPetr = mCompleta.find((oAtivo) => oAtivo.cAtivo === "PETR4");
conferir(Boolean(oTesouro) && oTesouro?.nQuantidade === 1.5, "o Tesouro deveria aparecer com quantidade 1,5");
conferir(Boolean(oPetr), "a PETR4 deveria aparecer quando a B3 está autorizada");

const oSoB3 = await chamada("/investimentos/autorizacao", {
    cMetodo: "PUT",
    cToken,
    oCorpo: { lBancoCentral: false, lB3: true }
});
conferir(oSoB3.nStatus === 200, "deixar só a B3 deveria gravar");

const oListaB3 = await chamada("/investimentos", { cMetodo: "GET", cToken });
const mB3 = (oListaB3.oJson.oDado as OLista).mInvestimentos;
conferir(mB3.length > 0 && mB3.every((oAtivo) => oAtivo.cInstituicao === "B3"), "com a B3, só ativos da B3");

const oDetalheB3 = await chamada(`/investimentos/${oPetr!.nId}`, { cMetodo: "GET", cToken });
conferir(oDetalheB3.nStatus === 200 && (oDetalheB3.oJson.oDado as OAtivo).cAtivo === "PETR4", "o detalhe da B3 deveria abrir");

const oDetalheBc = await chamada(`/investimentos/${oTesouro!.nId}`, { cMetodo: "GET", cToken });
conferir(oDetalheBc.nStatus === 404, "ativo do Banco Central sem autorização deveria responder 404");

const oLoginProfessor = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail: "professor@email.com", cSenha: "123456" }
});
conferir(oLoginProfessor.nStatus === 200, "a conta do professor deveria entrar");
const oAlheio = await chamada(`/investimentos/${oPetr!.nId}`, {
    cMetodo: "GET",
    cToken: String(oLoginProfessor.oJson.cToken || "")
});
conferir(oAlheio.nStatus === 404, "outra conta não abre o ativo");

await oPrisma.investimento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.autorizacao.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
await oPrisma.$disconnect();

console.log("investimentos conferidos");
