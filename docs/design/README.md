# Task Day Hero · pasta do designer

Material para redesenhar as telas do app (versão 1.10.0): os prints de cada tela, o fluxo com setas e as regras visuais que o código usa hoje.

| Arquivo | O que é |
|---|---|
| [`fluxo.html`](fluxo.html) | Página com o fluxo das telas e as setas. Abra no navegador; clique numa tela para ver o print grande. |
| [`fluxo.png`](fluxo.png) | A mesma página como imagem, para colar no Figma ou num quadro. |
| [`telas/`](telas/) | 56 prints de celular (390 × 844 pt, salvos em 2×). |

![Fluxo das telas](fluxo.png)

## A ideia principal: quem usa este aparelho?

O app é o mesmo para pais e crianças. O que muda é o **modo do aparelho**, escolhido no fim da criação da família (tela 13) e trocado depois na área dos pais, em Ajustes → "De quem é este aparelho" (tela 20).

| Modo | Para quem | Abre em | Como os pais entram | Como volta para as crianças |
|---|---|---|---|---|
| **Pais e crianças** | Um celular ou tablet para todos | Quem vai jogar? (15) | Botão Pais + PIN (17) | Botão Crianças na área dos pais |
| **Só dos pais** | Celular do pai ou da mãe, família online | PIN dos pais (22) | Já abre no PIN | Não volta: o botão vira Trancar |
| **Da criança** | Celular ou tablet da criança, família online | Casa da criança (26) | Botão Pais + PIN | Botão Crianças |

O modo é escolhido sozinho quando faz sentido: quem entra com o código como criança fica no modo da criança; quem entra como pai fica no modo dos pais.

## Os fluxos (com setas)

As setas cheias levam à próxima tela; as tracejadas voltam para uma tela anterior.
O Voltar do Android e a seta do navegador andam dentro do app: fecham a janela aberta, pausam o jogo (31b), fazem o mesmo que o Voltar de cada tela e, na primeira tela do aparelho, fecham o app.

**1 · Criar a família** (celular dos pais, primeiro uso)
00 Abertura → 01 Boas-vindas → *Sou pai ou mãe* → 02 Família nova ou existente → *Criar uma família nova* → 03 Criar família → *Criar o PIN* → 04 PIN (duas vezes) → 05 Pergunta de segurança → 06 Crianças (vazio) → *+ Adicionar uma criança* → 07 Nome → 08 Visual → 09 Pet → 10 Pronta → 11 Lista de crianças → *Próximo* → 12 Modelos de tarefas → *Adicionar as marcadas* → 13 Onde as crianças vão jogar?

**2 · Um aparelho para todos**
13 → *Aqui, neste aparelho* → 14 Dicas → 15 Quem vai jogar? → *toca no rostinho* → 16 Casa da criança → *Pais* → 17 PIN → 18 Aprovar (se há tarefas esperando) → 19 Início dos pais → *Crianças* ⇢ 16

**3 · Celular dos pais** (família online)
13 → *Cada criança no próprio aparelho* → 21 Código da família → *abrir o app de novo* → 22 PIN dos pais → 23 Início → *Trancar* ⇢ 22

**4 · Celular da criança**
01 → *Sou criança* → 24 Código da família → *Entrar* → 25 Quem joga aqui? → *Pronto* → 26 Casa da criança

**5 · Área dos pais: uma aba para cada assunto**
19 Início → *Tarefas* → 27 → *Prêmios* → 39 → *Família* → 40 → *Relatório* → 41 → *Ajustes* → 42

**6 · As tarefas de cada criança e os modelos**
27 Tarefas → *toca no nome da criança* → 27b Tarefas de uma criança → *Modelos* → 28 Modelos → *Adicionar as marcadas* ⇢ 27b

**7 · Brincar, ganhar moedas e vestir o pet**
16 Casa da criança → *Brincar* → 29 Brincar → *toca num jogo* → 32 Bloquinhos (ou outro jogo) → *fim da partida* → 35 Fim de jogo → *Loja* → 36 Loja → *toca num item* → 37 Comprar → 38 Pet vestido

**8 · Criança que já joga entra na família**
43 Quem vai jogar? → *Entrar em uma família* → 17 PIN deste aparelho → 24 Código da família → 44 Quem entra → *Entrar na família* → 26 Casa da criança

**9 · Jogos: o que os pais decidem**
42 Ajustes → *Jogos* → 34 Quando jogar → *Depois das tarefas* → 30 Primeiro as tarefas → *a criança marca as tarefas* → 29 Brincar

**10 · A casa e o parque do pet**
16 Casa da criança → *Decorar* → 45 Decorar → *Pronto* ⇢ 16 → *Brincar* → 29 Brincar → *Parque* → 46 Parque → *3 toques num brinquedo* → 51 Subiu de nível

