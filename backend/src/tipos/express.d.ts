export type OSessaoRequisicao = {
    nId: number;
    cJti: string;
    nExpiraEm: number;
};

declare global {
    namespace Express {
        interface Request {
            usuario?: OSessaoRequisicao;
        }
    }
}
