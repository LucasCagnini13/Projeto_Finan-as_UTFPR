# Recorte 08 — Filtro de movimentações na API

Este recorte não abre ADR. A mudança é reversível: os mesmos critérios de `transacaoFiltrar` passam a valer na consulta. Quando ele for aceito para implementação, o [ADR-001](../adr/ADR-001-cache-dados-servidor.md) ganha uma linha: o filtro de movimentação entra na chave `transacaoChaveListar`, porque a lista filtrada passa a vir da API.

## Contexto

A pessoa procura lançamentos por período, categoria, tipo e valor. O público é o usuário autenticado na aba Finanças. A pasta alvo principal é `backend/`. A tela deixa de filtrar a lista já baixada.

Requisito: RF19. A lista completa do RF18 continua existindo quando não há filtro.

## Objetivo

O histórico visível é o que a API devolve para aqueles critérios, só com lançamentos da conta logada.

## Escopo

- Incluído:
  - `GET /transacoes` aceita `cPeriodoInicio`, `cPeriodoFim`, `nCategoriaId`, `cTipo` (`entrada` ou `saida`), `nValorMin` e `nValorMax`.
  - Sem esses campos, a lista volta inteira, como hoje.
  - A regra é a mesma já escrita em `transacaoFiltrar`: intervalo de datas inclusive, categoria exata, tipo e faixa de valor.
  - Data inválida ou valor que não é número responde 400.
  - `nCategoriaId` de outra conta não vaza linha: o filtro não encontra e a lista vem vazia.
  - `FinancaListarScreen` manda o filtro do `filtroSlice` na consulta. A chave do TanStack Query inclui esse filtro. Limpar o filtro busca a lista inteira de novo.
- Fora:
  - Filtro de pagamentos, rendas ou investimentos.
  - Paginação.
  - Mudar o desenho do modal de filtro.
  - Calcular o saldo só com o recorte filtrado. O saldo do início continua a soma da conta.

## Critérios de aceite

- [ ] Dado lançamentos da conta, quando Finanças abre sem filtro, então a lista mostra descrição, valor e tipo.
- [ ] Dado um período, uma categoria, um tipo e uma faixa, quando a pessoa aplica, então só entram itens que cumprem os quatro critérios, e a rede é que devolve essa lista.
- [ ] Dado um filtro que não encontra nada, quando aplica, então a tela fica vazia e limpar o filtro restaura a lista.
- [ ] Dado a consulta em falha, quando a tela abre ou o filtro é aplicado, então o erro oferece nova tentativa.
- [ ] Dado período invertido ou valor que não é número, quando aplica, então a API recusa e a lista anterior não é tratada como resultado vazio.
- [ ] Dado um lançamento de valor alto e descrição longa, quando o filtro o inclui, então o texto trunca e o valor continua legível.

## Dependências

- `transacaoListar` e `transacaoFiltrar` no frontend.
- `filtroSlice` e `FinancaListarScreen`.
- `GET /transacoes` já autenticado.

## Arquivos previstos

- `backend/src/services/TransacaoServico.ts`
- `backend/src/models/transacaoModel.ts`
- `backend/src/controllers/transacaoController.ts`
- `frontend/src/services/transacaoService.js`
- `frontend/src/services/chavesConsulta.js`
- `frontend/src/screens/financas/FinancaListarScreen.jsx`
- `cursor/adr/ADR-001-cache-dados-servidor.md` (uma linha, só na implementação)

## Estados

- Carregando: a lista mostra carregamento ao aplicar um filtro novo.
- Erro: falha da API ou filtro inválido, com nova tentativa.
- Vazio: filtro sem resultado, com ação de limpar.
- Extremo: valor alto e descrição longa dentro do resultado.

## Evidências

- Conferência da rota com a lista cheia, um filtro sem resultado, período inválido e categoria de outra conta.
- A tela de Finanças deixa de chamar `transacaoFiltrar` sobre o array completo.
