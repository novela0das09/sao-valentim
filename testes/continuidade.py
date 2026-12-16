"""Testes de continuidade, nomes e interiores (sem navegador). Rode: python3 testes/continuidade.py segredos-elenco.json
Confere os dados do elenco (Júlia, Seu Lauro, 3h17), os nomes do vale contra o Livro e a ligação de cada interior novo
(cenário no mapa, porta no vale, cômodos no elenco, NPCs que moram nele)."""
import json, re, sys

R = []
def ok(nome, cond, det=''):
    R.append(('OK    ' if cond else 'FALHOU', nome, det))

d = json.load(open(sys.argv[1]))
mapa = open('mapa.html', encoding='utf-8').read()
el = open('elenco.js', encoding='utf-8').read()
E = {n['fid']: n for n in d['elenco']}
et = {e['id']: e for e in d['etapas']}

# 1. Júlia: no ônibus do dia 30 (sábado), voltando um dia antes do costume; nada de "domingo" na etapa
j = E['fbjrmeo1']
ok('Júlia: começa a S1 no ônibus (estrada)', j['s1']['inicio']['lugar'] == 'onibus' and j['s1']['inicio']['cena'] == 'estrada')
ok('Júlia: a etapa explica por que está no ônibus de sábado', 'sábado' in j['s1']['inicio']['nota'] and 'porta a porta' in j['s1']['inicio']['nota'])
ok('Júlia: mora na pousada (quarto)', j['casa']['cena'] == 'c-pousada')

# 2. Seu Lauro: só o motorista do dia 30; sem rotina, sem casa no vale, sem relações
l = E['p_motorista']
ok('Lauro: sem rotina fixa', l['rotina'] == {})
ok('Lauro: sem casa no vale (figurante, ausente fora da S1)', l['casa']['lugar'] == '_fora' and l['casa']['presenca'] == 'ausente')
ok('Lauro: ao volante no dia 30', l['s1']['inicio']['lugar'] == 'motorista' and l['s1']['inicio']['cena'] == 'estrada')
ok('Lauro: depois da chegada sai do vale', l['s1']['depois']['presenca'] == 'ausente' and l['s1']['madrugada']['presenca'] == 'ausente')

# 3. 3h17: os jogadores ficam na pousada (nenhuma etapa da madrugada os põe numa casa); moradores na própria casa
ok('3h17: a etapa da madrugada não move os jogadores', not et['madrugada'].get('pjs'))
ok('3h17: a chegada leva os jogadores à pousada', (et['chegada'].get('pjs') or {}).get('lugar') == 'pousada')
ok('3h17: a nota da etapa separa jogadores (pousada) e moradores (cada um em casa)', 'pousada' in et['madrugada']['nota'] and 'própria casa' in et['madrugada']['nota'])
ok('3h17: Lúcia acordada na cozinha da pousada', E['fe9xsbrn']['s1']['madrugada']['sala'] == 'cozinha')
ok('3h17: Zélia na varanda dos Bettin (fora)', E['f8qaiq6j']['s1']['madrugada']['lugar'] == '_bettin' and not E['f8qaiq6j']['s1']['madrugada']['cena'])

# 4. Nomes do vale = nomes do Livro
ok('Vale: "Bar do Nonô" não existe mais', 'Bar do Nonô' not in mapa)
ok('Vale: "Padaria Gaúcha" não existe mais', 'Padaria Gaúcha' not in mapa)
ok('Vale: placa "Bar e Cancha do Ivo" e "Panificadora Fontana"', "'Bar e Cancha do Ivo'" in mapa and "'Panificadora Fontana'" in mapa)
ok('Vale: os identificadores ficaram (L.bar e L.padaria)', "L.bar = " in mapa and "L.padaria = " in mapa and "nome.startsWith('Panificadora')" in mapa)

# 5. Interiores novos: cenário, porta, cômodos e moradores
NOVOS = {'c-bettin': '_bettin', 'c-padaria': 'padaria', 'c-bar': 'bar', 'c-mercearia': 'comercio', 'c-zelador': '_zelador'}
m = re.search(r"const COMODOS = \{(.*?)\n  \};", el, re.S).group(1)
for cn, lugar in NOVOS.items():
    ok(f'Interior {cn}: existe no mapa', f"id: '{cn}'" in mapa)
    ok(f'Interior {cn}: porta no vale ligada a "{lugar}"', f"'{cn}': '{lugar}'" in mapa)
    ok(f'Interior {cn}: cômodos no elenco e lugar do vale', f"'{cn}': {{" in m and f"'{cn}': '{lugar}'" in el)
salas = {}
for cn in NOVOS:
    blk = re.search(r"'" + cn + r"': \{([^}]*)\}", m).group(1)
    salas[cn] = set(re.findall(r"(\w+): \[", blk))
faltam = []
for n in d['elenco']:
    for k, loc in [('casa', n['casa'])] + list(n['rotina'].items()) + [('s1.' + a, b) for a, b in n['s1'].items()]:
        if loc.get('cena') in NOVOS and loc.get('sala') and loc['sala'] not in salas[loc['cena']]: faltam.append(n['nome'] + ' ' + k + ' ' + loc['sala'])
        if loc.get('cena') in NOVOS and loc['lugar'] != NOVOS[loc['cena']]: faltam.append(n['nome'] + ' ' + k + ' lugar ' + loc['lugar'])
ok('NPCs nos interiores novos: cômodo existe e o lugar do vale bate', not faltam, '; '.join(faltam))
moram = {cn: sorted({n['nome'] for n in d['elenco'] if n['casa'].get('cena') == cn}) for cn in NOVOS}
ok('Moradores: Alcides e Zélia (Bettin), Ademir e Diego (padaria), Ivo (bar), Neusa (mercearia), Benedito (zelador)',
   len(moram['c-bettin']) == 2 and len(moram['c-padaria']) == 2 and len(moram['c-bar']) == 1 and len(moram['c-mercearia']) == 1 and len(moram['c-zelador']) == 1, json.dumps(moram, ensure_ascii=False))

# 6. Posições: o que o Livro confirma deixou de ser provisório; o resto fica como decisão do mestre
P = d['pontos']
ok('Pontos: só a estrada velha continua provisória', [k for k, p in P.items() if p.get('prov')] == ['_estrada_velha'])
ok('Marlene mora perto do Posto de Saúde (onde trabalha)', P['_marlene']['base'] == 'saude')
semPonto = sorted({n['casa']['lugar'] for n in d['elenco'] if n['casa']['lugar'] in ('_helena', '_osmar', '_gilmar')})
ok('Helena, Osmar e Gilmar: sem endereço inventado (sem ponto no vale)', semPonto == ['_gilmar', '_helena', '_osmar'] and not any(k in P for k in semPonto))

for r in R: print(r[0], r[1], ('· ' + r[2]) if r[2] else '')
print(sum(1 for r in R if r[0].startswith('OK')), '/', len(R))