## As telas

| # | Print | Tela | Para que serve | Código |
|---|---|---|---|---|
| 00 | [print](telas/00-abertura.png) | Abertura | Ícone, nome e barra enquanto o app carrega, na cor da tela de abertura do sistema | `index.html`, `.boot` em `src/styles/screens/start.css` |
| 01 | [print](telas/01-boas-vindas.png) | Boas-vindas | Pergunta quem usa o aparelho: pai/mãe ou criança | `src/js/ui/screens/welcome.js` |
| 02 | [print](telas/02-familia-nova-ou-existente.png) | Família nova ou existente | Criar uma família ou entrar numa que já existe | `src/js/ui/device.js` |
| 03 | [print](telas/03-criar-familia.png) | Vamos criar a família | Pede o nome da família e explica o PIN | `src/js/ui/screens/setup.js` |
| 04 | [print](telas/04-pin.png) | Criar o PIN | PIN de 4 números, digitado duas vezes | `setup.js` |
| 05 | [print](telas/05-pergunta-seguranca.png) | Pergunta de segurança | Para criar um PIN novo se esquecer | `setup.js` |
| 06 | [print](telas/06-criancas-vazio.png) | Quem são as crianças? (vazio) | Cadastra as crianças, ou segue para o código se a criança já joga no aparelho dela | `setup.js` |
| 07 | [print](telas/07-crianca-nome.png) | Criança: nome | Assistente, passo 1 | `src/js/ui/screens/wizard.js` |
| 08 | [print](telas/08-crianca-visual.png) | Criança: visual | Menina ou menino e o rostinho | `wizard.js` |
| 09 | [print](telas/09-crianca-pet.png) | Criança: primeiro pet | Escolhe o bichinho | `wizard.js` |
| 10 | [print](telas/10-crianca-pronta.png) | Criança pronta | Fim do assistente | `wizard.js` |
| 11 | [print](telas/11-criancas-lista.png) | Lista de crianças | Adicionar outra ou seguir | `setup.js` |
| 12 | [print](telas/12-modelos-de-tarefas.png) · [inteira](telas/12b-modelos-de-tarefas-inteira.png) | Modelos de tarefas | 60 tarefas prontas para marcar, separadas por idade e por grupo; “Todos” marca para todas as crianças, e cada nome abre a lista de uma | `src/js/ui/screens/parents/templates.js` |
| 13 | [print](telas/13-onde-jogam.png) | Onde as crianças vão jogar? | Escolhe o modo do aparelho | `setup.js` |
| 14 | [print](telas/14-dicas.png) | Dicas para os pais | Ensina a trocar entre a visão das crianças e a dos pais | `setup.js` |
| 15 | [print](telas/15-quem-vai-jogar.png) | Quem vai jogar? | Visão das crianças num aparelho só | `src/js/ui/screens/players.js` |
| 16 | [print](telas/16-casa-da-crianca.png) | Casa da criança | A casa, a meta do dia e o botão Pais | `src/js/ui/screens/home.js` |
| 16b | [print](telas/16b-tarefas-do-dia.png) | Tarefas do dia | Cada tarefa com a figura em pixel art; ao marcar, a linha pula e solta confete | `home.js`, figuras em `art/tasks.png` |
| 17 | [print](telas/17-pin-dos-pais.png) | PIN dos pais | Entrada na visão dos pais | `src/js/ui/screens/parents/pin.js` |
| 18 | [print](telas/18-aprovar.png) | Aprovar tarefas | Abre primeiro quando há tarefas esperando | `parents/approve.js` |
| 19 | [print](telas/19-painel.png) | Área dos pais: Início | O que pede atenção, o dia de cada criança e a semana (print da página inteira) | `parents/panel.js` |
| 20 | [print](telas/20-este-aparelho.png) | De quem é este aparelho | Troca o modo do aparelho e liga ou desliga o PIN ao abrir | `src/js/ui/device.js` |
| 21 | [print](telas/21-familia-online-codigo.png) | Aba Família, com o código | Nome, crianças, código e convite para os outros aparelhos | `src/js/ui/family.js` |
| 22 | [print](telas/22-celular-dos-pais-pin.png) | Celular dos pais: PIN | Celular dos pais sempre abre aqui | `device.js` + `parents/pin.js` |
| 23 | [print](telas/23-celular-dos-pais-painel.png) | Celular dos pais: Início | Botão Trancar no lugar de Crianças | `parents/panel.js` |
| 24 | [print](telas/24-crianca-codigo.png) | Código da família | No aparelho da criança | `family.js` |
| 25 | [print](telas/25-quem-joga-aqui.png) | Quem joga aqui? | Escolhe a criança deste aparelho | `family.js` |
| 26 | [print](telas/26-celular-da-crianca.png) | Celular da criança | Abre direto na casa dela | `home.js` |
| 27 | [print](telas/27-tarefas.png) | Aba Tarefas | Lista, modelos e regras do dia (meta e folga) | `parents/tasks.js` |
| 27b | [print](telas/27b-tarefas-de-uma-crianca.png) | Tarefas de uma criança | Todas as tarefas com caixinhas: um toque dá ou tira só dela; o lápis edita | `parents/tasks.js` |
| 28 | [print](telas/28-modelos-no-painel.png) | Modelos de tarefas | Os mesmos modelos, a qualquer hora; aqui, a lista de uma criança | `parents/templates.js` |
| 29 | [print](telas/29-brincar.png) | Brincar | O parque e os 10 jogos, em dois grupos, com o recorde de cada um | `src/js/ui/games/play.js` |
| 30 | [print](telas/30-brincar-depois-das-tarefas.png) | Primeiro as tarefas | A área trancada até a criança marcar as tarefas do dia | `games/play.js` |
| 31 | [print](telas/31-jogo-da-velha.png) | Jogo da velha | O rosto da criança contra o pet; rodadas na mesma tela | `games/ttt.js` |
| 31b | [print](telas/31b-pausa.png) | Pausa | Aparece com o Voltar do Android; outro Voltar sai do jogo | `games/play.js`, `src/js/ui/back.js` |
| 32 | [print](telas/32-bloquinhos.png) | Bloquinhos | Peças que caem; botões, gestos ou teclado | `games/blocks.js` |
| 33 | [print](telas/33-damas.png) | Damas | Regras brasileiras; só brilham as peças que podem jogar | `games/checkers.js` |
| 34 | [print](telas/34-pais-jogos.png) | Pais: quando jogar | Sempre, depois das tarefas ou desligados | `games/play.js` |
| 35 | [print](telas/35-fim-de-jogo.png) | Fim de jogo | Resultado, moedas ganhas, recorde e “Jogar de novo” | `games/play.js` |
| 36 | [print](telas/36-loja.png) | Loja | Prateleiras de comidas, roupas dos pets, acessórios da criança e casa (enfeites e cenários), com o preço em moedas | `src/js/ui/screens/shop.js` |
| 37 | [print](telas/37-loja-comprar.png) | Loja: comprar | O pet experimenta a roupa; mostra o preço ou quantas moedas faltam | `shop.js` |
| 38 | [print](telas/38-pet-vestido.png) | Casa com o pet vestido | Cabeça, pescoço e costas ao mesmo tempo | `home.js` |
| 39 | [print](telas/39-premios.png) | Aba Prêmios | Pote da Família, multiplicador e vales | `parents/rewards.js` |
| 40 | [print](telas/40-familia.png) | Aba Família | Nome da família, crianças e família online | `family.js` |
| 41 | [print](telas/41-relatorio.png) | Aba Relatório | Gráficos de 7, 30 ou 90 dias | `parents/report.js` |
| 42 | [print](telas/42-ajustes.png) | Aba Ajustes | Aparelho, jogos, PIN, backup e créditos | `parents/panel.js` |
| 43 | [print](telas/43-entrar-em-uma-familia.png) | Entrar em uma família | Cartão para quem já joga neste aparelho | `players.js` |
| 44 | [print](telas/44-quem-entra.png) | Quem entra | O que vai junto e, se preciso, quem é a criança na família | `family.js` |
| 45 | [print](telas/45-decorar.png) | Decorar a casa | Arrasta, vira e guarda os enfeites; a outra aba troca o cenário. Cada pet tem a própria casa | `src/js/ui/screens/decor.js` |
| 46 | [print](telas/46-parque.png) | Parque | 8 brinquedos para usar com o pet; os irmãos do aparelho passeiam por lá | `games/park.js` |
| 47 | [print](telas/47-empurra-caixa.png) | Empurra-caixa | 39 fases vistas de cima; setas, deslizar ou tocar no lugar | `games/boxes.js` |
| 48 | [print](telas/48-cobrinha.png) | Cobrinha | Come as frutas do menor número para o maior e entra na toca | `games/snake.js` |
| 49 | [print](telas/49-pescaria.png) | Pescaria | O pedido fica no balão do pet; um toque na água joga o anzol | `games/fishing.js` |
| 50 | [print](telas/50-corrida.png) | Corrida de pets | Um botão só: pula as barreiras e nada na piscina | `games/race.js` |
| 51 | [print](telas/51-subiu-de-nivel.png) | Subiu de nível | As moedas do nível e o brinquedo que abriu no parque | `src/js/ui/components.js` |

