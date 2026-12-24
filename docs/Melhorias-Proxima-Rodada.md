# Melhorias para a próxima rodada

O que ficou para depois da versão **1.10.0**. São **4 itens**, do mais importante para o menos importante. Nenhum deles impediu a publicação.

Dos 9 itens da lista anterior, 8 foram feitos na 1.10.0 (o que mudou está no [histórico dos requisitos](Requisitos-Patinhas-do-Lar.md#13-histórico)). Só o teste em aparelho de verdade continua aberto, porque precisa de alguém com o celular na mão.

## Antes de começar

- Abrir o app: `npm start`. Testes: `npm test` (90). Verificação geral: `npm run check`. Montar: `npm run build`.
- `sw.js` é gerado pelo `npm run sw`; não edite à mão. Ele leva a soma de cada arquivo: rode o comando depois de qualquer mudança no app, ou ninguém recebe a versão nova.
- Toda mudança vale em português e inglês, nos tamanhos 360×640, 390×844, 820×1180 e 1280×800, e com o celular deitado (844×390 e 740×360).
- Skills: use sempre `context-economy` antes de capturas de tela e arquivos grandes.

## Resumo

| Nº | Melhoria | Prioridade | Tamanho | Skills |
|---|---|---|---|---|
| 1 | Conferir em iPhone, iPad e Android de verdade | Alta | M | context-economy, run |
| 2 | Avisar quem joga no Safari do iPhone sem instalar | Média | P | context-economy, run, code-review |
| 3 | Limite por aparelho para criar famílias no servidor | Baixa | P | context-economy, security-review |
| 4 | Nomes de 15 e 16 letras em telas de 320 px | Baixa | P | context-economy, run |

Tamanho: P = pequeno, M = médio, G = grande.

## 1. Conferir em iPhone, iPad e Android de verdade

- **O que falta:** ninguém usou o app com o dedo num aparelho e anotou o resultado. Tudo abaixo foi conferido no computador, com toque simulado, no Chrome 159 e no motor do Safari (WebKit 26.5, com o tamanho e a identificação de um iPhone 13 e de um iPad Pro):
  - os 10 jogos até o fim, os 8 brinquedos do parque, a Loja e as telas principais;
  - a família online no servidor publicado, com quatro aparelhos simulados: criar, entrar com o código e com o convite, juntar a criança que já jogava, aprovar de um aparelho para o outro, ficar sem internet e voltar, desconectar e apagar;
  - o app guardado no aparelho e aberto com o servidor desligado;
  - a atualização com um toque, com os mesmos dados, mesmo quando a rede ainda entrega o arquivo antigo;
  - o som ligado depois do primeiro toque;
  - o campo à vista e o Salvar funcionando com o teclado aberto;
  - o entalhe da câmera, com o iPhone em pé e deitado (só no Chrome).
- **Como conferir:** em cada aparelho, marcar o que passou e anotar o que falhou, com foto.

| Conferir | iPhone | iPad | Android |
|---|---|---|---|
| Instalar o app, ligar o modo avião e abrir | ☐ | ☐ | ☐ |
| Ouvir o som depois do primeiro toque, e de novo depois de bloquear e desbloquear a tela | ☐ | ☐ | ☐ |
| Escrever o nome de uma tarefa vendo o campo, e Salvar com o teclado aberto | ☐ | ☐ | ☐ |
| Virar o celular de lado na Casa, num jogo e no fim do jogo: nada embaixo do entalhe, botões à vista | ☐ | ☐ | ☐ |
| Jogar os 10 jogos até o fim (a corrida pede toques rápidos) | ☐ | ☐ | ☐ |
| Brincar nos 8 brinquedos do parque (o balanço pede toques rápidos) | ☐ | ☐ | ☐ |
| Decorar a casa de um pet e abrir uma caixa | ☐ | ☐ | ☐ |
| Marcar uma tarefa num aparelho e aprovar no outro: a estrela chega em até 1 minuto | ☐ | ☐ | ☐ |
| Receber a versão seguinte pela janela “Versão nova!”, com os mesmos dados | ☐ | ☐ | ☐ |
| Voltar do Android: jogo (pausa) → Brincar → Casa → “Quem vai jogar?” → fecha o app; fecha uma janela aberta; não abre a área dos pais | — | — | ☐ |
| Trocar o ícone antigo pelo caminho de Ajustes → Sobre o app | ☐ | ☐ | ☐ |
| Usar as telas principais com o leitor de tela (VoiceOver ou TalkBack), que nunca foi testado | ☐ | ☐ | ☐ |

- **Também com pessoas:** mostrar a figura nova da esponja (Tarefas → Lavar a louça), sem a legenda. A meta é 4 de 5 pessoas dizerem “esponja”.
- **Pronto quando:** os três aparelhos passam em tudo.
- **Conhecimento:** teste em aparelho real, Safari do iOS, PWA.

## 2. Avisar quem joga no Safari do iPhone sem instalar

- **O que acontece:** o Safari apaga os dados de um site depois de 7 dias de uso do navegador sem ninguém abrir aquele site. Os dados do app ficam no aparelho, então uma família que joga no Safari sem instalar e passa uma semana sem abrir o app pode perder as estrelas. O app instalado na Tela de Início fica fora dessa regra ([explicação do WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)), e a família online guarda uma cópia no servidor.
- **Onde:** `src/js/ui/pwa.js` (já sabe se o app está instalado e mostra o passo a passo do iPhone), Início dos pais em `src/js/ui/screens/parents/panel.js`.
- **Sugestão:** no iPhone e no iPad, com o app aberto no Safari e a família online desligada, mostrar no Início dos pais um cartão curto: “Instale o app para não perder as estrelas”, com o botão que já existe.
- **Pronto quando:** o cartão aparece só nesse caso, some depois de instalar ou de ligar a família online, e não aparece no Android nem no computador.
- **Conhecimento:** PWA, regras de armazenamento do Safari.

## 3. Limite por aparelho para criar famílias no servidor

- **O que acontece:** o servidor aceita até 1.000 famílias novas por dia, somando todo mundo. Uma pessoa mal-intencionada poderia gastar esse total sozinha, e ninguém mais criaria família naquele dia. Quem já tem família não é afetado, e nenhum dado fica exposto: o servidor só guarda texto cifrado.
- **Onde:** `LIMITS.familiesPerDay` em `cloud/api.mjs`, `cloud/worker.mjs` e o painel do Cloudflare.
- **Sugestão:** uma regra de limite por endereço de internet para `POST /v1/families` (por exemplo, 10 por hora), feita no Cloudflare, sem guardar o endereço no banco.
- **Pronto quando:** a décima primeira criação seguida do mesmo endereço recebe “tente mais tarde”, e outra rede continua criando.
- **Conhecimento:** Cloudflare Workers, limites de uso.

## 4. Nomes de 15 e 16 letras em telas de 320 px

- **O que acontece:** desde a 1.10.0, o nome da criança pode ter 16 letras e aparece inteiro em todas as telas a partir de 360 px de largura. Em aparelhos de 320 px (iPhone SE de 2016), nomes de 15 e 16 letras ainda terminam em reticências na Casa.
- **Onde:** `fitName` em `src/js/ui/screens/home.js` e `.hud .nm` em `src/styles/screens/home.css`.
- **Sugestão:** nessas telas, deixar o nome ocupar a linha toda, com os botões embaixo.
- **Pronto quando:** “Maria Fernanda S” aparece inteiro em 320×568.
- **Conhecimento:** CSS responsivo.
