import { oPrisma } from "../src/services/PrismaServico.js";
import { oRedis } from "../src/services/RedisServico.js";
import { oSessaoServico } from "../src/services/SessaoServico.js";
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

function conferir(lCondicao: boolean, cMensagem: string) {
    if (!lCondicao) {
        throw new Error(cMensagem);
    }
}

const nMarca = Date.now() % 100000000;
const cCpf = cpfMontar(200000000 + (nMarca % 700000000));
const cCpfOutro = cpfMontar(300000000 + (nMarca % 600000000));
const cEmail = `conta.${nMarca}@teste.local`;
const cEmailOutro = `outro.${nMarca}@teste.local`;
const cSenha = "123456";

const oNomeInvalido = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: { cNome: "Ana", cEmail, cCpf, cSenha }
});
conferir(oNomeInvalido.nStatus === 400 && oNomeInvalido.oJson.cCampo === "cNome", "nome inválido deveria falhar");

const oCriado = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: { cNome: "Ana Souza", cEmail, cCpf, cSenha }
});
conferir(oCriado.nStatus === 201 && oCriado.oJson.lSucesso === true, "cadastro válido deveria entrar");
conferir(typeof oCriado.oJson.cToken === "string" && !JSON.stringify(oCriado.oJson).includes("senhaHash"), "cadastro não devolve senha");

const oEmailRepetido = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: { cNome: "Ana Souza", cEmail, cCpf: cCpfOutro, cSenha }
});
conferir(oEmailRepetido.nStatus === 409 && oEmailRepetido.oJson.cCampo === "cEmail", "e-mail repetido deveria falhar");

const oCpfRepetido = await chamada("/usuarios", {
    cMetodo: "POST",
    oCorpo: { cNome: "Bia Souza", cEmail: cEmailOutro, cCpf, cSenha }
});
conferir(oCpfRepetido.nStatus === 409 && oCpfRepetido.oJson.cCampo === "cCpf", "CPF repetido deveria falhar");

const oSenhaErrada = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail, cSenha: "errada" }
});
conferir(oSenhaErrada.nStatus === 401 && oSenhaErrada.oJson.lSucesso === false, "senha errada não entra");

const oLogin = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail, cSenha }
});
const cToken = String(oLogin.oJson.cToken || "");
conferir(oLogin.nStatus === 200 && cToken.length > 0, "senha certa entra");

const oSemSessao = await chamada("/usuarios/atual", { cMetodo: "GET" });
conferir(oSemSessao.nStatus === 401, "perfil sem token deveria falhar");

const oPerfil = await chamada("/usuarios/atual", { cMetodo: "GET", cToken });
conferir(oPerfil.nStatus === 200, "perfil com token deveria abrir");

const oSaida = await chamada("/usuarios/sair", { cMetodo: "POST", cToken });
conferir(oSaida.nStatus === 200 && oSaida.oJson.lSucesso === true, "sair deveria concluir");

const oDepoisSair = await chamada("/usuarios/atual", { cMetodo: "GET", cToken });
conferir(oDepoisSair.nStatus === 401, "token encerrado deveria falhar");

const oLoginDeNovo = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail, cSenha }
});
const cTokenNovo = String(oLoginDeNovo.oJson.cToken || "");
conferir(oLoginDeNovo.nStatus === 200, "novo login depois de sair deveria entrar");

const oPerfilNovo = await chamada("/usuarios/atual", { cMetodo: "GET", cToken: cTokenNovo });
conferir(oPerfilNovo.nStatus === 200, "sessão nova deveria abrir o perfil");

const oRecuperar = await chamada("/usuarios/senha/recuperar", {
    cMetodo: "POST",
    oCorpo: { cEmail }
});
conferir(oRecuperar.nStatus === 200 || oRecuperar.nStatus === 503, "recuperar deveria responder envio ou falha do e-mail");
conferir(oRecuperar.oJson.cToken === undefined, "recuperar não devolve o token");

const nUsuarioId = Number((oPerfilNovo.oJson.oUsuario as { nId?: number } | undefined)?.nId);
const cTokenSenha = await oSessaoServico.senhaTokenCriar(nUsuarioId);
const nPrazo = await oSessaoServico.senhaTokenPrazoObter(cTokenSenha);
conferir(cTokenSenha.length > 20 && nPrazo > 0 && nPrazo <= 900, "token de senha deveria expirar");

const oTokenInvalido = await chamada("/usuarios/senha/redefinir", {
    cMetodo: "POST",
    oCorpo: { cToken: "token-inexistente", cSenha: "654321" }
});
conferir(oTokenInvalido.nStatus === 400, "token ausente ou expirado deveria falhar");

const oRedefinido = await chamada("/usuarios/senha/redefinir", {
    cMetodo: "POST",
    oCorpo: { cToken: cTokenSenha, cSenha: "654321" }
});
conferir(oRedefinido.nStatus === 200 && oRedefinido.oJson.lSucesso === true, "redefinir deveria gravar a senha");

const oTokenUsado = await chamada("/usuarios/senha/redefinir", {
    cMetodo: "POST",
    oCorpo: { cToken: cTokenSenha, cSenha: "654321" }
});
conferir(oTokenUsado.nStatus === 400, "token usado deveria falhar");

const oSenhaAntiga = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail, cSenha }
});
conferir(oSenhaAntiga.nStatus === 401, "senha antiga deveria falhar depois da redefinição");

const oSenhaNova = await chamada("/usuarios/autenticar", {
    cMetodo: "POST",
    oCorpo: { cEmail, cSenha: "654321" }
});
conferir(oSenhaNova.nStatus === 200, "senha nova deveria entrar");

await oPrisma.usuario.deleteMany({
    where: { email: { endsWith: "@teste.local" } }
});
await oPrisma.$disconnect();
await oRedis.quit();

console.log("usuario conferido");
