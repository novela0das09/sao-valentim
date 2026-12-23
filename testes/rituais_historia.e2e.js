// Rituais da história: ficam no cofre do mestre, o mestre libera na ficha de quem compreendeu a fonte, e só então o jogador vê e aprende.
//   node testes/rituais_historia.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
const RIT = {"vigilia": {"nome": "Vigília dos Nomes", "base": "Costume de Remanso: o santinho da Iracema (1979)", "c": 1, "el": "morte", "so": "campanha", "exec": "Começa com 1 ação; dura enquanto a vela queima", "alc": "A luz de uma vela", "dur": "Até o amanhecer", "comp": "Uma vela acesa e o nome escrito à mão", "txt": "De noite, com uma vela, você diz um nome escrito e conta quem a pessoa foi. Até o amanhecer, para quem esteve na luz da vela, <strong>esse nome não se apaga</strong>: nada do outro lado faz alguém esquecê-lo, nem tira o papel onde ele está escrito. <strong>Um nome por noite</strong>, e nunca o mesmo duas vezes. Sem dizer quem a pessoa foi, é só uma reza: não acontece nada.", "ok": "até o amanhecer, o nome dito na vigília não se apaga para quem esteve na luz da vela"}, "ponto": {"nome": "Soprar o Ponto", "base": "Costume do ponto da Filodrammatica (a lousa do Ottavio)", "c": 1, "el": "conhecimento", "so": "campanha", "exec": "1 ação", "alc": "Ao pé do ouvido", "dur": "Uma cena", "comp": "A primeira palavra da coisa esquecida, dita baixinho", "txt": "Você sopra no ouvido de alguém só a <strong>primeira palavra</strong> de uma coisa que ele já soube: uma rua, um rosto, uma conversa, um caminho. Por uma cena, ele <strong>lembra o resto sozinho</strong>. Só traz de volta o que a pessoa sabia; não cria lembrança, não traz o que nunca viu e não desfaz o que o outro lado apagou do mundo. Quem estiver ouvindo também lembra, e um tomado conta a quem serve.", "ok": "o alvo lembra, por uma cena, a coisa que já soube e tinha esquecido"}, "mesa": {"nome": "A Mesa Posta", "base": "Costume de Remanso: \"Par chi no torna\"", "c": 2, "el": "morte", "so": "campanha", "exec": "Cerimônia de 10 minutos", "alc": "Uma mesa, na casa onde a pessoa viveu", "dur": "Até três perguntas", "comp": "O prato de boca para cima, o nome escrito embaixo dele, um copo d'água da represa e uma vela", "txt": "Na casa onde a pessoa viveu, você põe a mesa para ela como num domingo e espera em silêncio. Se der certo, <strong>quem não voltou senta</strong> e responde <strong>até três perguntas</strong>, curtas e verdadeiras, sobre <strong>a própria vida</strong>. Não fala de outras pessoas pelo nome, não fala do que a levou e, no fim, pede para ser lembrada. Se ninguém sentar, é porque não há quem sentar. <strong>Prato de boca para baixo chama outra coisa</strong>, em qualquer casa.", "ok": "quem não voltou senta à mesa e responde até três perguntas sobre a própria vida"}};
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.goto(U);
  await p.waitForSelector('#e-lnome'); await p.fill('#e-lnome', 'Mestre'); await p.click('#e-lgm'); await sleep(1500);
  await p.evaluate(async RIT => { await SV.db.set('mestre/textos/ritual_lacre', JSON.stringify({ nome: 'O Lacre', base: 'x', c: 3, el: 'morte', exec: 'x', alc: 'x', dur: 'x', comp: 'x', txt: 'x', ok: 'x' }));
    for (const [k, v] of Object.entries(RIT)) await SV.db.set('mestre/textos/ritual_' + k, JSON.stringify(v)); }, RIT);
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const opc = () => F.evaluate(() => { UIS.edit = true; const f = S.fichas.find(x => x.id === 'frit1'); const el = blocoRituais(f); const d = document.createElement('div'); [].concat(el).flat(9).forEach(n => n && d.append(n));
    return { aprender: [...d.querySelectorAll('#f-addrit option')].map(o => o.value).filter(Boolean), liberar: [...d.querySelectorAll('#f-libfonte option')].map(o => o.value).filter(Boolean), txt: d.textContent }; });
  const r0 = await F.evaluate(() => { ritualDoMestre();
    const f = Object.assign(P({ nome: 'Teste Rito', perfil: 'analista', ocupacao: 'Professor', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({ ocultismo: 'd6' }), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 16, m: 16 } }), { id: 'frit1', nex: 5, rel: [{ id: 'r1', nome: 'Mãe', pts: 3 }] });
    S.fichas.push(f); normaliza(f); f.nex = 5; f.rel = [{ id: 'r1', nome: 'Mãe', pts: 3 }]; S.sel = 'frit1'; salvar();
    return { vig: RITUAIS.vigilia && RITUAIS.vigilia.so, mesa: RITUAIS.mesa && RITUAIS.mesa.so, lacre: RITUAIS.lacre && RITUAIS.lacre.so }; });
  ok('O cofre carrega os rituais da história (campanha) e o Lacre (só mestre)', r0.vig === 'campanha' && r0.mesa === 'campanha' && r0.lacre === 'mestre', JSON.stringify(r0));
  let o = await opc();
  ok('Antes de liberar: os rituais da história não aparecem para aprender', !o.aprender.includes('vigilia') && !o.aprender.includes('mesa') && !o.aprender.includes('lacre'), o.aprender.join(','));
  ok('O mestre vê o botão "Liberar fonte" com os três rituais da história (o Lacre não)', ['vigilia', 'ponto', 'mesa'].every(k => o.liberar.includes(k)) && !o.liberar.includes('lacre'), o.liberar.join(','));
  await F.evaluate(() => liberarFonte(S.fichas.find(x => x.id === 'frit1'), 'vigilia')); await sleep(300);
  o = await opc();
  ok('Depois de liberar a Vigília: ela aparece para aprender; as outras continuam escondidas', o.aprender.includes('vigilia') && !o.aprender.includes('ponto') && !o.liberar.includes('vigilia'), o.aprender.join(','));
  const ap = await F.evaluate(() => { const f = S.fichas.find(x => x.id === 'frit1'); aprenderRitual(f, 'vigilia', 'r1'); return { rit: f.rit, rel: f.rel[0].pts, lib: !!f.ritLib.vigilia, hist: S.hist.slice(0, 2).map(h => h.o) }; });
  ok('Aprender usa a regra de sempre: cobra uma lembrança (−1 ponto na relação) e fica na ficha', ap.rit.includes('vigilia') && ap.rel === 2 && ap.lib, JSON.stringify(ap));
  ok('O histórico registra a compreensão da fonte e o aprendizado', /Compreendeu a fonte de Vigília/.test(ap.hist.join('|')) && /Aprendeu o ritual Vigília/.test(ap.hist.join('|')), ap.hist.join(' | '));
  await F.evaluate(() => liberarFonte(S.fichas.find(x => x.id === 'frit1'), 'mesa')); await sleep(200);
  const mesa = await F.evaluate(() => { const f = S.fichas.find(x => x.id === 'frit1'); return faltaRit(f, 'mesa'); });
  ok('A Mesa Posta (2º círculo) continua pedindo NEX 20 e Ocultismo d8, mesmo liberada', mesa.join(',').includes('NEX 20') && mesa.join(',').includes('d8'), mesa.join(','));
  // jogador: não lê o cofre; só vê o que veio na ficha dele
  const pj = await ctx.newPage(); pj.on('pageerror', e => errs.push('pj: ' + e.message));
  await pj.goto(U); await pj.waitForSelector('#e-lnome'); await pj.fill('#e-lnome', 'Ana'); await pj.click('#e-lpj'); await sleep(1500);
  await pj.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const G = await (await pj.$('#f-fichas')).contentFrame();
  const rp = await G.evaluate(f0 => { const antes = { vig: !!RITUAIS.vigilia, lacre: !!RITUAIS.lacre, ponto: !!RITUAIS.ponto };
    S.fichas.push(f0); juntaRitLib(); return { antes, vig: RITUAIS.vigilia && RITUAIS.vigilia.nome, mesa: !!RITUAIS.mesa, ponto: !!RITUAIS.ponto, lacre: !!RITUAIS.lacre, card: (() => { const el = blocoRituais(f0); const d = document.createElement('div'); [].concat(el).flat(9).forEach(n => n && d.append(n)); return d.textContent; })() }; },
    await F.evaluate(() => JSON.parse(JSON.stringify(S.fichas.find(x => x.id === 'frit1')))));
  ok('Jogador: sem a ficha liberada, não existe nenhum ritual da história nem o Lacre no navegador dele', !rp.antes.vig && !rp.antes.lacre && !rp.antes.ponto, JSON.stringify(rp.antes));
  ok('Jogador: com a ficha, vê a Vigília (aprendida) e a Mesa (liberada); não vê o Soprar o Ponto nem o Lacre', rp.vig === 'Vigília dos Nomes' && rp.mesa && !rp.ponto && !rp.lacre, JSON.stringify({ v: rp.vig, m: rp.mesa, p: rp.ponto, l: rp.lacre }));
  ok('Jogador: o cartão do ritual mostra o texto e a origem', /esse nome não se apaga/.test(rp.card) && /santinho da Iracema/.test(rp.card), rp.card.slice(0, 200));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close(); process.exit(R.some(x => !x[0].startsWith('OK')) ? 1 : 0);
})();
