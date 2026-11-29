import { apiArquivoBaixar, apiArquivoEnviar, apiChamar } from "./apiCliente";
import { valorInterpretar } from "./valorFormatar";

export function dataIsoMontar(cData) {
    const mPartes = cData.trim().split("/");

    if (mPartes.length !== 3) {
        return "";
    }

    const [cDia, cMes, cAno] = mPartes;

    if (cDia.length !== 2 || cMes.length !== 2 || cAno.length !== 4) {
        return "";
    }

    const nDia = Number(cDia);
    const nMes = Number(cMes);
    const nAno = Number(cAno);

    const oData = new Date(nAno, nMes - 1, nDia);

    if (nAno < 2000 || oData.getFullYear() !== nAno || oData.getMonth() !== nMes - 1 || oData.getDate() !== nDia) {
        return "";
    }

    return `${cAno}-${cMes}-${cDia}`;
}

export function dataMascaraAplicar(cData) {
    const cDigitos = String(cData ?? "").replace(/\D/g, "").slice(0, 8);

    if (cDigitos.length <= 2) {
        return cDigitos;
    }

    if (cDigitos.length <= 4) {
        return `${cDigitos.slice(0, 2)}/${cDigitos.slice(2)}`;
    }

    return `${cDigitos.slice(0, 2)}/${cDigitos.slice(2, 4)}/${cDigitos.slice(4)}`;
}

export function dataExibir(cDataIso) {
    if (!cDataIso || cDataIso.length < 10) {
        return cDataIso || "";
    }

    const [cAno, cMes, cDia] = cDataIso.split("-");
    return `${cDia}/${cMes}/${cAno}`;
}

export function dataVencimentoExibir(cDataIso) {
    if (!cDataIso || !/^\d{4}-\d{2}-\d{2}$/.test(cDataIso)) {
        return cDataIso || "";
    }

    const [cAno, cMes, cDia] = cDataIso.split("-").map(Number);
    const oAlvo = new Date(cAno, cMes - 1, cDia);
    const oHoje = new Date();
    oHoje.setHours(0, 0, 0, 0);
    oAlvo.setHours(0, 0, 0, 0);
    const nDias = Math.round((oAlvo.getTime() - oHoje.getTime()) / 86400000);

    if (nDias > 1) {
        return `Vence em ${nDias} dias`;
    }

    if (nDias === 1) {
        return "Vence amanhã";
    }

    if (nDias === 0) {
        return "Vence hoje";
    }

    if (nDias === -1) {
        return "Venceu ontem";
    }

    return `Venceu há ${Math.abs(nDias)} dias`;
}

export function transacaoFiltrar(mTransacoes, oFiltro) {
    const nValorMin = valorInterpretar(oFiltro.cValorMin);
    const nValorMax = valorInterpretar(oFiltro.cValorMax);

    return mTransacoes.filter((oTransacao) => {
        if (oFiltro.cPeriodoInicio && oTransacao.cData < oFiltro.cPeriodoInicio) {
            return false;
        }

        if (oFiltro.cPeriodoFim && oTransacao.cData > oFiltro.cPeriodoFim) {
            return false;
        }

        if (oFiltro.nCategoriaId && oTransacao.nCategoriaId !== oFiltro.nCategoriaId) {
            return false;
        }

        if (oFiltro.cTipo === "entrada" && !oTransacao.lEntrada) {
            return false;
        }

        if (oFiltro.cTipo === "saida" && oTransacao.lEntrada) {
            return false;
        }

        if (nValorMin !== null && !Number.isNaN(nValorMin) && oTransacao.nValor < nValorMin) {
            return false;
        }

        if (nValorMax !== null && !Number.isNaN(nValorMax) && oTransacao.nValor > nValorMax) {
            return false;
        }

        return true;
    });
}

function lancamentoValidar(oLancamento) {
    if (!oLancamento.cDescricao || !oLancamento.cDescricao.trim()) {
        return { cCampo: "cDescricao", cMensagem: "Informe a descrição." };
    }

    if (!oLancamento.nValor || oLancamento.nValor <= 0) {
        return { cCampo: "cValor", cMensagem: "Informe um valor maior que zero." };
    }

    if (!oLancamento.cData) {
        return { cCampo: "cData", cMensagem: "Informe uma data válida." };
    }

    if (!oLancamento.cLocal || !oLancamento.cLocal.trim()) {
        return { cCampo: "cLocal", cMensagem: "Informe o local." };
    }

    if (!oLancamento.nCategoriaId) {
        return { cCampo: "nCategoriaId", cMensagem: "Escolha uma categoria." };
    }

    return null;
}

