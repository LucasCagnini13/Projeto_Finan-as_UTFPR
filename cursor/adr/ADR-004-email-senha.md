# ADR-004 — Link de redefinição por e-mail

Data: 2026-11-28
Status: aceita

## Contexto

O RF06 pede que o sistema envie um link para redefinir a senha. Hoje `POST /usuarios/senha/recuperar` grava o token no Redis por 15 minutos e devolve `cToken` no JSON. A tela mostra esse token e abre a redefinição na hora. Não existe caixa de e-mail na stack.

A aula precisa continuar demonstrável sem uma conta de e-mail real da UTFPR.

## Decisão

Decisão aceita em 2026-11-28: enviar o token por SMTP com Nodemailer. As variáveis entram no `.env.example` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO`, `SMTP_SENHA`, `SMTP_DE`). O ambiente de demonstração usa uma caixa de captura (Mailtrap ou equivalente), para o e-mail aparecer na apresentação sem chegar na caixa de uma pessoa.

Quando o SMTP aceita a mensagem, a resposta é só `lSucesso` e uma frase de confirmação. O `cToken` não volta no JSON e não entra em log. O corpo do e-mail traz o token e a instrução de colar na tela de nova senha. A tela de redefinição passa a ter um campo para esse token quando a rota não trouxer `cToken`.

Se o SMTP recusar ou não estiver configurado, a API responde erro e a tela mostra a falha. O token não aparece na tela nesse caso.

O Redis continua dono do prazo de 15 minutos. O e-mail não guarda senha.

## Alternativas consideradas

- Manter o token na resposta, como hoje. A aula fica simples, e o RF06 continua sem envio.
- Provedor transacional (Resend, SendGrid) em vez de SMTP. É outra conta e outra dependência para o mesmo efeito que o Mailtrap cobre na demonstração.
- Link `financas://` abrindo o Expo Go. O esquema quebra entre Expo Go, navegador e celular, e a colagem do token já chega na tela que existe.

## Consequências assumidas

A demonstração do RF06 depende da caixa de captura estar no `.env` da máquina da apresentação. Sem SMTP, a recuperação falha de propósito, em vez de revelar o token. Quem já tinha o fluxo de “o token aparece na tela” perde esse atalho.
