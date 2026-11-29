import { apiArquivoEnviar } from "./apiCliente";

export async function leituraImagemEnviar(oAsset) {
    const oDados = new FormData();
    const cNome = oAsset.fileName || oAsset.name || "boleto.jpg";
    const cTipo = oAsset.mimeType || "image/jpeg";

    if (oAsset.file) {
        oDados.append("cArquivo", oAsset.file, cNome);
    } else {
        const oOrigem = await fetch(oAsset.uri);
        const oBlob = await oOrigem.blob();
        oDados.append("cArquivo", oBlob, cNome);
    }

    const oJson = await apiArquivoEnviar("/leituras/imagem", oDados, "POST");
    return oJson.oDado;
}

export async function leituraAudioEnviar(oAudio) {
    const oDados = new FormData();
    const cTipo = (oAudio.cTipo || "audio/webm").split(";")[0];
    const cNome = oAudio.cNome || "fala.webm";
    const nDuracao = Math.min(30, Math.max(1, Math.round(Number(oAudio.nDuracao) || 1)));

    if (oAudio.oBlob) {
        oDados.append("cArquivo", oAudio.oBlob, cNome);
    } else if (oAudio.cUri) {
        oDados.append("cArquivo", { uri: oAudio.cUri, name: cNome, type: cTipo });
    } else {
        throw new Error("Não foi possível gravar o áudio.");
    }

    oDados.append("nDuracao", String(nDuracao));
    const oJson = await apiArquivoEnviar("/leituras/audio", oDados, "POST");
    return oJson.oDado;
}
