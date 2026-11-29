import nodemailer from "nodemailer";
import { ErroAplicacao } from "./ErroAplicacao.js";

class EmailServico {
    static oInstancia: EmailServico | null = null;

    static obterInstancia(): EmailServico {
        if (!EmailServico.oInstancia) {
            EmailServico.oInstancia = new EmailServico();
        }

        return EmailServico.oInstancia;
    }

    async emailSenhaEnviar(cEmail: string, cToken: string): Promise<void> {
        const cHost = process.env.SMTP_HOST || "";
        const cDe = process.env.SMTP_DE || "";

        if (!cHost || !cDe) {
            throw new ErroAplicacao(503, "O envio de e-mail não está configurado.");
        }

        const nPorta = Number(process.env.SMTP_PORT || 587);
        const cUsuario = process.env.SMTP_USUARIO || "";
        const cSenha = process.env.SMTP_SENHA || "";
        const oTransporte = nodemailer.createTransport({
            host: cHost,
            port: nPorta,
            secure: nPorta === 465,
            auth: cUsuario ? { user: cUsuario, pass: cSenha } : undefined
        });

        try {
            await oTransporte.sendMail({
                from: cDe,
                to: cEmail,
                subject: "Redefinição de senha — Finanças UTFPR",
                text: `Cole este código na tela de nova senha do aplicativo. Ele vale por 15 minutos.\n\n${cToken}`
            });
        } catch {
            throw new ErroAplicacao(503, "Não foi possível enviar o e-mail.");
        }
    }
}

export const oEmailServico = EmailServico.obterInstancia();
