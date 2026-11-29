export function dataIsoValidar(cData: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cData)) {
        return false;
    }

    const [nAno, nMes, nDia] = cData.split("-").map(Number);

    if (nAno < 2000) {
        return false;
    }

    const oData = new Date(nAno, nMes - 1, nDia);
    return oData.getFullYear() === nAno && oData.getMonth() === nMes - 1 && oData.getDate() === nDia;
}

export function dataIsoDeTexto(cData: string): string {
    const cTexto = cData.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(cTexto)) {
        return dataIsoValidar(cTexto) ? cTexto : "";
    }

    const mPartes = cTexto.split("/");

    if (mPartes.length !== 3) {
        return "";
    }

    const [cDia, cMes, cAno] = mPartes;

    if (cDia.length !== 2 || cMes.length !== 2 || cAno.length !== 4) {
        return "";
    }

    const cIso = `${cAno}-${cMes}-${cDia}`;
    return dataIsoValidar(cIso) ? cIso : "";
}

export function dataHojeIso(): string {
    const oData = new Date();
    const cMes = String(oData.getMonth() + 1).padStart(2, "0");
    const cDia = String(oData.getDate()).padStart(2, "0");
    return `${oData.getFullYear()}-${cMes}-${cDia}`;
}
