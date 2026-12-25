// Revisão final (24/12/2026): material dos jogadores x nota do mestre, sigilos, mural, quadro sem duplicar, persistência.
//   node testes/revisao_final.e2e.js <quadro-de-pistas-temporada2.json>   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const ARQ = process.argv[2]; const J = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
const NOTA = 'SEGREDO DO MESTRE: a mão é do padre';
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false);
  const uA = await ana.evaluate(() => SV.me.uid);
  const img = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await gm.evaluate(async ({ uA, NOTA, img }) => {
    const ficha = (nome, dono) => ({ json: JSON.stringify({ nome, papel: 'pj', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 }, itens: [] }), papel: 'pj', dono, visivel: true, nivel: 1, nex: 0, nome });
    await SV.db.update('/', { 'fichas/fana': ficha('Ana Teste', uA),
      'mestre/pistas3d/sig_t': { titulo: 'SIG-T · Sinal de teste — DT 12', cena: 'vale', x: 0, z: 0, estado: 'escondida', texto: NOTA, doc: { modelo: 'objeto', titulo: 'Sinal riscado', corpo: 'Um losango riscado a carvão.', imagem: img }, meta: { classe: 'ambiente', categoria: 'sigilos do vale' } },
      'mestre/pistas3d/so_nota': { titulo: 'Pista só com nota', cena: 'vale', x: 1, z: 0, estado: 'escondida', texto: NOTA },
      'mestre/pistas3d/pi108_t': { titulo: 'PI-108 · Santinho de teste — DT 9', cena: 'vale', x: 2, z: 0, estado: 'escondida', texto: NOTA, doc: { modelo: 'antigo', titulo: 'Santinho', corpo: 'Novena das Almas.' }, meta: { material: 'documento' } },
      'mestre/pistas3d/foto_t': { titulo: 'Foto de teste', cena: 'vale', x: 3, z: 0, estado: 'escondida', doc: { modelo: 'foto', titulo: 'Foto', imagem: img } },
      'mestre/pistas3d/amb_t': { titulo: 'Parede de teste', cena: 'vale', x: 4, z: 0, estado: 'escondida', doc: { modelo: 'observacao', titulo: 'A parede', corpo: 'Marcas na parede.' } } });
  }, { uA, NOTA, img }); await sleep(1200);
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  // 1. sigilo escondido: a jogadora não tem nada
  ok('1. Sigilo escondido: a jogadora não recebe nada antes da descoberta', (await ana.evaluate(() => Object.keys(SV.docs._X.docs).length)) === 0);
  // 2. descoberta: entrega com imagem, sem a nota
  const did = await gm.evaluate(() => SV.docs.entregar('sig_t', { quem: 'fana' })); await sleep(1500);
  const doc = await db('docs/' + did);
  ok('2. Sigilo descoberto: a jogadora recebe o material com a imagem', !!doc && doc.imagem && (await ana.evaluate(d => !!SV.docs._X.docs[d], did)));
  ok('2. O documento entregue não leva a nota do mestre', !JSON.stringify(doc).includes(NOTA) && !('texto' in doc));
  const leitor = await ana.evaluate(d => { SV.docs.abrir(d); const w = document.getElementById('dc-leitor'); return w ? { img: !!w.querySelector('img'), txt: w.innerText } : null; }, did);
  ok('2. A jogadora vê o símbolo (imagem) no leitor e não vê a nota', !!leitor && leitor.img && !leitor.txt.includes(NOTA));
  await ana.keyboard.press('Escape');
  ok('2. Depois de achado, o sigilo conta como descoberto', (await gm.evaluate(() => SV.docs.descoberta('sig_t'))) === 'sig_t');
  // 3. mural: nunca a nota
  await gm.evaluate(() => SV.M.revelarPista3d('so_nota')); await sleep(800);
  ok('3. Revelar pista sem material: nada vai para o mural', !(await db('mesa/mural')));
  await gm.evaluate(() => SV.M.revelarPista3d('pi108_t')); await sleep(800);
  const mural = Object.values((await db('mesa/mural')) || {});
  ok('3. Revelar pista com material: o mural recebe o material, não a nota', mural.length === 1 && /Novena das Almas/.test(mural[0].texto) && !mural[0].texto.includes(NOTA), JSON.stringify(mural));
  // 4. tipos de material e separação na lista do mestre
  const tipos = await gm.evaluate(() => ['sig_t', 'pi108_t', 'foto_t', 'amb_t', 'so_nota'].map(k => SV.docs.material(SV.M.pistas3d()[k])));
  ok('4. Tipos de material: objeto, documento, foto, ambiental, documento sem texto', tipos.join() === 'objeto,documento,foto,ambiental,documento', tipos.join());
  const lista = await gm.evaluate(() => { const dv = document.createElement('div'); dv.innerHTML = SV.docs.vistaGM(); return dv.innerText; });
  ok('4. A lista do mestre mostra o tipo de cada material', /Objeto ou evidência física/.test(lista) && /Fotografia ou imagem para mostrar/.test(lista) && /Pista ambiental/.test(lista));
  ok('4. A nota do mestre fica fechada na lista até pedir', !lista.includes(NOTA));
  await gm.evaluate(() => SV.docs.cliqueGM('dg-nota', { dataset: { id: 'pi108_t' } })); await sleep(300);
  const lista2 = await gm.evaluate(() => { const dv = document.createElement('div'); dv.innerHTML = SV.docs.vistaGM(); return dv.querySelector('.dg-nota') ? dv.querySelector('.dg-nota').innerText : ''; });
  ok('4. Ao abrir, a nota aparece marcada como privada', lista2.includes(NOTA) && /privada/.test(lista2));
  const verJ = await gm.evaluate(() => { SV.docs.verJogador('pi108_t'); const w = document.getElementById('dc-leitor'); const t = w ? w.innerText : ''; SV.docs.fechar(); return t; });
  ok('4. "Material dos jogadores" abre só o material, sem a nota', /Novena das Almas/.test(verJ) && !verJ.includes(NOTA));
  // 5. quadro: liga ao material do mapa e não duplica; solta sem material não publica
  await gm.evaluate(async j => { await SV.quadro.liga && 0; }, null);
  await gm.evaluate(() => { SV._.irAba('central'); const b = document.querySelector('[data-v="pistas"]'); b && b.click(); }); await sleep(600);
  const imp = async () => { await gm.setInputFiles('#q-imp', ARQ); await gm.evaluate(() => document.querySelector('[data-c="q-importa"]').click()); await sleep(400); await gm.evaluate(() => document.querySelector('[data-c="q-importa"]').click()); await sleep(1500); };
  await imp();
  const q1 = await db('mestre/quadro');
  ok('5. Quadro: 16 conclusões', Object.keys(q1.conc || {}).length === 16);
  ok('5. Quadro: PI-108 não vira pista solta (já há material no mapa)', !(q1.soltas || {})['PI-108'] && !!(q1.p.pi108_t && Object.keys(q1.p.pi108_t.conc || {}).length));
  ok('5. Quadro: as outras 127 viram soltas', Object.keys(q1.soltas || {}).length === J.pistas.length - 1, Object.keys(q1.soltas || {}).length);
  const links = Object.values(q1.p || {}).reduce((s, x) => s + Object.keys(x.conc || {}).length, 0), esp = J.pistas.reduce((s, x) => s + x.aponta.length, 0);
  ok('5. Quadro: ligações iguais às do JSON', links === esp, links + ' de ' + esp);
  await imp();
  const q2 = await db('mestre/quadro');
  ok('5. Reimportar não duplica', Object.keys(q2.soltas).length === Object.keys(q1.soltas).length && Object.keys(q2.conc).length === 16);
  const muralAntes = Object.keys((await db('mesa/mural')) || {}).length;
  for (let i = 0; i < 2; i++) { await gm.evaluate(() => SV.quadro.clique('q-revela', { dataset: { id: 'PI-01', onde: 'solta' } })); await sleep(500); }
  ok('5. Pista solta sem material: não publica o resumo no mural, só marca', Object.keys((await db('mesa/mural')) || {}).length === muralAntes && !!(await db('mestre/quadro/soltas/PI-01/revelada')));
  // 6. persistência: recarregar e conferir
  await gm.reload(); await sleep(2500);
  const pers = await gm.evaluate(async d => [!!(await SV.db.get('mestre/pistas3d/sig_t/doc/imagem')), !!(await SV.db.get('docs/' + d)), Object.keys((await SV.db.get('mestre/quadro/conc')) || {}).length], did);
  ok('6. Depois de recarregar, pistas, documentos e quadro continuam', pers[0] && pers[1] && pers[2] === 16, JSON.stringify(pers));
  ok('7. Sem erros de página', !errs.length, errs.join(' | '));
  await b.close();
  for (const r of R) console.log(r.join('  '));
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length);
  process.exit(R.some(r => r[0] !== 'OK    ') ? 1 : 0);
})();
