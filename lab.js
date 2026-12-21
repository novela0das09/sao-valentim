/* Labirinto da Escuridão como CENA, não como sistema de corredores.
   O mestre liga a cena e controla a luz de cada personagem (velas, lanterna, isqueiro: o que estiver na história).
   Na tela de cada jogador a luz vira uma lanterna: quanto menos luz, mais a borda da tela escurece.
   "Cada um vê uma coisa diferente": o mestre manda um texto (e um som, se quiser) só para quem escolher;
   chega pelo canal privado que já existe (sons_priv), que só aquele jogador lê.
   Estado público e sem segredo em mesa/regras/lab (o mestre escreve, os jogadores leem):
   { on, max, luz: { <fid>: n }, t } */
(function () {
  const L = { lab: null, desenha: () => {}, sel: {}, atenuar: false };
  try { L.atenuar = localStorage.getItem('sv-lab-atenuar') === '1'; L.ultimo = localStorage.getItem('sv-lab-ultimo') || ''; } catch (e) {}
  const esc = s => SV.esc(s);
  const obj = v => (v && typeof v === 'object' ? v : {});
  const meus = () => (SV.F && SV.F.lista ? SV.F.lista() : []).filter(f => (f.papel || 'pj') === 'pj' && f.dono === (SV.me && SV.me.uid));

  /* ---------- tela do jogador ---------- */
  let veu = null, pilula = null, carta = null;
  function monta() {
    if (veu) return;
    veu = document.createElement('div'); veu.id = 'lab-veu'; veu.setAttribute('aria-hidden', 'true');
    pilula = document.createElement('div'); pilula.id = 'lab-luz'; pilula.setAttribute('role', 'status');
    document.body.append(veu, pilula);
    pilula.addEventListener('click', e => { if (e.target.closest('[data-reler]') && L.ultimo) { mostraTexto(L.ultimo); return; } if (e.target.closest('[data-atenuar]')) { L.atenuar = !L.atenuar; try { localStorage.setItem('sv-lab-atenuar', L.atenuar ? '1' : '0'); } catch (er) {} aplica(); } });
  }
  function aplica() {
    const lab = L.lab;
    if (SV.isGM || !lab || !lab.on) { if (veu) { veu.classList.remove('on'); pilula.hidden = true; } document.documentElement.classList.remove('lab-on'); return; }
    monta();
    const max = Math.max(1, +lab.max || 6), fs = meus();
    /* a luz que vale é a do personagem com mais luz entre os do jogador (normalmente só há um) */
    const vals = fs.map(f => +obj(lab.luz)[f.id]).filter(n => !isNaN(n));
    const luz = vals.length ? Math.max(0, Math.min(max, Math.max(...vals))) : max, fr = luz / max;
    /* raio da lanterna: de 75% da tela (luz cheia) a 30% (no escuro); o centro fica legível e o topo (abas, call, avisos) fica por cima do véu */
    const raio = Math.round(30 + 45 * fr), forca = L.atenuar ? 0.55 : luz === 0 ? 0.95 : 0.9;
    veu.style.setProperty('--r', raio + '%'); veu.style.setProperty('--a', forca);
    veu.classList.toggle('apagada', luz === 0); veu.classList.add('on');
    document.documentElement.classList.add('lab-on');
    pilula.hidden = false;
    pilula.innerHTML = `<span class="lab-chamas" aria-hidden="true">${'<i></i>'.repeat(Math.min(max, 10))}</span><b title="Quanto de luz seu personagem ainda tem. O mestre diz o que acontece quando ela acaba.">${luz === 0 ? 'Escuro' : 'Luz ' + luz + '/' + max}</b>${L.ultimo ? '<button type="button" data-reler title="Mostra de novo o último texto que só você recebeu">Reler</button>' : ''}<button type="button" data-atenuar aria-pressed="${L.atenuar}" title="Deixa a escuridão mais fraca só na sua tela">${L.atenuar ? 'Escurecer' : 'Atenuar'}</button>`;
    [...pilula.querySelectorAll('.lab-chamas i')].forEach((i, k) => i.classList.toggle('on', k < Math.round(Math.min(max, 10) * fr)));
  }
  /* texto que só este jogador vê (chega pelo canal privado) */
  function mostraTexto(txt, som) {
    if (!txt) return;
    L.ultimo = String(txt); try { localStorage.setItem('sv-lab-ultimo', L.ultimo.slice(0, 1200)); } catch (e) {} if (L.lab && L.lab.on) aplica();
    if (carta) carta.remove();
    carta = document.createElement('div'); carta.id = 'lab-carta'; carta.setAttribute('role', 'alertdialog'); carta.setAttribute('aria-label', 'Só você vê');
    carta.innerHTML = `<small>Só você vê</small><p></p><button type="button" class="btn sm">Fechar</button>`;
    carta.querySelector('p').textContent = String(txt).slice(0, 1200);
    /* fica até a pessoa fechar; se o navegador tinha travado o som, o toque em Fechar toca de novo */
    const travado = som && SV.sons && (!SV.sons.ac || SV.sons.ac.state !== 'running');
    carta.querySelector('button').addEventListener('click', () => { carta.remove(); carta = null; if (travado) { SV.sons.ctx(); SV.sons.tocaPrivSom ? SV.sons.tocaPrivSom(som) : SV.sons.toca(som, false, 1); } });
    document.body.append(carta);
  }

  /* ---------- painel do mestre (Central → Labirinto) ---------- */
  const salva = m => SV.db.update('mesa/regras', { lab: Object.assign({}, obj(L.lab), m, { t: Date.now() }) }).catch(e => SV.toast('Não deu para salvar (' + (e.code || e.message) + ').', 'err'));
  function vista() {
    const lab = obj(L.lab), on = !!lab.on, max = Math.max(1, +lab.max || 6), luz = obj(lab.luz);
    const fs = (SV.F.lista ? SV.F.lista() : []).filter(f => (f.papel || 'pj') === 'pj');
    const D = SV._ ? SV._.D : { users: {} }, donos = new Set(fs.map(f => f.dono)), jog = Object.entries(D.users || {}).filter(([u, x]) => x && !SV._.ehGM(u) && !(D.banidos || {})[u] && donos.has(u)).sort((a, b) => String(a[1].nome).localeCompare(b[1].nome));
    const sons = SV.sons ? SV.sons.todos() : [];
    const pj = u => fs.filter(f => f.dono === u).map(f => f.nome).join(', ');
    return `<section class="cartao lab-gm${on ? ' on' : ''}"><h2>Labirinto da Escuridão <small>${on ? 'ligado: os jogadores veem a lanterna' : 'desligado'}</small></h2>
        <p class="c-dica">Uma cena, não um mapa novo. Você narra os corredores; o site cuida da escassez de luz e do que cada um percebe sozinho. Use em qualquer lugar escuro da história: a mata à noite, o porão, o Remanso.</p>
        <p class="c-dica">Combine antes, em uma frase, o que gasta luz (ex.: cada teste feito no escuro) e o que acontece quando ela acaba (ex.: um teste de medo). A luz não muda nenhuma regra sozinha: ela só mostra o que você decidiu.</p>
        <div class="c-rel-lin"><button class="btn ${on ? '' : 'red'}" type="button" data-c="lab-on">${on ? 'Desligar a cena' : 'Ligar a cena'}</button>
          <label>Luz máxima <select class="c-in" data-lab="max">${[3, 4, 5, 6, 8, 10].map(n => `<option value="${n}"${n === max ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <button class="btn sm" type="button" data-c="lab-todos" data-d="-1" title="Cada personagem perde 1 de luz">Todos −1</button>
          <button class="btn sm" type="button" data-c="lab-cheia">Reacender todos</button></div>
      </section>
      <section class="cartao"><h2>Luz de cada um <small>sugestão: gaste 1 a cada teste ou rodada no escuro</small></h2>
        ${fs.length ? fs.map(f => { const v = luz[f.id] == null ? max : Math.max(0, Math.min(max, +luz[f.id])); return `<div class="c-jog-f lab-l"><b>${esc(f.nome)}</b>
          <span class="c-barra lab-barra"><i style="width:${Math.round(100 * v / max)}%"></i></span><span>${v === 0 ? 'no escuro' : v + '/' + max}</span>
          <button class="btn sm" type="button" data-c="lab-d" data-fid="${esc(f.id)}" data-d="-1" aria-label="Tirar 1 de luz de ${esc(f.nome)}">−</button><button class="btn sm" type="button" data-c="lab-d" data-fid="${esc(f.id)}" data-d="1" aria-label="Dar 1 de luz para ${esc(f.nome)}">+</button></div>`; }).join('') : '<p class="vazio">Nenhum personagem de jogador na mesa.</p>'}
      </section>
      <section class="cartao"><h2>Só para alguém <small>cada um percebe uma coisa diferente</small></h2>
        ${jog.length ? `<div class="q-lin">${jog.map(([u, x]) => `<button class="q-chip${L.sel[u] ? ' on' : ''}" type="button" data-c="lab-sel" data-id="${esc(u)}" aria-pressed="${!!L.sel[u]}">${esc(x.nome || 'Jogador')}${pj(u) ? ' · ' + esc(pj(u)) : ''}</button>`).join('')}</div>
          <label class="q-lab">O que só essa pessoa vê, ouve ou sente<textarea class="c-in" rows="3" id="lab-txt" data-lab="txt" placeholder="Ex.: a chama da sua vela se inclina para a esquerda, como se alguém respirasse ali.">${esc(L.rascunho || '')}</textarea></label>
          <div class="c-rel-lin"><label>Som junto (opcional) <select class="c-in" id="lab-som" data-lab="som"><option value="">sem som</option>${sons.map(x => `<option value="${esc(x.id)}"${L.somSel === x.id ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>
          <label class="c-chk" title="Se o seu som vai para a call, os outros também ouvem. Use fone."><input type="checkbox" data-lab="junto"${L.junto ? ' checked' : ''}> Ouvir junto (só com fone)</label>
          <button class="btn sm red" type="button" data-c="lab-manda">Mandar só para quem está marcado</button></div>
          <p class="c-dica">Os outros não recebem nada. Se for o mesmo texto para dois, a dúvida entre eles também é medo. Se você compartilhar a tela na call, o que aparece aqui também aparece lá.</p>
          ${L.log && L.log.length ? `<h3 class="lab-h3">Já mandado nesta sessão</h3><ul class="c-lista">${L.log.slice(0, 10).map(x => `<li><small>${esc(new Date(x.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))} · para ${esc(x.para)}</small> ${esc(x.txt || '(só som)')}</li>`).join('')}</ul>` : ''}` : '<p class="vazio">Nenhum jogador com personagem na mesa ainda.</p>'}
      </section>`;
  }
  function clique(a, b) {
    if (!a.startsWith('lab-')) return false;
    const lab = obj(L.lab), max = Math.max(1, +lab.max || 6), luz = Object.assign({}, obj(lab.luz));
    const fs = (SV.F.lista ? SV.F.lista() : []).filter(f => (f.papel || 'pj') === 'pj');
    const val = id => (luz[id] == null ? max : +luz[id]);
    if (a === 'lab-on') salva({ on: !lab.on, max, luz: lab.on ? luz : Object.fromEntries(fs.map(f => [f.id, luz[f.id] == null ? max : luz[f.id]])) });
    else if (a === 'lab-d') { luz[b.dataset.fid] = Math.max(0, Math.min(max, val(b.dataset.fid) + +b.dataset.d)); salva({ luz }); }
    else if (a === 'lab-todos') { for (const f of fs) luz[f.id] = Math.max(0, val(f.id) - 1); salva({ luz }); }
    else if (a === 'lab-cheia') { for (const f of fs) luz[f.id] = max; salva({ luz }); }
    else if (a === 'lab-sel') L.sel[b.dataset.id] = !L.sel[b.dataset.id];
    else if (a === 'lab-manda') {
      const us = Object.keys(L.sel).filter(u => L.sel[u]), t = ((document.getElementById('lab-txt') || {}).value || '').trim(), som = (document.getElementById('lab-som') || {}).value || '';
      if (!us.length) { SV.toast('Marque para quem vai.'); return true; }
      if (!t && !som) { SV.toast('Escreva o que a pessoa percebe ou escolha um som.'); return true; }
      const D = SV._ ? SV._.D : { users: {} }, para = us.map(u => ((D.users || {})[u] || {}).nome || 'jogador').join(', ');
      b.disabled = true;
      Promise.all(us.map(u => SV.db.set('sons_priv/' + u, Object.assign({ t: Date.now(), n: SV.uid() }, som ? { id: som } : {}, t ? { txt: t.slice(0, 1200) } : {})))).then(() => {
        if (som && SV.sons && L.junto) { SV.sons.ctx(); SV.sons.toca(som, false, 1); }
        const reg = { t: Date.now(), para, txt: t.slice(0, 300), som };
        (L.log = L.log || []).unshift(reg);
        SV.db.push('mestre/labLog', reg).catch(() => {});
        L.rascunho = ''; SV.toast('Enviado para ' + para + '.'); L.desenha();
      }).catch(e => { b.disabled = false; SV.toast('Não foi enviado (' + (e.code || e.message) + '). Tente de novo.', 'err'); });
      return true;
    }
    else return false;
    L.desenha(); return true;
  }
  function muda(el) {
    if (el.dataset.lab === 'som') { L.somSel = el.value; return true; }
    if (el.dataset.lab === 'junto') { L.junto = el.checked; return true; }
    if (el.dataset.lab === 'max') { const max = +el.value || 6, luz = Object.fromEntries(Object.entries(obj(obj(L.lab).luz)).map(([k, v]) => [k, Math.min(max, +v)])); salva({ max, luz }); return true; } return false; }
  function liga(desenha) {
    L.desenha = desenha;
    if (L.ligado || !SV.isGM) return; L.ligado = true;
    /* o rascunho sobrevive aos redesenhos da Central */
    document.addEventListener('input', e => { if (e.target && e.target.dataset && e.target.dataset.lab === 'txt') L.rascunho = e.target.value; });
    /* registro do que foi mandado a quem (só o mestre lê), para manter a história coerente */
    SV.db.on('mestre/labLog', v => { L.log = Object.values(obj(v)).filter(x => x && x.t).sort((a, b) => b.t - a.t).slice(0, 30); if (L.desenha) L.desenha(); });
  }

  /* ouve o estado da cena (todos) */
  function inicia() {
    if (L.ok || !SV.db || !SV.me || !SV.me.uid) return;
    L.ok = true;
    SV.db.on('mesa/regras/lab', v => { L.lab = v && typeof v === 'object' ? v : null; aplica(); L.desenha(); });
    SV.F && SV.F.onMuda && SV.F.onMuda(() => aplica());
  }
  const espera = setInterval(() => { if (SV.db && SV.me && SV.me.uid && SV.F) { clearInterval(espera); inicia(); } }, 400);
  SV.lab = { liga, vista, clique, muda, mostraTexto, aplica };
})();
