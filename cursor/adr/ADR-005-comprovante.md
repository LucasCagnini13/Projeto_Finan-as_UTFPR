# ADR-005 — Arquivo do comprovante

Data: 2026-11-28
Status: aceita

## Contexto

O RF13 pede associar uma foto ou arquivo ao lançamento. O RF14 pede visualizar esse comprovante. Hoje o aplicativo escolhe uma imagem no aparelho e grava a URI local em `comprovanteUri`. Outro aparelho, o navegador e um novo login não abrem esse caminho.

A stack já fechada é PostgreSQL, Express e Prisma. Não há serviço de arquivo.

## Decisão

Decisão aceita em 2026-11-28: o arquivo fica em disco, na pasta `backend/uploads/`, fora do Git. A coluna `comprovanteUri` passa a guardar a chave do arquivo no servidor, não o caminho do celular.

O envio é `multipart` no endpoint que já anexa o comprovante. Limite de 2 MB. Tipos aceitos: JPEG e PNG. Arquivo maior, vazio ou de outro tipo responde 400.

A leitura é `GET` autenticado, só do dono do lançamento. Outra conta recebe 404, no mesmo critério de `backend/regras-acesso.md`. O aplicativo baixa os bytes com o token e mostra a imagem a partir desse download. O componente de imagem não recebe a URI do rolo da câmera como valor persistido.

## Alternativas consideradas

- Gravar os bytes em coluna `bytea`. Não cria pasta, e o backup do PostgreSQL cresce com cada foto. A view passaria a devolver base64 no JSON do lançamento.
- Serviço de objeto (S3 ou equivalente). É outra conta e outro serviço, fora da stack já decidida, para um comprovante de demonstração.
- Continuar com a URI local. Atende a tela no mesmo aparelho e falha o RF14 assim que a sessão muda de lugar.

## Consequências assumidas

A pasta `uploads/` precisa existir no ambiente e não entra no repositório. Apagar essa pasta perde as fotos e mantém o lançamento. Trocar de máquina na apresentação exige copiar a pasta ou anexar de novo.
