# Regras de acesso

Equivalente às regras do Firestore. A API é quem decide o que cada sessão pode ler e gravar.

## Rotas públicas

Não pedem token:

- `GET /saude`
- `POST /usuarios`
- `POST /usuarios/autenticar`
- `POST /usuarios/senha/recuperar`
- `POST /usuarios/senha/redefinir`

## Rotas privadas

Qualquer outra rota passa por `sessaoExigir`. O cabeçalho é `Authorization: Bearer`. Sem token, com token inválido ou com token encerrado no logout, a resposta é 401.

O identificador do usuário sai do token. O corpo, a query e a URL não escolhem de quem é o dado.

## Dados de outra conta

A consulta filtra `usuarioId` com o `nId` da sessão. Se o registro não existir ou for de outra conta, a resposta é a mesma: 404. A API não informa que o registro existe.

Rotas privadas de lançamento, categoria e saldo:

- `GET /saldo`
- `GET /categorias` e `POST /categorias`
- `GET /transacoes` e `POST /transacoes`
- `GET /transacoes/:nId`, `PUT /transacoes/:nId` e `DELETE /transacoes/:nId`
- `PATCH /transacoes/:nId/comprovante`

A categoria usada num lançamento também precisa ser da mesma conta. O mesmo vale para pagamento e renda:

- `GET /pagamentos`, `POST /pagamentos`, `GET /pagamentos/:nId` e `POST /pagamentos/:nId/quitar`
- `GET /rendas` e `POST /rendas`

O catálogo de investimentos é compartilhado. A pessoa só vê o ativo da instituição que autorizou:

- `GET /investimentos`
- `PUT /investimentos/autorizacao`
- `GET /investimentos/:nId`

Sem a autorização daquela instituição, o detalhe responde 404.
