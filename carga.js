/* ==========================================================
   São Valentim do Vale · capacidade do inventário (carga)
   Um só cálculo para a ficha (fichas.html), a barra do mapa e as trocas (app.js).
   Não grava nada: lê f.atr.fisico (já com o mec aplicado), f.itens e f.cargaGM e devolve o estado.
   - Capacidade = faces do Físico (d4=4 … d12=12), sempre pelo Físico da ficha, nunca pelo Físico penalizado.
   - Mochila impermeável carregada: +3, uma vez só, e uma mochila não ocupa espaço. As outras ocupam 1 e não somam.
   - Até 2 espaços acima: sobrecarregado (−1 passo em Físico enquanto durar, nas rolagens). Mais que isso: excedida.
   - Item guardado (it.guardado = local) não conta: está fora da mochila, em algum lugar do mundo.
   - Exceções do mestre ficam em f.cargaGM, que vem do registro travado (mec), e o jogador não consegue mudar:
       esp: { 'nome do item': espaços por unidade }, extra: espaços a mais, motivo, log.
   ========================================================== */
(function (root) {
  'use strict';
  const MOCHILA = 'Mochila impermeável', BONUS_MOCHILA = 3, FOLGA = 2, MAX_ESP = 5;
  /* espaço por unidade dos itens do catálogo (o catálogo em si e os efeitos não mudam) */
  const ESP = {
    'Kit de primeiros socorros': 1, 'Kit médico': 1, 'Energético': 0, 'Calmante natural': 0, 'Chocolate e café': 0, 'Analgésico': 0,
    'Lanterna': 1, 'Isqueiro': 0, 'Celular': 0, 'Máscara do Ponto': 1, 'Câmera fotográfica': 1, 'Gravador de voz': 0, 'Rádio de pilha': 1,
    'Corda': 1, 'Pé de cabra': 1, 'Sinalizador': 1, 'Cuia de chimarrão': 1, 'Cigarro de palha': 0, [MOCHILA]: 1,
    'Faca': 1, 'Faca de cozinha': 1, 'Machado': 2, 'Bastão': 1, 'Taco de beisebol': 1, 'Pá': 2, 'Pistola': 1, 'Espingarda': 2,
    'Pomada de cicatrização': 0, 'Incenso': 0, 'Incenso antigo': 0, 'Velas': 0, 'Fones de ouvido': 1,
    'Mapa antigo da região': 0, 'Mapa antigo do cemitério': 0, 'Mapa antigo de Remanso': 0, 'Mapa da cidade': 0, 'Mapa da região': 0, 'Mapa topográfico': 0, 'Mapa da barragem': 0,
    'Munição .38': 0, 'Munição .32': 0, 'Munição .380': 0, 'Munição .40': 0, 'Munição 9 mm': 0, 'Cartucho calibre 12': 0, 'Munição de rifle': 0, 'Pedras para estilingue': 0, 'Cartucho de sinalizador': 0,
  };
  /* item fora do catálogo (escrito à mão ou entregue pelo mapa): olha só a primeira palavra, que diz o que a coisa é
     ("Foto do machado" é uma foto; "Chave do porão" é uma chave). Exceções primeiro. O resto ocupa 1; o mestre ajusta. */
  const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const EXCECAO = { 'chave inglesa': 1, 'chave de roda': 1, 'chave de fenda': 0, 'folha de serra': 1, 'folha de zinco': 2, 'caixa de fosforos': 0, 'caixa de fosforo': 0, 'caixa de ferramentas': 2, 'mala de mao': 1 };
  const PEQUENO = new Set('carta cartas cartinha bilhete bilhetes foto fotos fotografia fotografias retrato recorte recortes jornal papel papeis folha folhas pagina paginas envelope documento documentos certidao recibo nota notas santinho mapa planta chave chaves chaveiro cigarro cigarros isqueiro fosforo fosforos caneta lapis giz moeda moedas anel alianca colar pingente brinco medalha medalhinha crucifixo terco rosario botao fita cartao pilha pilhas bateria vela velas caderninho diario caderneta pomada remedio comprimido comprimidos seringa curativo curativos bala balas municao cartucho cartuchos chiclete bombom lenco relogio oculos apito semente sementes dente caixinha bloco agenda cracha ingresso convite etiqueta pulseira grampo prego pregos parafuso lampada'.split(' '));
  const GRANDE = new Set('caixa caixote bau mala maleta galao botijao serra marreta picareta enxada rifle espingarda machado escada tabua saco barril estatua gerador motosserra ancinho tripe tambor cadeira bicicleta mochila'.split(' '));
  const faces = d => { const m = /d(\d+)/.exec(String(d || '')); return m ? Math.min(20, +m[1]) : 4; };
  const qtdDe = it => { if (!it || it.qtd == null) return 1; const q = Math.floor(+it.qtd); return isFinite(q) ? Math.max(0, q) : 1; };
  const nomeDe = it => String((it && it.nome) || '').trim();
  const gmDe = f => (f && f.cargaGM && typeof f.cargaGM === 'object') ? f.cargaGM : {};
  /* espaço de uma unidade pelo nome, sem exceção do mestre */
  function espPadrao(nome) {
    const n = String(nome || '').trim(); if (!n) return 0;
    if (Object.prototype.hasOwnProperty.call(ESP, n)) return ESP[n];
    const s = sem(n);
    for (const [k, v] of Object.entries(EXCECAO)) if (s === k || s.startsWith(k + ' ')) return v;
    if (/^mochila/.test(s)) return 1;
    const w = s.split(/[^a-z0-9]+/).filter(Boolean)[0] || '';
    if (PEQUENO.has(w)) return 0;
    if (GRANDE.has(w)) return 2;
    return 1;
  }
  /* espaço de uma unidade: o que o mestre fixou para aquele nome, senão o padrão */
  function espDe(it, f) {
    const n = nomeDe(it), g = gmDe(f).esp;
    if (g && n && Object.prototype.hasOwnProperty.call(g, n) && isFinite(+g[n])) return Math.max(0, Math.min(MAX_ESP, Math.floor(+g[n])));
    return espPadrao(n);
  }
  const fixadoPeloMestre = (it, f) => { const g = gmDe(f).esp; return !!(g && Object.prototype.hasOwnProperty.call(g, nomeDe(it))); };
  const carregado = it => !!(it && !it.guardado && qtdDe(it) > 0 && nomeDe(it));
  const ehMochila = it => nomeDe(it) === MOCHILA;
  /* o estado da carga de uma ficha. lista: para simular uma mudança (a lista inteira, já alterada) */
  function calc(f, lista) {
    lista = Array.isArray(lista) ? lista : (f && Array.isArray(f.itens) ? f.itens : []);
    const fis = (f && f.atr && f.atr.fisico) || 'd4', base = faces(fis), g = gmDe(f);
    const extra = Math.max(0, Math.min(20, Math.floor(+g.extra || 0)));
    let usados = 0, moch = false;
    for (const it of lista) {
      if (!carregado(it)) continue;
      let q = qtdDe(it);
      if (ehMochila(it) && !moch) { moch = true; q -= 1; } // a mochila que está nas costas não ocupa (e só uma dá os 3)
      usados += espDe(it, f) * q;
    }
    const cap = base + (moch ? BONUS_MOCHILA : 0) + extra, max = cap + FOLGA;
    const estado = usados <= cap ? 'normal' : usados <= max ? 'sobre' : 'excedida';
    return { usados, cap, base, fis, mochila: moch ? BONUS_MOCHILA : 0, extra, max, livres: Math.max(0, cap - usados), acima: Math.max(0, usados - cap), estado, penal: estado === 'normal' ? 0 : 1 };
  }
  const TXT = { normal: 'Capacidade normal', sobre: 'Sobrecarregado: −1 passo em Físico', excedida: 'Capacidade excedida' };
  const rotulo = c => c.usados + '/' + c.cap + ' espaços — ' + TXT[c.estado];
  /* de onde vem a capacidade, em palavras: "Físico d6 (6) + mochila (3)" */
  const conta = c => ['Físico ' + c.fis + ' (' + c.base + ')', c.mochila ? 'mochila (' + c.mochila + ')' : '', c.extra ? 'extra do mestre (' + c.extra + ')' : ''].filter(Boolean).join(' + ');
  /* pode ficar assim? O excesso acima do limite nunca cresce: quem passou só pode tirar coisa.
     Devolve { ok, c, antes, aviso } — aviso quando a mudança faz ficar sobrecarregado */
  function simula(f, novaLista) {
    const antes = calc(f), c = calc(f, novaLista);
    const ok = c.estado !== 'excedida' || (c.usados - c.max) <= Math.max(0, antes.usados - antes.max) && c.usados <= antes.usados;
    let aviso = '';
    if (!ok) aviso = 'Não cabe: ficaria com ' + c.usados + ' de ' + c.cap + ' espaços, e o limite é ' + c.max + '. Guarde, largue ou dê alguma coisa antes.';
    else if (c.estado === 'sobre' && (c.usados > antes.usados || antes.estado === 'normal')) aviso = 'Vai ficar com ' + c.usados + '/' + c.cap + ' espaços: sobrecarregado. Físico ' + c.fis + ' passa a rolar um dado abaixo até você tirar ' + c.acima + (c.acima > 1 ? ' espaços' : ' espaço') + '.';
    return { ok, c, antes, aviso };
  }
  /* uma cópia da lista com mais um item (junta pelo nome, no que está carregado — o mesmo jeito do inventário) */
  function comMais(lista, nome, qtd = 1) {
    const l = (Array.isArray(lista) ? lista : []).map(x => Object.assign({}, x));
    const ex = l.find(x => x && x.nome === nome && !x.guardado);
    if (ex) ex.qtd = qtdDe(ex) + qtd; else l.push({ nome, qtd });
    return l;
  }
  /* resumo público (vai no perfil users/<uid>/pj/<fid>): os outros jogadores conferem antes de dar um item */
  const resumo = f => { const c = calc(f); return { u: c.usados, c: c.cap, m: c.max }; };
  /* cabe na mochila de outra pessoa, pelo resumo público dela? (o resumo é só um aviso: pode estar velho) */
  function cabeNoOutro(r, f, nome, qtd) {
    if (!r || !isFinite(+r.u) || !isFinite(+r.m)) return { ok: true, sabe: false };
    const add = espDe({ nome }, f) * Math.max(1, qtd || 1), u = +r.u + add;
    return { ok: u <= +r.m, sabe: true, u, c: +r.c, m: +r.m, sobre: u > +r.c };
  }
  root.SVCarga = { ESP, MOCHILA, BONUS_MOCHILA, FOLGA, MAX_ESP, espPadrao, espDe, fixadoPeloMestre, calc, simula, comMais, rotulo, conta, TXT, resumo, cabeNoOutro, faces, carregado };
})(typeof window !== 'undefined' ? window : globalThis);
