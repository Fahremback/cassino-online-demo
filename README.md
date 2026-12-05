# OrbitVale Bet

Protótipo estático de interface, exclusivamente para homologação com créditos virtuais sem valor monetário. Não oferece cadastro, pagamentos, depósitos, saques, premiações, nem apostas reais.

- Abrir `index.html` no navegador ou executar `python -m http.server 8080`.
- Testar: `node app.test.cjs`.
- O lobby e seus três jogos locais não têm dependências externas nem coleta de dados. O saldo existe apenas na memória do navegador.
- Controles voluntários de pausa (cinco minutos) e encerramento da sessão em ambas as páginas; o estado é mantido no sessionStorage da aba quando disponível. Não substituem controles de autoexclusão de uma plataforma comercial.
- Testar os controles de sessão: `node --test session-control.test.cjs`.
- Verificação de integridade do catálogo, arquivos estáticos, navegação e isolamento de rede: `node --test quality.test.cjs`.
- Catálogo com busca por nome ou tipo, filtros por categoria, contagem de resultados e navegação dedicada a dispositivos móveis. Os doze jogos estão disponíveis gratuitamente.
- Validação de interface: `node --test arcade/browser.test.cjs` (Chrome, navegação, busca, filtros, seis tamanhos de tela e execução dos doze jogos).
- A biblioteca Arcade inclui nove experiências locais gratuitas, sem apostas ou pagamentos: cinco adaptadas de Paidguy/casino (MIT), um experimento de Plinko com motor Matter.js (MIT), além de Poker de cinco cartas, High-Low e dados triplos com implementação própria. Testes: `node --test arcade/engine.test.cjs arcade/plinko-physics.test.cjs`.
- Publicação estática de jogos gratuitos, não comerciais. Não utilizar este código como backend financeiro. Não foram realizadas auditorias independentes.
- Marca OrbitVale Bet é provisória e não foi submetida a pesquisa de marca.
