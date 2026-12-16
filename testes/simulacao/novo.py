from sim import *
def m(pv, rd, ataque, bonus, dt=7, acoes=1, **k): return dict(pv=pv, rd=rd, ataque=ataque, bonus=bonus, dt=dt, acoes=acoes, **k)
# ---------- Ameaça 1 (iniciante, níveis 1–3) ----------
tomado = lambda: m(10, 0, ['d8', 'd6'], 1)
sorr   = lambda: m(8, 0, ['d6', 'd6', 'd4'], 1)
vigia  = lambda: m(12, 0, ['d8', 'd6'], 1)
# ---------- Ameaça 2 (veterano, níveis 3–6) ----------
carp   = lambda: m(16, 2, ['d8', 'd8'], 2, dt=9, acoes=2)
rosto  = lambda: m(18, 2, ['d8', 'd8'], 2, dt=9, acoes=1)
rasga  = lambda: m(22, 3, ['d10', 'd8'], 2, dt=9, acoes=2)
# ---------- Ameaça 3 (elite, níveis 6–10) ----------
jundia = lambda: m(26, 3, ['d10', 'd10'], 2, dt=9, acoes=2)
sorrE  = lambda: m(12, 0, ['d8', 'd6', 'd4'], 1, dt=9)
# ---------- chefes ----------
benedito = lambda: m(36, 0, ['d10', 'd8'], 2, dt=9, acoes=2, fases=[12, 12, 12], tetofn=lambda e: None if e['feito'] else 2)
def ossos(e, rd, vivos, I):
    """um PJ (o 'fraco1') gasta a ação para tocar os ossos com a vela: Atletismo DT 7 (d6+d6); passou, o teto de dano some"""
    if e['feito']: return set()
    q = next((p for p in vivos if p['n'] == 'fraco1'), None)
    if not q: return set()
    ok, _ = acerta(['d6', 'd6'], 7)
    if ok: e['feito'] = True
    return {'fraco1'}
def nomes(e, rd, vivos, I):
    """Tragédia: dois PJs leem os nomes (teste estendido, DT 7, soma a RA até 20); os outros seguram as Carpideiras"""
    leitores = [p for p in vivos if p['n'] in ('médio', 'fraco2')][:2]
    for p in leitores:
        ok, ra = acerta(p['d'], 7)
        if ok: e['progresso'] += ra
    if e['progresso'] >= 20: e['vitoria'] = True
    return {p['n'] for p in leitores}
tragedia = lambda: m(999, 0, ['d10', 'd10'], 2, dt=10, acoes=1, teto=1, sem_pv=True)
E = [
 ('A1 · S2 · 2 Tomados vs N1', lambda: combate(grupo(1), [tomado(), tomado()])),
 ('A1 · S4 · 3 Tomados + vigia vs N3', lambda: combate(grupo(3), [tomado(), tomado(), tomado(), vigia()])),
 ('A1 · S4 · 5 Sorridentes vs N3', lambda: combate(grupo(3), [sorr() for _ in range(5)])),
 ('A2 · S6 · 2 Carpideiras vs N3', lambda: combate(grupo(3), [carp(), carp()])),
 ('A2 · S6 · Rasga-Mortalha vs N3', lambda: combate(grupo(3), [rasga()])),
 ('A2 · S6 · Rosto Liso + 2 Tomados vs N3', lambda: combate(grupo(3), [rosto(), tomado(), tomado()])),
 ('Chefe · S7 · Tragédia + 2 Carpideiras vs N5 (lendo os nomes)', lambda: combate(grupo(5), [dict(carp(), acoes=1), dict(carp(), acoes=1), tragedia()], mecanica=nomes)),
 ('A3 · S8 · Jundiá Velho + 2 Tomados vs N5', lambda: combate(grupo(5), [tomado(), tomado(), jundia()])),
 ('A1 revisitada · 3 Tomados vs N5', lambda: combate(grupo(5), [tomado(), tomado(), tomado()])),
 ('A2 revisitada · 2 Carpideiras vs N7', lambda: combate(grupo(7), [carp(), carp()])),
 ('A3 · S9 · 4 Sorridentes do Coro vs N5', lambda: combate(grupo(5), [sorrE() for _ in range(4)])),
 ('A1 · S2 · 3 Tomados vs N1', lambda: combate(grupo(1), [tomado(), tomado(), tomado()])),
 ('Chefe · S10 · Benedito + 2 Sorridentes do Coro vs N7 (ossos)', lambda: combate(grupo(7), [sorrE(), sorrE(), benedito()], mecanica=ossos)),
 ('Chefe · S10 · Benedito + 2 SdC vs N7 (sem a mecânica)', lambda: combate(grupo(7), [sorrE(), sorrE(), benedito()])),
]
res = [resumo(n, f) for n, f in E]
for x in res: print(json.dumps(x, ensure_ascii=False))
json.dump(res, open('resultado_novo.json', 'w'), ensure_ascii=False, indent=1)
