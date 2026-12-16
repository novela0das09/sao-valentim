from sim import *
def m(pv, rd, ataque, bonus, dt=7, acoes=1, **k): return dict(pv=pv, rd=rd, ataque=ataque, bonus=bonus, dt=dt, acoes=acoes, **k)
tomado = lambda: m(10, 0, ['d8', 'd6'], 0)
sorr = lambda: m(8, 0, ['d6', 'd6', 'd4'], 0)
carp = lambda: m(14, 5, ['d8', 'd8'], 2)          # Abraço: d6 por rodada aproximado em +2
benedito = lambda: m(30, 5, ['d8', 'd8'], 3)
rasga = lambda: m(24, 3, ['d10', 'd8'], 1)
L = [
 resumo('S2 · 1 Tomado vs N1', lambda: combate(grupo(1), [tomado()])),
 resumo('S3/S4 · 3 Tomados vs N1', lambda: combate(grupo(1), [tomado() for _ in range(3)])),
 resumo('S4 · 4 Sorridentes vs N3', lambda: combate(grupo(3), [sorr() for _ in range(4)])),
 resumo('S6 · 2 Carpideiras vs N3', lambda: combate(grupo(3), [carp(), carp()])),
 resumo('S6 · Rasga-Mortalha vs N3', lambda: combate(grupo(3), [rasga()])),
 resumo('S10 · Benedito + 2 Sorridentes vs N7 (na força)', lambda: combate(grupo(7), [sorr(), sorr(), benedito()])),
]
for x in L: print(json.dumps(x, ensure_ascii=False))