function lancamentoCorpo(oLancamento) {
    return {
        cDescricao: oLancamento.cDescricao,
        nValor: oLancamento.nValor,
        lEntrada: Boolean(oLancamento.lEntrada),
        cData: oLancamento.cData,
        cLocal: oLancamento.cLocal,
        nCategoriaId: oLancamento.nCategoriaId
    };
}

function filtroConsultaMontar(oFiltro) {
    const mParametros = new URLSearchParams();

    if (!oFiltro) {
        return "";
    }

    if (oFiltro.cPeriodoInicio) {
        mParametros.set("cPeriodoInicio", oFiltro.cPeriodoInicio);
    }

    if (oFiltro.cPeriodoFim) {
        mParametros.set("cPeriodoFim", oFiltro.cPeriodoFim);
    }

    if (oFiltro.nCategoriaId) {
        mParametros.set("nCategoriaId", String(oFiltro.nCategoriaId));
    }

    if (oFiltro.cTipo) {
        mParametros.set("cTipo", oFiltro.cTipo);
    }

    const nValorMin = valorInterpretar(oFiltro.cValorMin);
    const nValorMax = valorInterpretar(oFiltro.cValorMax);

    if (oFiltro.cValorMin && nValorMin === null) {
        mParametros.set("nValorMin", oFiltro.cValorMin);
    } else if (nValorMin !== null) {
        mParametros.set("nValorMin", String(nValorMin));
    }

    if (oFiltro.cValorMax && nValorMax === null) {
        mParametros.set("nValorMax", oFiltro.cValorMax);
    } else if (nValorMax !== null) {
        mParametros.set("nValorMax", String(nValorMax));
    }

    const cConsulta = mParametros.toString();
    return cConsulta ? `?${cConsulta}` : "";
}

export async function transacaoListar(nUsuarioId, oFiltro) {
    const oJson = await apiChamar(`/transacoes${filtroConsultaMontar(oFiltro)}`);
    return oJson.mDados || [];
}

export async function transacaoBuscar(nUsuarioId, nLancamentoId) {
    const oJson = await apiChamar(`/transacoes/${nLancamentoId}`);
    return oJson.oDado;
}

export async function transacaoCriar(nUsuarioId, oLancamento) {
    const oErro = lancamentoValidar(oLancamento);

    if (oErro) {
        throw Object.assign(new Error(oErro.cMensagem), { cCampo: oErro.cCampo });
    }

    const oJson = await apiChamar("/transacoes", {
        cMetodo: "POST",
        oCorpo: lancamentoCorpo(oLancamento)
    });

    return oJson.oDado;
}

export async function transacaoAtualizar(nUsuarioId, oLancamento) {
    const oErro = lancamentoValidar(oLancamento);

    if (oErro) {
        throw Object.assign(new Error(oErro.cMensagem), { cCampo: oErro.cCampo });
    }

    const oJson = await apiChamar(`/transacoes/${oLancamento.nId}`, {
        cMetodo: "PUT",
        oCorpo: lancamentoCorpo(oLancamento)
    });

    return oJson.oDado;
}

export async function transacaoExcluir(nUsuarioId, nLancamentoId) {
    await apiChamar(`/transacoes/${nLancamentoId}`, { cMetodo: "DELETE" });
}

export async function transacaoComprovanteAnexar(nUsuarioId, nLancamentoId, oAsset) {
    const oDados = new FormData();
    const cNome = oAsset.fileName || oAsset.name || "comprovante.jpg";
    const cTipo = oAsset.mimeType || "image/jpeg";

    if (oAsset.file) {
        oDados.append("cArquivo", oAsset.file, cNome);
    } else {
        const oOrigem = await fetch(oAsset.uri);
        const oBlob = await oOrigem.blob();
        oDados.append("cArquivo", oBlob, cNome);
    }

    const oJson = await apiArquivoEnviar(`/transacoes/${nLancamentoId}/comprovante`, oDados);
    return oJson.oDado;
}

export async function transacaoComprovanteBaixar(nLancamentoId) {
    return apiArquivoBaixar(`/transacoes/${nLancamentoId}/comprovante`);
}

