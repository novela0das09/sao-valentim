// Aba Sons: som só para alguém (troca sem misturar, parar) e "Parar todos os sons". Modo local.
//   node testes/sons_priv.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
/* conta o que está tocando de verdade: cada som aberto e se já recebeu ordem de parar */
const ESPIA = `(() => { const t = setInterval(() => { const S = window.SV && SV.sons; if (!S || S.__esp) return; S.__esp = 1; clearInterval(t); S.__h = []; const o = S.toca.bind(S);
  S.toca = (id, ...r) => { const p = o(id, ...r); p.then(x => { if (!x) return; const f = x.fim; const e = { id, vivo: true }; x.fim = (...a) => { e.vivo = false; return f(...a); }; S.__h.push(e); }); return p; }; }, 50); })();`;
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
const vivos = p => p.evaluate(() => (SV.sons.__h || []).filter(e => e.vivo).map(e => e.id));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); await ctx.addInitScript(ESPIA);
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('gm: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true); await gm.mouse.click(5, 300);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false); await ana.mouse.click(5, 300);
  const caio = await ctx.newPage(); caio.on('pageerror', e => errs.push('caio: ' + e.message)); await entra(caio, 'Caio', false); await caio.mouse.click(5, 300);
  const uA = await ana.evaluate(() => SV.me.uid), uC = await caio.evaluate(() => SV.me.uid);
  /* um som longo (ambiente gerado tocado como privado dura ~6 s; usamos um arquivo de 20 s para ver a troca) */
  await gm.evaluate(async () => { const ac = SV.sons.ctx(); const sr = 8000, n = sr * 20, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf); const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / 10) * 3000, true);
    const f1 = new File([buf], 'voz1.wav', { type: 'audio/wav' }), f2 = new File([buf], 'voz2.wav', { type: 'audio/wav' });
    window.__a1 = await SV.sons.subir(f1, 'efeito', 'Voz 1'); window.__a2 = await SV.sons.subir(f2, 'efeito', 'Voz 2'); });
  await sleep(1200);
  const [a1, a2] = await gm.evaluate(() => [window.__a1, window.__a2]);
  await gm.evaluate(([u, a]) => SV.sons.privado([u], a), [uA, a1]); await sleep(2500);
  ok('Som privado chega só para a Ana', (await vivos(ana)).includes(a1) && !(await vivos(caio)).length, JSON.stringify([await vivos(ana), await vivos(caio)]));
  await gm.evaluate(([u, a]) => SV.sons.privado([u], a), [uA, a2]); await sleep(2500);
  const va = await vivos(ana), vg = await vivos(gm);
  ok('Trocar o som: o antigo para, só o novo toca (Ana)', va.length === 1 && va[0] === a2, JSON.stringify(va));
  ok('Trocar o som: o mestre também ouve só o novo', vg.filter(x => x === a1 || x === a2).length === 1 && vg.includes(a2), JSON.stringify(vg));
  await gm.evaluate(() => { SV.irAba('sons'); }); await sleep(500);
  await gm.evaluate(u => { const f = document.querySelector('form[data-form="som-priv"]'); f.querySelector('input[value="' + u + '"]').checked = true; document.querySelector('[data-acao="parar-priv"]').click(); }, uA); await sleep(2000);
  ok('Botão "Parar o som privado" para na Ana e no mestre', !(await vivos(ana)).length && !(await vivos(gm)).filter(x => x === a2).length, JSON.stringify([await vivos(ana), await vivos(gm)]));
  // Parar todos os sons: ambiente + efeito + privado
  await gm.evaluate(([u, a]) => { SV.sons.loop('p:chuva', true); SV.sons.privado([u], a); }, [uC, a1]); await sleep(2500);
  ok('Antes: chuva para todos e voz para o Caio', (await vivos(caio)).includes('p:chuva') && (await vivos(caio)).includes(a1));
  await gm.evaluate(() => document.querySelector('[data-acao="parar"]').click()); await sleep(2500);
  ok('"Parar todos os sons" para ambiente e som privado', !(await vivos(caio)).length && !(await vivos(ana)).length && !(await vivos(gm)).length, JSON.stringify([await vivos(caio), await vivos(ana), await vivos(gm)]));
  ok('Estado da mesa limpo', await gm.evaluate(() => !SV.sons.estado.loops && !SV.sons.estado.efeito && !!SV.sons.estado.musica.corte));
  // texto + som (laboratório) também troca sem misturar
  await gm.evaluate(([u, a]) => SV.db.set('sons_priv/' + u, { id: a, txt: 'teste', t: Date.now(), n: SV.uid() }), [uA, a1]); await sleep(2000);
  await gm.evaluate(([u, a]) => SV.db.set('sons_priv/' + u, { id: a, txt: 'teste 2', t: Date.now(), n: SV.uid() }), [uA, a2]); await sleep(2000);
  const vt = await vivos(ana);
  ok('Texto com som: o segundo troca o primeiro', vt.length === 1 && vt[0] === a2, JSON.stringify(vt));
  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close();
})();