Os estilos ficam em `src/styles/` (`base.css`, `components.css`, `layout.css` e um arquivo por grupo de telas em `screens/`).

## Regras visuais de hoje

**Cores** (variáveis em `src/styles/base.css`; a área dos pais troca algumas em `.adults`)

| Variável | Crianças | Pais | Uso |
|---|---|---|---|
| `--bg` | `#FBE7C4` | `#EDF1F4` | Fundo da tela (nas crianças, quadriculado com `--bg2`) |
| `--card` | `#FFFDF5` | `#FFFFFF` | Cartões e folhas |
| `--ink` | `#2E1D29` | `#26303D` | Texto e contorno escuro |
| `--muted` | `#6B5147` | `#54606E` | Texto de apoio |
| `--line` / `--rim` | `#EBD2A8` / `#6B3F28` | `#D5DEE6` / `#5C6E84` | Sombra de baixo e contorno dos cartões |
| `--gold` | `#FFC53D` | | Recompensa e botão principal das crianças |
| `--teal` / `--teal-soft` | `#1C6660` / `#D9F5EC` | | Links, foco e opção escolhida |
| `--navy` | `#34507F` | | Cabeçalho e botões da área dos pais, aba aberta |
| `--rose` | `#C2456E` | | Destaque de evento |
| `--common` … `--seasonal` | uma cor por raridade | | Borda dos itens e etiquetas |

