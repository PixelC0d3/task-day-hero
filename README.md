# Task Day Hero (Patinhas do Lar)

![Task Day Hero](docs/itch/img/hero.png)

Tarefas de casa viram aventura: a criança marca o que fez, os pais aprovam, e ela ganha
estrelas, pets brasileiros, caixas surpresa, troféus e um Pote da Família para dividir
com os irmãos. Funciona no celular, no tablet e no PC, instala como app (PWA) e roda
sem internet. Português do Brasil e inglês.

**Para as crianças:** escolhem o rosto, marcam as tarefas do dia e abrem a caixa surpresa.

![Quem vai jogar, o dia da criança e a caixa surpresa](docs/itch/img/01-kids.png)

Cada tarefa tem uma figura em pixel art, igual em qualquer aparelho, e as ações têm animações curtas:
a tarefa marcada pula e solta confete, o pet pula com um coração (também quando a criança toca nele)
e a aprovação dos pais solta confete.

**Para brincar:** a área Brincar tem 6 jogos simples em que o pet da criança joga junto: estoura bolhas,
memória, jogo da velha, bloquinhos, vôlei dos bichos e damas (regras brasileiras). Tem nível fácil e
difícil e recorde por jogo. Os jogos não dão estrelas, que só vêm das tarefas, e os pais escolhem em
Pais → 🎮 Jogos se eles ficam sempre liberados, só depois das tarefas do dia ou desligados.

![Brincar: a lista de jogos, a memória e o vôlei dos bichos](docs/itch/img/04-play.png)

**Para colecionar:** 10 pets brasileiros, acessórios, fundos e troféus.

![Pets, mochila e troféus](docs/itch/img/02-collect.png)

**Para os pais:** aprovam as tarefas, acompanham o Pote da Família e definem as recompensas.
O relatório do painel mostra 7, 30 ou 90 dias: tarefas feitas e previstas por dia, o calendário
da sequência, a conclusão por criança e por dia da semana e as tarefas mais feitas e mais esquecidas.

![Aprovar tarefas, Pote da Família e recompensas](docs/itch/img/03-parents.png)

No PC e no tablet, o menu fica na lateral:

![O dia da criança no PC](docs/itch/img/screenshots/08-pc-home.png)

