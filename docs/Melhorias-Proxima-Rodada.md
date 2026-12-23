# Melhorias para a próxima rodada

Lista do que ficou para depois das versões **1.6.0** (reforma visual) e **1.7.0** (Loja, menu dos pais e entrada na família). São **9 itens**, do mais importante para o menos importante. Nenhum deles impediu a publicação.
As medidas vieram do Chrome num computador, com toque emulado. Nada foi testado em aparelho de verdade, e por isso os dois primeiros itens são de conferência.

## Antes de começar

- Abrir o app: `npm start`. Testes: `npm test` (69). Verificação geral: `npm run check`. Montar: `npm run build`.
- `sw.js` é gerado pelo `npm run build`; não edite à mão.
- Toda mudança vale em português e inglês, nos tamanhos 360×640, 390×844, 820×1180 e 1280×800.
- Skills: use sempre `context-economy` antes de capturas de tela e arquivos grandes. `frontend-design` é do catálogo oficial de plugins e está desligada: ligue em `/plugin` antes de usar.

## Resumo

| Nº | Melhoria | Prioridade | Tamanho | Skills |
|---|---|---|---|---|
| 1 | Testar em iPhone, iPad e Android de verdade | Alta | M | context-economy, run |
| 2 | Testar a Família online com o servidor real | Alta | M | context-economy, run, security-review, auditoria-seguranca |
| 3 | Atualização tocada logo depois de publicar | Média | P | context-economy, run, code-review |
| 4 | "Voltar" do Android fecha o app | Média | M | context-economy, run, code-review |
| 5 | Aceitar nomes mais compridos ("Maria Eduarda") | Média | M | context-economy, run, code-review |
| 6 | Equilibrar o vôlei no Fácil | Média | M | context-economy, run, code-review |
| 7 | Celular deitado (precisa de decisão do dono) | Média | M | context-economy, run, frontend-design |
| 8 | Figura da esponja lembra queijo | Baixa | P | context-economy, run |
| 9 | Detalhes de composição | Baixa | P | context-economy, run |

Tamanho: P = pequeno, M = médio, G = grande.

## 1. Testar em iPhone, iPad e Android de verdade

- **O que acontece:** nunca foram testados o Safari, o som, a instalação e o teclado do celular. A atualização da 1.5.0 para a 1.6.0 num app instalado foi provada no site de verdade, mas só no Chrome do computador: um toque no OK, e estrelas, pets e tarefas iguais. Em criar e editar tarefa, o teclado pode empurrar a barra do Salvar para cima do campo.
- **Onde:** `.foot` em `src/styles/screens/start.css`, `src/js/ui/screens/parents/tasks.js`, `src/js/ui/sound.js`, `src/js/ui/pwa.js`.
- **Sugestão:** seguir a lista abaixo em cada aparelho. Se a barra cobrir o campo, soltá-la (`position:static`) enquanto um campo estiver em uso.
- **Pronto quando:** iPhone, iPad e Android passam em tudo:
  - instalar o app e abrir sem internet;
  - receber a versão seguinte pela janela "Versão nova!", com os mesmos dados;
  - ouvir o som depois do primeiro toque;
  - escrever o nome da tarefa vendo o campo;
  - jogar os 6 jogos até o fim;
  - abrir uma caixa.
- **Skill do Claude Code:** context-economy, run (para reproduzir e corrigir o que aparecer).
- **Conhecimento:** teste em aparelho real, Safari do iOS, PWA. Um leitor de tela (VoiceOver ou TalkBack) também nunca foi testado.

## 2. Testar a Família online com o servidor real

- **O que acontece:** na 1.7.0, criar a família, entrar com o código, levar a criança que já jogava e aprovar uma tarefa entre dois aparelhos foram testados com toques de verdade, mas no servidor local (`npm start`) e no Chrome do computador. Falta repetir no servidor publicado, com dois aparelhos reais.
- **Onde:** `src/js/core/sync.js` (`create`, `join`, `run`, `claim`, `leave`), `src/js/core/cloud.js`, `src/js/ui/family.js`, `cloud/worker.mjs`.
- **Sugestão:** com dois aparelhos e uma família de teste: criar, entrar pelo código e pelo convite, entrar com uma criança que já joga (com e sem o mesmo nome na família), marcar tarefa em um e aprovar no outro, ficar sem internet e voltar, desconectar e apagar a família do servidor.
- **Pronto quando:** a sequência termina sem erro, as estrelas ficam iguais nos dois aparelhos em até 1 minuto e o que foi feito sem internet chega depois.
- **Skill do Claude Code:** context-economy, run, security-review, auditoria-seguranca.
- **Conhecimento:** sincronização de dados, criptografia no navegador, Cloudflare Workers.