**Letras**
- Títulos e botões grandes: fonte pixel "NA" (`assets/fonts/ninja-adventure.woff2`), sempre em maiúsculas e em múltiplos de 9 px (18, 27, 36, 45, 54), para os pixels ficarem retos.
- Texto corrido: fonte arredondada do sistema (`ui-rounded`, Nunito, Segoe UI, Roboto), 16 px.

**Formas**
- Moldura em degraus de 2 px feita de sombras (`.card`, `.btn`, `.ibtn`…): cor (`--c`), luz em cima (`--hi`), sombra embaixo (`--lo`), contorno (`--ln`) e espessura (`--lip`). Ela passa 4 px para fora da caixa, daí a margem.
- Botão grande: 56 px de altura, e afunda 4 px no toque. Alvos de toque têm no mínimo 48 px.
- Etiquetas, barras e balões usam uma moldura menor, de um degrau.
- Nada de emoji na interface: os ícones são pixel art (`art/ui/`, 16 px de arte = 32 px na tela).

**Pixel art**
- Densidade 2: `--s: 4` mostra 1 pixel da arte em 2 px da tela, `6` em 3 e `8` em 4. Tudo o que aparece junto numa cena usa a mesma escala (`--ps`), sempre par.
- Os cenários são pintados em canvas (`src/js/ui/scenery.js` e `ui/games/scenes.js`) e mudam com a hora do dia: dia, entardecer e noite.
- Os pets e a criança seguem um relógio só (`src/js/ui/petplay.js`): cada um respira, pisca e reage no seu ritmo, e o acessório acompanha a cabeça quadro a quadro.

**Duas áreas com cara diferente**
- **Crianças**: cada tela abre com uma faixa de cenário, o companheiro e um balão; botões grandes, poucas palavras e muitos ícones.
- **Pais**: as mesmas peças em cinza-azulado, com cabeçalho e menu azuis e telas mais densas (listas, gráficos, formulários).

## Pontos para o designer olhar

1. **Tela 01**: as duas escolhas (pai/mãe ou criança) precisam ficar óbvias para quem abre o app pela primeira vez.
2. **Tela 13**: é a decisão mais importante do começo. O texto de cada opção ainda está longo.
3. **Telas 12 e 28**: a lista de modelos é comprida (cerca de 15 tarefas por idade). Vale testar grupos que abrem e fecham, ou ícones maiores.
4. **Botão Pais** (16 e 26): tem que ser fácil para o adulto achar e sem graça para a criança.
5. **Área dos pais (19, 27, 39 a 42)**: era uma página só e virou 6 abas na 1.7.0. Vale olhar se o nome de cada aba diz logo o que tem dentro.
6. **Jogos (29 a 35 e 46 a 50)**: cada jogo tem cenário próprio na tela toda, com o pet participando. Vale olhar o espaço das cartas da memória nos celulares pequenos.
7. **Telas largas**: o app também roda no computador e no tablet. Os prints são de celular. A coluna das crianças vai até 540 px (640 px em telas grandes) e as telas largas dos pais vão até 1080 px.

## Como refazer os prints

1. Rode o servidor local: `node tools/serve.mjs 5199`.
2. Rode `tools/design-shots.js` no Playwright (no Playwright MCP: `browser_run_code_unsafe` com o arquivo). Ele cria uma família de teste (Ana e Leo num aparelho; Bia na família online) e salva os prints em `telas/`, num celular de 390 × 844 em 2×. Depois apague `.cloud-dev.json`.
3. Gere a página do fluxo com `python3 tools/design_flow.py` e faça um print da página inteira de `http://localhost:5199/docs/design/fluxo.html`, com 1400 px de largura, para `fluxo.png`.
