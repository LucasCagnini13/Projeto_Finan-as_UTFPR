import { oPrisma } from "../src/services/PrismaServico.js";
import { usuarioCpfValidar } from "../src/services/usuarioValidar.js";

const cBase = "http://localhost:3000";
const cEmailProfessor = "professor@email.com";
const cSenhaProfessor = "123456";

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

const oProfessor = await oPrisma.usuario.findUnique({ where: { email: cEmailProfessor } });
conferir(Boolean(oProfessor), "o seed deveria criar o professor");

const mTransacoes = await oPrisma.transacao.findMany({
    where: { usuarioId: oProfessor!.id }
});
const oMercado = mTransacoes.find((oTransacao) => oTransacao.descricao === "Mercado");
conferir(Boolean(oMercado), "o seed deveria gravar o lançamento Mercado");

let nSaldoCentavos = 0;

for (const oTransacao of mTransacoes) {
    if (oTransacao.somenteExibicao) {
        continue;
    }

    const nCentavos = Math.round(oTransacao.valor.toNumber() * 100);
    nSaldoCentavos += oTransacao.entrada ? nCentavos : -nCentavos;
}

conferir(nSaldoCentavos === 325000, "o saldo da referência deveria ser 3250");

const oSemToken = await chamada(`/transacoes/${oMercado!.id}`, { cMetodo: "GET" });
conferir(oSemToken.nStatus === 401, "sem token a rota privada deveria responder 401");

const nMarca = Date.now() % 100000000;
const cEmailOutro = `acesso.${nMarca}@teste.local`;
const oOutraConta = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: {
        cNome: "Outra Conta",
        cEmail: cEmailOutro,
        cCpf: cpfMontar(400000000 + (nMarca % 500000000)),
        cSenha: "123456"
    }
});
conferir(oOutraConta.nStatus === 201, "a outra conta deveria ser criada");

const oAlheio = await chamada(`/transacoes/${oMercado!.id}`, {
    cMetodo: "GET",
    cToken: String(oOutraConta.oJson.cToken || "")
});
conferir(oAlheio.nStatus === 404, "lançamento de outra conta deveria responder 404");

const oLogin = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail: cEmailProfessor, cSenha: cSenhaProfessor }
});
conferir(oLogin.nStatus === 200, "o professor deveria entrar");

const oProprio = await chamada(`/transacoes/${oMercado!.id}`, {
    cMetodo: "GET",
    cToken: String(oLogin.oJson.cToken || "")
});
const oDado = oProprio.oJson.oDado as { cDescricao?: string } | undefined;
conferir(oProprio.nStatus === 200 && oDado?.cDescricao === "Mercado", "o dono deveria ver o próprio lançamento");

await oPrisma.usuario.deleteMany({ where: { email: cEmailOutro } });
await oPrisma.$disconnect();

console.log("acesso conferido");
