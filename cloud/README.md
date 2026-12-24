# Família online: servidor de sincronização

Com a família online, cada criança joga no próprio aparelho (tablet, celular) e os pais acompanham, aprovam e mudam
as tarefas pelo celular deles. Ela é opcional: sem ligar, o app continua 100% no aparelho, como sempre foi.

O servidor é um **Cloudflare Worker** com um banco **D1**, no plano gratuito (100 mil requisições e 100 mil linhas
gravadas por dia, 5 GB, sem pausar por falta de uso). Uma família ativa usa algumas centenas de requisições por dia.

## Como funciona

- **Os pais criam a família** no painel (Área dos pais → Família online). O app gera um **código de 28 caracteres**:
  os 8 primeiros identificam a família e os 20 seguintes são o segredo, com 100 bits.
- **Os outros aparelhos entram com o código** pela tela inicial ("Entrar na família com um código") ou pelo link de
  convite (`…/#join=CÓDIGO`). Cada aparelho escolhe quem joga nele, ou "ninguém", no caso do celular dos pais.
- **Documentos.** No servidor, cada família tem:
  - `plan`: tarefas, recompensas, regras, pote e PIN dos pais. Os pais podem mudar em qualquer aparelho.
  - `p_<id>`: o progresso de cada criança. Só o aparelho onde ela joga escreve nele, e só ele roda o jogo dela
    (estrelas, caixas, sequência), para nada contar em dobro.
- **Versões.** Cada documento tem uma versão. O servidor recusa uma gravação feita sobre uma versão velha. O app então
  busca a nova, mescla (o que mudou de um lado só vale; listas como tarefas e recompensas são mescladas item a item) e
  grava de novo.
- **Ações dos pais vão como comandos.** Aprovar, devolver, usar um vale, renomear ou mudar o visual de uma criança que
  joga em outro aparelho vira um **comando** dentro do `plan`. O aparelho dela aplica o comando (e a criança vê a festa
  de "Tarefa aprovada!"); os outros aparelhos já mostram a ação como feita.
- **Sem internet, tudo segue funcionando.** O app sincroniza ao abrir, ao voltar para a frente, a cada minuto (a cada
  15 s nas telas dos pais e enquanto uma tarefa espera resposta), quando a internet volta e logo depois de cada mudança.

Código: [api.mjs](api.mjs) (rotas, versões, limites), [worker.mjs](worker.mjs) (D1),
[src/js/core/cloud.js](../src/js/core/cloud.js) (código, criptografia, chamadas) e
[src/js/core/sync.js](../src/js/core/sync.js) (regras da sincronização). Testes:
`tests/cloud-api.test.mjs` e `tests/sync.test.mjs`, que simulam vários aparelhos.

## Privacidade e segurança

- **Criptografia de ponta a ponta.** Do segredo saem, por HKDF-SHA-256, a chave AES-GCM de 256 bits que criptografa
  cada documento (depois de compactado) e um token que o servidor confere. O servidor guarda só o SHA-256 do token. O
  segredo nunca sai dos aparelhos da família.
- **O que o servidor vê:** o id da família, os nomes dos documentos (`plan`, `p_` + um id aleatório), o tamanho, a
  versão e as datas. Nomes, tarefas, PIN e progresso chegam como texto embaralhado.
- **Quem tem o código entra na família.** Por isso o app pede para guardá-lo com cuidado. O backup não leva o código.
- **Apagar.** Os pais podem apagar a família do servidor (Família online → Apagar). Um cron diário apaga as famílias
  sem uso há 400 dias. Isso atende à LGPD, art. 14: são os pais que ligam a família online e que podem apagá-la.
- **Freios contra abuso:** até 1000 famílias novas por dia no total, 12 documentos por família e 600 mil caracteres
  por documento. Uma criança com um ano de histórico ocupa cerca de 60 KB.

## Publicar (uma vez)

1. Crie uma conta gratuita em <https://dash.cloudflare.com/sign-up>. Não pede cartão.
2. Na pasta `cloud/`:

   ```bash
   cd cloud
   npx wrangler login                                   # abre o navegador para autorizar
   npx wrangler d1 create task-day-hero                 # mostra o database_id: cole no wrangler.toml
   npx wrangler d1 execute task-day-hero --remote --file=schema.sql
   npx wrangler deploy                                  # mostra o endereço: https://task-day-hero-sync.<sua-conta>.workers.dev
   ```

3. Coloque esse endereço em `APP.cloud`, em [src/js/config.js](../src/js/config.js). Depois faça o push (GitHub
   Pages) e rode `npm run itch:push`. A partir daí aparecem o botão "Entrar na família com um código" e a linha
   "Família online" no painel dos pais.

Para atualizar o servidor depois de mudar `api.mjs` ou `worker.mjs`, rode `npm run cloud:deploy`.

## Testar no computador

`npm start` serve a mesma API em `http://localhost:5173/__cloud/v1/…`, guardando os dados em `.cloud-dev.json`
(fora do git). Em `localhost` o app usa esse servidor local, mesmo com `APP.cloud` vazio. Para simular dois
aparelhos, abra o app em duas janelas anônimas diferentes, ou numa janela normal e numa anônima.
