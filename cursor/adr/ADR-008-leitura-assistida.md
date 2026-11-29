# ADR-008 — Leitura assistida só para lançar

Data: 2026-11-29
Status: aceita

## Contexto

A pessoa quer cadastrar uma conta a pagar a partir da foto de um boleto ou de um PIX, e quer criar entrada, saída ou conta a pagar a partir da voz. O público é o usuário autenticado. Hoje esses dados só entram pelos formulários de `PagamentoCriarScreen` e `LancamentoCriarScreen`.

A gravação continua nas rotas que já existem: `pagamentoCriar` e `transacaoCriar`. A chave `GEMINI_API_KEY` fica no `backend/.env` e não entra no Git. O OpenRouter não faz parte desta decisão.

Na faixa gratuita do Gemini, o pedido pode ser usado pelo Google para melhorar o produto. Boleto e PIX trazem nome, valor e, às vezes, documento. Áudio traz o que a pessoa falar.

## Decisão

Decisão aceita em 2026-11-29: usar um único modelo com visão e áudio, `gemini-3.5-flash-lite`, chamado só pelo backend. O identificador fica em `GEMINI_MODELO`, para trocar o id sem outra ADR se a faixa gratuita mudar.

O modelo não grava e não escolhe outra ação. A resposta permitida é um JSON com `cAcao` em `pagamento`, `entrada`, `saida` ou `nenhuma`, mais descrição, valor, data, local, nome de categoria, periodicidade e dias de lembrete. Fora desse formato, a API responde 400 e não abre o formulário.

A API devolve a proposta. A pessoa vê o formulário que já existe, corrige o que quiser e salva. Sem esse toque, nada entra no PostgreSQL.

Foto de boleto ou comprovante vai para o modelo. Se a imagem tiver um QR de PIX e a biblioteca do servidor ler o valor e o nome, a proposta sai dessa leitura e o modelo não é chamado. Áudio vai inteiro para o mesmo modelo, no recorte seguinte. Foto e áudio não ficam gravados.

Sem `GEMINI_API_KEY`, a leitura responde 503, no mesmo espírito da recuperação de senha sem SMTP. A cota gratuita estourada também responde erro, com nova tentativa na tela.

## Alternativas consideradas

- OpenRouter na faixa gratuita. Uma chave encaminha vários modelos, com teto baixo de pedidos por dia. A rota gratuita aceita texto e imagem. O áudio ficaria em outro serviço.
- Deixar o modelo gravar direto em `pagamentoCriar` ou `transacaoCriar`. Um valor lido errado vira lançamento sem a pessoa ver.
- Mandar o QR de PIX para o modelo. O código é uma grade de pixels. A biblioteca lê o payload e o modelo continua responsável pelo que está escrito na folha.

## Consequências assumidas

A demonstração depende da cota e da rede do Google. Documento e voz saem do computador. A foto interpretada não vira o comprovante do lançamento: anexar comprovante continua no fluxo do recorte 07. Perfil de investidor, conselho e chat ficam fora.