## 3. Atualização tocada logo depois de publicar

- **O que acontece:** na publicação da 1.6.0, um app que tocou em OK 4 segundos depois de o site trocar continuou na 1.5.0. Pouco mais de um minuto depois, outro app se atualizou com um toque. Causa provável, ainda não provada: o app descobre a versão nova pelo `version.json`, mas a rede do GitHub ainda entregava o `sw.js` antigo. Quem abre o app bem nessa hora acha que a atualização não funciona. Pelo código, a janela volta a aparecer quando o app é fechado e aberto de novo.
- **Onde:** `applyUpdate` em `src/js/ui/update.js`; o evento `install` escrito por `swSource` em `tools/sw.mjs`.
- **Sugestão:** se o `sw.js` novo ainda não chegou, esperar e tentar de novo por até 1 minuto, com a tela de carregando, em vez de recarregar na hora. No `install`, baixar cada arquivo com a versão no endereço (`?v=`) e guardar no endereço limpo, para nunca misturar arquivo velho com novo.
- **Pronto quando:** num servidor de teste que ainda entrega o `sw.js` antigo por 40 segundos depois de trocar o `version.json`, um toque no OK termina na versão nova, com os mesmos dados.
- **Skill do Claude Code:** context-economy, run, code-review.
- **Conhecimento:** PWA e service worker, cache de CDN.

## 4. "Voltar" do Android fecha o app

- **O que acontece:** no app instalado, o botão ou o gesto de voltar do Android fecha o app em qualquer tela, em vez de ir para a tela anterior. Já era assim na 1.6.0. Nada se perde, porque tudo é salvo a cada ação, mas a criança precisa abrir de novo e escolher o rosto. Foi visto no Chrome do computador, que não tem o botão do Android: falta confirmar no aparelho.
- **Onde:** `go`, `openModal` e `closeModal` em `src/js/ui/core.js`. O app não usa o histórico do navegador (`history.pushState`).
- **Sugestão:** guardar uma entrada no histórico ao sair da primeira tela e tratar o `popstate`: com janela aberta, fecha a janela (menos as travadas); sem janela, faz o mesmo que o botão Voltar daquela tela; na Casa, vai para "Quem vai jogar?"; em "Quem vai jogar?", deixa o app fechar. Durante um jogo, pausa em vez de sair. A área dos pais nunca pode ser aberta por voltar: depois de trancada, continua pedindo o PIN.
- **Pronto quando:** num Android de verdade, voltar passa por jogo, Brincar, Casa e "Quem vai jogar?" sem fechar o app antes da hora, fecha uma janela aberta e não abre a área dos pais.
- **Skill do Claude Code:** context-economy, run, code-review.
- **Conhecimento:** histórico do navegador, PWA no Android.

## 5. Aceitar nomes mais compridos ("Maria Eduarda")

- **O que acontece:** o cadastro aceita 12 letras e "Maria Eduarda" tem 13: vira "Maria Eduard". Além disso, na Casa em 360×640, nomes cheios de M e W ainda terminam em reticências (medida informada por quem fez a tela, não repetida na revisão).
- **Onde:** `nameMax` em `src/js/config.js`; a validação em `src/js/engine/engine.js`; os campos em `src/js/ui/screens/wizard.js` e `src/js/ui/screens/parents/settings.js` (`#pf-name`); `.hud .nm` em `src/styles/screens/home.css`.
- **Sugestão:** subir o limite para 14 ou 16 e, na Casa, usar letra menor quando o nome não couber. É a regra RN-21 dos requisitos: o dono precisa concordar e o documento precisa mudar junto.
- **Pronto quando:** "Maria Eduarda" é digitado inteiro e aparece inteiro em Casa, "Quem vai jogar?", "Para quem", aba Família dos pais, em 360×640, nos dois idiomas.
- **Skill do Claude Code:** context-economy, run, code-review.
- **Conhecimento:** CSS responsivo, regras de negócio do app.

## 6. Equilibrar o vôlei no Fácil

- **O que acontece**, em simulações de 200 a 300 partidas:
  - Quem só aperta pular ganha 100% (média 5,0 a 0,3), mesmo com um toque a cada 2,5 s. O pet anda sozinho por 2 s depois de qualquer botão.
  - Criança de 4 anos: ganha 17% se troca de botão a cada meio segundo e erra o lado 30% das vezes. Em outros perfis de 4 anos, com o botão segurado por mais tempo, ganha de 68% a 78%.
  - Quem não toca em nada perde quase sempre (ganha 0 a 1%). Isso está certo e deve continuar.
