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
