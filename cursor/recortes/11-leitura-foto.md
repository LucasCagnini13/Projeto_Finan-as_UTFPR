# Recorte 11 — Foto de boleto ou PIX

Decisão: [ADR-008](../adr/ADR-008-leitura-assistida.md), aceita em 2026-11-29.

## Contexto

A pessoa quer fotografar um boleto ou um PIX e ver a conta a pagar preenchida. O público é o usuário autenticado. As pastas alvo são `backend/` e `frontend/`.

A conta só existe depois que ela salva em `PagamentoCriarScreen`.

## Objetivo

A foto vira uma proposta de conta a pagar, aberta no formulário que já existe, para a pessoa conferir e salvar.

## Escopo

- Incluído:
  - `POST /leituras/imagem`, autenticado, com o arquivo no campo `cArquivo`. JPEG ou PNG, até 2 MB.
  - Leitura de QR PIX no servidor quando o código trouxer valor e nome. Sem isso, chamada ao Gemini com a foto.
  - Resposta com `cAcao` `pagamento` ou `nenhuma`. Periodicidade sugerida `Mensal` e lembrete sugerido `1` quando a folha não disser.
  - Botão na lista de contas para escolher a foto. Enquanto a leitura corre, a tela mostra carregamento. A proposta abre `PagamentoCriarScreen` preenchida.
  - O salvar continua sendo `pagamentoCriar`.
- Fora:
  - Áudio, entrada e saída. Isso é o recorte 12.
  - Gravar a foto como comprovante.
  - Chat, conselho financeiro e qualquer ação além de propor a conta.
  - OpenRouter.

## Critérios de aceite

- [ ] Dado um JPEG ou PNG de boleto com valor e vencimento legíveis, quando a pessoa pede a leitura, então o formulário de nova conta abre com descrição, valor e vencimento, e nada é gravado antes de salvar.
- [ ] Dado um QR de PIX com valor e nome, quando a leitura decodifica o código, então a proposta usa esses campos e o modelo não é chamado.
- [ ] Dado uma foto sem valor utilizável, quando a leitura termina, então a API responde que não houve leitura e a lista de contas permanece como estava.
- [ ] Dado um arquivo acima de 2 MB, que não seja JPEG nem PNG, ou uma conta sem token, quando a leitura é pedida, então a API recusa e nenhuma conta é criada.
- [ ] Dado `GEMINI_API_KEY` vazia e uma foto sem QR utilizável, quando a leitura é pedida, então a resposta é 503 e o formulário não abre.
- [ ] Dado uma descrição muito longa e um valor alto na folha, quando o formulário abre, então os campos continuam editáveis e o salvar segue a validação que já existe.

## Dependências

- ADR-008 aceita.
- `GEMINI_API_KEY` e `GEMINI_MODELO` no ambiente local. O exemplo no repositório fica vazio.
- `pagamentoCriar` e `PagamentoCriarScreen`.
- `expo-image-picker`, já usado no comprovante.

## Arquivos previstos

- `backend/src/services/LeituraServico.ts`
- `backend/src/controllers/leituraController.ts`
- `backend/src/routes/leituraRoutes.ts`
- `backend/src/app.ts`
- `backend/.env.example`
- `frontend/src/services/leituraService.js`
- `frontend/src/screens/inicio/PagamentoListarScreen.jsx`
- `frontend/src/screens/inicio/PagamentoCriarScreen.jsx`

## Estados

- Carregando: a lista indica que a foto está sendo lida.
- Erro: arquivo recusado, chave ausente, cota ou falha do modelo, com nova tentativa.
- Vazio: a foto não gerou proposta. Nenhuma conta nova aparece.
- Extremo: descrição longa e valor alto permanecem no formulário, sujeitos à validação atual.

## Evidências

- Conferência da rota: boleto devolve proposta sem gravar pagamento, foto ilegível não cria conta, tipo inválido recebe 400, sem chave recebe 503.
- No navegador, a foto escolhida abre a nova conta preenchida e a lista só muda depois de salvar.
