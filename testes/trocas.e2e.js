// Jogadores dão itens (com quantidade) e entregam documentos uns aos outros sem o mestre clicar em nada (quem entrega continua com o seu). Modo local.
//   node testes/trocas.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
async function espera(f, ms) { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(400); } return false; }
const ficha = (id, nome, itens) => ({ id, nome, papel: 'pj', perfil: 'analista', ocupacao: 'Professor', nivel: 1, nex: 0, atr: { fisico: 'd6', mente: 'd8', emocao: 'd6' }, itens, armas: [] });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [], ps = {};
  const p0 = await ctx.newPage(); await p0.goto(U); await p0.evaluate(() => localStorage.clear());
  for (const [n, gm] of [['Mestre', true], ['Ana', false], ['Beto', false]]) { const p = n === 'Mestre' ? p0 : await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); await entra(p, n, gm); ps[n] = p; }
  const { Mestre: gm, Ana: ana, Beto: beto } = ps;
  await ana.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const FA = await (await ana.$('#f-fichas')).contentFrame();
  const fs = await FA.evaluate(() => { const mk = (id, nome, itens) => { const f = Object.assign(P({ nome, perfil: 'analista', ocupacao: 'Professor', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({}), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 } }), { id }); normaliza(f); f.itens = itens; return JSON.parse(JSON.stringify(f)); };
    return [mk('fana', 'Ana Souza', [{ nome: 'Lanterna', qtd: 2 }, { nome: 'Faca', qtd: 1 }]), mk('fbeto', 'Beto Lima', [{ nome: 'Isqueiro', qtd: 1 }])]; });
  await ana.evaluate(f => SV.F.salvar([f]), fs[0]);
  await beto.evaluate(f => SV.F.salvar([f]), fs[1]);
  ok('Cada jogador vê o personagem do outro como destino', await espera(async () => (await ana.evaluate(() => SV.F.alvosTroca('fana').map(a => a.id))).includes('fbeto'), 8000));
  // Ana dá 1 das 2 lanternas pela ficha (o mesmo botão Dar da tela)
  await sleep(1500);
  await FA.evaluate(() => { S.sel = 'fana'; UIS.sec = 'inventario'; renderTudo(); });
  await sleep(500);
  const temBotao = await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); return podeDar(f); });
  ok('A ficha do jogador mostra o botão Dar nos itens', temBotao);
  await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); const i = f.itens.findIndex(x => x.nome === 'Lanterna'); UIS.dar = { fid: 'fana', i }; renderFicha(); });
  await sleep(300);
  const form = await FA.evaluate(() => ({ para: [...document.querySelectorAll('#f-dar-para option')].map(o => o.value), max: document.querySelector('#f-dar-n')?.max }));
  ok('O formulário mostra para quem dar e o máximo da quantidade (2)', form.para.includes('fbeto') && form.max === '2', JSON.stringify(form));
  await FA.evaluate(() => { document.querySelector('#f-dar-para').value = 'fbeto'; document.querySelector('#f-dar-n').value = '1'; document.querySelector('#f-dar-ok').click(); });
  const qAna = () => ana.evaluate(() => (SV.F.lista().find(f => f.id === 'fana').itens.find(i => i.nome === 'Lanterna') || {}).qtd || 0);
  const qBeto = () => beto.evaluate(() => (SV.F.lista().find(f => f.id === 'fbeto').itens.find(i => i.nome === 'Lanterna') || {}).qtd || 0);
  ok('Beto recebe 1 lanterna sem o mestre fazer nada', await espera(async () => (await qBeto()) === 1, 10000), 'Beto: ' + await qBeto());
  ok('Ana continua com 1 lanterna', (await qAna()) === 1, 'Ana: ' + await qAna());
  await sleep(1500);
  ok('Não duplica: depois de alguns segundos Beto continua com 1', (await qBeto()) === 1 && (await qAna()) === 1);
  const limpo = await ana.evaluate(() => Object.keys(((SV._.D.users[SV.me.uid] || {}).envios) || {}).length);
  ok('O envio é apagado depois de recebido', await espera(async () => (await ana.evaluate(() => Object.keys(((SV._.D.users[SV.me.uid] || {}).envios) || {}).length)) === 0, 6000), 'restam ' + limpo);
  // arma: a faca vai inteira, sai das armas da Ana e entra nas do Beto
  await ana.evaluate(() => SV.F.lista()); 
  await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); f.armas = [{ nome: 'Faca', bonus: 1, tipo: 'corpo' }]; const i = f.itens.findIndex(x => x.nome === 'Faca'); darItem(f, i, 'fbeto', 1); });
  ok('Arma dada: sai da mochila e das armas da Ana', await espera(async () => await ana.evaluate(() => { const f = SV.F.lista().find(f => f.id === 'fana'); return !f.itens.some(i => i.nome === 'Faca') && !(f.armas || []).some(a => a.nome === 'Faca'); }), 6000));
  ok('…e entra na mochila e nas armas do Beto', await espera(async () => await beto.evaluate(() => { const f = SV.F.lista().find(f => f.id === 'fbeto'); return f.itens.some(i => i.nome === 'Faca') && (f.armas || []).some(a => a.nome === 'Faca'); }), 10000));
  const passar = await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); const i = f.itens.findIndex(x => x.nome === 'Lanterna'); const antes = f.itens[i].qtd; darItem(f, i, 'fbeto', 5); return antes === f.itens[i].qtd; });
  ok('Não dá mais do que tem (5 de 1 é recusado e nada sai)', passar);
  // documento: o mestre entrega à Ana (fica no inventário dela) e a Ana entrega ao Beto, sem o mestre aprovar
  const did = await gm.evaluate(async () => { const pid = SV.M.salvarPista3d('teste_doc', { cena: 'c-iracema', estado: 'escondida', titulo: 'Bilhete de teste', texto: 'nota', x: 0, y: 0, z: 0, doc: { modelo: 'bilhete', titulo: 'Bilhete de teste', corpo: 'texto do bilhete' }, meta: { guardavel: true, compartilhavel: true, removivel: true } });
    await new Promise(r => setTimeout(r, 1200)); return SV.docs.entregar(pid, { quem: 'fana' }); });
  ok('O mestre entrega o documento e ele vai para o inventário da Ana', !!did && await espera(async () => await ana.evaluate(() => SV.docs.daFicha('fana').length === 1), 8000));
  const FA2 = FA; await FA2.evaluate(() => renderFicha()); await sleep(300);
  const botaoDoc = await FA2.evaluate(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Entregar'));
  ok('Na ficha, o documento guardado tem o botão Entregar', botaoDoc);
  await ana.evaluate(d => SV.docs.entregarA(d), did); await sleep(300);
  await ana.evaluate(() => { document.querySelector('#dc-p').value = [...document.querySelectorAll('#dc-p option')].find(o => o.textContent.startsWith('Beto')).value; document.querySelector('#dc-p-ok').click(); });
  ok('Beto passa a ter o documento no inventário, sem o mestre clicar', await espera(async () => await beto.evaluate(() => SV.docs.daFicha('fbeto').length === 1), 10000));
  await sleep(1500);
  ok('…e a Ana continua com o documento dela', await ana.evaluate(() => SV.docs.daFicha('fana').length === 1));
  ok('Beto consegue ler (o documento abre para ele)', await beto.evaluate(d => { SV.docs.abrir ? SV.docs.abrir(d) : null; const w = document.querySelector('#dc-leitor'); const ok = !!w && /Com:/.test(w.textContent); if (w) w.remove(); return ok; }, did));
  await beto.evaluate(d => SV.docs.entregarA(d), did); await sleep(300);
  const opcoes = await beto.evaluate(() => [...document.querySelectorAll('#dc-p option')].map(o => o.textContent));
  ok('Beto, com a cópia, também pode entregar adiante', opcoes.length >= 1 && /você continua com o documento/i.test(await beto.evaluate(() => document.querySelector('.dc-form').textContent)), JSON.stringify(opcoes));
  await beto.evaluate(() => { const w = document.querySelector('#dc-leitor'); const b = [...w.querySelectorAll('button')].find(x => x.dataset.dc === 'largar'); if (b) b.click(); }); await sleep(1500);
  ok('Tirar do inventário remove só a cópia do Beto (a Ana segue com a dela)', await beto.evaluate(() => SV.docs.daFicha('fbeto').length === 0) && await ana.evaluate(() => SV.docs.daFicha('fana').length === 1));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close(); process.exit(R.some(x => !x[0].startsWith('OK')) ? 1 : 0);
})();
