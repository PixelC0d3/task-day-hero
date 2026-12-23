# Arte do Task Day Hero

Os PNGs daqui são a fonte: é aqui que se edita. O app não baixa esta pasta; ele usa a versão empacotada em
`assets/` (WebP sem perda, os mesmos pixels), que sai de `python3 tools/sprites.py` (ou `npm run sprites`).

| Pasta | O que tem | Quem desenhou |
|---|---|---|
| `pets/<pet>.png` + `.json` | folha de animação de cada pet, 30 quadros de 52×48 (32 na Rosinha) | `tools/pets.py` |
| `characters/parts.png` | partes da criança em cores-chave, células de 40×44 | `tools/kid.py` |
| `items/` | acessórios, petiscos e a laranja da Capi | `tools/art.py` |
| `ui/`, `boxes/`, `games/` | ícones, caixas e peças dos jogos | `tools/art.py` |
| `scene/` | móveis, árvores e objetos dos cenários | `tools/props.py` |
| `anchors.json` | ponto de encaixe de cada acessório | `tools/art.py` |
| `tasks.png` | figuras das tarefas, 28×28 cada | `tools/task_icons.py` |
| `fonts/` | a fonte dos títulos, inteira | `tools/font.py` gera a versão do app |

Dá para retocar qualquer figura à mão, no [Pixel Studio](../README.md#pixel-studio-editor-de-pixel-art) ou em outro
editor. Só não rode depois o gerador daquela pasta: ele desenha tudo de novo por cima. `tools/art.py items/cap` refaz
só uma figura.

## Tamanho do pixel

A arte tem densidade 2: na tela, um pixel dela é sempre um número inteiro de pixels (`--s:4` = 2 px, `--s:6` = 3 px).
Se um acessório mudar de tamanho, ajuste o ponto dele em `anchors.json`: `[x, y]` a partir do canto de cima, à esquerda.
Para os pets, é o ponto que encosta na cabeça, no pescoço ou no dorso; para a criança, é o canto do quadro 40×44.

## Pets

O `.json` diz onde estão os estados (`idle`, `blink`, `act`, `happy`, `sad`, `sleep`, `party`, `walk`, `eat`) e onde os
acessórios encostam: `anchors`, em pixels do layout, e `moves`, o mesmo ponto quadro a quadro. Quando falta um estado, o
app usa o mais próximo (`party` → `happy`, os outros → `idle`). O ritmo e a altura dos pulos ficam em `src/js/ui/petplay.js`.

Quatro marcas são opcionais: `card` é o bicho inteiro numa pose estreita (40×43), para as cartas do jogo da memória; `over` é
só a cabeça de quem dorme, desenhada por cima do lenço ou da coleira; `air` é o pulo
sem a poça (a Rosinha, no vôlei); `ground: true` avisa que o pulo já está nos quadros, então o app não levanta a figura.

### Usar um pacote do itch.io (por exemplo, o "Cute Capybara", de Kalengo Phiri)

1. Baixe na página do autor (kalengophiri.itch.io/cute-capybara). É "pague quanto quiser": para baixar de graça, clique no
   botão de download e em "No thanks, just take me to the downloads".
2. Extraia o arquivo **fora** deste repositório (por exemplo, em `~/Downloads/Capybara`).
3. Olhe as tiras: anote o tamanho do quadro (32x32, por exemplo) e a linha em que o bicho aparece de lado.
4. Monte a folha, ajustando nomes, linha e tamanho:

```bash
python3 tools/pet_sheet.py capi --frame 32x32 --density 2 --flip \
  idle=~/Downloads/Capybara/Idle.png:2  happy=~/Downloads/Capybara/Happy.png:2 \
  sad=~/Downloads/Capybara/Sad.png:2    sleep=~/Downloads/Capybara/Sleep.png:2 \
  party=~/Downloads/Capybara/Party.png:2 \
  --credit "Kalengo Phiri — Cute Capybara" --url https://kalengophiri.itch.io/cute-capybara \
  --license "itch.io asset license"
```

`--flip` espelha a arte (os pets do app olham para a esquerda). O crédito aparece na tela de créditos. Se um acessório
ficar fora do lugar, ajuste `anchors` no `.json` e rode `python3 tools/sprites.py`.

A licença desse pacote permite usar num jogo publicado, mas **não** permite redistribuir, revender ou reenviar os
arquivos, nem usar para treinar IA ou em NFT: deixe o pacote original fora de repositório público. Para voltar à arte do
app: `python3 tools/pets.py capi && python3 tools/sprites.py`.

## Criança

`parts.png` tem as partes que o app empilha (cabelo de trás, corpo, cabeça, rosto, cabelo da frente), pintadas em
**cores-chave** que ele troca pelas escolhidas pela criança (`src/js/ui/looks.js`). A lista das partes e das cores está em
`CELLS` e `KEYS`, no começo de `tools/kid.py`. As outras cores (contorno, boca, brilho do olho, enfeites) ficam como estão.
Para um cabelo ou uma roupa nova, desenhe a parte em `tools/kid.py` e ponha o nome em `LOOK_OPTIONS`
(`src/js/content.js`) e nos dois arquivos de textos.
