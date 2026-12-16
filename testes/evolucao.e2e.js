// Testes de ponta a ponta da evolução (ofertas de perfil) no modo local. Rode com o site servido em :8765: node testes/evolucao.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK  ' : 'FALHOU', n, d]); };
async function entra(p, nome, gm) {
  await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 });
  await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500);
}
const fr = async p => { await p.evaluate(() => SV.irAba('fichas')); await sleep(1800); const h = await p.$('#f-fichas'); return await h.contentFrame(); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear());
  await entra(gm, 'Mestre', true);
  const pj = await ctx.newPage(); pj.on('pageerror', e => errs.push('jogador: ' + e.message));
  await entra(pj, 'Ana', false);
  const uidAna = await pj.evaluate(() => SV.me.uid);
  let F = await fr(gm);
  // fichas de teste: uma nova (Vigilante, nível 1) e uma antiga (nível 3, escolha do nível 2 sem ofertas)
  await F.evaluate(uid => {
    const base = (nome, o) => Object.assign(P({ nome, perfil: 'vigilante', ocupacao: 'Professor', atr: { fisico: 'd8', mente: 'd6', emocao: 'd6' }, per: per({ percepcao: 'd6' }), apt: apt(), pv: { v: 14, m: 14 }, pd: { v: 12, m: 12 }, hab: ['prontidao', 'mentoria'], nivel: 1 }), { papel: 'pj', dono: uid }, o);
    S.regras.ofertas = 'sorteio';
    const nova = base('Teste Nova', { id: 'fteste1' }), velha = base('Teste Antiga', { id: 'fteste2', nivel: 3, hab: ['prontidao', 'mentoria', 'vi-cobrir'], habPerfil: { 2: 'vi-cobrir' }, notas: 'anotação antiga que não pode sumir', itens: [{ nome: 'Lanterna', qtd: 1 }] });
    delete velha.ofertas;
    S.fichas.push(nova, velha); normaliza(nova); normaliza(velha); S.sel = 'fteste1'; salvar(); renderTudo();
  }, uidAna);
  await sleep(2500);
  const meta = async id => gm.evaluate(id => { const x = SV.F && SV.F.lista ? null : null; return null; }, id);
  const doBanco = id => gm.evaluate(id => new Promise(res => SV.db.on('fichas/' + id, v => res(v))), id);
  // Teste 11: ficha antiga migrada
  let v2 = await doBanco('fteste2');
  ok('Teste 11: ficha antiga ganhou as ofertas do nível 2 com a escolha antiga dentro', !!(v2 && v2.ofertas && v2.ofertas[2] && v2.ofertas[2].includes('|vi-cobrir|')), JSON.stringify(v2 && v2.ofertas));
  ok('Teste 11: ficha antiga ganhou ofertas do nível 3 (pendente) e manteve a escolha do 2', !!(v2 && v2.ofertas && v2.ofertas[3]) && v2.habPerfil && v2.habPerfil[2] === 'vi-cobrir');
  ok('Teste 11: dados da ficha antiga intactos (notas, itens, PV)', (() => { try { const j = JSON.parse(v2.json); return j.notas === 'anotação antiga que não pode sumir' && j.itens.some(i => i.nome === 'Lanterna') && j.pv.m === 14; } catch (e) { return false; } })());
  // Teste 1: mestre evolui a ficha nova para o nível 2
  await F.evaluate(() => { S.sel = 'fteste1'; UIS.sec = 'historico'; renderTudo(); });
  await sleep(500);
  await F.click('text=Evoluir para o nível 2'); await sleep(400);
  await F.click('#evol-concluir'); await sleep(2500);
  let v1 = await doBanco('fteste1');
  const of2 = (v1.ofertas || {})[2] || '';
  const ks2 = of2.split('|').filter(Boolean);
  ok('Teste 1: ao concluir, o banco guarda 3 ofertas distintas de Vigilante para o nível 2', ks2.length === 3 && new Set(ks2).size === 3 && ks2.every(k => k.startsWith('vi-')), of2);
  // jogador vê a janela com as mesmas 3
  let P2 = await fr(pj); await sleep(1500);
  await P2.evaluate(() => { S.sel = 'fteste1'; UIS.escHabFechou = null; renderTudo(); }); await sleep(600);
  const vistas = await P2.$$eval('#esc-hab .op', els => els.map(e => e.id.replace('esc-', '')));
  ok('Teste 1: a janela do jogador mostra exatamente as 3 ofertas guardadas', JSON.stringify([...vistas].sort()) === JSON.stringify([...ks2].sort()), vistas.join(','));
  const temEfeito = await P2.$$eval('#esc-hab .op .efeito', els => els.length === 3 && els.every(e => e.textContent.trim().length > 3));
  const temNaFicha = await P2.$$eval('#esc-hab .op .na-ficha', els => els.length === 3);
  ok('Interface: cada opção mostra efeito mecânico, "Na ficha" e a tabela de custo/limite/duração/requisito', temEfeito && temNaFicha && (await P2.$$eval('#esc-hab .op dt', e => e.map(x => x.textContent))).includes('Duração'));
  await pj.screenshot({ path: 'tela_janela.png' });
  // Teste 4: recarregar
  await pj.reload(); await pj.waitForSelector('#e-lpj'); await pj.click('#e-lpj'); await sleep(2000); ok('Teste 4: ao voltar, o jogador é o mesmo (mesmo uid)', (await pj.evaluate(() => SV.me.uid)) === uidAna); P2 = await fr(pj); await sleep(1500);
  await P2.evaluate(() => { S.sel = 'fteste1'; UIS.escHabFechou = null; renderTudo(); }); await sleep(600);
  const vistas2 = await P2.$$eval('#esc-hab .op', els => els.map(e => e.id.replace('esc-', '')));
  ok('Teste 4: depois de recarregar, as mesmas 3 opções', JSON.stringify(vistas2) === JSON.stringify(vistas), vistas2.join(','));
  // Teste 5: cliques repetidos
  await P2.click('#esc-' + vistas2[1]); await sleep(200);
  ok('Interface: ao selecionar, avisa que as outras duas não voltam', !!(await P2.$('#esc-aviso')));
  await P2.evaluate(() => { const b = document.getElementById('esc-ok'); b.click(); b.click(); b.click(); });
  await sleep(2500);
  v1 = await doBanco('fteste1');
  const j1 = JSON.parse(v1.json);
  ok('Teste 2: a escolha está no banco e na ficha', v1.habPerfil && v1.habPerfil[2] === vistas2[1] && j1.hab.includes(vistas2[1]));
  ok('Teste 5: três cliques registram uma escolha só (uma entrada no histórico, uma habilidade)', j1.hab.filter(k => k === vistas2[1]).length === 1 && j1.evol.filter(e => (e.id || '').endsWith(':hab:2')).length === 1);
  // Teste 3: segunda evolução
  F = await fr(gm); await sleep(800);
  await F.evaluate(() => { S.sel = 'fteste1'; UIS.sec = 'historico'; renderTudo(); }); await sleep(400);
  await F.click('text=Evoluir para o nível 3'); await sleep(400); await F.click('#evol-concluir'); await sleep(2500);
  v1 = await doBanco('fteste1');
  const ks3 = ((v1.ofertas || {})[3] || '').split('|').filter(Boolean);
  ok('Teste 3: nível 3 traz 3 inéditas, sem nenhuma das 3 do nível 2 (inclusive as recusadas)', ks3.length === 3 && ks3.every(k => !ks2.includes(k)), ks3.join(','));
  // Teste 8: histórico visível
  P2 = await fr(pj); await sleep(1200);
  await P2.evaluate(() => { S.sel = 'fteste1'; UIS.sec = 'historico'; UIS.escHabFechou = 'fteste1:3'; renderTudo(); }); await sleep(500);
  const txtHist = await P2.$eval('.hab-niveis', e => e.textContent);
  ok('Teste 8: o histórico mostra a escolhida e as recusadas do nível 2', ks2.filter(k => k !== vistas2[1]).length === 2 && txtHist.includes('Também oferecidas'));
  // Teste 7 (interface): jogador tenta escolher fora das ofertas pelo console
  const recusa = await P2.evaluate(() => { const f = S.fichas.find(x => x.id === 'fteste1'); return erroEscolhaPerfil(f, 3, 'vi-alarme'); });
  ok('Teste 7: escolher pelo console uma habilidade fora das ofertas é recusado', !!recusa, recusa);
  // Teste 12: regressão
  const T = await F.evaluate(() => rodarTestes());
  ok('Teste 12: testes internos das regras', T.every(t => t.ok), T.filter(t => !t.ok).map(t => t.nome).join('; ') || T.length + ' ok');
  for (const aba of ['mesa', 'sons', 'fichas']) { try { await gm.evaluate(a => SV.irAba(a), aba); await sleep(800); } catch (e) { errs.push('aba ' + aba + ': ' + e.message); } }
  await F.evaluate(() => { S.sel = 'fteste1'; UIS.sec = 'combate'; renderTudo(); abrirRolagem(S.fichas.find(x => x.id === 'fteste1'), { per: 'percepcao', atr: 'mente', dt: 7 }); });
  await sleep(500);
  ok('Teste 12: a bandeja de rolagem abre na ficha evoluída', !!(await F.$('#rolar:not([hidden])')));
  ok('Teste 12: nenhum erro de JavaScript nas duas telas', errs.length === 0, errs.join(' | '));
  for (const r of R) console.log(r.join('  '));
  console.log('TOTAL', R.filter(r => r[0] === 'OK  ').length, '/', R.length);
  await b.close();
})().catch(e => { console.error('ERRO', e); process.exit(1); });
