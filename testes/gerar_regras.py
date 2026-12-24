"""Gera database.rules.json (revisão de 16/12/2026: ofertas de perfil; documentos, inventário de evidências e caderno). Rode: python gerar_regras.py <saída>
Os níveis de habilidade de perfil e os prefixos vêm de progressao.js (fonte única), do trecho entre /*JSON*/ e /*FIM*/."""
import json, sys, os, re
_PROG = json.loads(re.search(r"/\*JSON\*/(.*?)/\*FIM\*/", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'progressao.js'), encoding='utf-8').read(), re.S).group(1))
GM = "root.child('mesa/mestres/' + auth.uid).val() === true"
DENTRO = "auth != null && root.child('mesa/banidos/' + auth.uid).val() !== true"
SO_GM = f"auth != null && {GM}"
# o mestre liga em mesa/nexLivre: aí o jogador pode mudar o NEX da própria ficha (o .validate de nex segura 0 a 99)
NEX_LIVRE = "root.child('mesa/nexLivre').val() === true"
NIVEIS = [str(n) for n in _PROG['perfil']]
PREF = '(' + ' || '.join(f"(newData.parent().parent().child('perfil').val() === '{p}' && newData.val().beginsWith('{x}'))" for p, x in _PROG['prefixo'].items()) + ')'
CHAVE = r"/^(ex|an|vi)-[a-z0-9-]{1,36}$/"
OFERTA = r"/^\|((ex|an|vi)-[a-z0-9-]{1,36}\|){1,4}$/"

# ---------- fichas: o que o jogador pode gravar na própria ficha ----------
mesmo = lambda c: f"newData.child('{c}').val() === data.child('{c}').val()"
hp_mantem = " && ".join(f"(!data.child('habPerfil/{n}').exists() || newData.child('habPerfil/{n}').val() === data.child('habPerfil/{n}').val())" for n in NIVEIS)
# ofertas: o jogador nunca grava nem apaga (repete o que o banco tem)
of_mantem = " && ".join(f"newData.child('ofertas/{n}').val() === data.child('ofertas/{n}').val()" for n in NIVEIS)
jogador_ficha = (
    f"{DENTRO}"
    " && (!data.exists() || data.child('dono').val() === auth.uid)"
    " && (!newData.exists() || ("
    "newData.child('dono').val() === auth.uid && newData.child('papel').val() === 'pj'"
    " && (data.exists()"
    f" ? ({mesmo('nivel')} && ({mesmo('nex')} || {NEX_LIVRE}) && {mesmo('perfil')} && {mesmo('ocupacao')} && {mesmo('evol')}"
    f" && (data.child('evol').val() === true || {mesmo('mec')})"
    f" && {hp_mantem} && {of_mantem})"
    " : (newData.child('nivel').val() === 1 && newData.child('nex').val() === 0 && newData.child('evol').val() !== true && !newData.child('habPerfil').exists() && !newData.child('ofertas').exists()))"
    "))"
)
# escolha de perfil: formato da chave e, para jogador, nível alcançado, prefixo do perfil e ESTAR ENTRE AS OFERTAS do nível
# (gravadas antes pelo mestre). Valor que já estava no banco passa sem mudar (fichas migradas).
hp_valida = {n: {".validate": f"newData.isString() && newData.val().length <= 40 && newData.val().matches({CHAVE}) && ({GM} || (data.exists() && newData.val() === data.val()) || (newData.parent().parent().child('nivel').val() >= {n} && {PREF} && root.child('fichas/' + $id + '/ofertas/{n}').val().contains('|' + newData.val() + '|')))"} for n in NIVEIS}
hp_valida["$outro"] = {".validate": False}
# ofertas: texto "|a|b|c|" (até 4 chaves, para fichas migradas); depois da escolha do nível, não muda mais
of_valida = {n: {".validate": f"newData.isString() && newData.val().length <= 160 && newData.val().matches({OFERTA}) && (!data.exists() || newData.val() === data.val() || !newData.parent().parent().child('habPerfil/{n}').exists())"} for n in NIVEIS}
of_valida["$outro"] = {".validate": False}

