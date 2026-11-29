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

const nMarca = Date.now() % 100000000;
const cEmail = `contas.${nMarca}@teste.local`;
const oConta = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: {
        cNome: "Conta Paga",
        cEmail,
        cCpf: cpfMontar(600000000 + (nMarca % 300000000)),
        cSenha: "123456"
    }
});
conferir(oConta.nStatus === 201, "a conta deveria ser criada");
const cToken = String(oConta.oJson.cToken || "");

const oListaVazia = await chamada("/pagamentos", { cMetodo: "GET", cToken });
conferir(Array.isArray(oListaVazia.oJson.mDados) && (oListaVazia.oJson.mDados as unknown[]).length === 0, "a lista de contas deveria começar vazia");

const oCriado = await chamada("/pagamentos", {
    cMetodo: "POST",
    cToken,
    oCorpo: {
        cDescricao: "Internet da casa",
        nValor: 40,
        cPeriodicidade: "Mensal",
        cVencimento: "20/12/2026",
        nLembreteDias: 1
    }
});
const oPagamento = oCriado.oJson.oDado as { nId: number; lPago: boolean; cVencimento: string; cIcone: string };
conferir(oCriado.nStatus === 201 && oPagamento.lPago === false && oPagamento.cVencimento === "2026-12-20", "a conta deveria ser gravada em aberto");
conferir(oPagamento.cIcone === "receipt-outline", "a conta nova deveria ter o ícone padrão");

const oSaldoAntes = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoAntes.oJson.oDado as { nSaldo: number }).nSaldo === 0, "cadastrar a conta não deveria mudar o saldo");

const oQuitado = await chamada(`/pagamentos/${oPagamento.nId}/quitar`, { cMetodo: "POST", cToken });
conferir(oQuitado.nStatus === 200 && (oQuitado.oJson.oDado as { lPago: boolean }).lPago === true, "quitar deveria marcar a conta");

const oSaldoQuitado = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoQuitado.oJson.oDado as { nSaldo: number }).nSaldo === -40, "quitar deveria baixar só o valor da conta");

const oDeNovo = await chamada(`/pagamentos/${oPagamento.nId}/quitar`, { cMetodo: "POST", cToken });
conferir(oDeNovo.nStatus === 400, "quitar de novo deveria falhar");

const oSaldoRepetido = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoRepetido.oJson.oDado as { nSaldo: number }).nSaldo === -40, "a segunda baixa não deveria repetir o valor");

const oRenda = await chamada("/rendas", {
    cMetodo: "POST",
    cToken,
    oCorpo: { cDescricao: "Freelance", nValor: 100, lRecorrente: true }
});
const oRendaDado = oRenda.oJson.oDado as { nLancamentoId: number; cDescricao: string };
conferir(oRenda.nStatus === 201 && typeof oRendaDado.nLancamentoId === "number", "a renda deveria nascer ligada a um lançamento");

const oRendas = await chamada("/rendas", { cMetodo: "GET", cToken });
const mRendas = oRendas.oJson.mDados as { cDescricao: string }[];
conferir(mRendas.some((oItem) => oItem.cDescricao === "Freelance"), "a renda nova deveria aparecer na lista");

const oSaldoRenda = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoRenda.oJson.oDado as { nSaldo: number }).nSaldo === 60, "a renda deveria entrar no saldo");

const oLancamentos = await chamada("/transacoes", { cMetodo: "GET", cToken });
const mLancamentos = oLancamentos.oJson.mDados as { cDescricao: string; lEntrada: boolean; cCategoria: string; cLocal: string }[];
conferir(
    mLancamentos.some((oItem) => oItem.cDescricao === "Freelance" && oItem.lEntrada && oItem.cCategoria === "Renda" && oItem.cLocal === "Renda cadastrada"),
    "a renda deveria criar a entrada correspondente"
);

const oLogin = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail: "professor@email.com", cSenha: "123456" }
});
const oAlheio = await chamada(`/pagamentos/${oPagamento.nId}`, {
    cMetodo: "GET",
    cToken: String(oLogin.oJson.cToken || "")
});
conferir(oAlheio.nStatus === 404, "outra conta não deveria ver o pagamento");

await oPrisma.renda.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.transacao.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.pagamento.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
await oPrisma.$disconnect();

console.log("pagamentos conferidos");
