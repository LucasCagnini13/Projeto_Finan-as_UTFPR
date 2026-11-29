import { createSlice } from "@reduxjs/toolkit";

const oEstadoInicial = {
    lAutenticado: false,
    oUsuario: null,
    cToken: ""
};

const sessaoSlice = createSlice({
    name: "sessao",
    initialState: oEstadoInicial,
    reducers: {
        sessaoIniciar(oEstado, oAcao) {
            const oPayload = oAcao.payload || {};
            const lEmbrulho = Boolean(oPayload.oUsuario);
            const oUsuario = lEmbrulho ? oPayload.oUsuario : oPayload;

            oEstado.lAutenticado = true;
            oEstado.oUsuario = {
                nId: oUsuario.nId,
                cNome: oUsuario.cNome,
                cEmail: oUsuario.cEmail,
                cCpf: oUsuario.cCpf
            };

            if (lEmbrulho && oPayload.cToken) {
                oEstado.cToken = oPayload.cToken;
            }
        },
        sessaoEncerrar(oEstado) {
            oEstado.lAutenticado = false;
            oEstado.oUsuario = null;
            oEstado.cToken = "";
        }
    }
});

export const { sessaoIniciar, sessaoEncerrar } = sessaoSlice.actions;

export function sessaoAutenticadaObter(oEstado) {
    return oEstado.sessao.lAutenticado;
}

export function sessaoUsuarioObter(oEstado) {
    return oEstado.sessao.oUsuario;
}

export function sessaoTokenObter(oEstado) {
    return oEstado.sessao.cToken;
}

export default sessaoSlice.reducer;
