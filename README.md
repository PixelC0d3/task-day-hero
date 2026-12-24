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
e a aprovação dos pais solta confete. Os pets são animados: respiram, piscam, comem, dançam e pulam de
alegria. Na Casa, o companheiro anda de dia e dorme à noite, e o cenário acompanha a hora do dia.

**Para brincar:** o **parque** tem 8 brinquedos para usar com o pet (balanço, escorregador, bola, caixa de areia,
gangorra, pula-pula, chafariz e carrossel), e os irmãos do aparelho passeiam por lá. E são 10 jogos simples em que o pet
joga junto. Para pensar: empurra-caixa (39 fases), cobrinha, pescaria, memória, jogo da velha e damas (regras
brasileiras). Para mexer: corrida de pets, estoura bolhas, vôlei dos bichos e bloquinhos. Quase todos têm nível fácil e
difícil, e cada um guarda o recorde. Os pais escolhem em Área dos pais → Ajustes → Jogos se eles ficam sempre
liberados, só depois das tarefas do dia ou desligados.

**A casa e o nível de cada pet:** cada pet mora no lugar onde o bicho vive (lagoa, Caatinga, Cerrado, Pantanal…), e a
criança decora essa casa arrastando os enfeites. Jogos, brinquedos e tarefas aprovadas dão XP ao companheiro; cada nível
dá moedas, e alguns abrem brinquedos novos no parque.

**Duas recompensas:** as **estrelas** só vêm das tarefas e desbloqueiam pets. As **moedas** vêm de brincar (jogos,
carinho no pet, caixa do dia) e compram na **Loja** comidas, enfeites para as casas, roupas e acessórios para os pets, que
usam até 3 ao mesmo tempo. São moedas do jogo: nada custa dinheiro. Os jogos dão até 60 moedas por dia, para ninguém precisar jogar demais.

![Brincar: a lista de jogos, o parque e a pescaria](docs/itch/img/04-play.png)

**Para colecionar:** 10 pets brasileiros, roupas e acessórios, enfeites, cenários e troféus.

![Loja, a casa do pet e o álbum](docs/itch/img/02-collect.png)

**Para os pais:** uma aba para cada assunto. **Início** mostra o que pede aprovação e o dia de cada criança;
**Tarefas**, a lista de cada criança, os modelos e as regras do dia; **Prêmios**, o Pote da Família e os vales; **Família**, o nome,
as crianças e os outros aparelhos; **Relatório**, os gráficos; **Ajustes**, o resto. O relatório mostra 7, 30 ou 90 dias: tarefas feitas e previstas por dia, o calendário
da sequência, a conclusão por criança e por dia da semana e as tarefas mais feitas e mais esquecidas.

![Início dos pais, as tarefas de cada criança e a aprovação](docs/itch/img/03-parents.png)

No PC e no tablet, o menu fica na lateral:

![O dia da criança no PC](docs/itch/img/screenshots/08-pc-home.png)

