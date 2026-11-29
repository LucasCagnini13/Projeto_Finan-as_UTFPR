# Recorte 07 — Comprovante no servidor

Decisão proposta: [ADR-005](../adr/ADR-005-comprovante.md). Não implementar enquanto essa ADR estiver em proposta.

## Contexto

A pessoa anexa a foto de um comprovante ao lançamento e precisa ver essa foto de novo. O público é o usuário autenticado, no próprio lançamento. As pastas alvo são `backend/` e `frontend/`.

Requisitos: RF13 e RF14. Hoje a URI é a do aparelho e só abre naquela sessão local.

## Objetivo

A foto fica no servidor, ligada ao lançamento daquela conta, e a tela de detalhe mostra o arquivo guardado, também depois de entrar de outro lugar.

## Escopo

- Incluído:
  - Upload `multipart` no anexo de comprovante, com teto de 2 MB e tipos JPEG e PNG.
  - Arquivo em `backend/uploads/`, ignorado pelo Git.
  - `GET` autenticado do comprovante, restrito ao dono.
  - A tela baixa a imagem com o token e exibe. A URI do rolo deixa de ser o valor gravado.
  - Trocar a foto substitui a anterior. Lançamento sem foto continua com o estado vazio.
- Fora:
  - PDF e outros tipos.
  - Galeria de vários arquivos no mesmo lançamento.
  - Comprovante em lançamento de outra conta.
  - Serviço de objeto externo.

## Critérios de aceite

- [ ] Dado um JPEG de até 2 MB, quando a pessoa anexa no detalhe, então a foto aparece e um novo acesso ao mesmo lançamento ainda mostra a foto.
- [ ] Dado um arquivo acima de 2 MB ou que não seja JPEG nem PNG, quando ela anexa, então a API recusa e a foto anterior, se havia, permanece.
- [ ] Dado um lançamento sem comprovante, quando o detalhe abre, então a tela diz que não há comprovante e oferece anexar.
- [ ] Dado o token de outra conta, quando essa conta pede o arquivo, então a resposta é 404 e o arquivo não sai.
- [ ] Dado uma descrição longa e um valor alto no mesmo lançamento, quando a foto carrega, então o texto do detalhe continua legível.

## Dependências

- ADR-005 aceita.
- `PATCH /transacoes/:nId/comprovante` e `LancamentoDetalheScreen`.
- Regra de acesso por `usuarioId` do token.

## Arquivos previstos

- `backend/src/controllers/transacaoController.ts`
- `backend/src/services/TransacaoServico.ts`
- `backend/src/models/transacaoModel.ts`
- `backend/src/routes/transacaoRoutes.ts`
- `backend/.gitignore`
- `frontend/src/services/transacaoService.js`
- `frontend/src/screens/financas/LancamentoDetalheScreen.jsx`

## Estados

- Carregando: o detalhe indica que a foto está indo ou voltando.
- Erro: arquivo recusado, falha de rede no upload e falha ao baixar, com nova tentativa.
- Vazio: nenhum comprovante anexado.
- Extremo: imagem no limite de 2 MB e lançamento com texto longo.

## Evidências

- Conferência da rota: dono recebe o arquivo, outra conta recebe 404, tipo inválido recebe 400.
- A foto anexada no navegador aparece de novo depois de recarregar o detalhe.
