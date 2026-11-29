# ADR-007 — Carteira sem custódia real

Data: 2026-11-28
Status: aceita

## Contexto

O RF25 pede consultar os investimentos ligados às instituições que a pessoa autorizou. O RF26 cita o Banco Central e a B3. O RF27 pede ativo, quantidade, valor investido e valor atual quando a integração os tiver.

Hoje os interruptores gravam a autorização e a lista filtra um catálogo único em `Investimento`, sem `usuarioId`. São posições de exemplo, iguais para toda conta que ligar o mesmo interruptor. O Banco Central e a B3 não entregam a custódia de uma pessoa a um aplicativo de disciplina: isso exige instituição participante, certificado e consentimento no Open Finance.

Cotações públicas também não são a posição da pessoa. Elas mudam o preço de mercado, não a quantidade que ela possui.

## Decisão

Decisão aceita em 2026-11-28: não haverá chamada ao Banco Central, à B3 nem a um Open Finance. A tela continua dizendo que a lista é uma carteira de exemplo.

O que muda no nosso banco: cada posição de exemplo passa a ter `usuarioId`. A autorização continua sendo o portão. Ligado o Banco Central, a pessoa vê só as linhas de exemplo daquela instituição na conta dela. O mesmo vale para a B3. Sem autorização, a lista fica vazia. O seed do professor recria as posições de exemplo nessa conta.

Ativo, quantidade, valor investido e valor atual continuam os campos já gravados. Nada é recalculado a partir de uma cotação externa.

## Alternativas consideradas

- Chamar a API pública do Banco Central ou uma cotação e apresentar o resultado como integração da carteira. O número pode ser real e a posição continua fictícia. A apresentação misturaria as duas coisas.
- Manter o catálogo global, sem `usuarioId`. Duas contas autorizadas veem os mesmos ativos. O RF25 fala nos investimentos da pessoa, e o catálogo compartilhado não separa as contas.
- Simular HTTP contra um endereço falso que devolve o seed. A rede extra não cria a instituição e dificulta o erro verdadeiro.

## Consequências assumidas

O RF26, no sentido de integração com a instituição, permanece fora deste projeto. O que a aula mostra é autorização, separação por conta e os quatro campos do RF27 em dados de exemplo. Perfil de investidor e recomendação continuam fora, como no recorte 04.
