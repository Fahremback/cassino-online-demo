# OrbitVale Bet — Arcade

Laboratório de jogos gratuito, sem apostas, pagamentos, carteira ou prêmios. Regras de cartas e amostragem adaptadas do projeto [Paidguy/casino](https://github.com/Paidguy/casino/tree/0e2c5317d0004488ec234f20c58c1fcceba3b7a0), sob licença MIT (ver LICENSE). Interface em JavaScript. O experimento de Plinko utiliza Matter.js 0.19.0, vendorizado localmente. Não incorpora o painel administrativo, recibos ou caixa simulados do original.

Poker de cinco cartas, High-Low e dados triplos são implementações locais próprias, sem apostas ou premiações. Testar: `node --test arcade/engine.test.cjs`. Jogos não certificados para operação comercial.


## Plinko físico

Adaptado de [Matter.js-Plinko-Game](https://github.com/Santhosh-S14/Matter.js-Plinko-Game/tree/6b702158b82d5e7bc1d0050e260fc270921381e3) (MIT, `vendor/LICENSE-MatterPlinko.txt`), com o motor Matter.js 0.19.0 e sua licença original no cabeçalho de `vendor/matter.js`. Sem valores monetários, multiplicadores, prêmios ou execução automática. A posição final é determinada pela simulação física, não por uma distribuição binomial ideal. Testar: `node --test arcade/plinko-physics.test.cjs`.
