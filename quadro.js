/* Quadro de pistas do mestre (Central → Pistas).
   Lista, não teia: cada pista diz para quais conclusões aponta, quem já sabe dela e se é uma pista falsa.
   Cada conclusão mostra quantas pistas verdadeiras levam até ela; com menos de 3, o quadro avisa (a regra das três pistas:
   os jogadores perdem pistas, então toda conclusão importante precisa de pelo menos três caminhos).
   Tudo mora em mestre/quadro, que só o mestre lê. As pistas do mapa (marcador amarelo) entram sozinhas;
   pistas que não estão no mapa (uma fala, um documento, um sonho) são criadas aqui como "pistas soltas". */
(function () {
  const Q = { d: { conc: {}, p: {}, soltas: {} }, ab: {}, filtro: 'todas', ligado: false, desenha: () => {} };
  const esc = s => SV.esc(s);
  const obj = v => (v && typeof v === 'object' ? v : {});
  const resolve = s => { s = String(s || ''); if (s[0] !== '§') return s; return String((SV.M.segredos ? SV.M.segredos() : {})[s.slice(1)] || ''); };
  const titulo = s => resolve(s).split('\n')[0].replace(/^#+\s*/, '').slice(0, 90) || 'Pista sem título';

  function liga(desenha) {
    Q.desenha = desenha;
    if (Q.ligado || !SV.isGM) return;
    Q.ligado = true;
    SV.db.on('mestre/quadro', v => { v = obj(v); Q.d = { conc: obj(v.conc), p: obj(v.p), soltas: obj(v.soltas) }; Q.desenha(); });
    SV.M.onPistas3d && SV.M.onPistas3d(() => Q.desenha());
  }
  /* código PI de uma pista do mapa (meta.codigo, meta.mesmo ou o começo do título) */
  const codDe = o => { const m = obj(obj(o).meta); const c = String(m.codigo || m.mesmo || '').trim().toUpperCase(); if (c) return c; const t = String(titulo(obj(o).titulo || '')).match(/^\s*(PI-\d+b?)\b/i); return t ? t[1].toUpperCase() : ''; };
  const doMapa = cod => Object.entries(SV.M.pistas3d ? SV.M.pistas3d() : {}).filter(([, o]) => o && cod && codDe(o) === cod.toUpperCase()).map(([k]) => k);
  /* todas as pistas: as do mapa e as soltas, com o que o quadro sabe delas */
  function pistas() {
    const out = [];
    for (const [id, o] of Object.entries(SV.M.pistas3d ? SV.M.pistas3d() : {})) if (o) out.push({ id, onde: 'mapa', tit: titulo(o.titulo || o.texto), txt: resolve(o.texto), desc: o.estado === 'descoberta' || !!o.revelada || !!(SV.docs && SV.docs.descoberta && SV.docs.descoberta(id)), o });
    for (const [id, o] of Object.entries(Q.d.soltas)) if (o) out.push({ id, onde: 'solta', tit: String(o.titulo || 'Pista sem título').slice(0, 90), txt: String(o.texto || ''), desc: !!o.revelada, o });
    for (const p of out) { const m = obj(Q.d.p[p.id]); p.conc = obj(m.conc); p.sabem = obj(m.sabem); p.falsa = !!m.falsa; p.nota = String(m.nota || ''); }
    return out.sort((a, b) => a.tit.localeCompare(b.tit));
  }
  const pjs = () => (SV.F.lista ? SV.F.lista() : []).filter(f => (f.papel || 'pj') === 'pj');
  const quemSabe = (p, fs) => (p.desc ? fs : fs.filter(f => p.sabem[f.id]));

  function vista() {
    const ps = pistas(), fs = pjs(), conc = Object.entries(Q.d.conc).filter(([, c]) => c).sort((a, b) => (a[1].o || 0) - (b[1].o || 0));
    const porConc = id => ps.filter(p => p.conc[id]);
    const fracas = conc.filter(([id]) => porConc(id).filter(p => !p.falsa).length < 3).length;
    const fil = { todas: () => true, escondidas: p => !p.desc && !fs.some(f => p.sabem[f.id]), soltas: p => !Object.keys(p.conc).length && !p.falsa, falsas: p => p.falsa }[Q.filtro] || (() => true);
    const chip = (on, c, rot, attrs, title) => `<button class="q-chip${on ? ' on' : ''}" type="button" data-c="${c}" ${attrs} aria-pressed="${on}"${title ? ` title="${esc(title)}"` : ''}>${esc(rot)}</button>`;
    const linhaP = p => {
      const ab = !!Q.ab[p.id], sab = quemSabe(p, fs), cs = conc.filter(([id]) => p.conc[id]);
      return `<div class="q-p${p.falsa ? ' falsa' : ''}${p.desc ? ' desc' : ''}">
        <div class="q-p-l"><button class="q-p-t" type="button" data-c="q-abre" data-id="${esc(p.id)}" aria-expanded="${ab}">${esc(p.tit)}</button>
          <span class="q-tag">${p.onde === 'mapa' ? 'no mapa' : 'solta'}</span>${p.falsa ? '<span class="q-tag falsa">pista falsa</span>' : ''}${p.desc ? '<span class="q-tag ok">revelada a todos</span>' : sab.length ? `<span class="q-tag ok">${sab.length === fs.length && fs.length ? 'todos sabem' : esc(sab.map(f => f.nome.split(' ')[0]).join(', ')) + ' sabe' + (sab.length > 1 ? 'm' : '')}</span>` : '<span class="q-tag">ninguém sabe</span>'}</div>
        <div class="q-p-c">${cs.length ? cs.map(([, c]) => `<span class="q-seta">→ ${esc(c.nome)}</span>`).join('') : p.falsa ? '<span class="q-seta">→ beco sem saída</span>' : '<small>ainda não aponta para nada</small>'}</div>
        ${ab ? `<div class="q-p-ed">
          ${p.txt ? `<p class="q-txt">${esc(p.txt.length > 600 ? p.txt.slice(0, 600) + '…' : p.txt)}</p>` : ''}
          <div class="q-lin"><b>Aponta para</b>${conc.length ? conc.map(([id, c]) => chip(!!p.conc[id], 'q-liga', c.nome, `data-id="${esc(p.id)}" data-cid="${esc(id)}"`)).join('') : '<small>crie uma conclusão abaixo</small>'}</div>
          <div class="q-lin"><b>Quem já sabe</b>${fs.length ? fs.map(f => chip(p.desc || !!p.sabem[f.id], 'q-sabe', f.nome, `data-id="${esc(p.id)}" data-fid="${esc(f.id)}"${p.desc ? ' disabled' : ''}`, p.desc ? 'Revelada no mural: todos sabem' : '')).join('') : '<small>nenhum personagem na mesa</small>'}</div>
          <div class="q-lin">${chip(p.falsa, 'q-falsa', 'Pista falsa', `data-id="${esc(p.id)}"`, 'Leva a um beco sem saída de propósito; não conta para as conclusões')}
            ${p.desc ? '' : `<button class="btn sm" type="button" data-c="q-revela" data-id="${esc(p.id)}" data-onde="${p.onde}" title="${p.onde === 'mapa' || doMapa(p.id).length ? 'Entrega o material dos jogadores (nunca a nota do mestre)' : 'Sem material para os jogadores: só marca que todos sabem; o resumo não vai para o mural'}">${Q.conf === 'r:' + p.id ? 'Confirmar?' : p.onde === 'mapa' || doMapa(p.id).length ? 'Entregar material' : 'Marcar: todos sabem'}</button>`}
            ${p.onde === 'solta' ? `<button class="btn sm" type="button" data-c="q-apaga" data-id="${esc(p.id)}">${Q.conf === p.id ? 'Confirmar: apagar esta pista?' : 'Apagar'}</button>` : ''}</div>
          <label class="q-lab">Anotação só sua<input class="c-in" type="text" data-q="nota" data-id="${esc(p.id)}" value="${esc(p.nota)}" placeholder="Ex.: o Diego só conta isso se confiarem nele"></label>
        </div>` : ''}
      </div>`;
    };
    const lista = ps.filter(fil);
    return `<div class="c-resumo">
        <div class="c-kpi"><b>${ps.length}</b><span>pistas</span></div>
        <div class="c-kpi"><b>${ps.filter(p => p.desc || fs.some(f => p.sabem[f.id])).length}</b><span>já descobertas</span></div>
        <div class="c-kpi${fracas ? ' tem' : ''}"><b>${fracas}</b><span>conclusões com menos de 3 pistas</span></div>
        <div class="c-kpi"><b>${ps.filter(p => p.falsa).length}</b><span>pistas falsas</span></div>
      </div>
      <section class="cartao"><h2>Conclusões <small>o que os jogadores podem descobrir</small></h2>
        <p class="c-dica">Toda conclusão importante precisa de pelo menos três pistas verdadeiras: os jogadores perdem, ignoram ou entendem errado algumas. A barra mostra quantas eles já têm.</p>
        ${conc.length ? conc.map(([id, c]) => {
          const l = porConc(id).filter(p => !p.falsa), tem = l.filter(p => quemSabe(p, fs).length).length;
          return `<div class="q-c${l.length < 3 ? ' fraca' : ''}"><div class="q-c-l"><b>${esc(c.nome)}</b><span>${tem} de ${l.length} pista${l.length === 1 ? '' : 's'} já com os jogadores${l.length < 3 ? ' · precisa de mais ' + (3 - l.length) : ''}</span>
            <button class="btn sm" type="button" data-c="q-cdel" data-cid="${esc(id)}">${Q.conf === 'c:' + id ? 'Confirmar: apagar conclusão?' : 'Apagar'}</button></div>
            <span class="c-barra"><i style="width:${l.length ? Math.round(100 * tem / l.length) : 0}%"></i></span>
            ${l.length ? `<div class="q-c-p">${l.map(p => `<span class="${quemSabe(p, fs).length ? 'ok' : ''}">${quemSabe(p, fs).length ? '✓ ' : ''}${esc(p.tit)}</span>`).join('')}</div>` : ''}</div>`;
        }).join('') : '<p class="vazio">Nenhuma conclusão ainda. Ex.: "Quem abriu a comporta em 1979", "Onde fica a entrada do Remanso".</p>'}
        <div class="c-rel-lin"><input class="c-in" type="text" id="q-nova-c" placeholder="Nova conclusão" aria-label="Nome da nova conclusão"><button class="btn sm red" type="button" data-c="q-cnova">Criar conclusão</button></div>
      </section>
      <section class="cartao"><h2>Pistas <small>toque no nome para ligar, marcar quem sabe ou revelar</small></h2>
        <div class="q-fil">${[['todas', 'Todas'], ['escondidas', 'Ninguém achou'], ['soltas', 'Sem destino'], ['falsas', 'Falsas']].map(([k, n]) => `<button class="q-chip${Q.filtro === k ? ' on' : ''}" type="button" data-c="q-fil" data-id="${k}">${n}</button>`).join('')}</div>
        ${lista.length ? lista.map(linhaP).join('') : `<p class="vazio">${ps.length ? 'Nenhuma pista neste filtro.' : 'Nenhuma pista ainda. As pistas amarelas do mapa aparecem aqui sozinhas; as que não estão no mapa você cria abaixo.'}</p>`}
        <details class="q-nova"><summary>Importar a estrutura do Livro do Mestre (arquivo .json)</summary>
          <p class="c-dica">Cria de uma vez as conclusões (P1–P5, V1–V11) e as pistas soltas do livro, já ligadas. Não apaga nada: o que você já marcou (quem sabe, anotações) continua.</p>
          <input class="c-in" type="file" accept=".json,application/json" id="q-imp" aria-label="Arquivo da estrutura do quadro">
          <button class="btn sm" type="button" data-c="q-importa">${Q.conf === 'imp' ? 'Confirmar: importar agora?' : 'Importar'}</button></details>
        <details class="q-nova"><summary>Nova pista solta (fala, documento, sonho…)</summary>
          <label class="q-lab">Título<input class="c-in" type="text" id="q-ns-t" placeholder="Ex.: o Seu Lauro fala de um barulho na comporta"></label>
          <label class="q-lab">Texto (o que vai para o mural se você revelar)<textarea class="c-in" rows="3" id="q-ns-x"></textarea></label>
          <button class="btn sm red" type="button" data-c="q-snova">Criar pista</button></details>
      </section>`;
  }

  const meta = (id, k, v) => SV.db.set('mestre/quadro/p/' + id + '/' + k, v === false || v === '' ? null : v).catch(e => SV.toast('Não deu para salvar (' + (e.code || e.message) + ').', 'err'));
  /* devolve true se tratou o clique */
  function clique(a, b) {
    if (!a.startsWith('q-')) return false;
    const id = b.dataset.id, ps = () => pistas(), p = () => ps().find(x => x.id === id);
    if (a === 'q-abre') Q.ab[id] = !Q.ab[id];
    else if (a === 'q-fil') Q.filtro = id;
    else if (a === 'q-liga') { const x = p(); if (x) meta(id, 'conc/' + b.dataset.cid, !x.conc[b.dataset.cid]); }
    else if (a === 'q-sabe') { const x = p(); if (x) meta(id, 'sabem/' + b.dataset.fid, !x.sabem[b.dataset.fid]); }
    else if (a === 'q-falsa') { const x = p(); if (x) meta(id, 'falsa', !x.falsa); }
    else if (a === 'q-revela') {
      if (Q.conf !== 'r:' + id) { Q.conf = 'r:' + id; setTimeout(() => { if (Q.conf === 'r:' + id) { Q.conf = ''; Q.desenha(); } }, 5000); Q.desenha(); return true; }
      Q.conf = '';
      /* pista do mapa: entrega o documento (o texto do mestre não vai mais para o mural) */
      if (b.dataset.onde === 'mapa') { if (SV.docs && SV.docs.gerir) SV.docs.gerir(id, 'ent'); else SV.M.revelarPista3d(id); }
      /* pista solta: o texto dela é resumo do mestre e NÃO vai para o mural. Se houver material no mapa com o mesmo código, entrega o material; senão, só marca que todos sabem */
      else { const s = Q.d.soltas[id]; if (s) { const m = doMapa(id); if (m.length && SV.docs && SV.docs.gerir) { SV.docs.gerir(m[0], 'ent'); SV.toast('Esta pista tem material no mapa: escolha para quem entregar.'); } else { SV.db.update('mestre/quadro/soltas/' + id, { revelada: Date.now() }); SV.toast('Marcada como de todos. O resumo do quadro é do mestre e não foi para o mural: descreva na mesa.'); } } }
    }
    else if (a === 'q-apaga') { if (Q.conf !== id) { Q.conf = id; setTimeout(() => { if (Q.conf === id) { Q.conf = ''; Q.desenha(); } }, 5000); } else { Q.conf = ''; SV.db.update('mestre/quadro', { ['soltas/' + id]: null, ['p/' + id]: null }); } }
    else if (a === 'q-cdel') { const c = b.dataset.cid; if (Q.conf !== 'c:' + c) { Q.conf = 'c:' + c; setTimeout(() => { if (Q.conf === 'c:' + c) { Q.conf = ''; Q.desenha(); } }, 5000); } else { Q.conf = ''; const m = { ['conc/' + c]: null }; for (const pid of Object.keys(Q.d.p)) if (obj(obj(Q.d.p[pid]).conc)[c]) m['p/' + pid + '/conc/' + c] = null; SV.db.update('mestre/quadro', m); } }
    else if (a === 'q-cnova') { const el = document.getElementById('q-nova-c'), n = el && el.value.trim(); if (!n) { SV.toast('Escreva o nome da conclusão.'); return true; } SV.db.set('mestre/quadro/conc/' + SV.db.key(), { nome: n.slice(0, 120), o: Date.now() }); }
    else if (a === 'q-importa') {
      /* o painel se redesenha ao pedir confirmação e o campo de arquivo volta vazio: guarda o arquivo escolhido até confirmar */
      const el = document.getElementById('q-imp'), esc0 = el && el.files && el.files[0] ? el.files[0] : Q.arq;
      if (!esc0) { SV.toast('Escolha o arquivo .json primeiro.'); return true; }
      if (Q.conf !== 'imp') { Q.arq = esc0; Q.conf = 'imp'; setTimeout(() => { if (Q.conf === 'imp') { Q.conf = ''; Q.arq = null; Q.desenha(); } }, 6000); Q.desenha(); return true; }
      Q.conf = ''; Q.arq = null; const arq = esc0;
      arq.text().then(t => importa(JSON.parse(t))).then(n => SV.toast(n)).catch(e => SV.toast('Não deu para importar: ' + (e.message || e), 'err'));
      return true;
    }
    else if (a === 'q-snova') { const t = (document.getElementById('q-ns-t') || {}).value || '', x = (document.getElementById('q-ns-x') || {}).value || ''; if (!t.trim()) { SV.toast('Dê um título para a pista.'); return true; } const k = SV.db.key(); Q.ab[k] = true; SV.db.set('mestre/quadro/soltas/' + k, { titulo: t.trim().slice(0, 120), texto: x.trim().slice(0, 4000), t: Date.now() }); }
    else return false;
    Q.desenha(); return true;
  }
  /* importa { conclusoes:[{id,nome}], pistas:[{id,titulo,texto,aponta:[ids],falsa}], mapa:{ <id da pista do mapa>: [ids] } } sem apagar o que já existe */
  const chave = v => String(v || '').replace(/[.#$\[\]\/]/g, '-').trim().slice(0, 60);
  async function importa(j) {
    if (!SV.isGM || !j || typeof j !== 'object') throw new Error('arquivo inválido');
    const m = {}; let nc = 0, np = 0, nl = 0, o = Date.now();
    for (const c of Array.isArray(j.conclusoes) ? j.conclusoes : []) { const k = chave(c.id); if (!k || !c.nome) continue; m['conc/' + k + '/nome'] = String(c.nome).slice(0, 120); m['conc/' + k + '/o'] = o++; nc++; }
    const liga = (pid, ids) => { for (const cid of Array.isArray(ids) ? ids : []) { const k = chave(cid); if (k) { m['p/' + pid + '/conc/' + k] = true; nl++; } } };
    let nm = 0;
    for (const p of Array.isArray(j.pistas) ? j.pistas : []) {
      const k = chave(p.id); if (!k || !p.titulo) continue;
      /* já existe material no mapa com este código: liga as conclusões a ele e não cria pista solta (nada duplicado) */
      const ms = Q.d.soltas[k] ? [] : doMapa(p.id);
      if (ms.length) { for (const pid of ms) { liga(pid, p.aponta); if (p.falsa) m['p/' + pid + '/falsa'] = true; if (!obj(Q.d.p[pid]).nota && p.texto) m['p/' + pid + '/nota'] = ('Resumo do livro (' + p.id + '): ' + String(p.texto)).slice(0, 400); } nm++; np++; continue; }
      m['soltas/' + k + '/titulo'] = String(p.titulo).slice(0, 120); m['soltas/' + k + '/texto'] = String(p.texto || '').slice(0, 4000);
      if (!(Q.d.soltas[k] && Q.d.soltas[k].t)) m['soltas/' + k + '/t'] = o++;
      if (p.falsa) m['p/' + k + '/falsa'] = true;
      liga(k, p.aponta); np++;
    }
    for (const [pid, ids] of Object.entries(j.mapa && typeof j.mapa === 'object' ? j.mapa : {})) { const k = chave(pid); if (k) liga(k, ids); }
    if (!nc && !np) throw new Error('nenhuma conclusão ou pista no arquivo');
    await SV.db.update('mestre/quadro', m);
    return 'Importado: ' + nc + ' conclusões, ' + np + ' pistas (' + nm + ' ligadas ao material do mapa, sem duplicar), ' + nl + ' ligações.';
  }
  function muda(el) { if (el.dataset.q === 'nota') { meta(el.dataset.id, 'nota', el.value.trim().slice(0, 400)); return true; } return false; }
  /* resumo para a folha da sessão (Visão geral): o que ainda falta os jogadores acharem */
  function resumo() {
    const ps = pistas(), fs = pjs(), conc = Object.entries(Q.d.conc).filter(([, c]) => c);
    const faltam = ps.filter(p => !p.falsa && Object.keys(p.conc).length && !quemSabe(p, fs).length);
    const fracas = conc.filter(([id]) => ps.filter(p => !p.falsa && p.conc[id]).length < 3).map(([, c]) => c.nome);
    const perto = conc.map(([id, c]) => { const l = ps.filter(p => !p.falsa && p.conc[id]); return { nome: c.nome, tem: l.filter(p => quemSabe(p, fs).length).length, de: l.length }; }).filter(x => x.de);
    return { faltam, fracas, perto, total: ps.length };
  }
  SV.quadro = { liga, vista, clique, muda, resumo };
})();
