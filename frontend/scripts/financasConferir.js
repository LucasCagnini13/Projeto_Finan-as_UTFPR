const fs = require("fs");
const path = require("path");
const vm = require("vm");

function moduloCarregar(cCaminho, mNomes, oExtras = {}) {
    const cCodigo = fs
        .readFileSync(cCaminho, "utf8")
        .replace(/^\s*import[\s\S]*?from\s+["'][^"']+["'];\s*$/gm, "")
        .replace(/^export /gm, "");
    const oContexto = { ...oExtras, console, setTimeout, Promise, Number, String, Boolean, Date, Error, Object };
    vm.runInNewContext(`${cCodigo}\nthis.oApi = { ${mNomes.join(", ")} };`, oContexto);
    return oContexto.oApi;
}

const cServicos = path.join(__dirname, "..", "src", "services");
const oValor = moduloCarregar(path.join(cServicos, "valorFormatar.js"), [
    "valorFormatar",
    "valorInterpretar",
    "valorMascaraAplicar",
    "valorMascaraDeNumero"
]);
const oTransacao = moduloCarregar(
    path.join(cServicos, "transacaoService.js"),
    ["transacaoFiltrar", "dataIsoMontar", "dataMascaraAplicar"],
    oValor
);

function conferir(lCondicao, cMensagem) {
    if (!lCondicao) {
        throw new Error(cMensagem);
    }
}

const mTransacoes = [
    { nId: 1, cDescricao: "Salário", nValor: 5000, lEntrada: true, cData: "2026-10-05", nCategoriaId: null },
    { nId: 2, cDescricao: "Mercado", nValor: 962.5, lEntrada: false, cData: "2026-10-12", nCategoriaId: 1 },
    { nId: 5, cDescricao: "Compra extraordinária de equipamento profissional com descrição muito longa", nValor: 9999999.99, lEntrada: false, cData: "2026-10-22", nCategoriaId: 3 }
];

const mVazio = oTransacao.transacaoFiltrar(mTransacoes, {
    cPeriodoInicio: "2026-01-01",
    cPeriodoFim: "2026-01-31",
    nCategoriaId: null,
    cTipo: "",
    cValorMin: "",
    cValorMax: ""
});
conferir(mVazio.length === 0, "filtro sem resultado");
conferir(oTransacao.dataIsoMontar("22/10/2026") === "2026-10-22", "data do filtro");
conferir(oTransacao.dataIsoMontar("31/02/2026") === "" && oTransacao.dataIsoMontar("31/04/2026") === "", "data impossível");
conferir(oTransacao.dataIsoMontar("29/02/2024") === "2024-02-29", "ano bissexto");
conferir(oTransacao.dataMascaraAplicar("24102026") === "24/10/2026", "barras da data");
conferir(oTransacao.dataIsoMontar(oTransacao.dataMascaraAplicar("24102026")) === "2026-10-24", "data mascarada");
conferir(oValor.valorMascaraAplicar("1400") === "14,00", "vírgula automática");
conferir(oValor.valorMascaraAplicar("140000") === "1.400,00", "ponto de milhar");
conferir(oValor.valorInterpretar("1.400,00") === 1400, "máscara volta ao número");
conferir(oValor.valorMascaraDeNumero(962.5) === "962,50", "edição formatada");
conferir(oValor.valorFormatar(3250) === "R$ 3.250,00", "saldo formatado");
const mPorValor = oTransacao.transacaoFiltrar(mTransacoes, {
    cPeriodoInicio: "",
    cPeriodoFim: "",
    nCategoriaId: null,
    cTipo: "",
    cValorMin: "1.000,00",
    cValorMax: ""
});
conferir(mPorValor.every((oItem) => oItem.nValor >= 1000), "filtro entende o ponto de milhar");
console.log("financas conferido");
