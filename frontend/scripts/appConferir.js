const { chamada, conferir, contaApagar, cpfMontar } = require("./httpAjuda");

async function executar() {
    const nMarca = Date.now() % 100000000;
    const cEmail = `app.${nMarca}@teste.local`;
    const oSaude = await chamada("/saude");
    conferir(oSaude.nStatus === 200 && oSaude.oJson.lSucesso, "a API precisa estar no ar, com banco e Redis");

    const oLogin = await chamada("/usuarios/autenticar", {
        cMetodo: "POST",
        oCorpo: { cEmail: "professor@email.com", cSenha: "123456" }
    });
    conferir(oLogin.nStatus === 200 && oLogin.oJson.oUsuario.cNome === "Professor Convidado", "login da demonstração");
    const cTokenProfessor = oLogin.oJson.cToken;

    const oSaldo = await chamada("/saldo", { cToken: cTokenProfessor });
    const oResumo = oSaldo.oJson.oDado;
    conferir(
        oSaldo.nStatus === 200 && oResumo.nSaldo === 3250 && oResumo.nEntradas === 5000 && oResumo.nSaidas === 1750,
        "início da referência"
    );
    conferir(
        oResumo.mCategorias.map((oCategoria) => oCategoria.nPercentual).join(",") === "55,25,20",
        "gráfico da referência"
    );

    const oTransacoes = await chamada("/transacoes", { cToken: cTokenProfessor });
    const mTransacoes = oTransacoes.oJson.mDados;
    const oExtremo = mTransacoes.find((oItem) => oItem.nValor === 9999999.99);
    conferir(mTransacoes.length === 5 && oExtremo && oExtremo.lSomenteExibicao, "lançamento extremo fora da soma");

    const oPagamentos = await chamada("/pagamentos", { cToken: cTokenProfessor });
    const mAbertos = oPagamentos.oJson.mDados.filter((oPagamento) => !oPagamento.lPago);
    conferir(mAbertos[0].cDescricao === "Internet" && mAbertos[1].cDescricao === "Academia", "próximos pagamentos");

    const oOutra = await chamada("/usuarios", {
        cMetodo: "POST",
        oCorpo: {
            cNome: "Conta Nova",
            cEmail,
            cCpf: cpfMontar(800000000 + (nMarca % 100000000)),
            cSenha: "123456"
        }
    });
    conferir(oOutra.nStatus === 201, "conta nova");
    const cTokenOutra = oOutra.oJson.cToken;

    const oSaldoOutra = await chamada("/saldo", { cToken: cTokenOutra });
    const oListaOutra = await chamada("/transacoes", { cToken: cTokenOutra });
    const oPagamentosOutra = await chamada("/pagamentos", { cToken: cTokenOutra });
    conferir(
        oSaldoOutra.oJson.oDado.nSaldo === 0 && oListaOutra.oJson.mDados.length === 0 && oPagamentosOutra.oJson.mDados.length === 0,
        "outra conta não vê a carteira anterior"
    );

    const oCategoria = await chamada("/categorias", {
        cMetodo: "POST",
        cToken: cTokenOutra,
        oCorpo: { cNome: "Café" }
    });
    const oLancamento = await chamada("/transacoes", {
        cMetodo: "POST",
        cToken: cTokenOutra,
        oCorpo: {
            cDescricao: "Café",
            nValor: 10,
            lEntrada: false,
            cData: "2026-10-25",
            cLocal: "Padaria",
            nCategoriaId: oCategoria.oJson.oDado.nId
        }
    });
    const oSaldoCafe = await chamada("/saldo", { cToken: cTokenOutra });
    conferir(oLancamento.nStatus === 201 && oSaldoCafe.oJson.oDado.nSaldo === -10, "saída da conta nova altera só o saldo dela");

    const oProfessorDepois = await chamada("/saldo", { cToken: cTokenProfessor });
    conferir(oProfessorDepois.oJson.oDado.nSaldo === 3250, "a demonstração permanece em 3250");

    const oRenda = await chamada("/rendas", {
        cMetodo: "POST",
        cToken: cTokenOutra,
        oCorpo: { cDescricao: "Freelance", nValor: 100, lRecorrente: false }
    });
    const oSaldoRenda = await chamada("/saldo", { cToken: cTokenOutra });
    conferir(oRenda.nStatus === 201 && oSaldoRenda.oJson.oDado.nSaldo === 90 && oSaldoRenda.oJson.oDado.nEntradas === 100, "renda entra no saldo");

    const oInvestimentos = await chamada("/investimentos", { cToken: cTokenOutra });
    conferir(oInvestimentos.oJson.oDado.mInvestimentos.length === 0, "sem autorização a lista vem vazia");
    await chamada("/investimentos/autorizacao", {
        cMetodo: "PUT",
        cToken: cTokenOutra,
        oCorpo: { lBancoCentral: true, lB3: true }
    });
    const oCompleta = await chamada("/investimentos", { cToken: cTokenOutra });
    const oTesouro = oCompleta.oJson.oDado.mInvestimentos.find((oAtivo) => oAtivo.cAtivo === "Tesouro Selic 2029");
    const oPetr = oCompleta.oJson.oDado.mInvestimentos.find((oAtivo) => oAtivo.cAtivo === "PETR4");
    await chamada("/investimentos/autorizacao", {
        cMetodo: "PUT",
        cToken: cTokenOutra,
        oCorpo: { lBancoCentral: false, lB3: true }
    });
    const oSoB3 = await chamada("/investimentos", { cToken: cTokenOutra });
    const oDetalheBc = await chamada(`/investimentos/${oTesouro.nId}`, { cToken: cTokenOutra });
    const oDetalheB3 = await chamada(`/investimentos/${oPetr.nId}`, { cToken: cTokenOutra });
    conferir(oSoB3.oJson.oDado.mInvestimentos.every((oAtivo) => oAtivo.cInstituicao === "B3"), "com a B3, só ativos da B3");
    conferir(oDetalheBc.nStatus === 404 && oDetalheB3.nStatus === 200, "detalhe da outra instituição responde 404");

    const oProfessorCarteira = await chamada("/investimentos", { cToken: cTokenProfessor });
    conferir(
        !oProfessorCarteira.oJson.oDado.lBancoCentral && !oProfessorCarteira.oJson.oDado.lB3,
        "a conta de demonstração continua sem autorização"
    );

    await chamada("/usuarios/sair", { cMetodo: "POST", cToken: cTokenProfessor });
    const oSaldoEncerrado = await chamada("/saldo", { cToken: cTokenProfessor });
    const oSaldoOutraDepois = await chamada("/saldo", { cToken: cTokenOutra });
    conferir(oSaldoEncerrado.nStatus === 401 && oSaldoOutraDepois.oJson.oDado.nSaldo === 90, "sair invalida o token e não mistura as contas");

    const oDeNovo = await chamada("/usuarios/autenticar", {
        cMetodo: "POST",
        oCorpo: { cEmail: "professor@email.com", cSenha: "123456" }
    });
    conferir(oDeNovo.nStatus === 200 && oDeNovo.oJson.oUsuario.cNome === "Professor Convidado", "a senha da demonstração permanece");

    await contaApagar(cEmail);
    console.log("app conferido");
}

if (require.main === module) {
    executar().catch((oErro) => {
        console.error(oErro);
        process.exit(1);
    });
}

module.exports = { executar };