- **Onde:** `src/js/ui/games/volley.js`: `Volley.step` (a linha de `s.tried`), `Volley.shoot`, `Volley.lead` e `VB_LEVELS`.
- **Sugestão (ainda não testada):** só as setas renovam `s.tried`, o pulo não; e o rival manda a bola mais perto do pet quando a criança está 2 pontos atrás.
- **Pronto quando**, em 200 partidas simuladas por perfil: só pular ganha no máximo 40%; a criança de 4 anos mais desajeitada, pelo menos 50%; 5 a 6 anos, pelo menos 70%; 7 anos ou mais, pelo menos 95%; parado, no máximo 10%.
- **Skill do Claude Code:** context-economy, run, code-review.
- **Conhecimento:** equilíbrio de jogo infantil, simulação em Node (carregar `volley.js` sem tela, com funções vazias no lugar de som e desenho).

## 7. Celular deitado (precisa de decisão do dono)

- **O que acontece**, em 844×390:
  - As celebrações e o fim de cada jogo abrem com os botões fora da tela; é preciso rolar.
  - O PIN mostra 2 das 4 linhas de números.
  - "Mudar visual", na área dos pais, rola de 114 a 194 px até o botão Salvar (o assistente da criança rola no máximo 54).
  - A memória rola, e as cartas do companheiro no assistente ficam cortadas pelo botão fixo.
  - A Casa e os outros 5 jogos se adaptam bem.
- **Decisão:** ajustar tudo ou manter o celular em pé. `manifest.webmanifest` tem `"orientation": "any"`. Trocar para `portrait` também prenderia o tablet, que funciona bem deitado, e o iPhone pode ignorar esse campo. Um aviso "vire o celular" só em telas baixas seria a saída mais segura.
- **Onde:** `.celeb`, `.celeb-card` e `.keypad` em `src/styles/components.css`; `.scr-profile-look` em `src/styles/screens/start.css`; `Memo.fit` em `src/js/ui/games/memory.js`. O bloco `@media (orientation:landscape) and (max-height:500px)` de `src/styles/screens/games.css` serve de modelo.
- **Sugestão, se for ajustar:** celebração em duas colunas (cena de um lado, texto e botão do outro), PIN com teclas mais baixas e "Mudar visual" em duas colunas. O menu lateral já cabe inteiro desde a 1.7.0.
- **Pronto quando:** em 844×390 e 740×360, toda celebração e todo fim de jogo mostram os botões sem rolar, o PIN mostra as 4 linhas, "Mudar visual" mostra o botão Salvar e a memória cabe nos 3 níveis. O tablet deitado (1180×820) continua igual.
- **Skill do Claude Code:** context-economy, run, frontend-design (ligar em `/plugin`).
- **Conhecimento:** CSS responsivo, manifesto de PWA.

## 8. Figura da esponja lembra queijo

- **O que acontece:** a esponja amarela com furos melhorou com a espuma, mas ainda pode ser lida como queijo.
- **Onde:** folha `art/tasks.png`, usada por `tools/task_icons.py` e `tools/sprites.py`.
- **Sugestão:** esponja de louça em duas cores, amarela em cima e verde embaixo, com cantos arredondados e furos menores.
- **Pronto quando:** em 48 px e sem legenda, 4 de 5 pessoas dizem "esponja".
- **Skill do Claude Code:** context-economy, run.
- **Conhecimento:** pixel art.

## 9. Detalhes de composição

- **O que acontece:**
  - Prêmio da caixa do tipo fundo, em 360: o "+12" encosta no topo da miniatura.
  - À noite, em 360 e 390, a lua fica logo atrás da laranja da Capi em "Entrar na família" e no passo 1 do assistente.
  - Em Bloquinhos, no celular, a ponta da capa voadora sai pela borda da tela, porque não sobra espaço ao lado do tabuleiro.
  - Tablet em pé: "Entrar na família" e "Quem vai jogar?" deixam mais de metade da tela vazia.
  - Capa e topo da página do itch.io: os pets são os novos, mas o fundo é um degradê liso. Um cenário do app mostraria melhor o jogo.
- **Onde:** `prizeStage` em `src/js/ui/screens/box.js` e `.celeb-stage.item .plus` em `src/styles/components.css`; `moon` e `written` em `src/js/ui/scenery.js`; `.pcard` e `.khead` nos estilos; `tools/itch_images.py` para a capa e o topo.
- **Sugestão:** baixar a miniatura uns 10 px, contar o pet inteiro como área ocupada ao escolher o lugar da lua, e aumentar a cena e os cartões no tablet.
- **Pronto quando:** o "+12" não toca na miniatura, a lua não encosta na Capi, e a parte vazia no tablet fica abaixo de 40% da altura.
- **Skill do Claude Code:** context-economy, run.
- **Conhecimento:** pixel art, composição, CSS responsivo.
