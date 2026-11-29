export function usuarioEmailValidar(cEmail: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cEmail.trim());
}

export function usuarioCpfDigitosObter(cCpf: string): string {
    return cCpf.replace(/\D/g, "");
}

export function usuarioCpfValidar(cCpf: string): boolean {
    const cDigitos = usuarioCpfDigitosObter(cCpf);

    if (cDigitos.length !== 11 || /^(\d)\1+$/.test(cDigitos)) {
        return false;
    }

    const mNumeros = cDigitos.split("").map(Number);
    let nSoma = 0;

    for (let nIndice = 0; nIndice < 9; nIndice += 1) {
        nSoma += mNumeros[nIndice] * (10 - nIndice);
    }

    let nResto = (nSoma * 10) % 11;

    if (nResto === 10) {
        nResto = 0;
    }

    if (nResto !== mNumeros[9]) {
        return false;
    }

    nSoma = 0;

    for (let nIndice = 0; nIndice < 10; nIndice += 1) {
        nSoma += mNumeros[nIndice] * (11 - nIndice);
    }

    nResto = (nSoma * 10) % 11;

    if (nResto === 10) {
        nResto = 0;
    }

    return nResto === mNumeros[10];
}

export function usuarioNomeValidar(cNome: string): boolean {
    const mPartes = cNome.trim().split(/\s+/).filter(Boolean);
    return mPartes.length >= 2 && mPartes.every((cParte) => cParte.length >= 2);
}

export function usuarioSenhaValidar(cSenha: string): boolean {
    return cSenha.trim().length > 0;
}

export function usuarioEmailNormalizar(cEmail: string): string {
    return cEmail.trim().toLowerCase();
}