As capturas mostram uma família de exemplo e são as mesmas da página do itch.io
([docs/itch](docs/itch/README.md#capa-e-capturas) explica como refazê-las).

- Jogar: <https://pixelcodes.itch.io/task-day-hero>
- Requisitos: [docs/Requisitos-Patinhas-do-Lar.md](docs/Requisitos-Patinhas-do-Lar.md)
- Game design (a ideia original, de antes do app): [docs/GDD-Patinhas-do-Lar.html](docs/GDD-Patinhas-do-Lar.html)
- Telas, fluxo e regras visuais: [docs/design](docs/design/README.md)
- Próxima rodada: [docs/Melhorias-Proxima-Rodada.md](docs/Melhorias-Proxima-Rodada.md)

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
Jekyll), e o app instalado mostra a modal **Versão nova!**.

- **PC (Chrome, Edge) no Windows, Linux, Mac e ChromeOS:** botão **Instalar o app** em "Quem vai jogar?"
  (ou o ícone de instalar na barra de endereço).
- **Android (Chrome):** botão **Instalar o app**, ou menu ⋮ → *Instalar app*.
- **iPhone e iPad (Safari):** botão **Instalar o app**, que mostra o passo a passo:
  Compartilhar → *Adicionar à Tela de Início*.

**O “Voltar” do Android** anda dentro do app: fecha a janela aberta, pausa o jogo e volta uma tela por vez; só na primeira
tela ele fecha o app (`src/js/ui/back.js`).

**O ícone não mudou depois de atualizar?** O ícone e a tela de abertura do sistema são do dia da instalação; a janela
**Versão nova!** troca o app, não o ícone. No PC, abra o menu ⋮ da janela do app → *Revisar atualização do app* e aceite.
No Android, o Chrome troca sozinho em alguns dias, com o app fechado, na tomada e no Wi-Fi. No iPhone, só instalando de
novo: faça antes um backup, porque remover o app apaga os dados. O app mostra esse passo a passo em Área dos pais →
Ajustes → Sobre o app. Para desenhar outro ícone, veja `tools/icons.py`: ele diz onde trocar o nome dos arquivos.

**Vindo do itch.io:** dentro da página do itch o navegador instalaria a página do itch, não o app. Lá, o botão
**Instalar o app** abre o endereço do Pages numa aba nova e entrega a ela o progresso de todo mundo, por
mensagem entre as duas abas (sem limite de tamanho, e nada fica no endereço ou no histórico). A aba nova
pergunta se traz o progresso; se o aparelho já tiver dados ali, pede o PIN dos pais antes de trocar.

O navegador só instala o app em **HTTPS** ou em **localhost**: `http://<ip-do-pc>:5173` dá para jogar no
celular, mas não para instalar.

Depois de instalado, o app abre sem internet. Cada mudança nos arquivos gera um novo `sw.js` (`npm run sw`);
quando o app instalado termina de baixar a versão nova, a modal **Versão nova!** atualiza no OK. O `npm run sw` também
grava o `version.json` com a versão do `config.js`: o app o consulta ao abrir, ao voltar para a tela e a cada
30 minutos, e mostra a modal com as duas versões quando a mais nova já está no aparelho. O `sw.js` leva a soma de
cada arquivo e só aceita a versão nova inteira: se a rede ainda entrega um arquivo antigo, o app fica como está e tenta
de novo. Por isso, depois de mexer em qualquer arquivo do app, rode `npm run sw` antes do push (o `npm run check` avisa).

O rodapé e os Ajustes dos pais têm **Buscar atualização**, que confere na hora e avisa quando o app já está em dia. Em
`localhost` o service worker busca primeiro na rede, então as edições aparecem na hora; publicado, ele responde primeiro
do cache.

Os dados ficam no aparelho (localStorage), separados por endereço: o progresso do itch e o do app
instalado não se misturam. Para levar para outro aparelho, use o backup em Área dos pais → Ajustes (arquivo ou código),
ou ligue a [família online](#família-online-opcional).

## Pais e crianças: um aparelho ou vários

O primeiro acesso pergunta quem usa o aparelho. **Sou pai ou mãe** cria a família nesta ordem: o nome da família, o PIN dos pais e a
pergunta de segurança, as crianças, as tarefas (60 modelos por idade, de 3 a 13+ anos, marcados numa lista) e onde
as crianças jogam. As tarefas podem ser as mesmas para todos ou diferentes para cada criança. **Sou criança** entra na família com
o código que aparece no celular dos pais, ou começa sem ele e entra depois. O fluxo completo, com as telas e as setas, está em
[docs/design](docs/design/README.md).

Cada aparelho abre direto na visão certa (Área dos pais → Ajustes → **De quem é este aparelho** muda isso):

| Modo | Abre em | Trocar de visão |
|---|---|---|
| Pais e crianças (um aparelho para todos) | "Quem vai jogar?" | **Pais** + PIN abre a área dos pais; **Sair** volta para a criança que estava aberta |
| Só dos pais | o PIN e a área dos pais (o PIN pode ser desligado no celular dos pais) | **Trancar**; "Ver as crianças" na tela do PIN |
| Da criança | a casa da criança (quando só uma joga ali) | **Pais** + PIN, como no aparelho de todos |

## Família online (opcional)

Cada criança joga no próprio aparelho e os pais acompanham, aprovam e mudam as tarefas pelo celular deles:

1. **Pais:** na criação da família, escolha *Cada criança no próprio aparelho*; ou, depois, Área dos pais →
   **Família** → *Criar família online* (ou *Ligar outros aparelhos*, se a família já tem nome). O app mostra um código de 28 caracteres e um botão para enviar o convite.
2. **Aparelho da criança:** na tela inicial, *Sou criança* e o código. Depois, escolha quem joga ali. No celular do
   outro responsável: *Sou pai ou mãe* → *Entrar na família que já existe*.
   **A criança já joga no aparelho dela?** Em "Quem vai jogar?", toque em *Entrar em uma família* e digite o código:
   estrelas, moedas, pets, itens, sequência e tarefas vão junto. Se ela já estava cadastrada na família, o app pergunta
   se é a mesma criança e junta os dois progressos.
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
| `npm run check` | sintaxe, nomes globais repetidos, chaves de tradução iguais em pt-BR e en, recursos externos, tamanho do arquivo único (até 350 KB comprimido), fim de linha dos arquivos do app, PWA em dia |
| `npm run sw` | regenera `sw.js` (lista de arquivos offline + versão) |
| `npm run build` | `sw.js` + `dist/index.html`, um arquivo único para enviar ao itch.io (sem PWA, sem comentários nem recuo) |
| `npm run itch` | build + `release/task-day-hero-itch.zip`, para enviar à mão ao itch.io |
| `npm run itch:images` | capa, topo, banners e capturas da página do itch.io em `docs/itch/img` (a partir de `tools/itch-shots.js`) |
| `npm run itch:preview` | `docs/itch/previa.html`: a descrição do itch.io com as imagens no lugar |
| `npm run itch:push` | build + envio ao itch.io pelo [butler](https://itch.io/docs/butler/) (`pixelcodes/task-day-hero:html5`); termina quando a versão nova está no ar |
| `npm run itch:live` | diz qual versão a página do itch.io está abrindo (e pede para preparar a última enviada, se faltar) |
| `npm run sprites` | empacota a arte de `art/` nas folhas do app (`assets/*.webp` e `src/js/generated/`) |
| `npm run icons` | regenera os ícones do app a partir da Capi |
| `npm run cloud:deploy` | publica o servidor da família online (Cloudflare Worker, [cloud/README.md](cloud/README.md)) |

## Publicar no itch.io

Página: <https://pixelcodes.itch.io/task-day-hero>. Cada versão nova vai com `npm run itch:push`
(suba antes o `version` do `package.json` e o `APP.build` de `src/js/config.js`). Quem estiver com o app
aberto vê a modal **Versão nova!** e atualiza no OK, desde que a versão vá sempre pelo butler, no mesmo upload.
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
  i18n/                 textos em texts.js: cada chave com os dois idiomas, [português, inglês]
  ui/                   telas (screens/ e screens/parents/), celebrações, sons, PWA
  generated/            gerado pelas ferramentas
src/styles/             CSS: base, layout, componentes e telas
art/                    a arte original, em PNG: pets, itens, ícones, caixas, cenário (não vai para o app)
assets/                 o que o app carrega: folhas em WebP geradas a partir de art/, ícones do app e fonte
cloud/                  servidor da família online (Cloudflare Worker + D1), opcional
tools/                  servidor local, checagens, build, geradores de sprites e ícones
  studio/               Pixel Studio: editor de pixel art e animações (só no desenvolvimento)
tests/                  testes do motor e do Pixel Studio
docs/                   requisitos, GDD, telas e regras visuais (docs/design), melhorias da próxima rodada
                        e a página do itch.io (docs/itch: guia, descrição e imagens)
```

## Trocar a arte

Toda a arte fica em `art/`, um PNG por figura, com o mesmo nome do id usado no código
(`items/santa_hat.png`, `ui/star.png`…). O app não lê essa pasta: ele usa as folhas de `assets/`.

1. Troque o PNG em `art/` (o tamanho pode ser outro) ou use o [Pixel Studio](#pixel-studio-editor-de-pixel-art).
2. Rode `npm run sprites` e `npm run sw`. O estúdio já faz os dois quando salva.

A arte tem **densidade 2**: 1 pixel do desenho vira 2 px na tela, e tudo o que aparece junto usa o mesmo tamanho de
pixel. As pastas, os pontos de encaixe dos acessórios e as cores da criança estão em [art/README.md](art/README.md).

Quase toda a arte também pode ser refeita por código: `tools/pets.py` (os 10 pets e as animações), `tools/kid.py`
(a criança) e `tools/art.py` (itens, ícones, caixas, cenário e, com os desenhos de `tools/homes.py` e `tools/park.py`, os
enfeites das casas, o parque e os jogos novos). Rodar um deles sobrescreve os PNGs que ele gera; se você mudou uma figura
à mão, rode só as outras (`python3 tools/art.py ui/bag boxes/gold`).

As figuras das tarefas são desenhadas em `tools/task_art.py` e ficam numa folha só, `art/tasks.png`. Depois de pôr um
emoji novo em `TASK_ICONS` ou nos modelos de tarefas (`src/js/content.js`), desenhe a figura dele ali e rode
`python3 tools/task_icons.py`. Se faltar o desenho de algum emoji, o script para e diz qual é.

### Pixel Studio (editor de pixel art)

Com `npm start`, abra <http://localhost:5173/tools/studio/>. O estúdio não entra no app, no build do itch.io
nem no `sw.js`. Ele também abre no GitHub Pages (`…/task-day-hero/tools/studio/`), mas lá só converte, desenha e
baixa: a biblioteca e o **Salvar no projeto** dependem do servidor local.

- **Ver a arte do projeto:** à esquerda ficam todos os PNGs de `art`, com busca. As folhas dos pets
  (`art/pets`) abrem já divididas em quadros, com os estados (`idle`, `happy`…) e a prévia da animação no fps de
  cada um. `?open=art/pets/capi.png` no endereço abre direto uma arte.
- **Imagem → pixel art:** solte um PNG ou JPG na tela, cole (Ctrl+V) ou use **Abrir imagem…**. O estúdio tira o
  fundo, corta as sobras, reduz para a largura escolhida e limita as cores, com a prévia lado a lado. Também dá
  para usar só as cores do desenho aberto e pôr contorno. Se a imagem já for pixel art, abra como está; se for
  uma folha de animação, **É uma folha de animação?** divide em quadros (por exemplo 32×32) e espelha.
- **Desenhar e animar:** lápis, borracha, balde, conta-gotas e mover, espelho horizontal, grade, casca de cebola
  (o quadro anterior por baixo), desfazer e refazer. Os quadros podem ser adicionados, duplicados, reordenados e
  apagados, e a prévia toca a animação. Os pontos dos acessórios acompanham os quadros.
- **Salvar no projeto** grava o PNG em `art` (e o `.json` da folha, para os pets) e roda
  `tools/sprites.py` e `npm run sw`: recarregue o app para ver a arte nova. **Baixar PNG** baixa a folha com os
  quadros lado a lado.

Os atalhos estão em **Atalhos e como salvar**, no painel da direita. As funções de imagem ficam em
`tools/studio/pixel.js`, testadas em `tests/pixel.test.mjs`. O servidor só aceita gravar quando o pedido vem do
próprio estúdio, aberto em `localhost`, e só dentro de `art`.

### Animação dos pets e folhas de sprites de terceiros

Cada pet tem uma folha em `art/pets/<pet>.png` + `<pet>.json`, com os estados `idle`, `blink`, `act`, `happy`,
`sad`, `sleep`, `party`, `walk` e `eat` (os que faltarem usam o mais parecido). Para usar uma folha pronta (por exemplo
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
[art/README.md](art/README.md). Os créditos
aparecem sozinhos em Área dos pais → Ajustes → Créditos.

## Licenças

Código e arte original do projeto: Task Day Hero. Fonte: Ninja Adventure Asset Pack
(Pixel-boy & AAA, CC0). Arte de terceiros mantém a licença do autor; veja a tela de
créditos e o `art/README.md`.
