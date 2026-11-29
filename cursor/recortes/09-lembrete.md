# Recorte 09 — Lembrete de pagamento

Decisão proposta: [ADR-006](../adr/ADR-006-lembrete.md). Não implementar enquanto essa ADR estiver em proposta.

## Contexto

A pessoa cadastra uma conta com vencimento e quantos dias antes quer ser avisada. O público é o usuário autenticado. A pasta alvo principal é `frontend/`. O servidor já guarda `lembreteDias` e `cVencimento`.

Requisito: RF22. O RF21, configurar o lembrete, já existe. O RF23, registrar o pagamento, já existe e precisa cancelar o aviso daquele item.

## Objetivo

Quando a data de hoje entra na janela do lembrete, a pessoa vê o aviso no início. No celular, se a permissão existir, o aparelho também avisa nesse dia.

## Escopo

- Incluído:
  - No início, cada pagamento não quitado dentro da janela ganha o texto de lembrete, junto dos próximos pagamentos.
  - No celular, agendar notificação local para as 9h do primeiro dia da janela, depois de `pagamentoCriar` concluir.
  - Quitar ou alterar o lembrete cancela o aviso anterior daquele `nPagamentoId` e, se ainda couber, agenda de novo.
  - Se a permissão for negada ou o módulo não existir, o início continua mostrando o aviso. A tela não trata isso como falha da lista.
- Fora:
  - Push remoto, token de aparelho e processo periódico no servidor.
  - E-mail de cobrança.
  - Aviso de lançamento, renda ou investimento.
  - Mudar a validação de `nLembreteDias`, que já exige inteiro maior ou igual a zero.

## Critérios de aceite

- [ ] Dado um pagamento não quitado cujo lembrete inclui hoje, quando o início abre, então o item aparece com o aviso e os demais próximos pagamentos continuam na lista.
- [ ] Dado um pagamento fora da janela, quando o início abre, então ele pode aparecer como próximo vencimento e não leva o texto de lembrete.
- [ ] Dado a permissão de notificação concedida no celular, quando a conta é salva, então existe um aviso local agendado para aquele pagamento.
- [ ] Dado a permissão negada ou o uso no navegador, quando o início abre dentro da janela, então o aviso da lista aparece e a tela não fica em erro.
- [ ] Dado o pagamento marcado como pago, quando o início atualiza, então o item sai dos próximos e o aviso local daquele id é cancelado.
- [ ] Dado uma descrição muito longa, quando o lembrete renderiza, então o texto trunca e o valor continua legível.

## Dependências

- ADR-006 aceita.
- `PagamentoCriarScreen`, `InicioScreen` e `pagamentoQuitar`.
- Campos `cVencimento`, `nLembreteDias` e `lPago` já devolvidos pela API.

## Arquivos previstos

- `frontend/src/screens/inicio/InicioScreen.jsx`
- `frontend/src/screens/inicio/PagamentoCriarScreen.jsx`
- `frontend/src/services/pagamentoService.js`
- `frontend/package.json` (dependência `expo-notifications`, só se o agendamento local entrar no mesmo recorte)
- `frontend/app.json`

## Estados

- Carregando: a lista de pagamentos do início já tem esse estado e permanece.
- Erro: falha ao carregar pagamentos, com nova tentativa. Falha ao agendar no sistema não derruba a lista.
- Vazio: nenhum pagamento futuro, sem faixa de lembrete.
- Extremo: descrição longa no item lembrado.

## Evidências

- Conferência da janela com uma data dentro do lembrete, uma fora e uma conta já paga.
- No navegador, o início mostra o aviso sem pedir permissão de sistema.
