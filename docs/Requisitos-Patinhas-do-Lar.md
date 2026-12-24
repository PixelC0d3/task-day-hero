# Levantamento de Requisitos — Patinhas do Lar

| Campo | Valor |
|---|---|
| Projeto | Patinhas do Lar — tarefas de casa com pets brasileiros |
| Documento | Levantamento de requisitos |
| Versão | 1.10 |
| Data | 23/12/2026 |
| Autor | Welington |
| Base | GDD v0.2 (22 telas, T1–T22) |
| Plataforma | Web (HTML5), publicado no itch.io |

---

## Sumário

1. [Introdução](#1-introdução)
2. [Atores](#2-atores)
3. [Requisitos funcionais](#3-requisitos-funcionais)
4. [Regras de negócio](#4-regras-de-negócio)
5. [Requisitos não funcionais](#5-requisitos-não-funcionais)
6. [Modelo de dados](#6-modelo-de-dados)
7. [Fluxos e critérios de aceite](#7-fluxos-e-critérios-de-aceite)
8. [Conteúdo e balanceamento](#8-conteúdo-e-balanceamento)
9. [Checklist de testes no aparelho](#9-checklist-de-testes-no-aparelho)
10. [Rastreabilidade telas × requisitos](#10-rastreabilidade-telas--requisitos)
11. [Premissas, restrições e fora de escopo](#11-premissas-restrições-e-fora-de-escopo)
12. [Decisões em aberto](#12-decisões-em-aberto)
13. [Histórico](#13-histórico)

---

## 1. Introdução

### 1.1 Objetivo

Definir o que o app **Patinhas do Lar** deve fazer (requisitos funcionais), com quais regras (regras de negócio) e com quais qualidades (requisitos não funcionais). O documento serve de base para implementar, testar no aparelho e decidir o que entra em cada versão.

### 1.2 Visão do produto

App de tarefas domésticas em forma de jogo para crianças de 6 a 12 anos. A criança cria um personagem, escolhe um pet brasileiro e cumpre tarefas reais de casa. Os pais aprovam com PIN, a criança ganha estrelas e desbloqueia novos pets. Brincando e cuidando do pet ela ganha moedas do jogo, que compram roupas e comidas para os pets na Loja. Quem completa a meta do dia em dias seguidos abre uma caixa surpresa diária, que melhora conforme a sequência.

### 1.3 Escopo

**Dentro do escopo**
- Vários perfis de criança no mesmo aparelho.
- Tarefas configuradas pelos pais, com aprovação por PIN.
- Estrelas, meta do dia, sequência, escudo e caixa diária com 5 níveis.
- 10 pets (3 iniciais + 7 desbloqueáveis), álbum e amizade.
- Uma casa para cada pet, no lugar onde o bicho vive, que a criança decora.
- Nível dos pets, que sobe com as brincadeiras e as tarefas.
- Itens cosméticos, mochila e vales da vida real.
- Moedas do jogo e Loja, sem dinheiro de verdade.
- Parque com 8 brinquedos e 10 jogos simples, sempre com o pet.
- Família online opcional: cada criança no próprio aparelho, com um código e dados criptografados.
- Backup por arquivo ou código de texto.
- Funciona offline, instalado ou num arquivo HTML único.

**Fora do escopo** (ver seção 11): contas com e-mail e senha, compras com dinheiro, anúncios, notificações push, ranking entre irmãos.

### 1.4 Glossário

| Termo | Significado |
|---|---|
| Perfil | Uma criança cadastrada no aparelho (nome, gênero, visual, pets, progresso). |
| Tarefa | Atividade de casa criada pelos pais, com estrelas, dias da semana e perfis. |
| Tarefa obrigatória | Conta para a meta do dia. Tarefas não obrigatórias dão estrelas, mas não travam a caixa. |
| Confiança | Opção da tarefa: aprova sozinha, sem PIN. |
| Aprovação | Confirmação dos pais de que a tarefa foi feita. Só então as estrelas são creditadas. |
| Estrelas | Pontos das tarefas: só tarefa aprovada e dia completo dão estrelas. Acumulam e nunca são gastas. O total desbloqueia pets. |
| Moedas | Dinheiro de brinquedo: jogos, carinho no pet, caixa do dia e item repetido dão moedas. São gastas na Loja. Nunca custam dinheiro de verdade. |
| Loja | Onde as moedas compram comidas, roupas e acessórios para os pets, acessórios da criança, enfeites e cenários para as casas. |
| Família | Os pais e as crianças que dividem as tarefas. Tem um nome e, se for online, um código para entrar nos outros aparelhos. |
| Meta do dia | Quantidade de tarefas obrigatórias aprovadas necessária para completar o dia. |
| Dia completo | Dia em que a meta foi atingida. |
| Dia neutro | Dia de folga ou sem tarefas obrigatórias. Não conta nem quebra a sequência. |
| Sequência | Quantidade de dias completos seguidos (dias neutros não interrompem). |
| Recorde | Maior sequência já atingida pelo perfil. |
| Escudo | Proteção que salva a sequência num dia perdido. |
| Caixa do dia | Recompensa liberada a cada dia completo. O nível depende da sequência. |
| Item | Coisa cosmética ou de comer, sorteada na caixa ou comprada na Loja. |
| Raridade | Comum, Incomum, Raro ou Épico. |
| Vale | Prêmio da vida real cadastrado pelos pais (ex.: escolher o filme da noite). |
| Companheiro | Pet ativo do perfil, que aparece na casinha. |
| Amizade | Valor de 0 a 100 por pet. |
| XP | Pontos de experiência de cada pet. Vêm dos jogos, dos brinquedos do parque e das tarefas aprovadas. Nunca diminuem. |
| Nível do pet | De 1 a 20, conforme o XP. É diferente dos 5 níveis de amizade: o nível é de brincar, a amizade é de cuidar. |
| Casa do pet | O lugar de cada pet (Lagoa, Caatinga, Cerrado…), com os enfeites que a criança pôs. |
| Enfeite | Item que se põe na casa de um pet: no chão, no ar ou como tapete. |
| Parque | Lugar onde a criança e o companheiro usam 8 brinquedos. |
| Celebração | Tela de comemoração enfileirada para a criança (tarefa aprovada, novo pet, caixa). |

### 1.5 Versões e prioridade

| Versão | Objetivo |
|---|---|
| **v0.1 — MVP** | Jogável em casa pelas filhas. Tudo o que é necessário para o loop diário funcionar. |
| **v0.2** | Profundidade: amizade, escudo, vales, sons, painel semanal. |
| **v1.0** | Lançamento público no itch.io. |

**Ajustes em relação ao GDD v0.2** (para revisar):
- **Mochila (T15)** e **Novo pet (T17)** foram promovidos para a v0.1: sem eles, itens e pets desbloqueados no MVP não teriam onde aparecer.
- Este documento define regras que o GDD deixava em aberto: janela de aprovação, caixas guardadas, limite de perfis, pergunta de segurança, modo de teste, gênero gramatical dos pets e limpeza do histórico.

---

## 2. Atores

| Ator | Descrição | Acesso |
|---|---|---|
| **Criança** | Jogador de 6 a 12 anos. Lê pouco (as menores), usa toque. | Seu próprio perfil: Casa, tarefas, caixa, pets, mochila, sequência. Nunca a área dos pais. |
| **Pais / responsáveis** | Configuram e aprovam. Usam o mesmo aparelho. | Área dos pais (PIN): tarefas, aprovação, perfis, configurações, backup. |
| **Desenvolvedor** | Testa no aparelho. | Modo de teste (`?debug=1` + PIN). |

---

## 3. Requisitos funcionais

Formato: **ID · requisito · critério de aceite · versão · telas**.

### 3.1 Inicialização e perfis (PER)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-PER-01 | Exibir a tela de boas-vindas quando não houver dados salvos, perguntando quem usa o aparelho: "Sou pai ou mãe" (criar a família ou entrar na que já existe) ou "Sou criança" (entrar com o código, ou começar sem ele e entrar depois: RF-PER-09). | Sem dados: abre em T1. Com dados: abre na tela do modo do aparelho (RF-PER-08). | v1.4 | T1 |
| RF-PER-02 | Criar perfil em 4 passos: nome, menina/menino, visual (3 opções do gênero), pet inicial (1 de 3), seguido de confirmação. | "Próximo" desabilitado até a escolha do passo. Voltar mantém as escolhas. Ao final, o perfil é salvo e a Casa abre. | v0.1 | T3–T7 |
| RF-PER-03 | Validar o nome: 1 a 16 caracteres, letras (com acento) e espaço. | Mensagem amigável para vazio, longo demais ou caractere inválido. Aviso se já existir perfil com o mesmo nome. Um nome como “Maria Eduarda” aparece inteiro em todas as telas a partir de 360 px de largura; na Casa, a letra diminui para caber. | v0.1, v1.10 | T3 |
| RF-PER-04 | No primeiro uso, a família nova começa pelos pais e conduz a configuração dos pais: nome da família (RF-PER-10), PIN (digitado 2 vezes), pergunta de segurança e escolha do pacote de tarefas (por idade ou pular). | Não é possível chegar à Casa sem PIN definido. Pular o pacote cria a Casa sem tarefas e um aviso "Peça para um adulto criar suas tarefas". | v0.1 | T19, T21 |
| RF-PER-05 | Tela "Quem vai jogar?" com cartão por perfil: rosto, nome, estrelas, sequência e companheiro; botão "Novo jogador"; cadeado para a área dos pais. Mostra o nome da família e, fora de uma família online, o cartão "Entrar em uma família" (RF-PER-09). | Lista todos os perfis. Com 6 perfis, o botão "Novo jogador" some. O cadeado mostra quantas aprovações estão pendentes. | v0.1 | T2 |
| RF-PER-06 | Editar e remover perfil, só pela área dos pais. | Remover pede confirmação dupla e apaga todo o progresso daquele perfil. | v0.1 | T22 |
| RF-PER-07 | Trocar gênero e visual depois da criação (ajustes do perfil). | A troca não afeta progresso, itens nem pets. | v0.2 | — |
| RF-PER-08 | Modo do aparelho: "Pais e crianças" (abre em "Quem vai jogar?"; Pais com PIN abre o painel e Crianças volta para a criança que estava aberta), "Só dos pais" (abre no painel, com PIN; opção de não pedir o PIN) e "Da criança" (abre direto na casa quando só uma criança joga ali). Automático pelo uso, ajustável em Área dos pais → Ajustes → De quem é este aparelho. | Cada modo abre na tela certa ao recarregar; a troca de visão nunca pula o PIN, salvo no celular dos pais com o PIN desligado. | v1.4 | T1, T2, T19, T22 |
| RF-PER-09 | Entrar em uma família com quem já joga no aparelho: a criança criada antes entra com o código da família e leva estrelas, moedas, pets, itens, sequência, histórico e tarefas. Fica em "Quem vai jogar?", no fim da Casa da criança (some quando a família deste aparelho já tem nome), na aba Família dos pais, no primeiro uso e no link do convite. Se os pais já a tinham cadastrado na família, a tela pergunta se é a mesma criança, e os dois progressos se juntam. | Pede antes o PIN deste aparelho. O PIN, as regras e o pote passam a ser os da família. Sem internet, com código errado ou família cheia, nada muda no aparelho. Tentar de novo não soma nada duas vezes. | v1.7 | T1, T2, T8, T22 |
| RF-PER-10 | Nome da família, de até 24 caracteres: pedido ao criar a família e trocado na aba Família. | Aparece ao entrar na família, em "Quem vai jogar?", no topo da área dos pais e nos outros aparelhos da família. Pode ficar em branco. | v1.7 | T1, T2, T22 |

### 3.2 Tarefas (TAR)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-TAR-01 | Pais criam, editam, reordenam e excluem tarefas com: nome (1–60 caracteres), ícone (emoji de uma lista), estrelas (Fácil 5, Média 10, Desafio 20 ou valor livre de 1 a 50), dias da semana, perfis, obrigatória (sim/não) e confiança (sim/não). | Salvar exige nome, ao menos 1 dia e ao menos 1 perfil. Excluir uma tarefa não apaga estrelas já ganhas. | v0.1 | T21 |
| RF-TAR-02 | Oferecer modelos de tarefas por idade (3–5, 6–8, 9–12 e 13+ anos), das mais simples às mais complexas, em três grupos (cuidar de mim, ajudar em casa, escola e estudos), marcáveis em lista com caixinhas, no primeiro uso e depois. Cada criança tem a própria lista e a própria idade; “Todos” marca para todas de uma vez. | Trocar de criança mantém o que já foi marcado, e o rodapé diz quantas tarefas cada uma vai ganhar. Adicionar cria as tarefas marcadas (tarefas de escola de segunda a sexta; faxinas no sábado); um modelo que a família já tem ganha as crianças que faltam, sem cópia; nada é adicionado se alguma criança passar de 20 tarefas num dia (RN-21). | v1.4, v1.8 | T21 |
| RF-TAR-03 | Mostrar na Casa as tarefas do dia do perfil (filtradas pelo dia da semana), com ícone, nome, estrelas e status. | Ordem definida pelos pais. Tarefas aprovadas descem para o fim da lista. | v0.1 | T8 |
| RF-TAR-04 | A criança marca "Feito!". A tarefa vai para "aguardando aprovação" ou, se tiver confiança, é aprovada na hora. | Enquanto aguarda, a criança pode desfazer o "Feito!". | v0.1 | T8 |
| RF-TAR-05 | Cada tarefa pode ser concluída uma vez por dia por perfil. | Depois de aprovada, o botão fica desabilitado até o dia seguinte. | v0.1 | T8 |
| RF-TAR-06 | Mostrar o progresso da meta do dia ("X de Y"). | O contador atualiza a cada aprovação. | v0.1 | T8 |
| RF-TAR-07 | Mostrar à criança o recado do "tenta de novo". | O recado aparece na tarefa até ela marcar "Feito!" de novo. | v0.2 | T8 |
| RF-TAR-08 | Cada tarefa mostra uma figura em pixel art, a partir do emoji escolhido (arte própria: desenhos em `tools/task_art.py`, folha gerada por `tools/task_icons.py`). Emoji sem figura continua como emoji. | A figura é igual em qualquer aparelho; na Casa ela aparece grande (56 px), num quadrado colorido conforme o estado. | v1.5 | T8, T20, T21 |
| RF-TAR-09 | Escolher as tarefas de cada criança: na aba Tarefas, tocar no nome de uma criança mostra todas as tarefas da família com caixinhas. | Um toque dá ou tira a tarefa só daquela criança, e já fica salvo. Se ela passaria de 20 tarefas num dia (RN-21), nada muda e um aviso diz o dia. Uma tarefa criada nessa lista já vem marcada só para ela. No formulário dá para marcar qualquer combinação de crianças. Com uma criança só, os nomes não aparecem. | v1.8 | T21 |

### 3.3 Aprovação (APR)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-APR-01 | Fila de aprovação agrupada por perfil, com ícone, nome, estrelas e horário da marcação. | Mostra só tarefas aguardando. Fila vazia exibe "Nada para aprovar". | v0.1 | T20 |
| RF-APR-02 | Aprovar uma tarefa, aprovar tudo ou mandar "tenta de novo" (recado opcional na v0.2). | "Tenta de novo" devolve a tarefa para "a fazer", sem perder nada. | v0.1 | T20 |
| RF-APR-03 | Ao aprovar: creditar estrelas e amizade, registrar no histórico, verificar meta do dia, desbloqueio de pets e caixa, e enfileirar celebrações para a criança. | As celebrações aparecem na próxima vez que o perfil for aberto, em ordem: tarefas aprovadas → caixa liberada → novo pet. Com mais de 3 aprovações, agrupa: "3 tarefas aprovadas! +25". Na família online, com o app aberto nos dois aparelhos, a tarefa marcada chega aos pais e a estrela volta para a criança em até 1 minuto. | v0.1, v1.10 | T9, T10, T17 |
| RF-APR-04 | Aprovação tardia: tarefa marcada no dia D e aprovada até 12h de D+1 conta para a meta de D. | Depois desse prazo ainda pode ser aprovada e dá estrelas, mas não conta para a meta nem para a sequência de D. | v0.1 | T20 |
| RF-APR-05 | Indicador de pendências no cadeado. | O número bate com o tamanho da fila. | v0.1 | T2, T8 |

### 3.4 Estrelas e pontos (PTS)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-PTS-01 | Creditar estrelas só por tarefa: tarefa aprovada e bônus de dia completo (valores na seção 4). Jogos, pet, caixa e item repetido dão moedas (RF-MOE-01). | Cada crédito fica registrado no histórico com origem e valor. | v0.1, v1.7 | T9 |
| RF-PTS-02 | As estrelas acumuladas nunca diminuem. | Nenhuma ação do jogo reduz o total. Só importar backup ou apagar dados muda o valor. | v0.1 | — |
| RF-PTS-03 | Contadores sempre visíveis na Casa: estrelas, moedas e sequência. | Valores atualizados ao voltar de qualquer tela. Tocar abre onde cada um vale: estrelas, os pets; moedas, a Loja; sequência, o calendário. | v0.1 | T8 |
| RF-PTS-04 | Animação "+N estrelas" a cada crédito. | Aparece em T9. | v0.1 | T9 |

### 3.5 Meta do dia e sequência (SEQ)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-SEQ-01 | Meta do dia configurável: todas as obrigatórias (padrão) ou um número mínimo delas. | A mudança vale a partir do dia seguinte. | v0.1 | T22 |
| RF-SEQ-02 | Dia completo: sequência +1, bônus de dia, caixa liberada. | Acontece no momento da aprovação que fecha a meta. | v0.1 | T10 |
| RF-SEQ-03 | Dias neutros (folga ou nenhuma obrigatória agendada) não contam nem quebram a sequência. | Sequência igual antes e depois de um dia neutro. | v0.1 | T14 |
| RF-SEQ-04 | Dia perdido sem escudo: sequência volta a 0, recorde preservado, mensagem positiva. | Mensagem: "Recomeçar também é coragem! {Pet} está pronto(a)." | v0.1 | T8 |
| RF-SEQ-05 | Escudo: ganho a cada 7 dias de sequência (máx. 2), usado sozinho num dia perdido. | Aviso: "Seu escudo salvou a sequência!". | v0.2 | T13, T14 |
| RF-SEQ-06 | Processar os dias passados ao abrir o app (o app pode ficar dias fechado). | Abrir depois de 3 dias sem uso aplica as regras a cada dia, em ordem. | v0.1 | — |
| RF-SEQ-07 | Tela de sequência: semana atual (feito, escudo, folga, hoje), recorde, escudos e próximas caixas. | Bate com o histórico. | v0.2 | T14 |

### 3.6 Caixa do dia (CX)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-CX-01 | Liberar uma caixa por dia completo, com nível definido pela sequência daquele dia. | Caixas não abertas ficam guardadas e mantêm o nível com que foram ganhas. | v0.1 | T8, T10 |
| RF-CX-02 | Botão da caixa na Casa: trancado ("faltam N tarefas") ou liberado (brilhando). Com mais de uma guardada, mostra a quantidade. | Estado correto em todos os casos. | v0.1 | T8 |
| RF-CX-03 | Abertura com animação (≈ 3 s): treme, toque para abrir, raios na cor da raridade, item. | Botão "pular" a partir da segunda abertura. | v0.1 | T10, T11 |
| RF-CX-04 | Conteúdo: moedas sorteadas na faixa do nível + 1 item sorteado pela tabela de chances. | Valores sempre dentro da faixa (seção 4). A caixa não dá estrelas. | v0.1, v1.7 | T11 |
| RF-CX-05 | Tela "O que pode sair?" com as chances do nível atual e o próximo nível. | Os percentuais exibidos são os mesmos usados no sorteio. | v0.1 | T12 |
| RF-CX-06 | Item repetido vira moedas, informado na revelação. | Texto: "Você já tinha! +N moedas". | v0.1, v1.7 | T11 |
| RF-CX-07 | Nos marcos de sequência, a caixa traz também um vale da lista dos pais. | Vale aparece na revelação e na mochila. | v0.2 | T13 |

### 3.7 Itens e mochila (ITM)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-ITM-01 | Catálogo de 24 itens das caixas (seção 8.3), em 5 tipos: acessório do personagem, acessório do pet, fundo da casinha, petisco e figurinha. Mais 22 itens que só a Loja vende (seção 8.6). | Todos aparecem na mochila depois de ganhos ou comprados. | v0.1 | T15 |
| RF-ITM-02 | Mochila com abas Acessórios, Fundos, Petiscos e Vales; borda na cor da raridade; quantidade; marca de equipado; itens não ganhos como "?". | Contador "X de 24", só com os itens das caixas. | v0.1 | T15 |
| RF-ITM-03 | Equipar: 1 acessório no personagem, até 3 no pet companheiro (cabeça, pescoço e costas) e 1 fundo da casinha, com prévia. | O equipado aparece na Casa, nos jogos e em T2. Um acessório novo só troca o que estava no mesmo lugar. | v0.1, v1.7 | T15, T8 |
| RF-ITM-04 | "Usar agora" na revelação equipa o item direto. | Substitui o item equipado do mesmo tipo. | v0.1 | T11 |
| RF-ITM-05 | Petiscos são consumíveis e acumulam quantidade. | Dar um petisco reduz a quantidade em 1. | v0.2 | T15, T18 |
| RF-ITM-06 | Vales com status "disponível" ou "usado"; só os pais marcam como usado. | Vale usado fica esmaecido na aba. | v0.2 | T15, T22 |

### 3.8 Pets (PET)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-PET-01 | 10 pets: 3 iniciais disponíveis desde o início e 7 desbloqueados por estrelas acumuladas (lendário também exige recorde ≥ 7). | Tabela da seção 8.1. | v0.1 | T16 |
| RF-PET-02 | Trocar o companheiro entre os pets desbloqueados a qualquer momento. | O novo companheiro aparece na Casa na hora. | v0.1 | T16, T18 |
| RF-PET-03 | Álbum: desbloqueados em cor; bloqueados em silhueta com barra de progresso e "faltam N". | Lendário mostra os dois requisitos. | v0.1 | T16 |
| RF-PET-04 | Cena de desbloqueio com nome, espécie e "Você sabia?". | Desbloqueios simultâneos geram uma cena para cada, em ordem. | v0.1 | T17 |
| RF-PET-05 | O companheiro aparece na casinha e reage a tarefa aprovada (pulo e coração). | Animação visível em T9. | v0.1 | T8, T9 |
| RF-PET-06 | Amizade de 0 a 100 por pet, com níveis 1 a 5, carinho diário e petiscos. | Valores na seção 4. A amizade nunca diminui. | v0.2 | T18 |
| RF-PET-07 | Acessório exclusivo de cada pet ao chegar no nível 5 de amizade. | Item entra na mochila e aparece uma celebração. | v0.2 | T18 |
| RF-PET-08 | Pet "com saudade" após 3 dias seguidos sem tarefa aprovada (só visual). | Some na próxima aprovação, com animação de festa. | v0.2 | T8 |

### 3.9 Área dos pais (PAI)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-PAI-01 | Acesso por PIN de 4 dígitos. | 3 erros seguidos bloqueiam por 60 s. "Esqueci" pede a resposta da pergunta de segurança e permite criar novo PIN. | v0.1 | T19 |
| RF-PAI-02 | Configurações: tarefas, perfis, meta do dia, dias de folga, trocar PIN. | Cada mudança é salva na hora. | v0.1 | T22 |
| RF-PAI-03 | Configurações avançadas: multiplicador de estrelas (×0,5 a ×2) e lista de vales. | O multiplicador afeta só créditos futuros. | v0.2 | T22 |
| RF-PAI-04 | Resumo da semana por perfil: dias feitos, escudos, folgas, nº de tarefas e estrelas. | Bate com o histórico. | v0.2 | T22 |
| RF-PAI-05 | Sair da área dos pais volta para "Quem vai jogar?" e ela tranca sozinha após 2 min sem toque. | Depois de trancar, precisa do PIN de novo. | v0.1 | T22 |
| RF-PAI-06 | Relatório com gráficos de 7, 30 ou 90 dias, de todos ou de uma criança: tarefas feitas, conclusão, dias com a meta, estrelas; tarefas por dia (por semana em 90 dias), calendário da sequência, conclusão por criança, por dia da semana e por tarefa. | Os números batem com o histórico; a conclusão conta só os dias encerrados; cada barra e cada dia mostram os números ao tocar, e o gráfico tem versão em tabela. | v1.3 | T22 |
| RF-PAI-07 | Menu dos pais com 6 botões, no formato do menu das crianças (embaixo no celular, ao lado no tablet e no PC): Início, Tarefas, Prêmios, Família, Relatório e Ajustes. Início mostra o que pede atenção, como está o dia de cada criança e o resumo da semana; Tarefas, a lista, os modelos e as regras do dia (meta e folga); Prêmios, o Pote da Família, o multiplicador e os vales; Família, o nome, as crianças e a família online; Ajustes, o aparelho, o horário de brincar, o PIN, o backup, a versão e os créditos. | Cada função fica numa aba só. O número de tarefas esperando aprovação aparece no botão Início em qualquer aba. | v1.7 | T22 |

### 3.10 Dados e backup (DAD)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-DAD-01 | Salvar o estado automaticamente após cada ação. | Fechar o navegador a qualquer momento não perde a última ação. | v0.1 | — |
| RF-DAD-02 | Exportar backup como arquivo `.json` e como código de texto para copiar. | O arquivo baixado reimporta sem diferenças. | v0.1 | T22 |
| RF-DAD-03 | Importar backup (arquivo ou código), com PIN e confirmação, validando a estrutura antes de substituir. | Arquivo inválido mostra erro e não altera nada. | v0.1 | T22 |
| RF-DAD-04 | Lembrete de backup quando o último tiver mais de 7 dias. | Aparece no Início da área dos pais. Some com a família online, que já guarda uma cópia criptografada no servidor. | v0.2 | T22 |
| RF-DAD-05 | Apagar todos os dados (PIN + digitar "APAGAR"). | Volta para T1. | v0.1 | T22 |
| RF-DAD-06 | Migrar automaticamente dados de versões anteriores ao carregar. | Abrir com dados da v0.1 numa versão nova não perde progresso. Na família online, os aparelhos podem atualizar em dias diferentes: o que ficou na versão antiga não apaga o que é novo, e ao atualizar ele relê as crianças que jogam em outros aparelhos. | v0.1, v1.7 | — |
| RF-DAD-07 | Limitar o histórico detalhado a 120 dias. Totais, recorde e estrelas não são afetados. | Registros mais antigos são removidos ao abrir o app. | v0.2 | — |

### 3.11 Som e ajustes (AJU)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-AJU-01 | Botão de tela cheia. | Funciona dentro do iframe do itch.io. | v0.1 | — |
| RF-AJU-02 | Tela de créditos (arte, fonte CC0). | Acessível pelos ajustes. | v0.1 | — |
| RF-AJU-03 | Efeitos sonoros sintetizados (toque, estrela, aprovação, caixa, desbloqueio). | Nenhum arquivo de áudio externo. | v0.2 | — |
| RF-AJU-04 | Botão de mudo, com escolha salva. Música opcional. | O mudo vale para todos os perfis. | v0.2 | — |

### 3.12 Modo de teste (DEV)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-DEV-01 | Ativar o modo de teste com `?debug=1` na URL + PIN. | Faixa "MODO TESTE" sempre visível enquanto ativo. | v0.1 | — |
| RF-DEV-02 | Ferramentas: avançar 1 dia, simular dia perdido, somar estrelas, forçar raridade da próxima caixa, zerar um perfil. | A data simulada substitui a real em todas as regras enquanto ativa. | v0.1 | — |

### 3.13 Planejados para a v1.0

| ID | Requisito | Ver. |
|---|---|---|
| RF-V1-01 | Tutorial guiado pela Capi no primeiro uso. | v1.0 |
| RF-V1-02 | Pote da Família: meta coletiva entre irmãos com prêmio para todos. | v1.0 |
| RF-V1-03 | Conquistas (ex.: 7 dias seguidos, 100 tarefas, todos os pets). | v1.0 |
| RF-V1-04 | Pets animados, cada um com 10 estados: parado, piscando, um gesto só dele, feliz, triste, dormindo, em festa, andando, comendo e a pose estreita das cartas da memória. Na casa, o companheiro anda, reage ao toque e dorme à noite. | v1.0, refeito na v1.6 |
| RF-V1-05 | Dias de folga por perfil. | v1.0 |
| RF-V1-06 | Versão em inglês. | v1.0 |
| RF-V1-07 | Eventos sazonais com caixas temáticas (Natal, Festa Junina, Dia das Crianças). | Futuro |
| RF-V1-08 | Animações curtas: a tarefa marcada pula e solta confete, o pet pula com um coração (também ao tocar nele), a aprovação dos pais solta confete e a barra da meta brilha quando completa. Respeitam “reduzir movimento” do sistema. | v1.5 |
| RF-V1-09 | O “Voltar” do sistema (botão ou gesto do Android, seta do navegador) anda dentro do app: fecha a janela aberta, pausa o jogo (outro Voltar sai dele) ou faz o mesmo que o Voltar da tela; na Casa, vai para “Quem vai jogar?”. Só fecha o app na primeira tela do aparelho. Não abre a área dos pais, e sair dela por ele pede o PIN de novo. Num passo sem volta (criar o PIN, janela travada), avisa antes de fechar. Dentro da página do itch.io, o Voltar é da página. | v1.8 |
| RF-V1-10 | Abertura com o ícone, o nome e uma barra enquanto o app carrega, na mesma cor da tela de abertura do sistema. Quando o ícone muda, quem já tinha o app instalado vê uma vez, no Início dos pais, como trocar o ícone antigo no próprio aparelho; o passo a passo também fica em Ajustes → Sobre o app. | v1.8 |
| RF-V1-11 | Novidade da versão: quem já jogava vê uma vez, na Casa, um cartão que conta o que chegou (parque, casas e jogos novos), com um botão para Brincar e outro para fechar. Perfil novo não vê. | v1.9 |
| RF-V1-12 | Versão nova: o app aberto procura sozinho uma versão publicada e avisa numa janela; o OK atualiza, com os mesmos dados. No app instalado, a janela só abre quando a versão nova está inteira no aparelho, com cada arquivo conferido, e nunca no meio de um jogo ou enquanto alguém escreve. Se a rede ainda entrega arquivos antigos, o app continua na versão que está e tenta de novo. | v1.5, v1.10 |

### 3.14 Brincar (JOG)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-JOG-01 | Área “Brincar” no menu das crianças, com o parque (RF-PAR-01) e 10 jogos simples em que o pet da criança participa, em dois grupos: Para pensar e Para mexer. Os jogos dão moedas (RF-MOE-02) e XP (RF-NIV-02), nunca estrelas nem itens. | Cada cartão mostra o jogo e o recorde da criança; jogo novo traz a etiqueta “Novo!” até a primeira partida. | v1.5, v1.7, v1.9 | T23, T24 |
| RF-JOG-02 | Jogo da velha contra o pet: a criança joga com o rosto dela, o pet com ele mesmo; as rodadas alternam quem começa. Nível fácil (o pet às vezes não bloqueia) e difícil (nunca perde). | Placar da sessão e vitórias guardadas. | v1.5 | T24 |
| RF-JOG-03 | Damas com regras brasileiras contra o pet: peças comem para trás, comer é obrigatório, vale a jogada que come mais, dama voa. Só brilham as peças que podem jogar. | 40 lances sem captura = empate. | v1.5 | T24 |
| RF-JOG-04 | Bloquinhos: peças caem e a criança completa linhas. Mostra onde a peça vai cair; fica mais rápido a cada 8 linhas. Botões, gestos ou teclado. | Recorde de pontos. | v1.5 | T24 |
| RF-JOG-05 | Estoura bolhas (40 s, sem como perder), Memória (6, 8 ou 10 pares de pets) e Vôlei dos bichos (contra outro pet, até 5 pontos; no fácil, um alvo na areia mostra onde a bola vai cair, e o companheiro ajuda quem está tentando chegar nela). | Recordes: pontos, menos jogadas e vitórias. No vôlei fácil, uma criança pequena que aperta as setas ganha a maioria das partidas, e quem fica parado não ganha. | v1.5, v1.10 | T24 |
| RF-JOG-06 | Os pais escolhem quando as crianças jogam: sempre, depois das tarefas (a meta do dia marcada, sem esperar a aprovação) ou nunca (o botão some). Vale também nos aparelhos das crianças na família online. | Com “depois das tarefas”, a área mostra quantas faltam e um botão para as tarefas. | v1.5 | T22, T23 |
| RF-JOG-07 | Empurra-caixa: visto de cima, a criança leva cada caixa até uma patinha. 39 fases, da mais fácil para a mais difícil. Anda com as setas da tela, deslizando o dedo, tocando no lugar ou pelo teclado. Sem tempo e sem como perder: dá para desfazer e recomeçar. | Toda fase tem solução (conferida nos testes). O pet avisa quando uma caixa ficou presa. A fase seguinte abre ao terminar a anterior; as feitas podem ser repetidas. | v1.9 | T24 |
| RF-JOG-08 | Cobrinha: sai da toca, come as frutas do menor número para o maior e entra na outra toca. Espera a primeira seta para começar. Fácil: 5 rodadas, nada machuca. Difícil: números salteados (3, 8, 12…), pedras e 3 corações. | O pet diz qual é o próximo número. Recorde: frutas comidas. | v1.9 | T24 |
| RF-JOG-09 | Pescaria: o pet pede peixes e a criança toca na água para jogar o anzol. Fácil: peixes de uma ou duas cores. Difícil: peixes com números que somam o pedido. 90 segundos, até 6 pedidos. O que não foi pedido volta para a água. | O tempo só anda depois do primeiro lance. Todo pedido pode ser feito com os peixes que aparecem. Recorde: pedidos prontos. | v1.9 | T24 |
| RF-JOG-10 | Corrida de pets: 4 raias, com barreiras para pular e uma piscina para nadar, tudo num botão só. O nível do pet ajuda um pouco. A criança corre ao lado da pista. | Quem pula bem ganha; quem não pula também chega. Todo lugar dá moedas. Vitórias guardadas. | v1.9 | T24 |

### 3.15 Moedas e Loja (MOE)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-MOE-01 | Duas recompensas com origens diferentes: **estrelas** só das tarefas; **moedas** de brincar, isto é, jogos, carinho e brincadeira com o pet, caixa do dia e item repetido. | Nenhum jogo soma estrela e nenhuma tarefa soma moeda. Quem já jogava antes da v1.7 fica com as estrelas que tinha, ganha 50 moedas de boas-vindas e vê a novidade uma vez. | v1.7 | T8, T11, T18, T24 |
| RF-MOE-02 | O fim de cada jogo mostra as moedas ganhas, o total e um atalho para a Loja. Os jogos dão até 60 moedas por dia para cada criança (RN-23). | Depois do limite dá para continuar jogando, sem moeda e com um aviso gentil. Toques seguidos no fim do jogo não pulam o resultado. | v1.7 | T24 |
| RF-MOE-03 | Loja no menu das crianças, com prateleiras de comidas, roupas dos pets, acessórios da criança e casa (enfeites e cenários). 54 itens só existem na Loja (seções 8.6 e 8.7); os outros também saem na caixa. | O pet da criança experimenta a roupa antes da compra. Exclusivos de amizade, itens de época e figurinhas não são vendidos. | v1.7 | T25 |
| RF-MOE-04 | Comprar desconta as moedas e guarda o item na mochila, com opção de usar na hora. | Pede confirmação com o preço. Sem moedas bastantes, mostra quantas faltam. Item que não é comida só se compra uma vez. | v1.7 | T25, T15 |
| RF-MOE-05 | As moedas são só do jogo: não se compram, não se vendem e não passam de uma criança para outra (RN-22). | Nenhuma tela pede dinheiro nem dados de pagamento. | v1.7 | — |

### 3.16 Nível dos pets (NIV)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-NIV-01 | Cada pet tem um nível de 1 a 20, que sobe com XP e nunca desce. Subir de nível dá 15 moedas e abre brinquedos do parque (RF-PAR-02). | O nível aparece na Casa, no álbum e na página do pet, com a barra do próximo. Subir de nível tem comemoração. | v1.9 | T8, T9, T16, T18 |
| RF-NIV-02 | O XP vai para o companheiro: cada jogo dá o mesmo tanto de XP e de moedas, cada brinquedo do parque dá 3 e cada tarefa aprovada dá 5. | Os jogos dão até 60 XP por dia. O fim do jogo mostra o XP e a barra do nível. | v1.9 | T24, T27 |

### 3.17 Casa de cada pet (CAS)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-CAS-01 | Cada pet tem a própria casa, no lugar onde o bicho vive (seção 8.1). A criança pode trocar o cenário pela casinha ou por um fundo que tenha. | O cenário da Casa muda junto com o companheiro. Quem já usava um fundo antes da v1.9 continua com ele na casa do companheiro. | v1.9 | T8, T18, T26 |
| RF-CAS-02 | Tela Decorar: pôr, arrastar, virar e guardar enfeites na casa do pet. Três enfeites são grátis e 26 se compram na Loja. Uma compra serve para todas as casas. | Até 12 enfeites por casa. Funciona com o dedo, o mouse e o teclado. Fica salvo na hora e aparece igual em qualquer tamanho de tela. | v1.9 | T26 |

### 3.18 Parque (PAR)

| ID | Requisito | Critério de aceite | Ver. | Telas |
|---|---|---|---|---|
| RF-PAR-01 | Parque com 8 brinquedos: balanço, escorregador, jogar bola, caixa de areia, gangorra, pula-pula, chafariz e carrossel. A criança e o companheiro brincam juntos, tocando na tela. Os irmãos do aparelho passeiam por lá. | Sem tempo, sem placar e sem como perder. O Voltar sai direto. | v1.9 | T23, T27 |
| RF-PAR-02 | Cada brinquedo dá 3 XP e 1 moeda na primeira vez do dia. Pula-pula, chafariz e carrossel abrem quando um pet da criança chega ao nível 2, 3 e 5. | Brinquedo fechado mostra o cadeado e o nível. Depois da primeira vez, dá para brincar à vontade. | v1.9 | T27 |

---

## 4. Regras de negócio

| ID | Regra |
|---|---|
| RN-01 | **Dia** = data local do aparelho (`AAAA-MM-DD`). O dia vira às 00:00. |
| RN-02 | **Janela de aprovação:** tarefa marcada no dia D e aprovada até 12:00 de D+1 conta para a meta de D. Depois disso dá só estrelas. |
| RN-03 | **Estrelas por tarefa** = arredondar para cima (valor × multiplicador). **Bônus de dia completo** = arredondar para cima (10 × multiplicador). Só tarefas dão estrelas. O multiplicador não afeta moedas. |
| RN-04 | **Meta do dia** = N tarefas obrigatórias aprovadas. Padrão: N = todas as obrigatórias do dia. Se o mínimo configurado for maior que o total do dia, a meta passa a ser todas do dia. |
| RN-05 | **Dia neutro:** dia de folga ou sem tarefa obrigatória agendada. Não altera a sequência nem gera caixa. |
| RN-06 | **Sequência:** dia completo → +1. Dia neutro → mantém. Dia perdido → consome 1 escudo (sequência mantida, sem +1 e sem caixa) ou, sem escudo, volta a 0. |
| RN-07 | **Escudo:** +1 quando a sequência chega a 7, 14, 21, 28…; máximo 2 guardados. |
| RN-08 | **Recorde** = maior sequência já atingida. Nunca diminui. |
| RN-09 | **Nível da caixa** pela sequência após o +1 do dia: 1–2 Papelão · 3–6 Madeira · 7–13 Prata · 14–29 Ouro · 30+ Cristal. |
| RN-10 | **Moedas da caixa** (sorteio uniforme): Papelão 10–20 · Madeira 15–30 · Prata 25–40 · Ouro 35–60 · Cristal 50–80. |
| RN-11 | **Chances de raridade:** Papelão C80 / I20 · Madeira C60 / I30 / R10 · Prata I60 / R30 / E10 · Ouro R70 / E30 · Cristal E100. |
| RN-12 | **Sorteio do item:** sorteia a raridade pela tabela; dentro dela, sorteia entre os itens únicos ainda não possuídos e os petiscos. Se não houver item novo naquela raridade, conta como repetido. |
| RN-13 | **Repetido** vira moedas: Comum 5 · Incomum 10 · Raro 20 · Épico 40. |
| RN-14 | **Vale:** na caixa dos marcos 7, 14, 21 e 30 dias e depois a cada 30 (60, 90…). Sorteio uniforme entre os vales ativos da lista. Lista vazia: sem vale. |
| RN-15 | **Desbloqueio de pet:** estrelas acumuladas ≥ limiar (seção 8.1). Lendário: também recorde ≥ 7. Verificado a cada crédito de estrelas. |
| RN-16 | **Amizade:** +2 por tarefa aprovada (para o companheiro no momento da aprovação), +1 por carinho (1 vez por dia por pet), petisco comum +5, petisco especial +15, comidas da Loja de +3 a +20 (seção 8.6). Máximo 100. Nunca diminui. |
| RN-17 | **Níveis de amizade:** 1 (0–19), 2 (20–39), 3 (40–59), 4 (60–79), 5 (80–100). Acessório exclusivo ao chegar no nível 5. |
| RN-18 | **Caixas guardadas:** sem limite de quantidade. Abrem em ordem, da mais antiga para a mais nova. |
| RN-19 | **Relógio:** se a data do aparelho for anterior à última data vista, o app não processa dias nem libera caixas até a data alcançar a última vista, e avisa os pais. |
| RN-20 | **PIN:** 4 dígitos, guardado como hash SHA-256 com sal. 3 erros seguidos → bloqueio de 60 s. |
| RN-21 | **Limites:** até 6 perfis; até 20 tarefas por dia por perfil; nome do perfil até 16 caracteres (12 até a v1.9; na família online, os pais só dão um nome com mais de 12 letras depois que o aparelho da criança tem a v1.10, porque a versão antiga não o aceita); nome da tarefa até 60; nome da família até 24. |
| RN-22 | **Monetização:** nenhuma compra com dinheiro, moeda paga ou anúncio, em nenhuma versão. As moedas da Loja só se ganham brincando. |
| RN-23 | **Moedas dos jogos** (ganhou / empatou / perdeu): velha 5 / 3 / 2 · vôlei 12 / 8 / 6 · damas 20 / 14 / 10. Memória 5, 8 ou 12 (6, 8 ou 10 pares). Bolhas: 3 + pontos ÷ 6. Bloquinhos: 3 + pontos ÷ 150. Empurra-caixa: 5 + fase ÷ 4, e 2 ao repetir uma fase. Cobrinha: 3 + frutas ÷ 3. Pescaria: 3 + 2 por pedido. Corrida: 15, 12, 9 ou 7, do 1º ao 4º lugar. Até 20 por partida e 60 por dia. |
| RN-24 | **Moedas do pet:** carinho +2 (1 vez por dia por pet, junto com a amizade), tocar no pet em casa +1, até 5 por dia, e cada brinquedo do parque +1 na primeira vez do dia. |
| RN-25 | **Preços:** itens das caixas pela raridade, Comum 40 · Incomum 80 · Raro 160 · Épico 300; petiscos das caixas 12 e 35; itens só da Loja nas seções 8.6 e 8.7. Cada criança começa com 50 moedas. |
| RN-26 | **Níveis dos pets:** do nível n para o seguinte são 20 + 10 × n de XP: 30 do 1 para o 2, 40 do 2 para o 3 e assim por diante, até 210 do 19 para o 20. Cada nível dá 15 moedas. O nível nunca desce. |
| RN-27 | **XP do dia:** jogos dão o mesmo tanto de XP e de moedas, até 60 XP por dia; cada brinquedo do parque, 3 na primeira vez do dia; cada tarefa aprovada, 5. Vai todo para o companheiro. |
| RN-28 | **Casas:** até 12 enfeites em cada uma, um de cada tipo. O que a criança tem serve em todas as casas ao mesmo tempo. |

---

## 5. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| RNF-01 | Entrega | Um único `index.html` com CSS e JS inline, sem build e sem dependências externas (nenhum CDN, fonte externa ou biblioteca). |
| RNF-02 | Rede | Zero requisições de rede depois de carregado. Funciona offline. Exceção: na versão do itch.io, o app abre escondida a página de embed do próprio itch para saber se há versão nova (nenhum dado sai do aparelho; sem internet, fica na versão atual). Exceção 2: a **família online**, opcional e ligada pelos pais, sincroniza com o servidor do projeto (`cloud/`, Cloudflare Worker); sem internet, cada aparelho segue funcionando e envia depois. |
| RNF-03 | Privacidade | Dados no `localStorage` do aparelho. Sem analytics, sem cookies, sem coleta. O único dado pessoal é o nome (apelido) da criança. Na família online, os documentos saem criptografados (AES-GCM) com uma chave que vem do código da família e nunca chega ao servidor; os pais podem apagar a família do servidor, e famílias sem uso por 400 dias são apagadas sozinhas (LGPD, art. 14: são os pais que ligam). |
| RNF-04 | Compatibilidade | Chrome Android 100+, Safari iOS 15+, Chrome, Edge e Firefox desktop atuais. Funciona dentro do iframe do itch.io. |
| RNF-05 | Layout | Mobile-first em retrato, a partir de 360×640. Tablet e computador usam a largura da tela, em colunas. Celular deitado (844×390 e 740×360): comemorações, caixas, fim de jogo, PIN, criação da criança e “Mudar visual” ficam em duas colunas, com o botão principal sempre à vista. Nada fica debaixo do entalhe, dos cantos ou da barra do sistema, em pé ou deitado. |
| RNF-06 | Toque | Alvos de toque com no mínimo 48 px. Botões principais com no mínimo 56 px de altura. |
| RNF-07 | Desempenho | Abre em menos de 2 s num celular intermediário. Animações sem travar. O app inteiro, sem música, tem até 350 KB comprimido (gzip), que é o que a internet baixa e o que decide a espera na abertura: vale para o arquivo único do `npm run build`, e o `npm run check` mede. Até a v1.9 a meta era pelo tamanho sem comprimir (600, 700 e depois 800 KB), que conta duas vezes os desenhos embutidos em base64. |
| RNF-08 | Acessibilidade | Contraste AA nos textos. Fonte pixel só em maiúsculas, em títulos e botões; textos corridos em fonte legível. Respeita `prefers-reduced-motion`. Raridade identificada por nome além da cor. |
| RNF-09 | Público infantil | Ícone + texto curto em toda ação da criança. Nenhuma ação destrutiva ao alcance da criança. Nenhuma mensagem negativa ou punitiva. |
| RNF-10 | Confiabilidade | Estado salvo por inteiro após cada ação. Erro de espaço no armazenamento mostra aviso aos pais e sugere backup. |
| RNF-11 | Manutenção | Textos centralizados num dicionário (preparado para EN). Conteúdo e balanceamento (pets, itens, caixas, chances, limiares) em constantes no topo do JS. |
| RNF-12 | Arte | Pixel art em escala inteira com `image-rendering: pixelated`, em densidade 2 (1 pixel da arte = meio px lógico). No arquivo único, as folhas de sprites vão embutidas em base64. |
| RNF-13 | Licenças | Só arte própria ou CC0. Créditos na tela de créditos e na página do itch.io. |
| RNF-14 | Validação | `node --check` no JS extraído antes de cada upload + checklist da seção 9 no aparelho. |

---

## 6. Modelo de dados

Chave do `localStorage`: `patinhas_v1`.

### 6.1 Entidades

| Entidade | Campos principais |
|---|---|
| **App** | `version`, `familyName`, `cloud` (família online), `pinHash`, `pinSalt`, `securityQuestion`, `securityAnswerHash`, `settings`, `rewards`, `lastSeenDate`, `lastBackupAt` |
| **Settings** | `dayGoal` (`"all"` ou número), `restDays` (0–6), `starMultiplier`, `sound` |
| **Profile** | `id`, `name`, `gender` (`F`/`M`), `avatar`, `activePet`, `pets`, `starsTotal`, `coins`, `coinDay` (moedas e XP dos jogos e do pet hoje), `parkDay` (brinquedos usados hoje), `news` (novidade ainda não vista), `streak`, `bestStreak`, `shields`, `equipped`, `inventory`, `vouchers`, `pendingBoxes`, `celebrations`, `lastPetCareDate` |
| **PetState** | `friendship` (0–100), `xp`, `unlockedAt`, `exclusiveGiven`, `home` (`bg`: `null` = onde o bicho vive, `"house"` ou um fundo; `items`: `[enfeite, x em %, y em pixels da arte, virado]`) |
| **Task** | `id`, `title`, `icon`, `stars`, `days`, `profiles`, `required`, `trusted`, `order` |
| **LogEntry** | `date`, `profile`, `task`, `status` (`done`/`approved`/`retry`), `markedAt`, `approvedAt`, `stars` |
| **Box** | `earnedOn`, `tier`, `streakAt` |
| **Voucher** | `id`, `text`, `earnedOn`, `used` |

### 6.2 Exemplo

```json
{
  "version": 1,
  "pinHash": "…", "pinSalt": "…",
  "securityQuestion": "Nome do primeiro bichinho da família?",
  "securityAnswerHash": "…",
  "settings": { "dayGoal": "all", "restDays": [0], "starMultiplier": 1, "sound": true },
  "rewards": [
    { "id": "r1", "text": "Escolher o filme da noite", "active": true },
    { "id": "r2", "text": "Sobremesa especial", "active": true }
  ],
  "lastSeenDate": "2026-12-16",
  "lastBackupAt": "2026-12-10T20:15:00",
  "profiles": [{
    "id": "p1", "name": "Ana", "gender": "F", "avatar": "menina_1",
    "activePet": "capi",
    "pets": {
      "capi":     { "friendship": 52, "xp": 85, "unlockedAt": "2026-12-01", "exclusiveGiven": false,
                    "home": { "bg": null, "items": [["pet_bowl", 14, 4, 0], ["paw_rug", 50, 10, 0]] } },
      "caramelo": { "friendship": 0,  "unlockedAt": "2026-12-01", "exclusiveGiven": false },
      "mingau":   { "friendship": 0,  "unlockedAt": "2026-12-01", "exclusiveGiven": false },
      "bolinha":  { "friendship": 8,  "unlockedAt": "2026-12-05", "exclusiveGiven": false },
      "bicudo":   { "friendship": 4,  "unlockedAt": "2026-12-11", "exclusiveGiven": false }
    },
    "starsTotal": 820, "coins": 135, "streak": 5, "bestStreak": 9, "shields": 0,
    "equipped": { "head": "palha", "petHead": "pirate_hat", "petNeck": null, "petBack": "flying_cape", "background": "fundo_quarto" },
    "inventory": { "palha": 1, "laco": 1, "bone": 1, "osso": 2 },
    "vouchers": [],
    "pendingBoxes": [],
    "celebrations": [],
    "lastPetCareDate": "2026-12-16"
  }],
  "tasks": [{
    "id": "t1", "title": "Guardar os brinquedos", "icon": "🧸", "stars": 10,
    "days": [1,2,3,4,5,6], "profiles": ["p1"], "required": true, "trusted": false, "order": 2
  }],
  "log": [
    { "date": "2026-12-16", "profile": "p1", "task": "t1", "status": "approved",
      "markedAt": "2026-12-16T17:02", "approvedAt": "2026-12-16T19:40", "stars": 10 }
  ]
}
```

---

## 7. Fluxos e critérios de aceite

### UC-01 — Primeiro uso
- **Dado** um aparelho sem dados
- **Quando** a criança toca em "Começar", informa o nome, escolhe "Menina", o visual 1 e a Capi
- **E** um adulto cria o PIN (2 vezes), a pergunta de segurança e importa o pacote 6–8 anos
- **Então** a Casa abre com 7 tarefas, 0 estrelas, sequência 0 e a Capi na casinha.

### UC-02 — Dia completo e caixa
- **Dado** um perfil com sequência 5 e 4 tarefas obrigatórias hoje
- **Quando** os pais aprovam a 4ª tarefa
- **Então** a sequência vai para 6, entram +10 estrelas de bônus e uma Caixa de Madeira é liberada
- **E** ao abrir o perfil a criança vê, em ordem, a celebração das tarefas e a caixa
- **E** a caixa dá entre 15 e 30 estrelas e 1 item sorteado pelas chances da Madeira.

### UC-03 — Aprovação na manhã seguinte
- **Dado** que a criança marcou a última tarefa obrigatória às 21:00 do dia D
- **Quando** os pais aprovam às 08:00 de D+1
- **Então** o dia D conta como completo, a sequência sobe e a caixa de D é liberada.
- **Quando**, em vez disso, os pais aprovam às 13:00 de D+1
- **Então** a tarefa dá estrelas, mas o dia D é tratado como perdido.

### UC-04 — Dia perdido com escudo (v0.2)
- **Dado** um perfil com sequência 9 e 1 escudo
- **Quando** um dia útil passa sem a meta
- **Então** o escudo é consumido, a sequência continua 9, não há caixa nesse dia
- **E** a criança vê "Seu escudo salvou a sequência!".

### UC-05 — Dia perdido sem escudo
- **Dado** um perfil com sequência 9, recorde 9 e nenhum escudo
- **Quando** um dia útil passa sem a meta
- **Então** a sequência vai para 0, o recorde continua 9 e aparece a mensagem positiva de recomeço.

### UC-06 — Desbloqueio de pet
- **Dado** um perfil com 590 estrelas
- **Quando** uma tarefa de 10 estrelas é aprovada
- **Então** o total vai para 600, o Bicudo é desbloqueado e a cena "Um novo amigo chegou!" entra na fila de celebrações.

### UC-07 — Backup e restauração
- **Dado** um aparelho com 2 perfis
- **Quando** os pais exportam o backup, apagam tudo e importam o arquivo
- **Então** perfis, estrelas, pets, itens, tarefas e configurações voltam idênticos.

### UC-08 — Relógio alterado
- **Dado** que o app foi aberto pela última vez em 16/12
- **Quando** a data do aparelho é mudada para 10/12
- **Então** nenhum dia é processado, nenhuma caixa é liberada e a área dos pais mostra um aviso.

---

## 8. Conteúdo e balanceamento

### 8.1 Pets

| ID | Nome | Espécie | Artigo | Obtenção | Personalidade | Você sabia? | Exclusivo (amizade 5) | Casa (desde a v1.9) |
|---|---|---|---|---|---|---|---|---|
| `capi` | Capi | capivara | a | Inicial | Calma e amiga de todo mundo | É o maior roedor do mundo. | Lencinho da Capi | Lagoa |
| `caramelo` | Caramelo | vira-lata caramelo | o | Inicial | Leal e animado | Não tem raça definida, então cada um é único. | Bandana xadrez | Quintal |
| `mingau` | Mingau | gatinho | o | Inicial | Curioso e dorminhoco | Gatos passam boa parte do dia dormindo. | Guizo dourado | Casinha |
| `bolinha` | Bolinha | tatu-bola | o | 250 | Tímido | Se enrola numa bola para se proteger e só existe no Brasil. | Gorrinho de lã | Caatinga |
| `bicudo` | Bicudo | tucano | o | 600 | Falante | O bico é enorme, mas leve: por dentro parece uma esponja. | Chapéu de marinheiro | Amazônia |
| `soneca` | Soneca | bicho-preguiça | o | 1.000 | Tranquilo | Desce da árvore mais ou menos uma vez por semana. | Touca de dormir | Mata Atlântica |
| `dourado` | Dourado | mico-leão-dourado | o | 1.500 | Brincalhão | Vive só na Mata Atlântica e é uma espécie protegida. | Coroa de folhas | Mata Atlântica |
| `rosinha` | Rosinha | boto-cor-de-rosa | a | 2.200 | Sonhadora | É um golfinho de rio que vive na Amazônia. | Boia de patinho | Rio |
| `guara` | Guará | lobo-guará | o | 3.000 | Elegante | Adora comer uma fruta chamada lobeira. | Cachecol listrado | Cerrado |
| `pintada` | Pintada | onça-pintada | a | 4.000 + recorde ≥ 7 | Corajosa (lendária) | É o maior felino das Américas. | Capa de rainha | Pantanal |

O **artigo** é usado nas frases do jogo ("A Capi ficou orgulhosa!", "O Bicudo ficou orgulhoso!"). Desde a v1.7 só as tarefas dão estrelas. No ritmo de ~60 por dia (o pacote de 7 tarefas mais o bônus), os limiares caem em ≈ 5, 10, 17, 25, 37, 50 e 67 dias.

### 8.2 Caixas

| Nível | Sequência | Moedas | Comum | Incomum | Raro | Épico | Extra |
|---|---|---|---|---|---|---|---|
| Papelão | 1–2 | 10–20 | 80% | 20% | — | — | — |
| Madeira | 3–6 | 15–30 | 60% | 30% | 10% | — | — |
| Prata | 7–13 | 25–40 | — | 60% | 30% | 10% | Escudo ao chegar em 7 (v0.2) |
| Ouro | 14–29 | 35–60 | — | — | 70% | 30% | Escudo em 14, 21, 28 (v0.2) |
| Cristal | 30+ | 50–80 | — | — | — | 100% | — |

Vales nos marcos 7, 14, 21, 30 e depois a cada 30 dias (v0.2).

### 8.3 Itens do MVP (24)

| ID | Nome | Tipo | Raridade | Arte no GDD |
|---|---|---|---|---|
| `laco` | Laço rosa | Acessório personagem | Comum | sim |
| `bone` | Boné azul | Acessório personagem | Comum | sim |
| `osso` | Petisco de osso (+5) | Petisco | Comum | sim |
| `petisco_fruta` | Petisco de fruta (+5) | Petisco | Comum | a fazer |
| `lenco_amarelo` | Lencinho amarelo | Acessório pet | Comum | a fazer |
| `fundo_quarto` | Quarto | Fundo | Comum | a fazer |
| `fig_capi` | Figurinha da Capi | Figurinha | Comum | a fazer |
| `fig_estrela` | Figurinha de estrela | Figurinha | Comum | a fazer |
| `palha` | Chapéu de palha | Acessório personagem | Incomum | sim |
| `oculos` | Óculos escuros | Acessório personagem | Incomum | sim |
| `coleira` | Coleira vermelha | Acessório pet | Incomum | sim |
| `gravatinha` | Gravatinha borboleta | Acessório pet | Incomum | a fazer |
| `fundo_quintal` | Quintal | Fundo | Incomum | a fazer |
| `fundo_praia` | Praia | Fundo | Incomum | a fazer |
| `petisco_especial` | Petisco especial (+15) | Petisco | Incomum | a fazer |
| `fig_tucano` | Figurinha do tucano | Figurinha | Incomum | a fazer |
| `coroa` | Coroa de flores | Acessório personagem | Raro | sim |
| `capa` | Capa de herói | Acessório personagem | Raro | a fazer |
| `chapeu_festa` | Chapeuzinho de festa | Acessório pet | Raro | a fazer |
| `fundo_amazonia` | Floresta Amazônica | Fundo | Raro | a fazer |
| `fig_dourada` | Figurinha dourada | Figurinha | Raro | a fazer |
| `tiara` | Tiara real | Acessório personagem | Épico | sim |
| `asas` | Asinhas de borboleta | Acessório pet | Épico | a fazer |
| `fundo_noite` | Noite estrelada | Fundo | Épico | a fazer |

Totais: 8 comuns, 8 incomuns, 5 raros, 3 épicos. Petiscos acumulam; os demais são únicos.

### 8.4 Pacotes de tarefas padrão

| 6 a 8 anos | Estrelas | 9 a 12 anos | Estrelas |
|---|---|---|---|
| 🛏️ Arrumar a cama | 5 | 🛏️ Arrumar a cama e o quarto | 10 |
| 🧸 Guardar os brinquedos | 10 | 🧽 Lavar a louça de uma refeição | 20 |
| 🪥 Escovar os dentes (manhã e noite) | 5 | 🧹 Varrer o quarto | 10 |
| 👕 Roupa suja no cesto | 5 | 👚 Dobrar e guardar as roupas | 10 |
| 🍽️ Ajudar a pôr a mesa | 10 | 🗑️ Levar o lixo | 5 |
| 🪴 Regar as plantas | 5 | 📚 Fazer a lição de casa | 10 |
| 🎒 Arrumar a mochila | 10 | 🚿 Deixar o banheiro arrumado | 5 |

Todas obrigatórias, de segunda a sábado (domingo é folga no padrão).

### 8.5 Frases de elogio (sorteadas na aprovação)

- Mandou bem!
- {Artigo maiúsculo} {pet} ficou {orgulhoso/orgulhosa}!
- Que capricho!
- Isso aí, {nome}!
- Mais uma pra conta!
- Casa brilhando!
- Você é demais!
- Ajudante de primeira!

### 8.6 Itens da Loja (22)

Só a Loja vende estes; não saem nas caixas nem contam no "X de 24". O número ao lado da comida é quanto ela soma na amizade.

| ID | Nome | Tipo | Moedas |
|---|---|---|---|
| `carrot_treat` | Cenoura | Comida (+3) | 8 |
| `corn_treat` | Espiga de milho | Comida (+4) | 10 |
| `cheese_bread` | Pão de queijo | Comida (+6) | 15 |
| `fish_treat` | Peixinho | Comida (+6) | 15 |
| `ice_pop` | Picolé | Comida (+8) | 20 |
| `acai_bowl` | Tigela de açaí | Comida (+10) | 25 |
| `party_cake` | Bolo de festa | Comida (+20) | 45 |
| `hibiscus` | Flor de hibisco | Cabeça | 40 |
| `flower_lei` | Colar de flores | Pescoço | 50 |
| `cowboy_hat` | Chapéu de vaqueiro | Cabeça | 80 |
| `bunny_ears` | Orelhas de coelho | Cabeça | 90 |
| `rainbow_scarf` | Cachecol arco-íris | Pescoço | 90 |
| `pet_backpack` | Mochilinha | Costas | 100 |
| `headphones` | Fone de ouvido | Cabeça | 110 |
| `flying_cape` | Capa voadora | Costas | 130 |
| `star_medal` | Medalha de estrela | Pescoço | 140 |
| `pirate_hat` | Chapéu de pirata | Cabeça | 150 |
| `wizard_hat` | Chapéu de mago | Cabeça | 170 |
| `dino_spikes` | Espinhos de dinossauro | Costas | 180 |
| `gold_crown` | Coroa de ouro | Cabeça | 260 |
| `angel_wings` | Asas de anjo | Costas | 300 |
| `rocket_pack` | Foguete nas costas | Costas | 350 |

A Loja também vende os itens das caixas que não são figurinhas (RN-25). Uma criança que joga um pouco todo dia junta de 60 a 90 moedas: uma roupa simples por dia, uma das mais caras em 4 ou 5 dias.

### 8.7 Enfeites e cenários das casas (35)

Os três primeiros são de toda criança; os outros só a Loja vende. Cada um se compra uma vez e serve para as casas de todos os pets.

| ID | Nome | Onde fica | Moedas |
|---|---|---|---|
| `pet_bowl` | Potinho de ração | Chão | grátis |
| `play_ball` | Bola | Chão | grátis |
| `paw_rug` | Tapete de patinha | Tapete | grátis |
| `mushrooms` | Cogumelos | Chão | 30 |
| `plant` | Vaso de planta | Chão | 40 |
| `toys` | Blocos e bola | Chão | 40 |
| `flags` | Bandeirinhas | No ar | 40 |
| `balloons` | Balões | No ar | 40 |
| `pet_bed` | Caminha | Chão | 45 |
| `picnic_rug` | Toalha de piquenique | Tapete | 45 |
| `castle` | Castelo de areia | Chão | 50 |
| `kite` | Pipa | No ar | 50 |
| `lamp` | Abajur | Chão | 60 |
| `campfire` | Fogueira | Chão | 70 |
| `parasol` | Guarda-sol | Chão | 75 |
| `star_rug` | Tapete de estrela | Tapete | 80 |
| `scratcher` | Arranhador | Chão | 85 |
| `light_string` | Varal de luzes | No ar | 90 |
| `guitar` | Violão | Chão | 95 |
| `kennel` | Casinha | Chão | 110 |
| `tent` | Barraca | Chão | 120 |
| `hammock` | Rede | Chão | 130 |
| `fish_tank` | Aquário | Chão | 140 |
| `sofa` | Sofá | Chão | 150 |
| `mini_pool` | Piscininha | Chão | 160 |
| `treasure` | Baú do tesouro | Chão | 180 |
| `rainbow` | Arco-íris | No ar | 220 |
| `fountain` | Fonte | Chão | 240 |
| `gold_statue` | Estátua dourada | Chão | 320 |
| `bg_lagoon` | Lagoa | Cenário | 90 |
| `bg_forest` | Mata Atlântica | Cenário | 110 |
| `bg_caatinga` | Caatinga | Cenário | 110 |
| `bg_cerrado` | Cerrado | Cenário | 130 |
| `bg_river` | Rio | Cenário | 140 |
| `bg_pantanal` | Pantanal | Cenário | 160 |

---

## 9. Checklist de testes no aparelho

Critério de aceite do MVP: todos os itens marcados no celular das crianças, usando o modo de teste para simular os dias.

**Primeiro uso e perfis**
- [ ] Sem dados, abre na tela de boas-vindas.
- [ ] Criação de perfil completa em menos de 2 minutos, sem ajuda, por uma criança de 7 anos.
- [ ] Nome vazio, longo ou com símbolo mostra aviso amigável.
- [ ] Não é possível entrar na Casa sem PIN definido.
- [ ] Segundo perfil aparece em "Quem vai jogar?" com seus próprios dados.

**Tarefas e aprovação**
- [ ] Tarefa só aparece nos dias da semana configurados.
- [ ] "Feito!" vai para aguardando; desfazer funciona.
- [ ] Tarefa com confiança aprova na hora.
- [ ] "Aprovar tudo" credita as estrelas certas em cada perfil.
- [ ] "Tenta de novo" devolve a tarefa sem tirar estrelas.
- [ ] Aprovação até 12h do dia seguinte conta para o dia anterior; depois das 12h, não conta.

**Sequência e caixa**
- [ ] Dia completo libera a caixa do nível certo (testar 1, 3, 7, 14 e 30 dias).
- [ ] Moedas da caixa sempre dentro da faixa.
- [ ] Domingo (folga) não quebra a sequência.
- [ ] Dia perdido zera a sequência e mantém o recorde.
- [ ] Caixa não aberta continua lá no dia seguinte, com o mesmo nível.
- [ ] "O que pode sair?" mostra as mesmas chances do sorteio.
- [ ] Item repetido vira moedas e avisa.

**Pets e itens**
- [ ] Pet desbloqueia exatamente no limiar; cena aparece uma vez.
- [ ] Dois desbloqueios de uma vez geram duas cenas.
- [ ] Onça só desbloqueia com 4.000 estrelas e recorde ≥ 7.
- [ ] Trocar companheiro reflete na Casa na hora.
- [ ] Equipar acessório e fundo aparece na Casa.
- [ ] O pet usa chapéu, algo no pescoço e algo nas costas ao mesmo tempo.

**Casas, níveis e parque**
- [ ] Trocar de companheiro troca o cenário da Casa e os enfeites.
- [ ] Decorar: pôr, arrastar com o dedo, virar e guardar um enfeite; fechar o app e abrir de novo mantém tudo no lugar.
- [ ] Enfeite comprado para um pet aparece na lista de todos.
- [ ] Jogo e brinquedo dão XP; subir de nível mostra a comemoração e soma 15 moedas.
- [ ] Os 8 brinquedos do parque funcionam; o fechado mostra o nível que o abre.
- [ ] Empurra-caixa: desfazer, recomeçar e passar de fase. Cobrinha: comer na ordem e entrar na toca. Pescaria: um pedido certo e um errado. Corrida: pular, nadar e chegar.

**Moedas e Loja**
- [ ] Fim de jogo mostra as moedas e o contador sobe; as estrelas não mudam.
- [ ] Depois de 60 moedas de jogos no dia, dá para jogar sem ganhar mais.
- [ ] Comprar desconta o preço certo e o item aparece na mochila.
- [ ] Sem moedas, a Loja diz quantas faltam e não vende.

**Família**
- [ ] O nome da família aparece em "Quem vai jogar?" e na área dos pais.
- [ ] Criança criada antes entra com o código e leva estrelas, moedas, pets, itens e tarefas.
- [ ] Código errado ou sem internet: nada muda no aparelho.
- [ ] Tarefa com 60 letras salva, abre para editar e aparece inteira na Casa.

**Dados e robustez**
- [ ] Fechar o navegador no meio de uma ação não perde progresso.
- [ ] Exportar → apagar → importar restaura tudo.
- [ ] Arquivo de backup inválido é recusado sem estragar os dados.
- [ ] Voltar a data do aparelho não libera caixas.
- [ ] Ficar 3 dias sem abrir processa os 3 dias corretamente.
- [ ] Funciona dentro do iframe do itch.io e em tela cheia.
- [ ] Funciona sem internet depois de carregado.
- [ ] `node --check` sem erros no JS extraído.

---

## 10. Rastreabilidade telas × requisitos

| Tela | Nome | Requisitos | Ver. |
|---|---|---|---|
| T1 | Boas-vindas | RF-PER-01, RF-PER-09 | v0.1, v1.7 |
| T2 | Quem vai jogar? | RF-PER-05, RF-PER-09, RF-PER-10, RF-APR-05 | v0.1, v1.7 |
| T3 | Nome | RF-PER-02, RF-PER-03 | v0.1 |
| T4 | Menina ou Menino | RF-PER-02 | v0.1 |
| T5 | Visual | RF-PER-02 | v0.1 |
| T6 | Pet inicial | RF-PER-02, RF-PET-01 | v0.1 |
| T7 | Confirmação | RF-PER-02 | v0.1 |
| T8 | Casa | RF-TAR-03 a 06, RF-PTS-03, RF-CX-02, RF-PET-05, RF-SEQ-04, RF-PER-09, RF-MOE-01, RF-NIV-01, RF-CAS-01, RF-V1-11 | v0.1, v1.7, v1.9 |
| T9 | Tarefa aprovada | RF-APR-03, RF-PTS-04, RF-PET-05, RF-NIV-01 | v0.1, v1.9 |
| T10 | Caixa liberada | RF-SEQ-02, RF-CX-01, RF-CX-03 | v0.1 |
| T11 | Item revelado | RF-CX-03, RF-CX-04, RF-CX-06, RF-ITM-04 | v0.1 |
| T12 | O que pode sair? | RF-CX-05 | v0.1 |
| T13 | Marco de 7 dias | RF-CX-07, RF-SEQ-05 | v0.2 |
| T14 | Sequência | RF-SEQ-03, RF-SEQ-05, RF-SEQ-07 | v0.2 |
| T15 | Mochila | RF-ITM-01 a 06, RF-CAS-02 | v0.1, v1.9 |
| T16 | Álbum de pets | RF-PET-01 a 03, RF-NIV-01 | v0.1, v1.9 |
| T17 | Novo pet | RF-PET-04 | v0.1 |
| T18 | Detalhe do pet | RF-PET-02, RF-PET-06, RF-PET-07, RF-NIV-01, RF-CAS-01 | v0.2, v1.9 |
| T19 | PIN | RF-PAI-01, RF-PER-04 | v0.1 |
| T20 | Aprovar tarefas | RF-APR-01 a 04 | v0.1 |
| T21 | Tarefas e editar tarefa | RF-TAR-01, RF-TAR-02, RF-TAR-09 | v0.1, v1.8 |
| T22 | Área dos pais (6 abas) | RF-PAI-02 a 07, RF-PER-06 a 10, RF-DAD-02 a 05, RF-SEQ-01, RF-V1-10 | v0.1 a v1.8 |
| T23 | Brincar | RF-JOG-01, RF-JOG-06, RF-PAR-01 | v1.5, v1.9 |
| T24 | Jogo | RF-JOG-01 a 05, RF-JOG-07 a 10, RF-MOE-02, RF-NIV-02, RF-V1-09 (pausa) | v1.5, v1.7 a v1.9 |
| T25 | Loja | RF-MOE-03, RF-MOE-04, RF-CAS-02 | v1.7, v1.9 |
| T26 | Decorar a casa | RF-CAS-01, RF-CAS-02 | v1.9 |
| T27 | Parque | RF-PAR-01, RF-PAR-02, RF-NIV-02 | v1.9 |

---

## 11. Premissas, restrições e fora de escopo

**Premissas**
- A família usa um aparelho compartilhado ou, com a família online, um aparelho para cada um.
- Um adulto faz a configuração inicial.
- O relógio do aparelho está correto na maior parte do tempo.

**Restrições**
- Os dados ficam no navegador do aparelho. Com a família online, uma cópia criptografada fica no servidor, que não consegue ler o conteúdo.
- Limite de armazenamento do `localStorage` (≈ 5 MB por site).
- Publicação no itch.io como projeto HTML (zip com `index.html`).

**Fora de escopo**
- Contas com e-mail e senha (a família online usa só um código).
- Compras com dinheiro, moeda paga, anúncios.
- Notificações push e lembretes fora do app.
- Ranking ou comparação entre irmãos.
- Chat ou qualquer comunicação entre usuários.

---

## 12. Decisões em aberto

| # | Questão | Proposta deste documento |
|---|---|---|
| 1 | Nome final do jogo | Patinhas do Lar |
| 2 | Os 2 pets iniciais não escolhidos | Livres para troca desde o início |
| 3 | Janela de aprovação tardia | Até 12h do dia seguinte |
| 4 | Aprovação depois da janela | Dá estrelas, não conta para a sequência |
| 5 | Recuperação do PIN | Pergunta de segurança |
| 6 | Limite de perfis | 6 |
| 7 | Dias de folga | Globais na v0.1, por perfil na v1.0 |
| 8 | Nome repetido entre perfis | Permitido, com aviso |
| 9 | Arte final dos pets | Pixel art própria do GDD, animada na v1.0 |
| 10 | Idioma no lançamento | PT-BR, com textos preparados para EN |

---

## 13. Histórico

| Versão | Data | Autor | Mudança |
|---|---|---|---|
| 1.0 | 16/12/2026 | Welington | Primeira versão, a partir do GDD v0.2. |
| 1.5 | 17/12/2026 | Welington | Figuras nas tarefas (RF-TAR-08), animações (RF-V1-08) e a área Brincar com 6 jogos (RF-JOG-01 a 06). |
| 1.6 | 22/12/2026 | Welington | Visual refeito: pets animados (RF-V1-04), cenários que mudam com a hora do dia, figuras próprias nas tarefas (RF-TAR-08), telas das crianças e dos pais, e os 6 jogos com cenário próprio e controles novos. O limite de tamanho passa a ser medido no arquivo único (RNF-07). |
| 1.7 | 22/12/2026 | Welington | Estrelas só das tarefas; moedas de brincar e a Loja, com 22 itens novos e até 3 acessórios no pet (RF-MOE-01 a 05, RN-23 a 25). Menu dos pais em 6 abas (RF-PAI-07). Nome da família (RF-PER-10) e entrada na família de quem já joga (RF-PER-09). Nome da tarefa com até 60 letras (RN-21). Meta de tamanho de 700 KB (RNF-07). Ícone novo. |
| 1.8 | 23/12/2026 | Welington | Tarefas escolhidas para cada criança, nos modelos e na lista (RF-TAR-02, RF-TAR-09). O Voltar do Android anda dentro do app e pausa os jogos (RF-V1-09). Abertura com o ícone novo e aviso de como trocar o ícone antigo (RF-V1-10). |
| 1.9 | 23/12/2026 | Welington | Parque com 8 brinquedos (RF-PAR-01, RF-PAR-02), uma casa para cada pet, com 29 enfeites e 6 cenários novos (RF-CAS-01, RF-CAS-02), nível dos pets (RF-NIV-01, RF-NIV-02, RN-26 a 28) e quatro jogos: empurra-caixa, cobrinha, pescaria e corrida (RF-JOG-07 a 10). Cartão de novidade (RF-V1-11). Meta de tamanho de 800 KB (RNF-07). |
| 1.10 | 23/12/2026 | Welington | Nome da criança com até 16 letras, inteiro em todas as telas (RF-PER-03, RN-21). Celular deitado em duas colunas (RNF-05). A versão nova só é oferecida quando está inteira no aparelho (RF-V1-12). Vôlei fácil ganho por crianças pequenas (RF-JOG-05). Na família online, a tarefa aprovada chega ao aparelho da criança em até 1 minuto (RF-APR-03). Meta de tamanho medida comprimida: 350 KB (RNF-07). |
