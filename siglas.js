/* Siglas explicadas: PV, PD, NEX, RA, RB e DT viram um <abbr> que mostra o significado ao passar o mouse
   ou ao tocar (no celular o title não aparece, então um balão pequeno abre no toque).
   Só mexe em texto visível; campos de digitação, botões de escolha e código ficam como estão. */
(function () {
  const G = {
    PV: 'Pontos de Vida: o quanto o corpo aguenta. Em 0, o personagem cai.',
    PD: 'Pontos de Determinação: a força de vontade. Pagam habilidades e rituais e caem com o medo.',
    NEX: 'Nível de Exposição ao paranormal: sobe nos marcos que o mestre dá e libera poderes e rituais.',
    RA: 'Rolagem alta: o dado mais alto que você rolou no teste.',
    RB: 'Rolagem baixa: o dado mais baixo que você rolou no teste.',
    DT: 'Dificuldade do teste: o número que a rolagem precisa alcançar.',
  };
  const RE = /\b(PV|PD|NEX|RA|RB|DT)\b/g;
  const PULA = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|ABBR|CODE|PRE|TITLE|NOSCRIPT|CANVAS|svg|text)$/;
  const pular = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (PULA.test(e.tagName) || e.isContentEditable || (e.classList && e.classList.contains('sem-siglas'))) return true; } return false; };
  function marca(raiz) {
    if (!raiz || (raiz.nodeType !== 1 && raiz.nodeType !== 3)) return;
    if (raiz.nodeType === 1 && pular(raiz)) return;
    const nos = [];
    if (raiz.nodeType === 3) nos.push(raiz);
    else { const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) nos.push(n); }
    for (const n of nos) {
      const t = n.nodeValue; RE.lastIndex = 0;
      if (!t || !RE.test(t) || !n.parentElement || pular(n.parentElement)) continue;
      /* só a primeira vez que a sigla aparece em cada bloco ganha o sublinhado; o resto fica como texto comum */
      const bloco = n.parentElement.closest('p,li,td,th,label,h1,h2,h3,h4,section,div') || n.parentElement, ja = new Set();
      const frag = document.createDocumentFragment(); let i = 0, mudou = false; RE.lastIndex = 0;
      for (let m; (m = RE.exec(t));) {
        if (ja.has(m[1]) || bloco.querySelector('abbr.sigla[data-s="' + m[1] + '"]')) continue;
        ja.add(m[1]); mudou = true;
        if (m.index > i) frag.append(t.slice(i, m.index));
        const a = document.createElement('abbr'); a.className = 'sigla'; a.dataset.s = m[1]; a.title = G[m[1]]; if (!n.parentElement.closest('button,a,label,summary,[role=button],[tabindex]')) a.tabIndex = 0; a.textContent = m[1];
        frag.append(a); i = m.index + m[1].length;
      }
      if (!mudou) continue;
      if (i < t.length) frag.append(t.slice(i));
      n.replaceWith(frag);
    }
  }
  let fila = new Set(), agendado = false;
  const roda = () => { agendado = false; const l = [...fila]; fila = new Set(); for (const n of l) if (n.isConnected) marca(n); };
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fila.add(m.target); else for (const n of m.addedNodes) fila.add(n); } if (!agendado) { agendado = true; requestAnimationFrame(roda); } })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  const css = document.createElement('style');
  css.textContent = 'abbr.sigla{text-decoration:underline dotted;text-underline-offset:2px;cursor:help}' +
    '.sigla-balao{position:fixed;z-index:99999;max-width:260px;padding:8px 10px;border-radius:8px;background:#15110e;color:#eadfca;border:1px solid #5a4a36;font:13px/1.35 system-ui,sans-serif;box-shadow:0 6px 18px #0009;pointer-events:none}';
  (document.head || document.documentElement).append(css);
  let balao = null;
  const fecha = () => { if (balao) { balao.remove(); balao = null; } };
  const mostra = a => {
    fecha(); balao = document.createElement('div'); balao.className = 'sigla-balao'; balao.setAttribute('role', 'tooltip'); balao.textContent = a.title; document.body.append(balao);
    const r = a.getBoundingClientRect(), w = balao.offsetWidth, h = balao.offsetHeight;
    balao.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    balao.style.top = (r.top > h + 12 ? r.top - h - 6 : r.bottom + 6) + 'px';
    setTimeout(fecha, 4000);
  };
  /* toque ou teclado: o balão; o clique continua chegando ao botão em volta (não interrompe a ação) */
  addEventListener('pointerdown', e => { const a = e.target.closest && e.target.closest('abbr.sigla'); if (a && e.pointerType !== 'mouse') mostra(a); else fecha(); }, true);
  addEventListener('focusin', e => { if (e.target.matches && e.target.matches('abbr.sigla')) mostra(e.target); });
  addEventListener('focusout', fecha); addEventListener('scroll', fecha, true);
  if (document.body) marca(document.body); else addEventListener('DOMContentLoaded', () => marca(document.body));
})();
