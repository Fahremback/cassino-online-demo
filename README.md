# OrbitVale Bet

Protótipo estático de interface, exclusivamente para homologação com créditos virtuais sem valor monetário. Não oferece cadastro, pagamentos, depósitos, saques, premiações, nem apostas reais.

- Abrir `index.html` no navegador ou executar `python -m http.server 8080`.
- Testar: `node app.test.cjs`.
- O lobby e seus três jogos locais não têm dependências externas, coleta de dados ou persistência. O saldo existe apenas na memória do navegador.
- Catálogo com busca por nome ou tipo, filtros por categoria, contagem de resultados e navegação dedicada a dispositivos móveis. Os nove jogos estão disponíveis gratuitamente.
- Validação de interface: `node --test arcade/browser.test.cjs` (Chrome, navegação, busca, filtros, seis tamanhos de tela e execução dos jogos do arcade).
- A biblioteca Arcade inclui seis experiências locais gratuitas, sem apostas ou pagamentos, com regras e artes adaptadas de Paidguy/casino (MIT). Teste: node --test arcade/engine.test.cjs.
- Publicação estática de jogos gratuitos, não comerciais. Não utilizar este código como backend financeiro. Não foram realizadas auditorias independentes.
- Marca OrbitVale Bet é provisória e não foi submetida a pesquisa de marca.
