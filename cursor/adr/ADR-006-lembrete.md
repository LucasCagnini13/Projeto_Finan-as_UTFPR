# ADR-006 — Lembrete de pagamento

Data: 2026-11-28
Status: aceita

## Contexto

O RF21 já grava `lembreteDias` e a data de vencimento. O RF22 pede enviar o aviso conforme essa configuração. Nada é disparado: não há push, e-mail nem aviso dentro do app.

O aplicativo roda no Expo Go e também no navegador. Notificação do sistema operacional não existe no navegador e, no Expo Go desta SDK, o agendamento local não é garantido.

## Decisão

Decisão aceita em 2026-11-28: o aviso principal é dentro do aplicativo. Ao abrir o início, a lista de próximos pagamentos marca os itens em que hoje está dentro da janela `vencimento − lembreteDias`. A frase usa os dias já calculados na tela. Não há serviço novo no servidor: a janela sai dos campos que o pagamento já devolve.

No celular, depois que a pessoa permite, o aplicativo também agenda uma notificação local com `expo-notifications` para as 9h do dia em que a janela abre. Quitar, excluir ou mudar o lembrete cancela e reagenda só aquele pagamento. Se o módulo ou a permissão falhar, o aviso do início continua visível.

Não há token de push, cron nem e-mail de cobrança.

## Alternativas consideradas

- Push pelo Expo, com token do aparelho gravado no PostgreSQL e um processo periódico no servidor. Cumpre o aviso com o app fechado e exige aparelho físico, conta Expo e um job que esta API não tem.
- E-mail no dia do lembrete, reusando o SMTP da ADR-004. Mistura recuperação de senha com cobrança e não avisa quem está com o app aberto.
- Só a notificação local, sem faixa no início. No navegador e no Expo Go sem permissão, o RF22 volta a não acontecer.

## Consequências assumidas

Com o aplicativo fechado no navegador, ninguém é avisado. No celular, o aviso do sistema depende da permissão. A regra da janela fica no cliente, em cima dos dados que a API já manda, para o lembrete não divergir de um segundo cálculo no servidor.
