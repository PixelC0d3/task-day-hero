#!/usr/bin/env python3
"""Writes docs/design/fluxo.html: the screens of docs/design/telas in lanes with arrows (the flows of the app).
Captures come from tools/design-shots.js. Run: python3 tools/design_flow.py, then render fluxo.png from the page
(a full-page capture 1400 px wide; see docs/design/README.md)."""
import html
import os
import sys

root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = {
 '00': ('00-abertura', 'Abertura', 'Enquanto o app carrega'),
 '01': ('01-boas-vindas', 'Boas-vindas', 'Quem vai usar este aparelho?'),
 '02': ('02-familia-nova-ou-existente', 'Família nova ou que já existe?', 'Só para os pais'),
 '03': ('03-criar-familia', 'Vamos criar a família', 'Nome da família e o PIN'),
 '04': ('04-pin', 'Criar o PIN', 'Digitado 2 vezes'),
 '05': ('05-pergunta-seguranca', 'Pergunta de segurança', 'Para recuperar o PIN'),
 '06': ('06-criancas-vazio', 'Quem são as crianças?', 'Cadastrar aqui, ou a que já joga no aparelho dela'),
 '07': ('07-crianca-nome', 'Criança: nome', 'Assistente, passo 1'),
 '08': ('08-crianca-visual', 'Criança: visual', 'Menina/menino e rostinho'),
 '09': ('09-crianca-pet', 'Criança: primeiro pet', 'Assistente, passo 3'),
 '10': ('10-crianca-pronta', 'Criança pronta', 'Volta para a lista'),
 '11': ('11-criancas-lista', 'Lista de crianças', 'Adicionar outra ou seguir'),
 '12': ('12-modelos-de-tarefas', 'Modelos de tarefas', 'Marca com ✓, separados por idade'),
 '13': ('13-onde-jogam', 'Onde as crianças vão jogar?', 'Decide o modo do aparelho'),
 '14': ('14-dicas', 'Dicas para os pais', 'Ensina a trocar de visão'),
 '15': ('15-quem-vai-jogar', 'Quem vai jogar?', 'Visão das crianças'),
 '16': ('16-casa-da-crianca', 'Casa da criança', 'Tarefas do dia, botão Pais'),
 '17': ('17-pin-dos-pais', 'PIN dos pais', 'Entrada na visão dos pais'),
 '18': ('18-aprovar', 'Aprovar tarefas', 'Abre aqui se há tarefas esperando'),
 '19': ('19-painel', 'Área dos pais: Início', 'O que pede atenção e o dia de cada criança (página inteira)'),
 '20': ('20-este-aparelho', 'De quem é este aparelho', 'Aberto pela aba Ajustes'),
 '21': ('21-familia-online-codigo', 'Aba Família, com o código', 'Convite para os aparelhos das crianças'),
 '22': ('22-celular-dos-pais-pin', 'Celular dos pais: PIN', 'Abre sempre aqui'),
 '23': ('23-celular-dos-pais-painel', 'Celular dos pais: painel', 'Botão Trancar'),
 '24': ('24-crianca-codigo', 'Código da família', 'No aparelho da criança'),
 '25': ('25-quem-joga-aqui', 'Quem joga aqui?', 'Escolhe a criança'),
 '26': ('26-celular-da-crianca', 'Celular da criança', 'Abre direto na casa dela'),
 '27': ('27-tarefas', 'Aba Tarefas', 'Lista, modelos e regras do dia'),
 '27b': ('27b-tarefas-de-uma-crianca', 'Tarefas de uma criança', 'Um toque dá ou tira a tarefa só dela'),
 '28': ('28-modelos-no-painel', 'Modelos de tarefas', 'Cada criança com a própria lista e idade'),
 '16b': ('16b-tarefas-do-dia', 'Tarefas do dia', 'Figuras em pixel art e animação ao marcar'),
 '29': ('29-brincar', 'Brincar', 'O parque e 10 jogos, com o recorde de cada um'),
 '30': ('30-brincar-depois-das-tarefas', 'Brincar: primeiro as tarefas', 'Quando os pais escolhem “depois das tarefas”'),
 '31': ('31-jogo-da-velha', 'Jogo da velha', 'Rosto da criança contra o pet'),
 '31b': ('31b-pausa', 'Pausa', 'O Voltar do Android pausa; outro sai do jogo'),
 '32': ('32-bloquinhos', 'Bloquinhos', 'Botões, gestos ou teclado'),
 '33': ('33-damas', 'Damas', 'Regras brasileiras; brilham as peças que jogam'),
 '34': ('34-pais-jogos', 'Pais: quando jogar', 'Sempre, depois das tarefas ou nunca'),
 '35': ('35-fim-de-jogo', 'Fim de jogo', 'Moedas ganhas, recorde e jogar de novo'),
 '36': ('36-loja', 'Loja', 'Comidas, roupas dos pets e mais, com moedas do jogo'),
 '37': ('37-loja-comprar', 'Loja: comprar', 'O pet experimenta antes'),
 '38': ('38-pet-vestido', 'Casa com o pet vestido', 'Cabeça, pescoço e costas ao mesmo tempo'),
 '39': ('39-premios', 'Aba Prêmios', 'Pote, multiplicador e vales'),
 '40': ('40-familia', 'Aba Família', 'Nome, crianças e família online'),
 '41': ('41-relatorio', 'Aba Relatório', 'Gráficos de 7, 30 ou 90 dias'),
 '42': ('42-ajustes', 'Aba Ajustes', 'Aparelho, jogos, PIN, backup e créditos'),
 '43': ('43-entrar-em-uma-familia', 'Entrar em uma família', 'Para quem já joga neste aparelho'),
 '44': ('44-quem-entra', 'Quem entra', 'O que vai junto e quem é a criança na família'),
 '45': ('45-decorar', 'Decorar a casa', 'Arrasta, vira e guarda; cada pet tem a sua'),
 '46': ('46-parque', 'Parque', '8 brinquedos; os irmãos passeiam por lá'),
 '47': ('47-empurra-caixa', 'Empurra-caixa', '39 fases; dá para desfazer'),
 '48': ('48-cobrinha', 'Cobrinha', 'Come do menor número para o maior'),
 '49': ('49-pescaria', 'Pescaria', 'O pedido do pet, por cor ou por soma'),
 '50': ('50-corrida', 'Corrida de pets', 'Um botão: pular e nadar'),
 '51': ('51-subiu-de-nivel', 'Subiu de nível', 'Moedas e brinquedo novo no parque'),
}
def card(k):
    f, name, note = T[k]
    return ('<figure class="scr"><a href="telas/%s.png" target="_blank"><img src="telas/%s.png" alt="%s" loading="lazy"></a>'
            '<figcaption><b>%s · %s</b><span>%s</span></figcaption></figure>') % (f, f, html.escape(name), k, html.escape(name), html.escape(note))
