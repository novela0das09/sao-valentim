"""Simulação de combate de São Valentim do Vale (regras do site): até 4 dados, somam os 3 maiores, DT, crítico = par >= 6,
falha crítica = todos 1, dano = RA (maior dado contado) + arma - RD. 5 PJs. Uso: python3 sim.py"""
import random, statistics as st, json, sys
R = random.Random(20261216)
F = lambda d: int(d[1:])
def rola(dados):
    v = [R.randint(1, F(d)) for d in dados[:4]]
    top = sorted(v, reverse=True)[:3]
    crit = any(v.count(x) >= 2 and x >= 6 for x in set(v)); fum = all(x == 1 for x in v)
    return sum(top), top[0], crit, fum
def acerta(dados, dt):
    t, ra, c, f = rola(dados); return (c or (not f and t >= dt)), ra

# ---------- grupos de 5 PJs pela tabela de progressão (progressao.js) ----------
# (nome, dados de ataque, bônus da arma, PV, PD, dado extra de habilidade (custo PD) ou None)
def grupo(n):
    pv = lambda fis: -2 + 2 * F(fis) + (n - 1)
    if n == 1:  L = ['d8', 'd8'];  A = ['d8', 'd8'];  M = ['d6', 'd6']; F1, F2 = ['d6', 'd4'], ['d6', 'd6']; fisL = 'd8'; ext = None
    elif n == 3: L = ['d8', 'd10']; A = ['d8', 'd8']; M = ['d6', 'd8']; F1, F2 = ['d6', 'd6'], ['d6', 'd6']; fisL = 'd8'; ext = None
    elif n == 5: L = ['d10', 'd10']; A = ['d10', 'd8']; M = ['d6', 'd8']; F1, F2 = ['d6', 'd6'], ['d8', 'd6']; fisL = 'd10'; ext = ('d6', 2)
    elif n == 7: L = ['d10', 'd10']; A = ['d10', 'd10']; M = ['d8', 'd8']; F1, F2 = ['d6', 'd8'], ['d8', 'd6']; fisL = 'd10'; ext = ('d6', 2)
    else:        L = ['d12', 'd12']; A = ['d12', 'd10']; M = ['d8', 'd10']; F1, F2 = ['d8', 'd8'], ['d8', 'd8']; fisL = 'd12'; ext = ('d6', 2)
    return [
        dict(n='lutador', d=L, b=3, pv=pv(fisL), pd=12 + n - 1, ext=ext),
        dict(n='atirador', d=A, b=3, pv=pv('d8'), pd=14 + n - 1, ext=('d10', 4) if n >= 1 else None),
        dict(n='médio', d=M, b=2, pv=pv('d6'), pd=14 + n - 1, ext=None),
        dict(n='fraco1', d=F1, b=1, pv=pv('d6'), pd=16 + n - 1, ext=None),
        dict(n='fraco2', d=F2, b=1, pv=pv('d6'), pd=16 + n - 1, ext=None),
    ]
# ---------- combate ----------
def combate(pjs, inimigos, dt_pj=7, mecanica=None, max_rodadas=12):
    """inimigos: lista de dicts {pv, rd, dt, ataque:[dados], bonus, acoes, fases:[pv,...] opcional}.
    mecanica(estado, rodada) -> dict opcional: quantos PJs gastam a ação e o efeito. Devolve resultado da luta."""
    P = [dict(p, v=p['pv'], pdv=p['pd'], caiu=False) for p in pjs]
    I = [dict(x, v=(x['fases'][0] if x.get('fases') else x['pv']), fase=0, morto=False) for x in inimigos]
    rd = 0; estado = {'feito': False, 'progresso': 0}
    while rd < max_rodadas:
        rd += 1
        vivos = [p for p in P if not p['caiu']]
        if not vivos: break
        ocupados = mecanica(estado, rd, vivos, I) if mecanica else set()
        for p in vivos:
            alvo = next((x for x in I if not x['morto']), None)
            if not alvo: break
            if p['n'] in ocupados: continue
            dados = list(p['d'])
            if p['ext'] and p['pdv'] >= p['ext'][1] and len(dados) < 4: dados.append(p['ext'][0]); p['pdv'] -= p['ext'][1]
            ok, ra = acerta(dados, alvo.get('dt', 7))
            if not ok: continue
            dano = max(0, ra + p['b'] - alvo['rd'](estado) if callable(alvo['rd']) else ra + p['b'] - alvo['rd'])
            if alvo.get('teto'): dano = min(dano, alvo['teto'])
            if alvo.get('tetofn') and alvo['tetofn'](estado) is not None: dano = min(dano, alvo['tetofn'](estado))
            alvo['v'] -= dano
            if alvo['v'] <= 0:
                if alvo.get('fases') and alvo['fase'] + 1 < len(alvo['fases']): alvo['fase'] += 1; alvo['v'] = alvo['fases'][alvo['fase']]  # o dano que sobra se perde
                elif alvo.get('sem_pv'): alvo['v'] = 1
                else: alvo['morto'] = True
        if mecanica and estado.get('vitoria'): return fim(P, I, rd, True)
        if all(x['morto'] for x in I): return fim(P, I, rd, True)
        for x in I:
            if x['morto']: continue
            for _ in range(x.get('acoes', 1)):
                vivos = [p for p in P if not p['caiu']]
                if not vivos: break
                p = R.choice(vivos)
                ok, ra = acerta(x['ataque'], dt_pj)
                if ok:
                    p['v'] -= ra + x['bonus']
                    if p['v'] <= 0: p['caiu'] = True
    return fim(P, I, rd, all(x['morto'] for x in I) or estado.get('vitoria', False))
def fim(P, I, rd, venceu):
    tot = sum(p['pv'] for p in P); perdido = sum(min(p['pv'], p['pv'] - max(p['v'], 0)) for p in P)
    return dict(rodadas=rd, venceu=venceu, perda=perdido / tot, caidos=sum(p['caiu'] for p in P))
def resumo(nome, f, n=4000):
    rs = [f() for _ in range(n)]
    out = dict(encontro=nome, rodadas=round(st.mean(r['rodadas'] for r in rs), 1), vitoria=round(100 * st.mean(r['venceu'] for r in rs)),
               perda_pv=round(100 * st.mean(r['perda'] for r in rs)), algum_caido=round(100 * st.mean(r['caidos'] > 0 for r in rs)),
               tres_ou_mais=round(100 * st.mean(r['caidos'] >= 3 for r in rs)))
    return out
