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

type OSaldoResposta = {
    nSaldo: number;
    nEntradas: number;
    nSaidas: number;
    mCategorias: { cNome: string; nPercentual: number }[];
};

type OTransacaoResposta = {
    nId: number;
    nValor: number;
    lSomenteExibicao: boolean;
    cComprovanteUri: string;
};

const oLogin = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail: "professor@email.com", cSenha: "123456" }
});
conferir(oLogin.nStatus === 200, "o professor deveria entrar");
const cTokenProfessor = String(oLogin.oJson.cToken || "");

const oSaldoProfessor = await chamada("/saldo", { cMetodo: "GET", cToken: cTokenProfessor });
const oSaldo = oSaldoProfessor.oJson.oDado as OSaldoResposta;
conferir(oSaldoProfessor.nStatus === 200 && oSaldo.nSaldo === 3250, "o saldo da referência deveria ser 3250");
conferir(oSaldo.nEntradas === 5000 && oSaldo.nSaidas === 1750, "entradas e saídas da referência");
conferir(
    oSaldo.mCategorias.map((oCategoria) => oCategoria.nPercentual).join(",") === "55,25,20",
    "o gráfico deveria repetir 55, 25 e 20"
);

const oListaProfessor = await chamada("/transacoes", { cMetodo: "GET", cToken: cTokenProfessor });
const mListaProfessor = oListaProfessor.oJson.mDados as OTransacaoResposta[];
conferir(
    mListaProfessor.some((oTransacao) => oTransacao.lSomenteExibicao && oTransacao.nValor === 9999999.99),
    "o lançamento extremo deveria aparecer fora do saldo"
);

const nMarca = Date.now() % 100000000;
const cEmail = `financas.${nMarca}@teste.local`;
const oConta = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: {
        cNome: "Conta Nova",
        cEmail,
        cCpf: cpfMontar(500000000 + (nMarca % 400000000)),
        cSenha: "123456"
    }
});
conferir(oConta.nStatus === 201, "a conta nova deveria ser criada");
const cToken = String(oConta.oJson.cToken || "");

const oListaVazia = await chamada("/transacoes", { cMetodo: "GET", cToken });
conferir(oListaVazia.nStatus === 200 && Array.isArray(oListaVazia.oJson.mDados) && (oListaVazia.oJson.mDados as unknown[]).length === 0, "conta nova deveria listar vazio");

const oSaldoVazio = await chamada("/saldo", { cMetodo: "GET", cToken });
const oVazio = oSaldoVazio.oJson.oDado as OSaldoResposta;
conferir(oSaldoVazio.nStatus === 200 && oVazio.nSaldo === 0 && oVazio.mCategorias.length === 0, "conta nova deveria ter saldo zero");

const oCategoria = await chamada("/categorias", {
    cMetodo: "POST",
    cToken,
    oCorpo: { cNome: "Mercado" }
});
const oCategoriaDado = oCategoria.oJson.oDado as { nId: number; cCor: string };
conferir(oCategoria.nStatus === 201 && oCategoriaDado.cCor === "#5C5CFF", "a primeira categoria deveria usar a primeira cor");

const oRepetida = await chamada("/categorias", {
    cMetodo: "POST",
    cToken,
    oCorpo: { cNome: "Mercado" }
});
conferir(oRepetida.nStatus === 409, "categoria repetida deveria falhar");

const oSaida = await chamada("/transacoes", {
    cMetodo: "POST",
    cToken,
    oCorpo: {
        cDescricao: "Lanche",
        nValor: 10,
        lEntrada: false,
        cData: "2026-11-15",
        cLocal: "Padaria",
        nCategoriaId: oCategoriaDado.nId,
        lSomenteExibicao: true
    }
});
const oSaidaDado = oSaida.oJson.oDado as OTransacaoResposta;
conferir(oSaida.nStatus === 201 && oSaidaDado.lSomenteExibicao === false, "o cliente não escolhe o lançamento fora do saldo");

const oSaldoSaida = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoSaida.oJson.oDado as OSaldoResposta).nSaldo === -10, "uma saída deveria diminuir o saldo");

const oEditada = await chamada(`/transacoes/${oSaidaDado.nId}`, {
    cMetodo: "PUT",
    cToken,
    oCorpo: {
        cDescricao: "Lanche",
        nValor: 25,
        lEntrada: false,
        cData: "2026-11-15",
        cLocal: "Padaria",
        nCategoriaId: oCategoriaDado.nId
    }
});
conferir(oEditada.nStatus === 200, "a edição deveria gravar");

const oSaldoEditado = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoEditado.oJson.oDado as OSaldoResposta).nSaldo === -25, "a edição deveria mudar o saldo");

const oComprovante = await chamada(`/transacoes/${oSaidaDado.nId}/comprovante`, {
    cMetodo: "PATCH",
    cToken,
    oCorpo: { cComprovanteUri: "file:///comprovante.jpg" }
});
conferir(
    oComprovante.nStatus === 200 && (oComprovante.oJson.oDado as OTransacaoResposta).cComprovanteUri === "file:///comprovante.jpg",
    "o comprovante deveria gravar a URI"
);

const oAlheio = await chamada(`/transacoes/${oSaidaDado.nId}`, { cMetodo: "GET", cToken: cTokenProfessor });
conferir(oAlheio.nStatus === 404, "outra conta não deveria ver o lançamento");

const oExclusao = await chamada(`/transacoes/${oSaidaDado.nId}`, { cMetodo: "DELETE", cToken });
conferir(oExclusao.nStatus === 200, "a exclusão deveria concluir");

const oSaldoFinal = await chamada("/saldo", { cMetodo: "GET", cToken });
conferir((oSaldoFinal.oJson.oDado as OSaldoResposta).nSaldo === 0, "excluir a saída deveria devolver o saldo");

await oPrisma.transacao.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.categoria.deleteMany({ where: { usuario: { email: cEmail } } });
await oPrisma.usuario.deleteMany({ where: { email: cEmail } });
await oPrisma.$disconnect();

console.log("financas conferidas");
