# Recorte 12 — Entrada, saída e conta a partir do som

Decisão: [ADR-008](../adr/ADR-008-leitura-assistida.md), aceita em 2026-11-29. Começar depois que o recorte 11 cumprir o aceite.

## Contexto

A pessoa quer falar uma entrada, uma saída ou uma conta a pagar e ver o formulário correspondente preenchido. O público é o usuário autenticado. As pastas alvo são `backend/` e `frontend/`.

O recorte 11 já terá o serviço que chama o Gemini e devolve só uma proposta.

## Objetivo

Um áudio curto vira uma proposta de entrada, saída ou conta a pagar, aberta no formulário que já existe, para a pessoa conferir e salvar.

## Escopo

- Incluído:
  - `POST /leituras/audio`, autenticado, com o arquivo no campo `cArquivo`. Duração até 30 segundos.
  - O mesmo modelo do recorte 11. `cAcao` só pode ser `entrada`, `saida`, `pagamento` ou `nenhuma`.
  - Categoria sugerida pelo nome, entre as categorias da conta. Sem correspondência, o campo fica vazio e o formulário de lançamento pede a escolha.
  - Entrada e saída abrem `LancamentoCriarScreen`. Conta a pagar abre `PagamentoCriarScreen`.
  - Botão de gravar na lista de lançamentos e na lista de contas. No navegador, o gravador é o do browser. No aparelho, o pacote de áudio do Expo SDK 58.
  - O salvar continua sendo `transacaoCriar` ou `pagamentoCriar`.
- Fora:
  - Conversa, pergunta livre e mais de uma ação no mesmo áudio.
  - Guardar o áudio.
  - Trocar o modelo ou usar OpenRouter.
  - Ler foto. Isso permanece no recorte 11.

## Critérios de aceite

- [ ] Dado o áudio "paguei 40 reais no mercado hoje", quando a leitura termina, então o formulário de lançamento abre como saída, com valor 40, e nada é gravado antes de salvar.
- [ ] Dado o áudio "recebi 1500 de salário", quando a leitura termina, então o formulário abre como entrada.
- [ ] Dado o áudio "tenho um boleto de 200 reais no dia 10", quando a leitura termina, então o formulário de nova conta abre com valor e vencimento.
- [ ] Dado um áudio que não cabe em entrada, saída ou conta, quando a leitura termina, então a API responde que não houve leitura e as listas permanecem como estavam.
- [ ] Dado áudio acima de 30 segundos, conta sem token ou `GEMINI_API_KEY` vazia, quando a leitura é pedida, então a API recusa e nenhum lançamento ou conta é criado.
- [ ] Dado uma frase com valor alto e descrição longa, quando o formulário abre, então os campos continuam editáveis e o salvar segue a validação que já existe.

## Dependências

- ADR-008 aceita.
- Recorte 11 aceito, com `LeituraServico` no ar.
- Categorias da conta, `transacaoCriar`, `pagamentoCriar` e as duas telas de cadastro.

## Arquivos previstos

- `backend/src/services/LeituraServico.ts`
- `backend/src/controllers/leituraController.ts`
- `backend/src/routes/leituraRoutes.ts`
- `frontend/src/services/leituraService.js`
- `frontend/src/screens/financas/FinancaListarScreen.jsx`
- `frontend/src/screens/financas/LancamentoCriarScreen.jsx`
- `frontend/src/screens/inicio/PagamentoListarScreen.jsx`
- `frontend/src/screens/inicio/PagamentoCriarScreen.jsx`

## Estados

- Carregando: a tela indica que o áudio está sendo ouvido.
- Erro: gravação recusada, chave ausente, cota ou falha do modelo, com nova tentativa.
- Vazio: a frase não gerou proposta. Nenhuma lista muda.
- Extremo: valor alto e descrição longa permanecem no formulário, sujeitos à validação atual.

## Evidências

- Conferência da rota com três frases curtas, uma para cada ação, sem gravar lançamento nem conta.
- Frase fora das três ações não cria registro.
- No navegador, gravar e soltar abre o formulário certo e a lista só muda depois de salvar.
