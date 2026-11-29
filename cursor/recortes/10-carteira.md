# Recorte 10 — Carteira de exemplo por conta

Decisão proposta: [ADR-007](../adr/ADR-007-carteira.md). Não implementar enquanto essa ADR estiver em proposta.

## Contexto

A pessoa liga a autorização do Banco Central ou da B3 e espera ver os investimentos dessa autorização. O público é o usuário autenticado. A pasta alvo principal é `backend/`. A tela de investimentos já tem os interruptores, a lista vazia e o detalhe.

Requisitos: RF25 e RF27, em dados de exemplo separados por conta. O RF26, como integração com a instituição, fica de fora por causa da ADR-007.

Hoje `Investimento` não tem `usuarioId`. Duas contas com o mesmo interruptor veem as mesmas linhas.

## Objetivo

Cada conta vê só as posições de exemplo das instituições que ela autorizou, com ativo, quantidade, valor investido e valor atual.

## Escopo

- Incluído:
  - Coluna `usuarioId` em `Investimento`, com migração Prisma.
  - `investimentoListar` e `investimentoBuscar` filtram pela conta do token e pelas instituições autorizadas.
  - Seed do professor recria as posições de exemplo nessa conta, uma para Banco Central e outra para B3, nos mesmos campos de hoje.
  - A lista e o detalhe continuam os do recorte 04. O texto da tela segue dizendo que não é a posição real.
  - Sem autorização, a lista fica vazia e explica que é preciso autorizar.
- Fora:
  - Chamada ao Banco Central, à B3 ou a Open Finance.
  - Cotação pública para recalcular `valorAtual`.
  - Compra, venda, perfil de investidor e recomendação.
  - Posição compartilhada entre contas.

## Critérios de aceite

- [ ] Dado a sessão sem autorização, quando Investimentos abre, então a lista está vazia e oferece autorizar.
- [ ] Dado só o Banco Central ligado, quando a consulta termina, então aparecem apenas os ativos de exemplo dessa instituição naquela conta, com quantidade, valor investido e valor atual.
- [ ] Dado duas contas autorizadas, quando cada uma abre a lista, então uma não vê o ativo da outra.
- [ ] Dado um ativo da própria conta, quando a pessoa toca, então o detalhe abre com o `nInvestimentoId`. O id de outra conta responde 404.
- [ ] Dado a consulta em falha, quando a tela pede de novo, então o erro aparece e a nova tentativa pode concluir.
- [ ] Dado a aba aberta, quando a pessoa percorre a tela, então não há bloco de recomendação nem pergunta de perfil, e o texto deixa claro que a carteira é de exemplo.

## Dependências

- ADR-007 aceita.
- `InvestimentoServico`, autorização e seed atuais.
- `InvestimentoListarScreen` e `InvestimentoDetalheScreen`.

## Arquivos previstos

- `backend/prisma/schema.prisma`
- `backend/prisma/seed.ts`
- `backend/src/models/investimentoModel.ts`
- `backend/src/services/InvestimentoServico.ts`
- `frontend/src/screens/investimento/InvestimentoListarScreen.jsx` (só o texto de exemplo, se ainda puder ser lido como posição real)

## Estados

- Carregando: a lista mostra carregamento depois que a autorização é ligada.
- Erro: falha da consulta, com nova tentativa.
- Vazio: nenhuma instituição autorizada.
- Extremo: nome de ativo longo não estoura a linha; valor alto continua legível.

## Evidências

- Conferência da listagem com autorização parcial, conta sem autorização e id de outra conta.
- Duas contas de teste não compartilham a mesma posição.
