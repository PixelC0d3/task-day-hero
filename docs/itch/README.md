# Página do itch.io

Projeto: <https://pixelcodes.itch.io/task-day-hero> (canal do butler: `pixelcodes/task-day-hero:html5`).

O jogo vai para o itch como **um arquivo só** (`dist/index.html`, com CSS, JS, sprites e fonte embutidos).
Essa versão não tem manifest nem service worker: dentro do iframe do itch o navegador instalaria a página do
itch, não o app. Por isso o botão **Instalar o app** dela abre o app no GitHub Pages
(<https://pixelc0d3.github.io/task-day-hero/>, `APP.home` em `src/js/config.js`) numa aba nova, levando o
progresso de todo mundo; lá o navegador instala no Windows, Linux, Mac, Android e iPhone. Detalhes no
[README principal](../../README.md#instalar-como-app-pwa).

## Enviar uma versão

```bash
npm run itch:push    # build + butler push (versão = "version" do package.json) e espera a versão entrar no ar
npm run itch:live    # só a espera: diz qual versão a página está abrindo
npm run itch         # só gera release/task-day-hero-itch.zip, se um dia precisar enviar à mão
```

**Publique sempre pelo `npm run itch:push`.** O butler atualiza o mesmo upload, e é por ele que o app aberto
descobre a versão nova (veja [Atualização dentro do app](#atualização-dentro-do-app)). Um arquivo enviado pela
página do itch vira um upload novo, com outro número: quem estiver com o app aberto não fica sabendo, e só pega a
versão nova quando abrir a página de novo.

**Enviar não é o mesmo que entrar no ar.** O butler só entrega o arquivo, e o ✓ do `butler status` só diz que ele
chegou. O itch prepara a versão nova quando alguém abre a página do jogo: aparece "Loading game for the first time…"
e, uns 5 segundos depois, o jogo. Enquanto ninguém abre, quem está com o jogo aberto não recebe o aviso de versão
nova. Por isso o `itch:push` termina pedindo essa preparação, do jeito que a página pede, e só acaba quando a versão
está no ar (`tools/itch-live.mjs`, até 5 minutos).

Se ele desistir, abra <https://pixelcodes.itch.io/task-day-hero> num navegador, espere o jogo aparecer e rode
`npm run itch:live`. Enviar de novo não resolve: em 23/12/2026 a 1.9.0 foi enviada três vezes e não entrou, e a
1.10.0 ficou duas horas parada até a página ser aberta (aí levou 5 segundos). Os apps instalados não dependem disso:
eles se atualizam pelo GitHub Pages.

Antes de uma versão nova, suba o `version` do `package.json` e o `APP.build` de `src/js/config.js`
(é o número que aparece em Área dos pais → Ajustes → Sobre o app).

## Primeira vez (feito à mão, uma vez só)

O butler só envia os arquivos. Depois do primeiro `npm run itch:push`, em **Edit game**:

1. **Kind of project:** HTML.
2. Em **Uploads**, no arquivo do canal `html5`, marque **This file will be played in the browser**.
3. Apague qualquer outro upload HTML (por exemplo um `index.html` enviado à mão), para a página abrir o do butler.
4. Preencha os campos e as opções de embed abaixo e salve.

## Campos da página

| Campo | Valor |
| --- | --- |
| Title | Task Day Hero |
| Short description or tagline | House chores become an adventure: stars, Brazilian pets and a surprise box every day. |
| Classification | Games |
| Kind of project | HTML |
| Release status | Released (ou In development) |
| Pricing | No payments (ou "Donate", para ter o botão de apoio) |
| Genre | Educational |
| Tags (até 10) | kids, family, chores, habits, minigames, pets, pixel-art, cozy, casual, offline |
| Languages | English, Portuguese (Brazil) |
| Inputs | Mouse, Touchscreen |
| Accessibility | Deixe em branco, a não ser que o app atenda de fato a alguma opção da lista |
| Multiplayer | (vazio: é local, vários perfis no mesmo aparelho) |

## Opções do jogo (Embed options)

| Opção | Valor |
| --- | --- |
| How should your project be run | **Click to launch in fullscreen** (Clique para iniciar em tela cheia) |
| Mobile friendly | Marcado, orientação **Default** (o app se ajusta a retrato e paisagem) |
| Enable scrollbars | Desmarcado |
| SharedArrayBuffer support | Desmarcado |

Nenhum navegador deixa uma página entrar em tela cheia sem um toque da pessoa, então o botão "Run game" é
obrigatório: um toque e o app abre em tela cheia, no PC, no tablet e no celular (no celular o itch faz isso em
qualquer modo). Para sair, Esc no PC ou o botão voltar no celular.

Se preferir o app dentro da página: **Embed in page**, **Manually set size** 960 × 720, com **Automatically
start on page load** e **Fullscreen button** marcados. Com 960 de largura o app usa o layout de tablet/PC.

## Atualização dentro do app

Quem abre a página do itch já recebe a versão mais nova. Para quem deixou o app aberto (o tablet da casa, uma aba
esquecida), o app confere sozinho se saiu versão nova: 3 segundos depois de abrir, quando volta para a tela e a
cada 30 minutos aberto. Achou, mostra a modal **Versão nova!**, que só fecha pelo **OK**; o OK abre a versão
nova no mesmo lugar, com os dados intactos (ficam no navegador, no mesmo domínio para todas as versões). Se outra
modal, uma comemoração ou uma caixa estiver aberta, ela espera terminar.

Como ele descobre (`src/js/ui/update.js` e `src/js/probe.js`): cada upload do itch tem uma página de embed,
`itch.io/embed-upload/<upload>`, que sempre carrega o build mais novo já preparado. O app abre essa página
escondida; a cópia do app que carrega lá dentro só avisa o endereço e o carimbo do build dela (um hash gerado no
`npm run build`) e para. Carimbo diferente do seu é versão nova. Nada sai do aparelho, e sem internet o app fica na
versão que está.

Para isso funcionar, o app aberto precisa achar o upload dele no itch: por isso publique sempre pelo butler, no
mesmo upload. Fora do itch (rodando local ou como PWA) não há checagem pelo itch: na PWA, quando o service worker
novo assume, a mesma modal recarrega o app.

## Onde ficam os dados

No `localStorage` do domínio onde o itch serve o jogo (`html-classic.itch.zone`), na chave `patinhas_v1`.
O domínio é o mesmo em todas as versões, então atualizar o jogo não apaga o progresso. Trocar de navegador
ou de aparelho, ou limpar os dados do navegador, apaga: para isso existe o backup em Área dos pais → Ajustes → Backup e dados
(arquivo ou código).

## Descrição

A descrição está em [`descricao.html`](descricao.html): em inglês (o público do itch é do mundo todo), com um
resumo em português no fim. Para ver como fica, com as imagens no lugar, abra [`previa.html`](previa.html)
(`npm run itch:preview` a refaz depois de mexer no texto).

**As imagens vão pelo editor do itch.** A descrição não aceita imagem de fora do itch: um link externo vira
texto ou some, e um zip enviado em Uploads é um arquivo para baixar, que a descrição não consegue mostrar. O
editor guarda cada imagem no próprio itch (`img.itch.zone`) quando ela é arrastada para dentro dele.

1. Abra **Edit game** e role até **Description**.
2. Clique no botão **`<>`** da barra do editor (código-fonte), apague o que houver, cole todo o
   `descricao.html` e clique em **`<>`** de novo.
3. O texto aparece com 5 linhas **[IMAGEM: arquivo]**. Em cada uma, clique na linha, apague o aviso e arraste
   para ali o arquivo de [`img/`](img) com aquele nome (ou use o botão de imagem do editor):

   | Aviso | Arquivo |
   | --- | --- |
   | `[IMAGEM: hero.png]` | `img/hero.png`: nome do app e os pets |
   | `[IMAGEM: 01-kids.png]` | `img/01-kids.png`: quem vai jogar, o dia da criança, a caixa abrindo |
   | `[IMAGEM: 04-play.png]` | `img/04-play.png`: a área Brincar, o parque e a pescaria |
   | `[IMAGEM: 02-collect.png]` | `img/02-collect.png`: loja, a casa do pet, pets |
   | `[IMAGEM: 03-parents.png]` | `img/03-parents.png`: início dos pais, tarefas de cada criança, aprovar |

4. Salve em **Save & view page**.

## Capa e capturas

| Onde, em Edit game | Arquivo |
| --- | --- |
| **Cover image** (630×500, a imagem da listagem) | `img/cover.png` |
| **Screenshots** (coluna da direita), nesta ordem | `img/screenshots/01-home.png` … `08-pc-home.png` |

As capturas de celular mostram uma família de exemplo (Ana, Leo e Bia) montada pelo próprio motor do app, em
inglês, sempre numa quarta-feira comum às 10 h: cenário de dia e nenhum evento, como o Natal, nas imagens que ficam
na página o ano todo. Para refazer tudo depois de mudar o app:

1. `node tools/serve.mjs 5199` e rode [`tools/itch-shots.js`](../../tools/itch-shots.js) com o Playwright
   (instruções no cabeçalho dele): grava as capturas em `.playwright-mcp/shots`.
2. `npm run itch:images` monta capa, topo, banners e capturas em `img/` (Python 3 com Pillow). A capa e o topo saem do
   próprio app: cenário, letras e pets.
3. `npm run itch:preview` refaz a prévia.
