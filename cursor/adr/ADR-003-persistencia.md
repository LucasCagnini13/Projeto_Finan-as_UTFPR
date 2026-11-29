# ADR-003 — Persistência da API

Data: 2026-11-15
Status: aceita

## Contexto

O aplicativo já mostra conta, saldo, lançamentos, contas a pagar, categorias, rendas e a carteira de exemplo, mas esses dados existem só na memória do celular. A entrega pede banco relacional, variáveis de ambiente documentadas e regra de acesso no servidor. A stack já decidida é PostgreSQL, Redis, Prisma, Express, MVC e Singleton.

O prefixo húngaro é regra das variáveis do código. Não é regra de coluna.

## Decisão

PostgreSQL guarda os dados da aplicação. O saldo não é coluna: quando a consulta de saldo existir, ela soma as transações do usuário e ignora as marcadas como somente exibição.

Redis guarda só o que expira: o token de redefinição de senha e o identificador do JWT depois do logout. Não guarda lançamento nem saldo.

As colunas do Prisma não usam prefixo (`id`, `usuarioId`, `descricao`, `entrada`, `senhaHash`). A model ou a view converte para `nId`, `nUsuarioId`, `cDescricao`, `lEntrada` e `cSenhaHash`. O restante da API não lê o nome da coluna.

Dinheiro é `Decimal(12, 2)`. Data de lançamento e vencimento ficam como texto `AAAA-MM-DD`.

Toda leitura e escrita financeira usa o usuário do token, não o identificador enviado no corpo.

## Alternativas consideradas

- Colunas com prefixo húngaro. O banco ficaria igual ao JSON da tela, mas o prefixo é convenção de variável, não de tabela. A conversão na borda do banco foi a escolha.
- Saldo gravado em coluna e atualizado a cada lançamento. A soma e a coluna podem divergir. A soma das transações fica como única regra.
- Redis como cache de saldo e listas. O aplicativo já guarda essas consultas no TanStack Query. Duplicar o cache no Redis aumenta a invalidação sem mudar o que a tela mostra.

## Consequências assumidas

Cada model que ler o Prisma traduz a linha antes de devolver. Trocar o nome de uma coluna exige essa tradução, não uma mudança na tela. O Redis pode ser apagado sem perder lançamento. O cálculo do saldo entra no recorte de lançamentos, não nesta casca.
