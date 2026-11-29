# Backend — Projeto Finanças UTFPR

API REST em **TypeScript**, **Node.js** e **Express**, com **Prisma** para o banco, organizada em **MVC**. Serviços compartilhados e o client do Prisma são **Singleton**.

Antes de criar rota, model ou service, leia [`../cursor/AGENTS.md`](../cursor/AGENTS.md), [`../cursor/desenvolvimento-ia.md`](../cursor/desenvolvimento-ia.md) e [`../cursor/padroes.md`](../cursor/padroes.md).

A persistência está em [`../cursor/adr/ADR-003-persistencia.md`](../cursor/adr/ADR-003-persistencia.md): PostgreSQL é a fonte dos dados, Redis guarda só o que expira, e a coluna não usa prefixo húngaro.

---

## Como rodar

O PostgreSQL é o que já está instalado na máquina. O banco usado pela API é `financasMobile`, em `localhost:5432`. Não há container.

O Redis no Windows vem deste pacote e fica em `localhost:6379`:

```powershell
winget install --id taizod1024.redis-windows-fork -e
redis-server
```

Na pasta `backend/`:

```bash
npm install
```

Copie o exemplo de ambiente. No PowerShell:

```powershell
Copy-Item .env.example .env
```

Troque `COLOQUE_A_SENHA` em `backend/.env` pela senha desse PostgreSQL. O arquivo `.env` não entra no git.

Depois:

```bash
npx prisma migrate dev
npx prisma db seed
npm run dev
```

O seed cria a conta `professor@email.com` com a senha `123456` e a carteira da referência. Rodar de novo não duplica os lançamentos. As regras de quem pode ver cada dado estão em [`regras-acesso.md`](./regras-acesso.md).

`GET http://localhost:3000/saude` responde `lSucesso: true` quando o PostgreSQL e o Redis estão alcançáveis. Se um dos dois não responder, a rota devolve 503 e diz qual falhou.

Conta e sessão, com senha em hash. O token de redefinição fica no Redis por 15 minutos e também volta na resposta, porque não há envio de e-mail. Sair grava o identificador do JWT no Redis até ele expirar.

- `POST /usuarios`
- `POST /usuarios/autenticar`
- `POST /usuarios/senha/recuperar`
- `POST /usuarios/senha/redefinir`
- `GET /usuarios/atual` e `PUT /usuarios/atual`, com `Authorization: Bearer`
- `POST /usuarios/sair`, com `Authorization: Bearer`
- `GET /saldo`, `GET /categorias`, `POST /categorias`
- `GET /transacoes`, `POST /transacoes`, `GET /transacoes/:nId`, `PUT /transacoes/:nId`, `DELETE /transacoes/:nId`
- `PATCH /transacoes/:nId/comprovante`
- `GET /pagamentos`, `POST /pagamentos`, `GET /pagamentos/:nId`, `POST /pagamentos/:nId/quitar`
- `GET /rendas` e `POST /rendas`
- `GET /investimentos`, `PUT /investimentos/autorizacao` e `GET /investimentos/:nId`
- `POST /leituras/imagem` e `POST /leituras/audio`, com o arquivo no campo `cArquivo`

Todas pedem `Authorization: Bearer`. O saldo soma os lançamentos da conta e ignora os marcados como somente exibição. O lançamento de outra conta responde 404.

---

## Decisões

| Tema | Escolha |
| --- | --- |
| Linguagem | TypeScript |
| Runtime | Node.js |
| Framework HTTP | Express |
| ORM | Prisma |
| Organização | MVC |
| Instância única | Singleton |
| Nomenclatura | Hungarian + `entidadeAcao` |

A API é a dona da regra de negócio. O aplicativo apenas envia dados e mostra o resultado.

---

## Estrutura MVC

```text
backend/
├── .env.example
├── prisma/
│   └── schema.prisma
└── src/
    ├── controllers/    # C — entrada e saída HTTP
    ├── models/         # M — persistência com Prisma
    ├── views/          # V — montagem do JSON
    ├── services/       # regras de negócio + singletons
    ├── routes/         # declaração das URLs
    └── middlewares/    # erro e rota inexistente
```

### Papel de cada camada

| Camada | Faz | Não faz |
| --- | --- | --- |
| Route | liga verbo + caminho ao controller | validar saldo ou falar com o banco |
| Controller | lê `req`, chama service, devolve `res` | escrever `prisma.transacao.findMany` |
| Service | valida, calcula, orquestra | formatar JSON de resposta |
| Model | CRUD via Prisma | decidir se o usuário pode ver o dado |
| View | padroniza o payload (`oResposta`) | alterar banco |

Fluxo de uma requisição:

```text
rota → controller → service → model/Prisma → view → JSON
```

---