As capturas mostram uma família de exemplo e são as mesmas da página do itch.io
([docs/itch](docs/itch/README.md#capa-e-capturas) explica como refazê-las).

- Jogar: <https://pixelcodes.itch.io/task-day-hero>
- Requisitos: [docs/Requisitos-Patinhas-do-Lar.md](docs/Requisitos-Patinhas-do-Lar.md)
- Game design: [docs/GDD-Patinhas-do-Lar.html](docs/GDD-Patinhas-do-Lar.html)

Não há dependências nem build obrigatório: é HTML, CSS e JavaScript puros. O Node (18+)
só é usado nos testes e nas ferramentas; o Python 3 com Pillow, só para gerar arte.

## Rodar

```bash
npm start                      # http://localhost:5173 (e o Pixel Studio em /tools/studio/)
node tools/serve.mjs 8080      # outra porta
node tools/serve.mjs --host    # visível na rede local (celular e tablet na mesma Wi-Fi)
```

Modo de teste para os pais (avançar dias, simular dia perdido, ganhar caixa, forçar
raridade): abra com `?debug=1` no endereço, depois de definir o PIN.

## Instalar como app (PWA)

O app instalável fica no GitHub Pages: <https://pixelc0d3.github.io/task-day-hero/>. Cada push na `main`
publica a versão nova (o Pages serve a pasta do projeto como está; o `.nojekyll` evita o processamento do
Jekyll), e o app instalado mostra a modal **✨ Versão nova!**.

- **PC (Chrome, Edge) no Windows, Linux, Mac e ChromeOS:** botão **📲 Instalar o app** em "Quem vai jogar?"
  (ou o ícone de instalar na barra de endereço).
- **Android (Chrome):** botão **📲 Instalar o app**, ou menu ⋮ → *Instalar app*.
- **iPhone e iPad (Safari):** botão **📲 Instalar o app**, que mostra o passo a passo:
  Compartilhar ⬆️ → *Adicionar à Tela de Início*.

**Vindo do itch.io:** dentro da página do itch o navegador instalaria a página do itch, não o app. Lá, o botão
**📲 Instalar o app** abre o endereço do Pages numa aba nova e entrega a ela o progresso de todo mundo, por
mensagem entre as duas abas (sem limite de tamanho, e nada fica no endereço ou no histórico). A aba nova
pergunta se traz o progresso; se o aparelho já tiver dados ali, pede o PIN dos pais antes de trocar.

O navegador só instala o app em **HTTPS** ou em **localhost**: `http://<ip-do-pc>:5173` dá para jogar no
celular, mas não para instalar.

Depois de instalado, o app abre sem internet. Cada mudança nos arquivos gera um novo `sw.js` (`npm run sw`);
quando o app instalado baixa a versão nova, a modal **✨ Versão nova!** atualiza no OK. O `npm run sw` também
grava o `version.json` com a versão do `config.js`: o app o consulta ao abrir, ao voltar para a tela e a cada
30 minutos, e mostra a modal com as duas versões quando a publicada é mais nova. O rodapé e o painel dos pais têm
**🔄 Buscar atualização**, que confere na hora e avisa quando o app já está em dia. Em `localhost` o
service worker busca primeiro na rede, então as edições aparecem na hora; publicado, ele responde primeiro do cache.

Os dados ficam no aparelho (localStorage), separados por endereço: o progresso do itch e o do app
instalado não se misturam. Para levar para outro aparelho, use o backup no painel dos pais (arquivo ou código),
ou ligue a [família online](#família-online-opcional).

## Pais e crianças: um aparelho ou vários

O primeiro acesso pergunta quem usa o aparelho. **Sou pai ou mãe** cria a família nesta ordem: o PIN dos pais e a
pergunta de segurança, as crianças, as tarefas (60 modelos por idade, de 3 a 13+ anos, marcados numa lista) e onde
as crianças jogam. **Sou criança** entra na família com
o código que aparece no celular dos pais. O fluxo completo, com as telas e as setas, está em
[docs/design](docs/design/README.md).

Cada aparelho abre direto na visão certa (Painel dos pais → **📱 Este aparelho** muda isso):

| Modo | Abre em | Trocar de visão |
|---|---|---|
| Pais e crianças (um aparelho para todos) | "Quem vai jogar?" | **🔒 Pais** + PIN abre o painel; **👧 Crianças** volta para a criança que estava aberta |
| Só dos pais | o PIN e o painel dos pais (o PIN pode ser desligado no celular dos pais) | **🔒 Trancar**; "Ver as crianças" na tela do PIN |
| Da criança | a casa da criança (quando só uma joga ali) | **🔒 Pais** + PIN, como no aparelho de todos |

## Família online (opcional)

Cada criança joga no próprio aparelho e os pais acompanham, aprovam e mudam as tarefas pelo celular deles:

1. **Pais:** na criação da família, escolha *Cada criança no próprio aparelho*; ou, depois, Área dos pais →
   **Família online** → *Criar família online*. O app mostra um código de 28 caracteres e um botão para enviar o convite.
2. **Aparelho da criança:** na tela inicial, *Sou criança* e o código. Depois, escolha quem joga ali. No celular do
   outro responsável: *Sou pai ou mãe* → *Entrar na família que já existe*.
3. As tarefas que a criança marca aparecem para os pais aprovarem. A aprovação chega no aparelho dela com a festa e
   as estrelas. Tarefas, recompensas, regras e o pote valem para todos os aparelhos.

Cada aparelho continua funcionando sem internet e sincroniza quando ela volta. Os dados vão **criptografados de
ponta a ponta**: o servidor guarda só texto embaralhado, e a chave vem do código, que nunca chega a ele. O servidor
é um Cloudflare Worker gratuito em [`cloud/`](cloud/README.md), publicado em
<https://task-day-hero-sync.welington-rmonteiro.workers.dev> (`APP.cloud`). Em `cloud/README.md` estão como funciona,
a segurança e como publicar de novo. Em `localhost` (`npm start`) o app usa um servidor local, sem tocar nos dados reais.

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | servidor local do app e do [Pixel Studio](#pixel-studio-editor-de-pixel-art) |
| `npm test` | testes do motor de regras, da família online (vários aparelhos simulados) e do Pixel Studio (`tests/`, node:test) |
| `npm run check` | sintaxe, nomes globais repetidos, chaves de tradução iguais em pt-BR e en, recursos externos, tamanho, PWA em dia |
| `npm run sw` | regenera `sw.js` (lista de arquivos offline + versão) |
| `npm run build` | `sw.js` + `dist/index.html`, um arquivo único para enviar ao itch.io (sem PWA) |
| `npm run itch` | build + `release/task-day-hero-itch.zip`, para enviar à mão ao itch.io |
| `npm run itch:images` | capa, topo, banners e capturas da página do itch.io em `docs/itch/img` (a partir de `tools/itch-shots.js`) |
| `npm run itch:preview` | `docs/itch/previa.html`: a descrição do itch.io com as imagens no lugar |
| `npm run itch:push` | build + envio ao itch.io pelo [butler](https://itch.io/docs/butler/) (`pixelcodes/task-day-hero:html5`) |
| `npm run sprites` | regenera `src/styles/sprites.css` e as animações dos pets |
| `npm run icons` | regenera os ícones do app a partir da Capi |
| `npm run cloud:deploy` | publica o servidor da família online (Cloudflare Worker, [cloud/README.md](cloud/README.md)) |

## Publicar no itch.io

Página: <https://pixelcodes.itch.io/task-day-hero>. Cada versão nova vai com `npm run itch:push`
(suba antes o `version` do `package.json` e o `APP.build` de `src/js/config.js`). Quem estiver com o app
aberto vê a modal **✨ Versão nova!** e atualiza no OK, desde que a versão vá sempre pelo butler, no mesmo upload.
Os campos da página, as opções de embed (tela cheia), como a atualização funciona e a descrição pronta para colar
estão em [docs/itch](docs/itch/README.md).

## Estrutura

```
index.html              página única; a ordem dos scripts está comentada nela
manifest.webmanifest    PWA (nome, cores, ícones)
sw.js                   service worker gerado (não editar à mão)
src/js/
  config.js             nome do app, regras numéricas (RULES)
  content.js            pets, itens, caixas, eventos sazonais, conquistas
  core/                 datas, armazenamento e migração, backup, SHA-256
  engine/               regras do jogo, sem DOM (testadas em tests/)
  i18n/                 textos em pt-BR.js e en.js
  ui/                   telas (screens/ e screens/parents/), celebrações, sons, PWA
  generated/            gerado pelas ferramentas
src/styles/             CSS: base, layout, componentes, sprites (gerado), telas
assets/
  sprites/              arte em pixel art, uma pasta por tipo (pets, itens, caixas…)
  icons/                ícones do app (gerados por tools/icons.py)
  fonts/
cloud/                  servidor da família online (Cloudflare Worker + D1), opcional
tools/                  servidor local, checagens, build, geradores de sprites e ícones
  studio/               Pixel Studio: editor de pixel art e animações (só no desenvolvimento)
tests/                  testes do motor e do Pixel Studio
docs/                   requisitos, GDD e a página do itch.io (docs/itch: guia, descrição e imagens)
```

## Trocar a arte

Toda a arte fica em `assets/sprites/`, um PNG por sprite, com o mesmo nome do id usado
no código (`capi.png`, `santa_hat.png`…).

- **Mesmo tamanho:** troque o PNG e pronto.
- **Outro tamanho:** troque o PNG e rode `npm run sprites`.
- **Alta resolução:** salve como `<id>@4x.png` (ou `@2x`, `@8x`) e rode `npm run sprites`.

Os detalhes estão no cabeçalho de `tools/sprites.py`.

As figuras das tarefas e dos jogos ficam numa folha só, `assets/tasks.png`. Depois de pôr um emoji
novo em `TASK_ICONS`, nos modelos de tarefas ou em `GAME_ICONS` (`src/js/content.js`), rode
`python3 tools/task_icons.py` (precisa da fonte Noto Color Emoji instalada).

### Pixel Studio (editor de pixel art)

Com `npm start`, abra <http://localhost:5173/tools/studio/>. O estúdio não entra no app, no build do itch.io
nem no `sw.js`. Ele também abre no GitHub Pages (`…/task-day-hero/tools/studio/`), mas lá só converte, desenha e
baixa: a biblioteca e o **Salvar no projeto** dependem do servidor local.

- **Ver a arte do projeto:** à esquerda ficam todos os PNGs de `assets/sprites`, com busca. As folhas dos pets
  (`pets/anim`) abrem já divididas em quadros, com os estados (`idle`, `happy`…) e a prévia da animação no fps de
  cada um. `?open=assets/sprites/pets/anim/capi.png` no endereço abre direto uma arte.
- **Imagem → pixel art:** solte um PNG ou JPG na tela, cole (Ctrl+V) ou use **Abrir imagem…**. O estúdio tira o
  fundo, corta as sobras, reduz para a largura escolhida e limita as cores, com a prévia lado a lado. Também dá
  para usar só as cores do desenho aberto e pôr contorno. Se a imagem já for pixel art, abra como está; se for
  uma folha de animação, **É uma folha de animação?** divide em quadros (por exemplo 32×32) e espelha.
- **Desenhar e animar:** lápis, borracha, balde, conta-gotas e mover, espelho horizontal, grade, casca de cebola
  (o quadro anterior por baixo), desfazer e refazer. Os quadros podem ser adicionados, duplicados, reordenados e
  apagados, e a prévia toca a animação.
- **Salvar no projeto** grava o PNG em `assets/sprites` (e o `.json` da folha, para os pets) e roda
  `tools/sprites.py` e `npm run sw`: recarregue o app para ver a arte nova. **Baixar PNG** baixa a folha com os
  quadros lado a lado.

Os atalhos estão em **Atalhos e como salvar**, no painel da direita. As funções de imagem ficam em
`tools/studio/pixel.js`, testadas em `tests/pixel.test.mjs`. O servidor só aceita gravar quando o pedido vem do
próprio estúdio, aberto em `localhost`, e só PNGs dentro de `assets/sprites`.

### Animação dos pets e folhas de sprites de terceiros

Cada pet tem uma folha em `assets/sprites/pets/anim/<pet>.png` + `<pet>.json`, com os
estados `idle`, `happy`, `sad`, `sleep` e `party`. Para usar uma folha pronta (por exemplo
a capivara do pacote *Cute Capybara*, de Kalengo Phiri), use o importador:

```bash
python3 tools/pet_sheet.py capi --frame 32x32 --density 2 --flip \
  idle=~/Downloads/Capybara/Idle.png:2  happy=~/Downloads/Capybara/Happy.png:2 \
  sad=~/Downloads/Capybara/Sad.png:2    sleep=~/Downloads/Capybara/Sleep.png:2 \
  party=~/Downloads/Capybara/Party.png:2 \
  --credit "Kalengo Phiri — Cute Capybara" --url https://kalengophiri.itch.io/cute-capybara \
  --license "itch.io asset license"
```

Cada estado é `estado=arquivo.png[:linha[:fps]]`; ajuste os nomes, a linha e o tamanho
do quadro ao pacote. `--flip` espelha a arte (os pets do app olham para a esquerda).
O passo a passo completo, incluindo a licença desse pacote, está em
[assets/sprites/pets/anim/README.md](assets/sprites/pets/anim/README.md). Os créditos
aparecem sozinhos em Pais → Preferências → Créditos.

## Licenças

Código e arte original do projeto: Task Day Hero. Fonte: Ninja Adventure Asset Pack
(Pixel-boy & AAA, CC0). Figuras das tarefas: feitas a partir do Noto Color Emoji (Google,
Apache License 2.0) por `tools/task_icons.py`. Arte de terceiros mantém a licença do autor; veja a tela de
créditos e o README da pasta de animações.