def arrow(label, back=False):
    return '<div class="arr%s"><span>%s</span><svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8H110"/><path d="M104 2l10 6-10 6"/></svg></div>' % (' back' if back else '', html.escape(label))
def lane(num, title, who, color, steps, note=''):
    body = ''
    for s in steps:
        body += card(s) if not s.startswith('>') else arrow(s[1:].split('|')[0], s.endswith('|back'))
    return ('<section class="lane" style="--c:%s"><header><span class="n">%s</span><div><h2>%s</h2><p>%s</p></div></header>'
            '<div class="row">%s</div>%s</section>') % (color, num, html.escape(title), html.escape(who), body, ('<p class="note">%s</p>' % note) if note else '')

lanes = [
 lane('1', 'Criar a família', 'Celular dos pais, primeiro uso', '#2F4770', ['00', '>Carregou', '01', '>Sou pai ou mãe', '02', '>Criar uma família nova', '03', '>Criar o PIN', '04', '>PIN confirmado', '05', '>Próximo', '06', '>+ Adicionar uma criança', '07', '>Próximo', '08', '>Próximo', '09', '>Próximo', '10', '>Vamos lá', '11', '>Próximo', '12', '>Adicionar as marcadas', '13'],
      'Na tela 13 o fluxo se divide: <b>“Aqui, neste aparelho”</b> segue no fluxo 2; <b>“Cada criança no próprio aparelho”</b> segue no fluxo 3. Na tela 11, “Adicionar outra criança” repete as telas 07 a 10. A tela 12 inteira está em <code>telas/12b-modelos-de-tarefas-inteira.png</code>.'),
 lane('2', 'Um aparelho para todos', 'Pais e crianças no mesmo celular ou tablet', '#1F6F66', ['13', '>Aqui, neste aparelho', '14', '>Ir para as crianças', '15', '>Toca no rostinho', '16', '>Pais', '17', '>PIN certo (há tarefas esperando)', '18', '>Início', '19', '>Crianças: volta para a casa da criança|back', '16'],
      'Sem tarefas esperando, o PIN abre direto o Início da área dos pais (19). Em Ajustes (42), “De quem é este aparelho” abre a tela 20, que muda o modo depois. Ao abrir o app de novo, ele começa em “Quem vai jogar?” (15).'),
 lane('3', 'Cada criança no próprio aparelho: o celular dos pais', 'Celular dos pais, família online', '#C2456E', ['13', '>Cada criança no próprio aparelho', '21', '>Abrir o app de novo', '22', '>PIN certo', '23', '>Trancar|back', '22'],
      'O código e o convite (21) vão para cada criança. O outro responsável entra pela tela 02, em “Entrar na família que já existe”, digita o código (24) e cai direto no PIN dos pais (22). Na tela 22, “Ver as crianças” abre a lista sem o PIN. O PIN ao abrir pode ser desligado na tela 20.'),
 lane('4', 'Celular da criança', 'Aparelho da criança, com o código dos pais', '#C77A26', ['01', '>Sou criança', '24', '>Entrar', '25', '>Escolhe e “Pronto”', '26'],
      'Das próximas vezes o app abre direto na casa da criança (26). Se o aparelho tiver mais de uma criança, abre em “Quem vai jogar?”. Os pais também podem aprovar ali, pelo Pais (17).'),
 lane('5', 'Área dos pais: uma aba para cada assunto', 'Qualquer modo, depois do PIN', '#34507F', ['19', '>Tarefas', '27', '>Prêmios', '39', '>Família', '40', '>Relatório', '41', '>Ajustes', '42'],
      'O menu fica embaixo no celular e ao lado no tablet e no computador, como o das crianças. O número de tarefas esperando aparece no botão Início em qualquer aba.'),
 lane('6', 'As tarefas de cada criança e os modelos', 'Aba Tarefas', '#6B4E9B', ['27', '>Toca no nome da criança', '27b', '>Modelos', '28', '>Adicionar as marcadas|back', '27b'],
      'Cada criança tem a própria lista e as próprias marcas; “Todos” marca para todas de uma vez. Os modelos são 60 tarefas prontas, das mais simples (3 a 5 anos) às mais difíceis (13 anos ou mais), em três grupos: cuidar de mim, ajudar em casa e escola. Uma tarefa que a família já tem aparece como “já na lista” e não é repetida.'),
 lane('7', 'Brincar, ganhar moedas e vestir o pet', 'Visão das crianças, em qualquer modo', '#2F74C6', ['16', '>Brincar', '29', '>Toca num jogo', '32', '>Fim da partida', '35', '>Loja', '36', '>Toca num item', '37', '>Comprar e vestir', '38'],
      'Jogos, carinho no pet e a caixa do dia dão <b>moedas</b>; estrelas, só das tarefas. Os jogos dão até 60 moedas por dia. Os outros jogos também terminam na tela 35, menos o jogo da velha (31), que tem rodadas na própria tela, com o botão “Nova rodada”.'),
 lane('8', 'Criança que já joga entra na família', 'Aparelho da criança, com o código dos pais', '#B8632B', ['43', '>Entrar em uma família', '17', '>PIN deste aparelho', '24', '>Entrar', '44', '>Entrar na família', '26'],
      'Estrelas, moedas, pets, itens, sequência e tarefas vão junto. Se os pais já tinham cadastrado a criança na família, a tela 44 pergunta se é a mesma, e os dois progressos se juntam.'),
 lane('9', 'Jogos: o que os pais decidem', 'Aba Ajustes', '#3A8F46', ['42', '>Jogos', '34', '>Depois das tarefas', '30', '>A criança marca as tarefas', '29'],
      'Com “Desligados”, o botão Brincar some do menu das crianças. A escolha vale também nos aparelhos das crianças da família online.'),
 lane('10', 'A casa e o parque do pet', 'Visão das crianças, em qualquer modo', '#1F6F8E', ['16', '>Decorar', '45', '>Pronto|back', '16', '>Brincar', '29', '>Parque', '46', '>3 toques num brinquedo', '51'],
      'Cada pet mora no lugar onde o bicho vive e tem os próprios enfeites. Jogos, brinquedos e tarefas aprovadas dão <b>XP</b> ao companheiro; cada nível dá 15 moedas, e os níveis 2, 3 e 5 abrem brinquedos do parque. A página do pet também abre a tela 45.'),
 lane('+', 'Mais telas', 'Sem seta: variações das telas acima', '#6E6259', ['16b', '20', '31', '31b', '33', '47', '48', '49', '50']),
]
overview = '''<svg class="ov" viewBox="0 0 1180 300" role="img" aria-label="Visão geral: boas-vindas, pais ou criança e os três modos do aparelho">
<defs><marker id="h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2B2420"/></marker></defs>
<g class="b"><rect x="10" y="120" width="150" height="60" rx="12"/><text x="85" y="146">Boas-vindas</text><text x="85" y="166" class="s">quem usa o aparelho?</text></g>
<g class="b p"><rect x="230" y="40" width="190" height="60" rx="12"/><text x="325" y="66">Sou pai ou mãe</text><text x="325" y="86" class="s">criar ou entrar na família</text></g>
<g class="b k"><rect x="230" y="200" width="190" height="60" rx="12"/><text x="325" y="226">Sou criança</text><text x="325" y="246" class="s">código → quem joga aqui</text></g>
<g class="b p"><rect x="490" y="40" width="200" height="60" rx="12"/><text x="590" y="66">Criar a família</text><text x="590" y="86" class="s">PIN → crianças → tarefas</text></g>
<g class="b p"><rect x="760" y="40" width="190" height="60" rx="12"/><text x="855" y="66">Onde jogam?</text><text x="855" y="86" class="s">decide o modo</text></g>
<g class="b t"><rect x="1000" y="10" width="170" height="60" rx="12"/><text x="1085" y="36">Pais e crianças</text><text x="1085" y="56" class="s">Quem vai jogar? ⇄ painel</text></g>
<g class="b r"><rect x="1000" y="110" width="170" height="60" rx="12"/><text x="1085" y="136">Só dos pais</text><text x="1085" y="156" class="s">PIN → painel</text></g>
<g class="b k"><rect x="1000" y="210" width="170" height="60" rx="12"/><text x="1085" y="236">Da criança</text><text x="1085" y="256" class="s">abre na casa dela</text></g>
<g class="l"><path d="M160 140L228 80" marker-end="url(#h)"/><path d="M160 160L228 222" marker-end="url(#h)"/><path d="M420 70H488" marker-end="url(#h)"/><path d="M690 70H758" marker-end="url(#h)"/>
<path d="M950 62L998 44" marker-end="url(#h)"/><path d="M950 82L998 132" marker-end="url(#h)"/><path d="M420 230H998" marker-end="url(#h)"/>
<path d="M325 100C325 150 560 160 998 150" class="d" marker-end="url(#h)"/></g>
<text x="440" y="62" class="a">fluxo 1</text><text x="955" y="40" class="a">fluxo 2</text><text x="958" y="118" class="a">fluxo 3</text><text x="640" y="222" class="a">fluxo 4</text><text x="560" y="150" class="a">entrar na família que já existe</text>
</svg>'''
page = '''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fluxo das telas · Task Day Hero</title>
<style>
:root{--bg:#FFF8EE;--ink:#2B2420;--muted:#6E6259;--line:#EADBC8;--card:#fff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif}
main{max-width:1500px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:28px;margin:0 0 6px}.lead{color:var(--muted);max-width:820px;margin:0 0 18px}
.ov{width:100%;max-width:1180px;height:auto;background:#fff;border:2px solid var(--line);border-radius:16px;padding:10px;margin:6px 0 26px}
.ov .b rect{fill:#fff;stroke:#2B2420;stroke-width:2}.ov .b.p rect{fill:#E3E8F1}.ov .b.t rect{fill:#DDF1EE}.ov .b.r rect{fill:#FCE3EA}.ov .b.k rect{fill:#FBE9D3}
.ov text{text-anchor:middle;font-weight:800;font-size:15px;fill:#2B2420}.ov text.s{font-weight:600;font-size:12px;fill:#6E6259}.ov text.a{text-anchor:start;font-size:12px;font-weight:700;fill:#6E6259}
.ov .l path{fill:none;stroke:#2B2420;stroke-width:1.8}.ov .l path.d{stroke-dasharray:6 4;stroke:#6E6259}
.lane{background:#fff;border:2px solid var(--line);border-left:8px solid var(--c);border-radius:16px;padding:16px 16px 10px;margin:0 0 22px}
.lane header{display:flex;gap:12px;align-items:center;margin-bottom:12px}.lane .n{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--c);color:#fff;font-weight:900;font-size:18px;flex:none}
.lane h2{font-size:19px;margin:0}.lane header p{margin:0;color:var(--muted);font-size:13.5px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 0}
.scr{margin:0;width:168px;flex:none}.scr img{display:block;width:168px;height:364px;object-fit:cover;object-position:top;border:2px solid var(--ink);border-radius:18px;background:#eee}
.scr figcaption{padding:6px 2px 0;font-size:12.5px;line-height:1.3}.scr figcaption b{display:block}.scr figcaption span{color:var(--muted)}
.arr{width:118px;flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:0 4px;margin-bottom:40px}
.arr span{font-size:12px;font-weight:800;text-align:center;line-height:1.25;color:var(--ink)}
.arr svg{width:110px;height:16px}.arr path{fill:none;stroke:var(--c);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.arr.back path{stroke-dasharray:6 5}
.note{color:var(--muted);font-size:13.5px;margin:8px 0 4px;max-width:1100px}
.legend{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin:-12px 0 20px}
.legend i{display:inline-block;width:28px;height:0;border-top:2.5px solid #2B2420;vertical-align:middle;margin-right:6px}.legend i.d{border-top-style:dashed}
</style></head><body><main>
<h1>Task Day Hero · fluxo das telas</h1>
<p class="lead">Versão 1.10.0. Celular de 390 × 844 pt (prints em 2×; clique numa tela para abrir o print inteiro). Os mesmos prints estão em <code>telas/</code>, e o <code>README.md</code> descreve cada tela e o arquivo do código.</p>
''' + overview + '''<div class="legend"><span><i></i>próxima tela</span><span><i class="d"></i>volta para uma tela anterior</span></div>
''' + ''.join(lanes) + '''</main></body></html>'''
open(root + '/docs/design/fluxo.html', 'w').write(page)
print('ok', len(page))
