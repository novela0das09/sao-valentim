// Testes da ENTREGA de documentos do mestre aos jogadores (modo local, três abas = três pessoas).
//   node testes/entrega.e2e.js <caminho do segredos-documentos.json>
// O modo local não aplica as regras do Firebase: quem não é leitor "não vê" aqui porque o índice dele não tem o documento.
// A recusa do banco para quem não é leitor é testada no simulador de regras do console, com os dados e uids reais.
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const DOCS = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK    ' : 'FALHOU', n, d]); };
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = []; const toasts = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear());
  await entra(gm, 'Mestre', true);
  await gm.exposeFunction('__toast', t => toasts.push(t));
  await gm.evaluate(() => { const o = SV.toast; SV.toast = (t, k) => { window.__toast(String(t)); return o(t, k); }; });
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false);
  const caio = await ctx.newPage(); caio.on('pageerror', e => errs.push('caio: ' + e.message)); await entra(caio, 'Caio', false);
  const uA = await ana.evaluate(() => SV.me.uid), uC = await caio.evaluate(() => SV.me.uid);
  await gm.evaluate(async ({ uA, uC }) => {
    const ficha = (nome, dono) => ({ json: JSON.stringify({ nome, papel: 'pj', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 }, itens: [] }), papel: 'pj', dono, visivel: true, nivel: 1, nex: 0, nome });
    await SV.db.update('/', { 'fichas/fana': ficha('Ana Teste', uA), 'fichas/fcaio': ficha('Caio Teste', uC), 'fichas/fdani': ficha('Dani Sem Jogador', ''),
      'mestre/elenco/pontos/_poste': { nome: 'poste', x: -28, z: -77 }, 'mestre/elenco/pontos/praca': { nome: 'praça', x: -12, z: -70 }, 'mestre/elenco/pontos/pousada': { nome: 'pousada', x: -34, z: -86 },
      'mestre/pistas3d/t_carta': { titulo: 'Carta de teste', cena: 'vale', x: 0, z: 0, estado: 'escondida', doc: { modelo: 'carta', titulo: 'Querida Iracema', corpo: 'Linha um da carta.', autor: 'L.' }, meta: { classe: 'secundaria', guardavel: true } },
      'mestre/pistas3d/t_rel': { titulo: 'Relatório de teste', cena: 'vale', x: 0, z: 0, estado: 'escondida', doc: { modelo: 'relatorio', titulo: 'Relatório técnico', corpo: 'Medições do canteiro.' }, meta: { classe: 'secundaria', guardavel: true }, camadas: { c1: { texto: 'Trecho só com sucesso alto.', libera: 'alto' } } },
      'mestre/pistas3d/t_off': { titulo: 'Indisponível', cena: 'vale', x: 0, z: 0, estado: 'indisponivel', doc: { modelo: 'bilhete', titulo: 'Não pode', corpo: 'x' }, meta: { guardavel: true } } });
  }, { uA, uC });
  await sleep(1000);
  await gm.evaluate(d => SV.docs.importar(d), DOCS); await sleep(800);
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  const idsDe = async (pg) => pg.evaluate(() => Object.keys(SV.docs._X.docs));

  // 1. carta para UMA personagem
  const d1 = await gm.evaluate(() => SV.docs.entregar('t_carta', { quem: 'fana', grupo: false })); await sleep(1500);
  ok('1. Carta a uma personagem: instância criada e Ana é leitora', !!d1 && (await db('docs/' + d1 + '/leitores/' + uA)) === true);
  ok('1. Caio (não destinatário) não recebe nada', !(await db('docs/' + d1 + '/leitores/' + uC)) && !(await db('docs_idx/' + uC + '/' + d1)) && !(await idsDe(caio)).includes(d1));
  ok('1. Recibo só da Ana, com hora e jogador', (r => r && r.fana && r.fana.uid === uA && r.fana.t > 0 && !r.fcaio)(await db('mestre/docs_receb/' + d1)));
  ok('1. Vai para o inventário de quem recebeu', (await db('docs/' + d1 + '/posse')) === 'fana' && !!(await db('fichas_docs/fana/' + d1)));
  // 2. relatório para OUTRA personagem (com sucesso alto)
  await ana.keyboard.press('Escape');
  const d2 = await gm.evaluate(() => SV.docs.entregar('t_rel', { quem: 'fcaio', grupo: false, resultado: 'alto' })); await sleep(1500);
  ok('2. Relatório a outra personagem: só Caio lê', (await db('docs/' + d2 + '/leitores/' + uC)) === true && !(await db('docs/' + d2 + '/leitores/' + uA)));
  ok('2. Sucesso alto libera o trecho marcado', !!(await db('docs/' + d2 + '/camadas/c1')));
  ok('2. A aba do Caio recebe e abre o leitor sozinha', (await idsDe(caio)).includes(d2) && !!(await caio.$('#dc-leitor')));
  await caio.keyboard.press('Escape');
  // 3. documento para o GRUPO
  const d3 = await gm.evaluate(() => SV.docs.entregar('s1_cartaz', { quem: 'fana', grupo: true })); await sleep(1500);
  const r3 = await db('mestre/docs_receb/' + d3);
  ok('3. Grupo: Ana e Caio leem', (await db('docs/' + d3 + '/leitores/' + uA)) === true && (await db('docs/' + d3 + '/leitores/' + uC)) === true);
  ok('3. Grupo: um recibo por personagem (Ana, Caio e Dani)', r3 && r3.fana && r3.fcaio && r3.fdani && r3.fana.via === 'grupo');
  ok('3. Ficha sem jogador: recibo fica e o mestre é avisado', toasts.some(t => /Dani.*sem jogador|ainda não tem jogador/.test(t)));
  for (const p of [ana, caio]) await p.keyboard.press('Escape');
  // 4. documento que JÁ existia: mostrar a mais gente não sobrescreve
  const camAntes = await db('docs/' + d2 + '/camadas'); const possAntes = await db('docs/' + d2 + '/posse');
  await gm.evaluate(() => { SV.docs._X.docs = {}; }); // cache vazio de propósito: a entrega tem de ler o banco
  const d4 = await gm.evaluate(() => SV.docs.entregar('t_rel', { quem: 'fana', grupo: false })); await sleep(1500);
  ok('4. Documento já existente: mesmo id, Ana entra como leitora, Caio continua', d4 === d2 && (await db('docs/' + d2 + '/leitores/' + uA)) === true && (await db('docs/' + d2 + '/leitores/' + uC)) === true);
  ok('4. Não apaga posse nem trecho já liberado', JSON.stringify(await db('docs/' + d2 + '/camadas')) === JSON.stringify(camAntes) && (await db('docs/' + d2 + '/posse')) === possAntes);
  ok('4. Recibo novo só para a Ana; o do Caio fica com a hora antiga', (r => r.fana && r.fcaio && r.fcaio.t < r.fana.t)(await db('mestre/docs_receb/' + d2)));
  await ana.keyboard.press('Escape');
  // 5. entrega DUPLICADA
  const cad0 = Object.keys((await db('caderno')) || {}).length, rec0 = JSON.stringify(await db('mestre/docs_receb/' + d1));
  const d5 = await gm.evaluate(() => SV.docs.entregar('t_carta', { quem: 'fana', grupo: false })); await sleep(1200);
  ok('5. Duplicada: mesmo id, nenhum recibo novo, nenhuma linha nova no caderno', d5 === d1 && JSON.stringify(await db('mestre/docs_receb/' + d1)) === rec0 && Object.keys((await db('caderno')) || {}).length === cad0);
  ok('5. Duplicada: o mestre é avisado ("Nada duplicado")', toasts.some(t => /Nada duplicado/.test(t)));
  const docsTot = Object.keys((await db('docs')) || {}).length;
  ok('5. Uma instância por pista (sem cópias)', docsTot === 3, String(docsTot));
  // 6. jogadora abre, recarrega, reabre pelo inventário
  await ana.evaluate(did => SV.docs.abrir(did), d1); await sleep(400);
  ok('6. Ana abre e lê a carta', ((await ana.$eval('#dc-leitor .dc-corpo', e => e.textContent).catch(() => '')) || '').includes('Linha um da carta'));
  await ana.reload(); await entra(ana, 'Ana', false); await sleep(1500);
  ok('7. Depois de recarregar, os 3 documentos da Ana continuam', (await ana.evaluate(() => SV.me.uid)) === uA && (await idsDe(ana)).filter(x => [d1, d2, d3].includes(x)).length === 3);
  ok('7. Sem reabrir sozinho o que já foi lido', !(await ana.$('#dc-leitor')));
  await ana.evaluate(() => SV.irAba('fichas')); await sleep(2200);
  const F = await (await ana.$('#f-fichas')).contentFrame();
  await F.evaluate(() => { S.sel = 'fana'; UIS.sec = 'inventario'; renderTudo(); }); await sleep(600);
  await F.evaluate(() => { const bt = [...document.querySelectorAll('.bloco button')].find(x => x.textContent === 'Ler'); bt && bt.click(); }); await sleep(600);
  ok('8. Reabrir pelo inventário mostra o mesmo documento', !!(await ana.$('#dc-leitor')));
  await ana.keyboard.press('Escape');
  // 9. não destinatário
  ok('9. Caio não tem a carta (índice e tela)', !(await db('docs_idx/' + uC + '/' + d1)) && !(await idsDe(caio)).includes(d1));
  // 10. indisponível, apagada, instância removida
  const n0 = Object.keys((await db('docs')) || {}).length;
  const off = await gm.evaluate(() => SV.docs.entregar('t_off', { quem: 'fana', grupo: false }));
  const sumiu = await gm.evaluate(() => SV.docs.entregar('nao_existe', { quem: 'fana', grupo: false })); await sleep(600);
  ok('10. Pista indisponível ou apagada: nada é entregue e o mestre vê o motivo', off === null && sumiu === null && Object.keys((await db('docs')) || {}).length === n0 && toasts.some(t => /indisponível/.test(t)) && toasts.some(t => /não encontrada/.test(t)));
  const semDest = await gm.evaluate(() => SV.docs.entregar('t_carta', { quem: '', grupo: false }));
  ok('10. Sem destinatário escolhido: não grava', semDest === null);
  await gm.evaluate(d => SV.db.remove('docs/' + d), d3); await sleep(800);
  await caio.evaluate(d => SV.docs.abrir(d), d3); await sleep(300);
  ok('10. Documento removido do banco: some da tela do jogador sem erro', !(await idsDe(caio)).includes(d3) && !(await caio.$('#dc-leitor')));
  // 11. erro de permissão / gravação: nada fica pela metade
  const antes = JSON.stringify(await db('mestre/pistas3d/s1_radio'));
  const r11 = await gm.evaluate(async () => { const o = SV.db.update; SV.db.update = () => Promise.reject(Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' })); try { return await SV.docs.entregar('s1_radio', { quem: 'fana', grupo: true }); } finally { SV.db.update = o; } });
  ok('11. Banco recusa: retorna sem id, a pista não muda e o aviso diz que foram as regras', r11 === null && JSON.stringify(await db('mestre/pistas3d/s1_radio')) === antes && toasts.some(t => /recusou a gravação/.test(t)));
  // 12. o mestre vê quem recebeu e quando (Central → Documentos)
  await gm.evaluate(() => { SV.irAba('central'); SV.central.ver('docs'); }); await sleep(800);
  const rec = await gm.evaluate(() => [...document.querySelectorAll('.dg-rec')].map(e => e.textContent));
  ok('12. Central mostra "Recebido por" com nomes e horas', rec.some(t => /Ana/.test(t) && /Caio/.test(t) && /\d\d:\d\d/.test(t)), rec.join(' | ').slice(0, 160));
  await gm.evaluate(() => SV.docs.gerir('t_carta', 'ent')); await sleep(600);
  ok('12. Formulário de entrega tem "o grupo todo" / "só esta personagem" e marca quem já tem', await gm.evaluate(() => { const f = document.querySelector('.dg-form'); return !!f && /só esta personagem/.test(f.textContent) && /já tem/.test(f.textContent); }));
  // pela interface: escolher Caio + só esta personagem + Sucesso
  await gm.selectOption('.dg-form [data-dg="quem"]', 'fcaio'); await sleep(500);
  await gm.check('.dg-form input[type=radio][value="0"]'); await sleep(200);
  await gm.click('.dg-form [data-c="dg-entok"][data-r="sucesso"]'); await sleep(1500);
  ok('12. Pela interface: Caio recebe a carta (só ele a mais)', (await db('docs/' + d1 + '/leitores/' + uC)) === true && (await idsDe(caio)).includes(d1));
  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  await b.close();
  for (const r of R) console.log(r[0], r[1], r[2] ? '· ' + r[2] : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
})().catch(e => { console.error(e); process.exit(1); });