R = {"rules": {
  ".read": False, ".write": False,
  "mesa": {
    # banido não lê a mesa; só a lista de mestres (para a entrada) e a própria marca de banido (para ver o aviso)
    ".read": DENTRO,
    "mestres": {".read": "auth != null", "$uid": {
      ".write": f"auth != null && ({GM} || ($uid === auth.uid && !root.child('mesa/mestres').exists()))",
      ".validate": "newData.val() === true"}},
    "banidos": {".write": SO_GM, "$uid": {".read": "auth != null && auth.uid === $uid", ".validate": "newData.val() === true"}},
    "travas": {".write": SO_GM},
    "mural": {".write": SO_GM},
    "cena3d": {".write": SO_GM},
    "regras": {".write": SO_GM},
    "cheia": {".write": SO_GM},
    "nexLivre": {".write": SO_GM, ".validate": "newData.isBoolean()"},
  },
  "mestre": {".read": SO_GM, ".write": SO_GM},
  "users": {".read": DENTRO, "$uid": {".write": "auth != null && auth.uid === $uid"}},
  "online": {".read": DENTRO, "$uid": {".write": "auth != null && auth.uid === $uid"}},
  "fichas": {
    ".read": f"auth != null && ({GM} || ({DENTRO} && query.orderByChild === 'dono' && query.equalTo === auth.uid))",
    ".indexOn": ["dono"],
    "$id": {
      ".write": f"auth != null && ({GM} || ({jogador_ficha}))",
      "dono": {".validate": "newData.isString()"},
      "papel": {".validate": "newData.val() === 'pj' || newData.val() === 'npc' || newData.val() === 'inimigo'"},
      "json": {".validate": "newData.isString() && newData.val().length < 2000000"},
      "mec": {".validate": "newData.isString() && newData.val().length < 20000"},
      "nivel": {".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 10"},
      "nex": {".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 99"},
      "evol": {".validate": "newData.isBoolean()"},
      "habPerfil": hp_valida,
      "ofertas": of_valida,
    },
  },
  "npcs": {".read": DENTRO, ".write": SO_GM},
  "pecas": {".read": DENTRO, "$id": {
    ".write": f"auth != null && ({GM} || ({DENTRO} && root.child('mesa/travas/' + $id).val() !== true && (!data.exists() || data.child('dono').val() === auth.uid) && (!newData.exists() || newData.child('dono').val() === auth.uid)))"}},
  "pecas_gm": {".read": SO_GM, ".write": SO_GM},
  "rolagens": {".read": DENTRO, ".write": SO_GM, "$uid": {".write": f"{DENTRO} && auth.uid === $uid"}},
  "pedidos": {
    ".read": SO_GM, ".write": SO_GM,
    "$uid": {
      ".read": "auth != null && auth.uid === $uid",
      ".write": f"{DENTRO} && auth.uid === $uid",
      "$id": {".validate": f"{GM} || (!newData.child('deMestre').exists() && (data.exists() ? (newData.child('resp').val() === data.child('resp').val() && newData.child('feito').val() === data.child('feito').val() && newData.child('texto').val() === data.child('texto').val()) : (!newData.child('resp').exists() && !newData.child('feito').exists())))"},
    },
  },
  "sons": {".read": DENTRO, ".write": SO_GM},
  "sons_arq": {".read": DENTRO, ".write": SO_GM, "$id": {".validate": "newData.isString() && newData.val().length < 4500000"}},
  "sons_priv": {"$uid": {".read": f"auth != null && (auth.uid === $uid || {GM})", ".write": SO_GM}},
  "call": {
    "cfg": {".read": DENTRO, ".write": SO_GM},
    "peers": {".read": DENTRO, "$uid": {".write": f"auth != null && ((auth.uid === $uid && (root.child('mesa/banidos/' + auth.uid).val() !== true || !newData.exists())) || {GM})"}},
    "sig": {"$to": {
      ".read": "auth != null && auth.uid === $to",
      ".write": "auth != null && auth.uid === $to && !newData.exists()",
      "$from": {".write": f"{DENTRO} && (auth.uid === $from || (auth.uid === $to && !newData.exists()))"}}},
  },
  "notas": {"$uid": {".read": f"auth != null && (auth.uid === $uid || {GM})", ".write": f"{DENTRO} && auth.uid === $uid"}},
  # documentos entregues: uma instância por pista. Só o mestre lê a lista; cada documento só quem está em leitores.
  # O jogador só mexe na posse (guardar quando ninguém tem / tirar do próprio inventário), e só se o documento deixar.
  "docs": {
    ".read": SO_GM,
    "$did": {
      ".read": f"auth != null && ({GM} || ({DENTRO} && data.child('leitores/' + auth.uid).val() === true))",
      ".write": SO_GM,
      "posse": {
        ".write": f"auth != null && ({GM} || ({DENTRO} && data.parent().child('leitores/' + auth.uid).val() === true && ("
                  "((!data.exists() || data.val() === '') && data.parent().child('guardavel').val() === true && root.child('fichas/' + newData.val() + '/dono').val() === auth.uid)"
                  " || (data.exists() && data.val() !== '' && root.child('fichas/' + data.val() + '/dono').val() === auth.uid && newData.val() === '' && data.parent().child('removivel').val() !== false)"
                  # passar a outro jogador direto (sem o site do mestre aberto): quem tem entrega a outra ficha de jogador,
                  # e no mesmo update o dono dela vira leitor
                  " || (data.exists() && data.val() !== '' && root.child('fichas/' + data.val() + '/dono').val() === auth.uid && newData.val() !== '' && newData.val() !== data.val()"
                  " && data.parent().child('guardavel').val() === true && data.parent().child('compartilhavel').val() !== false"
                  " && root.child('fichas/' + newData.val() + '/papel').val() === 'pj'"
                  " && newData.parent().child('leitores/' + root.child('fichas/' + newData.val() + '/dono').val()).val() === true))))",
        ".validate": "newData.isString() && newData.val().length <= 40"},
      # mostrar / entregar a outro jogador: quem já lê pode pôr outra pessoa entre os leitores, se o documento deixar
      "leitores": {"$u": {".write": f"{DENTRO} && data.parent().parent().child('leitores/' + auth.uid).val() === true && data.parent().parent().child('compartilhavel').val() !== false && newData.val() === true"}},
      "mudou": {".write": f"{DENTRO} && data.parent().child('leitores/' + auth.uid).val() === true && newData.isNumber()"},
      # entregar sem perder: quem lê dá uma cópia para o inventário de outra ficha de jogador (o dono dela vira leitor no mesmo
      # update); quem tem a cópia pode tirá-la do próprio inventário
      "copias": {"$fid": {".write": f"{DENTRO} && ((newData.isNumber() && data.parent().parent().child('leitores/' + auth.uid).val() === true"
                                     " && data.parent().parent().child('guardavel').val() === true && data.parent().parent().child('compartilhavel').val() !== false"
                                     " && root.child('fichas/' + $fid + '/papel').val() === 'pj'"
                                     " && newData.parent().parent().child('leitores/' + root.child('fichas/' + $fid + '/dono').val()).val() === true)"
                                     " || (!newData.exists() && root.child('fichas/' + $fid + '/dono').val() === auth.uid && data.parent().parent().child('removivel').val() !== false))"}},
    },
  },
  "docs_idx": {"$uid": {".read": f"auth != null && (auth.uid === $uid || {GM})", ".write": SO_GM,
    # quem mostra / entrega grava o índice de quem recebe, junto com o leitor (no mesmo update)
    "$did": {".write": f"{DENTRO} && root.child('docs/' + $did + '/leitores/' + auth.uid).val() === true && newData.isNumber() && newData.parent().parent().parent().child('docs/' + $did + '/leitores/' + $uid).val() === true"}}},
  # índice do inventário: o dono da ficha grava junto com a posse (no mesmo update), nunca sozinho
  "fichas_docs": {"$fid": {
    ".read": f"auth != null && ({GM} || root.child('fichas/' + $fid + '/dono').val() === auth.uid)",
    ".write": SO_GM,
    "$did": {".write": f"{DENTRO} && ((root.child('fichas/' + $fid + '/dono').val() === auth.uid && (newData.exists() ? newData.parent().parent().parent().child('docs/' + $did + '/posse').val() === $fid : newData.parent().parent().parent().child('docs/' + $did + '/posse').val() !== $fid))"
                       # quem entrega grava a linha no inventário de quem recebe (a posse vai para essa ficha no mesmo update)
                       " || (newData.exists() && root.child('fichas/' + root.child('docs/' + $did + '/posse').val() + '/dono').val() === auth.uid && newData.parent().parent().parent().child('docs/' + $did + '/posse').val() === $fid)"
                       # quem dá a cópia grava a linha no inventário de quem recebe
                       " || (newData.exists() && root.child('docs/' + $did + '/leitores/' + auth.uid).val() === true && newData.parent().parent().parent().child('docs/' + $did + '/copias/' + $fid).exists()))",
             ".validate": "newData.isNumber()"}}},
  # caderno de investigação do grupo: o jogador escreve como ele mesmo; documento coletado e conclusão são do mestre
  "caderno": {
    ".read": DENTRO,
    "$cid": {
      ".write": f"auth != null && ({GM} || ({DENTRO} && (!data.exists() || (data.child('autor').val() === auth.uid && !data.child('mestre').exists())) && (!newData.exists() || (newData.child('autor').val() === auth.uid && !newData.child('mestre').exists() && newData.child('tipo').val() !== 'conclusao' && newData.child('tipo').val() !== 'documento'))))",
      ".validate": "newData.hasChildren(['tipo', 'texto', 'autor', 't']) && newData.child('texto').isString() && newData.child('texto').val().length <= 4000 && newData.child('tipo').val().matches(/^(documento|evidencia|observacao|relato|hipotese|conclusao)$/)",
    },
  },
}}
# objetos (azul), pistas (amarelo), o elenco (mestre/elenco) e as classes/DTs das pistas ficam só em mestre/, que só o mestre lê
json.dump(R, open(sys.argv[1], 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)
print('ok')