## Singleton

Usamos Singleton quando só pode existir uma instância viva no processo: Prisma Client, configuração e services de domínio.

```ts
class PrismaServico {
    static oInstancia: PrismaClient | null = null;

    static obterInstancia() {
        if (!PrismaServico.oInstancia) {
            PrismaServico.oInstancia = new PrismaClient();
        }

        return PrismaServico.oInstancia;
    }
}

export const oPrisma = PrismaServico.obterInstancia();
```

O mesmo padrão vale para services:

```ts
class TransacaoServico {
    static oInstancia: TransacaoServico | null = null;

    static obterInstancia() {
        if (!TransacaoServico.oInstancia) {
            TransacaoServico.oInstancia = new TransacaoServico();
        }

        return TransacaoServico.oInstancia;
    }

    async transacaoListar(nUsuarioId: number) {
        return transacaoModel.transacaoListar(nUsuarioId);
    }
}

export const oTransacaoServico = TransacaoServico.obterInstancia();
```

Não instancie `new PrismaClient()` dentro de controller, model ou rota.

---

## Exemplo MVC no domínio financeiro

### Rota

```ts
oRota.get("/transacoes", oTransacaoController.transacaoListar);
oRota.post("/transacoes", oTransacaoController.transacaoCriar);
```

### Controller

```ts
async function transacaoListar(oRequisicao: Request, oResposta: Response) {
    const nUsuarioId = Number(oRequisicao.usuario.nId);
    const mTransacoes = await oTransacaoServico.transacaoListar(nUsuarioId);

    return oResposta.json(transacaoListaFormatar(mTransacoes));
}
```

### Model

```ts
async function transacaoListar(nUsuarioId: number) {
    return oPrisma.transacao.findMany({
        where: { usuarioId: nUsuarioId }
    });
}
```

### View

```ts
function transacaoListaFormatar(mTransacoes: OTransacao[]) {
    return {
        lSucesso: true,
        mDados: mTransacoes
    };
}
```

Nomes de métodos continuam `entidade + ação` em todas as camadas: `transacaoListar`, `transacaoCriar`, `usuarioBuscar`, `saldoCalcular`.

---

## Prisma

O schema fica em `backend/prisma/schema.prisma`. Models do banco usam nomes de domínio claros (`Usuario`, `Transacao`, `Categoria`).

As colunas não usam prefixo húngaro (`id`, `usuarioId`, `descricao`, `entrada`). A model ou a view converte para `nId`, `nUsuarioId`, `cDescricao` e `lEntrada`. O restante da API não lê o nome da coluna.

Comandos previstos:

```bash
npx prisma migrate dev
npx prisma generate
npx prisma studio
```

---

## Nomenclatura no backend

```ts
function usuarioBuscar(nId: number) {}
function usuarioCriar(oUsuario: OUsuario) {}
function transacaoListar(nUsuarioId: number) {}
function saldoCalcular(mTransacoes: OTransacao[]) {}
```

```ts
const nUsuarioId = 10;
const cEmail = "lucas@utfpr.edu.br";
const lAtivo = true;
const mTransacoes = [];
const oResposta = { lSucesso: true, mDados: mTransacoes };
```

---

## Variáveis de ambiente

Crie `backend/.env` a partir de um `.env.example`. Nunca commite senha, connection string real ou secret de JWT.

Nomes sugeridos:

```text
DATABASE_URL=
REDIS_URL=
PORT=
JWT_SECRET=
JWT_EXPIRA=
SMTP_HOST=
SMTP_PORT=
SMTP_USUARIO=
SMTP_SENHA=
SMTP_DE=
GEMINI_API_KEY=
GEMINI_MODELO=gemini-3.5-flash-lite
```

`SMTP_HOST` e `SMTP_DE` enviam o código de redefinição de senha. Sem eles, a recuperação responde que o e-mail não está configurado e não devolve o código. Na demonstração, use uma caixa de captura (Mailtrap ou equivalente). O comprovante fica em `backend/uploads/`, fora do Git.

`GEMINI_API_KEY` lê a foto de um boleto ou de um PIX e também um áudio de até 30 segundos. A resposta é uma proposta de conta, entrada ou saída. Sem a chave, a leitura responde que não está configurada. Um QR de PIX com valor e nome é lido no servidor e não chama o modelo. Nada é gravado até a pessoa salvar o formulário.

---

## Checklist antes de abrir PR

- [ ] A rota só aponta para o controller?
- [ ] O controller não acessa o Prisma diretamente?
- [ ] Service e Prisma Client são singleton?
- [ ] A view só formata resposta?
- [ ] Funções usam `entidadeAcao`?
- [ ] Variáveis usam Hungarian Notation?
- [ ] Nenhum dado sensível entrou no commit?
