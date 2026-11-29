# Recorte 06 — E-mail de redefinição

Decisão proposta: [ADR-004](../adr/ADR-004-email-senha.md). Não implementar enquanto essa ADR estiver em proposta.

## Contexto

A pessoa esqueceu a senha e pede outra pelo e-mail da conta. O público é quem está fora da sessão. A pasta alvo principal é `backend/`. O aplicativo só deixa de exibir o token e passa a pedir a colagem dele.

Requisito: RF06. O RF05, pedir a recuperação pelo e-mail cadastrado, já existe.

## Objetivo

O pedido de recuperação envia o token para o e-mail informado. A pessoa cola esse token na tela de nova senha e define outra senha dentro do prazo.

## Escopo

- Incluído:
  - Envio SMTP a partir de `usuarioRecuperarSolicitar`, com as variáveis da ADR-004 documentadas em `backend/.env.example` e no README da API.
  - Resposta sem `cToken` quando o e-mail sai.
  - Campo de token em `SenhaRedefinirScreen` quando a rota não trouxer `cToken`.
  - Erro visível se o SMTP falhar ou o e-mail não tiver conta.
  - O prazo continua o do Redis, 15 minutos.
- Fora:
  - Confirmação de cadastro por e-mail.
  - Troca da senha logada, que já está no perfil.
  - Mostrar o token na tela quando o envio funcionar.
  - Provedor que não seja SMTP.

## Critérios de aceite

- [ ] Dado um e-mail cadastrado e o SMTP configurado, quando a pessoa pede a recuperação, então a caixa de captura recebe o token e a API não devolve `cToken`.
- [ ] Dado o token recebido ainda no prazo, quando ela cola e informa a nova senha, então o login antigo falha e o novo entra.
- [ ] Dado um token expirado ou já usado, quando ela confirma, então a tela mostra que o link não vale e a senha anterior permanece.
- [ ] Dado um e-mail sem conta, quando ela pede a recuperação, então a tela mostra o erro e nenhum e-mail sai.
- [ ] Dado o SMTP fora do ar, quando ela pede a recuperação, então a tela mostra a falha e o token não aparece.

## Dependências

- ADR-004 aceita.
- Redis do token de senha, já usado por `senhaTokenCriar`.
- `SenhaRecuperarScreen` e `SenhaRedefinirScreen`.

## Arquivos previstos

- `backend/src/services/UsuarioServico.ts`
- `backend/src/views/usuarioView.ts`
- `backend/.env.example`
- `backend/README.md`
- `frontend/src/screens/autenticacao/SenhaRecuperarScreen.jsx`
- `frontend/src/screens/autenticacao/SenhaRedefinirScreen.jsx`
- `frontend/src/services/usuarioService.js`

## Estados

- Carregando: o botão de enviar fica desabilitado enquanto o SMTP responde.
- Erro: e-mail inválido, e-mail desconhecido, SMTP indisponível, token vencido.
- Vazio: o campo de token começa vazio quando a pessoa abre a redefinição direto.
- Extremo: token longo não estoura o campo; a senha nova continua podendo ser ocultada.

## Evidências

- Conferência do serviço de recuperação: envio aceito sem `cToken` no JSON, e-mail desconhecido e SMTP recusado.
- Caixa de captura com uma mensagem de exemplo na apresentação.
- A tela deixa de mostrar o token no caso feliz.
