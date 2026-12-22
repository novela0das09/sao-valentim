// Testes do elenco (NPCs com local lógico único) no modo local. Rode com o site servido em :8765:
//   node testes/elenco.e2e.js <caminho do segredos-elenco.json>
// O modo local não tem regras do banco: aqui se prova a lógica (projeção, rotina, exceção, etapas, persistência,
// integridade). As permissões são testadas à parte, no simulador de regras do console do Firebase.
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const DADOS = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK    ' : 'FALHOU', n, d]); };
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear());
  await entra(gm, 'Mestre', true);
  const pj = await ctx.newPage(); pj.on('pageerror', e => errs.push('jogador: ' + e.message));
  await entra(pj, 'Ana', false);
  const uidAna = await pj.evaluate(() => SV.me.uid);
  // o banco como está hoje: fichas de NPC, peças públicas, cópias (uma num prédio de 1979), um PJ, o motorista
  await gm.evaluate(async ({ dados, uidAna }) => {
    const up = {};
    for (const n of dados.elenco) if (n.fid && !n.fid.startsWith('p_')) {
      up['fichas/' + n.fid] = { json: JSON.stringify({ nome: n.nome, papel: 'npc', cor: '#a08', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 } }), papel: 'npc', dono: '', visivel: false };
      up['pecas/f_' + n.fid] = { nome: n.nome.split(' ')[0], cor: '#a08', tipo: 'npc', ficha: n.fid, x: 1, z: 1, t: 1 };
    }
    up['fichas/fpjana'] = { json: JSON.stringify({ nome: 'Ana Teste', papel: 'pj', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 } }), papel: 'pj', dono: uidAna, visivel: true, nivel: 1, nex: 0 };
    up['pecas/f_fpjana'] = { nome: 'Ana', tipo: 'pj', dono: uidAna, ficha: 'fpjana', x: 0, z: 0, t: 1 };
    up['pecas/c_fe9xsbrn_pousada'] = { nome: 'Lúcia', tipo: 'npc', ficha: 'fe9xsbrn', cena: 'c-pousada', x: 0, z: 3, t: 1 };
    up['pecas/c_fz6721r1_armazem'] = { nome: 'Neusa', tipo: 'npc', ficha: 'fz6721r1', cena: 'c-armazem', x: 0, z: 7, t: 1 };
    up['mestre/rotinaCen/c_fz6721r1_armazem'] = { fid: 'fz6721r1', cena: 'c-armazem', dia: { x: -1, z: 7, y: 0 } };
    up['mestre/rotinaCen/c_fe9xsbrn_pousada'] = { fid: 'fe9xsbrn', cena: 'c-pousada', dia: { x: 0, z: 3, y: 0 } };
    up['pecas/p_motorista'] = { nome: 'Seu Lauro (motorista)', tipo: 'npc', cena: 'estrada', x: 5, z: 1, t: 1 };
    // pontos que o mapa do mestre calcularia (o mapa 3D não carrega no teste local)
    const P = { pousada: [-34, -86], praca: [-12, -70], bar: [27, -79], comercio: [8, -79], padaria: [29, -71], cemiterio: [-123, -132], canteiro: [151, -63], colonia: [31, -159], capela: [-35, -132], escola: [-4, -104], brigada: [-49, -104], saude: [29, -96], prefeitura: [-10, -80], rodoviaria: [-122, -60], salao: [-40, -128], barragem: [100, 0], _bettin: [-21, -86], _poste: [-28, -77], _zelador: [-131, -126], _margem: [40, -20], _aloj: [141, -57], _paroquial: [-26, -132], _tonico: [-26, -60], _marlene: [67, -50], _duda: [-39, -96], _brandalise: [-16, -95], _prefeito: [4, -76], _estrada_velha: [-15, -30], motorista: [5.25, 1.15], onibus: [2.09, 2.31], _banco1: [-2.21, 1.29], _banco2: [-2.21, 2.31], _banco3: [-0.49, 1.29], _banco4: [-0.49, 2.31], _banco5: [1.23, 1.29] };
    for (const [k, [x, z]] of Object.entries(P)) up['mestre/elenco/pontos/' + k] = { nome: k, x, z };
    await SV.db.update('/', up);
  }, { dados: DADOS, uidAna });
  await sleep(1500);
  const nFichas0 = await gm.evaluate(async () => Object.keys(await SV.db.get('fichas')).length);
  await gm.evaluate(async d => { await SV.elenco.importar(d, { arquivarRemanso: true, sessao: 1, ligar: true }); }, DADOS);
  await sleep(1500);
  const E = () => gm.evaluate(() => ({ P: SV._.D.pecas, G: SV._.D.pecasGM }));
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  ok('Importação: rotina de 4 períodos gravada (Lúcia)', !!(await db('mestre/elenco/rotina/fe9xsbrn/manha')) && !!(await db('mestre/elenco/rotina/fe9xsbrn/madrugada')));
  ok('Importação: 8 etapas da Sessão 1 (roteiro do mestre)', Object.keys((await db('mestre/elenco/etapas/s1')) || {}).length === 8);
  ok('Importação: cópia no Armazém de 1979 foi para o arquivo (fora da rotina dos cenários)', !!(await db('mestre/elenco/arquivo/c_fz6721r1_armazem')) && !(await db('mestre/rotinaCen/c_fz6721r1_armazem')));
  ok('Importação: rotina antiga (cópia da pousada) continua lá', !!(await db('mestre/rotinaCen/c_fe9xsbrn_pousada')));
  ok('Importação: sessão 1 com a rotina automática desligada', (await db('mestre/elenco/estado/auto')) === false);

  // ---------- Etapa 1: fim da tarde, o ônibus
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'inicio')); await sleep(1200);
  let { P, G } = await E();
  const pubNPC = Object.keys(P).filter(k => k !== 'f_fpjana');
  ok('Etapa "ônibus": só Lauro e Júlia ficam visíveis para os jogadores', JSON.stringify(pubNPC.sort()) === JSON.stringify(['f_fbjrmeo1', 'p_motorista']), pubNPC.join(','));
  ok('Etapa "ônibus": Lauro ao volante e Júlia num banco, na cena do ônibus', P.p_motorista && P.p_motorista.cena === 'estrada' && P.p_motorista.x === 5.25 && P.f_fbjrmeo1 && P.f_fbjrmeo1.cena === 'estrada' && P.f_fbjrmeo1.x === 2.09);
  ok('Etapa "ônibus": a peça da jogadora vai junto para um banco do ônibus', P.f_fpjana && P.f_fpjana.cena === 'estrada' && [-2.21, -0.49, 1.23].includes(P.f_fpjana.x), JSON.stringify(P.f_fpjana));
  let c3 = await db('mesa/cena3d');
  ok('Um relógio só: a etapa troca o cenário para a estrada e o horário para a tarde, na mesma gravação', c3 && c3.estr === true && c3.noite === false && c3.periodo === 'tarde', JSON.stringify(c3));
  let erros = await gm.evaluate(() => SV.elenco.verificar());
  ok('Verificador depois da etapa "ônibus": nenhum problema', erros.length === 0, erros.join(' | '));

  // ---------- Etapa 2: chegada à pousada
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'chegada')); await sleep(1200);
  ({ P, G } = await E());
  ok('Teste 1 (representações): Lúcia aparece no mapa da pousada (cópia pública na cozinha/recepção)', P.c_fe9xsbrn_pousada && P.c_fe9xsbrn_pousada.cena === 'c-pousada', JSON.stringify(P.c_fe9xsbrn_pousada || null).slice(0, 120));
  ok('Teste 1 (representações): e no mapa geral da vila, como marcador do mestre na porta da pousada', G.f_fe9xsbrn && G.f_fe9xsbrn.dentro === 'c-pousada' && Math.hypot(G.f_fe9xsbrn.x + 34, G.f_fe9xsbrn.z + 86) < 4 && !P.f_fe9xsbrn);
  ok('Teste 3 (identidade): as duas representações apontam para a mesma ficha', P.c_fe9xsbrn_pousada.ficha === 'fe9xsbrn' && G.f_fe9xsbrn.ficha === 'fe9xsbrn');
  const inf = await gm.evaluate(() => SV.elenco.info('fe9xsbrn'));
  ok('Teste 3 (identidade): o cartão lista as duas representações de um só NPC', inf.reps.length === 2 && inf.nome === 'Lúcia Bortolini', JSON.stringify(inf.reps));
  ok('Etapa "chegada": a jogadora e o ônibus vão para a frente da pousada; cena volta ao vale; noite', P.f_fpjana && !P.f_fpjana.cena && Math.hypot(P.f_fpjana.x + 34, P.f_fpjana.z + 86) < 6 && (await db('mesa/cena3d/estr')) === false && (await db('mesa/cena3d/noite')) === true);
  ok('Etapa "chegada": Alcides no portão (fora, visível); o Seu Lauro já saiu do vale', P.f_fk9s47tb && !P.f_fk9s47tb.cena && !P.p_motorista && G.p_motorista && G.p_motorista.ausente);
  ok('Etapa "chegada": Benedito na Represa Velha, oculto', !P.f_flyrjr28 && G.f_flyrjr28 && !G.f_flyrjr28.dentro);

  // ---------- Teste 2 e 4: o mestre move
  await gm.evaluate(() => SV.elenco.mover('fe9xsbrn', { lugar: 'praca', cena: null, sala: null })); await sleep(900);
  ({ P, G } = await E());
  ok('Teste 2 (sincronização): Lúcia na praça: a peça do vale vira o corpo público no ponto da praça', P.f_fe9xsbrn && Math.hypot(P.f_fe9xsbrn.x + 12, P.f_fe9xsbrn.z + 70) < 4 && !G.f_fe9xsbrn);
  ok('Teste 4 (movimentação): a cópia da pousada deixa de indicar presença (só o mestre a vê)', !P.c_fe9xsbrn_pousada && !!G.c_fe9xsbrn_pousada);
  // ---------- cópia mostrada por conta própria: Lúcia na praça e, mesmo assim, a cópia da pousada aparece
  await gm.evaluate(() => SV.elenco.mostrarPeca('c_fe9xsbrn_pousada', true)); await sleep(900);
  ({ P, G } = await E());
  ok('Mostrar esta cópia: a cópia da pousada aparece com a Lúcia na praça (as duas públicas)', !!P.c_fe9xsbrn_pousada && !G.c_fe9xsbrn_pousada && !!P.f_fe9xsbrn);
  await gm.evaluate(() => SV.elenco.mover('fe9xsbrn', { lugar: 'bar', cena: null, sala: null })); await sleep(900);
  ({ P, G } = await E());
  ok('A cópia mostrada continua visível quando ela muda de lugar', !!P.c_fe9xsbrn_pousada);
  await gm.evaluate(() => SV.elenco.mostrarPeca('c_fe9xsbrn_pousada', false)); await sleep(900);
  ({ P, G } = await E());
  ok('Ocultar esta cópia: volta a ser só do mestre', !P.c_fe9xsbrn_pousada && !!G.c_fe9xsbrn_pousada);
  await gm.evaluate(() => SV.elenco.mover('fe9xsbrn', { lugar: 'praca', cena: null, sala: null })); await sleep(900);
  ({ P, G } = await E());
  await gm.evaluate(() => SV.elenco.mover('fbgfoe9t', { lugar: '_tonico', cena: 'c-tonico', sala: 'sala', oculto: false })); await sleep(900);
  ({ P, G } = await E());
  ok('Teste 4 (casa com mapa): Tonico em casa: nasce a cópia na Casa do Tonico e o vale fica com o marcador', !!P.c_fbgfoe9t_tonico && G.f_fbgfoe9t && G.f_fbgfoe9t.dentro === 'c-tonico');
  // ---------- Mostrar a marca do mestre: o NPC dentro de casa aparece no ponto da marca (antes continuava invisível)
  await gm.evaluate(() => SV.M.setVisivel('f_fbgfoe9t', true)); await sleep(900);
  ({ P, G } = await E());
  ok('Mostrar (marca ⌂): Tonico dentro de casa aparece aqui fora, no ponto da marca, e a cópia da casa some', P.f_fbgfoe9t && !P.f_fbgfoe9t.dentro && !G.f_fbgfoe9t && !P.c_fbgfoe9t_tonico, JSON.stringify(P.f_fbgfoe9t || G.f_fbgfoe9t || {}).slice(0, 120));
  await gm.evaluate(() => SV.elenco.mover('fbgfoe9t', { lugar: '_fora', cena: null, sala: null, presenca: 'ausente' })); await sleep(900);
  ({ P, G } = await E());
  const xa = G.f_fbgfoe9t && G.f_fbgfoe9t.x, za = G.f_fbgfoe9t && G.f_fbgfoe9t.z;
  await gm.evaluate(([x, z]) => SV.elenco.mostrarAqui('f_fbgfoe9t', x, z), [xa, za]); await sleep(900);
  ({ P, G } = await E());
  ok('Mostrar aqui (marca ✈): quem estava fora da cidade aparece onde a marca está', P.f_fbgfoe9t && !G.f_fbgfoe9t && Math.hypot(P.f_fbgfoe9t.x - xa, P.f_fbgfoe9t.z - za) < 0.05);
  await gm.evaluate(() => SV.elenco.mover('fbgfoe9t', { lugar: 'bar', cena: null, sala: null })); await sleep(900);
  ({ P, G } = await E());
  ok('Teste 4 (casa → estabelecimento): Tonico vai ao bar: a cópia da casa some dos jogadores e ele aparece no bar', !P.c_fbgfoe9t_tonico && !!G.c_fbgfoe9t_tonico && P.f_fbgfoe9t && Math.hypot(P.f_fbgfoe9t.x - 27, P.f_fbgfoe9t.z + 79) < 4);
  const hist = await db('mestre/elenco/hist/fbgfoe9t');
  ok('Histórico de movimentação registrado (Tonico: 3 entradas: etapa, casa, bar)', hist && Object.keys(hist).length >= 3, Object.values(hist || {}).map(h => h.para).join(' → '));

  // ---------- Teste 5 e 6: rotina e exceção
  await gm.evaluate(() => SV.db.update('mestre/elenco/estado', { auto: true, sessao: 2 })); await sleep(500); // nova sessão: as exceções da S1 vencem
  await gm.evaluate(() => SV.elenco.mover('fe9xsbrn', { lugar: 'praca', cena: null, sala: null }, 'sessao')); // exceção até o fim da sessão
  await gm.evaluate(() => SV.elenco.mover('f8qaiq6j', { lugar: 'praca', cena: null, sala: null }, 'periodo')); // exceção até o fim do período
  await sleep(700);
  await gm.evaluate(() => SV.elenco.setPeriodo('noite')); await sleep(400);
  await gm.evaluate(() => SV.elenco.setPeriodo('manha')); await sleep(1200);
  let L = await db('mestre/elenco/local');
  ok('Teste 5 (rotina): de manhã a Neusa vai para a mercearia e a Gema para a sala da Casa da Nonna', L.fz6721r1.lugar === 'comercio' && L.f99hj1ys.cena === 'c-nonna' && L.f99hj1ys.sala === 'sala');
  ok('Teste 5 (rotina): o Benedito de manhã fica no cemitério (dentro)', L.flyrjr28.cena === 'c-cemiterio');
  ok('Teste 6 (exceção de sessão): a Lúcia continua na praça depois de duas trocas de período', L.fe9xsbrn.lugar === 'praca');
  ok('Teste 6 (exceção de período): a Zélia volta à rotina quando o período troca (manhã: missa na Matriz)', L.f8qaiq6j.lugar === 'capela', L.f8qaiq6j.lugar);
  await gm.evaluate(() => SV.elenco.mover('f8qaiq6j', { lugar: 'praca', cena: null, sala: null }, 'periodo')); await sleep(500);
  await gm.evaluate(() => SV.elenco.setPeriodo('manha')); await sleep(800); // tocar no mesmo período não vence a exceção
  L = await db('mestre/elenco/local');
  ok('Teste 6: reaplicar o mesmo período não sobrescreve a exceção manual', L.f8qaiq6j.lugar === 'praca');
  await gm.evaluate(() => SV.elenco.voltarRotina('fe9xsbrn')); await sleep(800);
  L = await db('mestre/elenco/local');
  ok('"Voltar à rotina" limpa a exceção (Lúcia de manhã na cozinha da pousada)', L.fe9xsbrn.cena === 'c-pousada' && L.fe9xsbrn.sala === 'cozinha' && !L.fe9xsbrn.excecao);

  // ---------- Teste 7: visibilidade
  await gm.evaluate(() => SV.elenco.setOculto('fe9xsbrn', false)); await sleep(600);
  ({ P, G } = await E());
  ok('Mostrar: Lúcia visível dentro da pousada (cópia pública), vale só com o mestre', !!P.c_fe9xsbrn_pousada && !P.f_fe9xsbrn);
  await gm.evaluate(() => SV.elenco.setOculto('fe9xsbrn', true)); await sleep(800);
  ({ P, G } = await E());
  ok('Teste 7 (visibilidade): NPC oculto não tem nenhuma peça em pecas/', !Object.keys(P).some(k => k.includes('fe9xsbrn')));
  const pjVe = await pj.evaluate(() => Object.keys(SV._.D.pecas));
  ok('Teste 7: o cliente do jogador não recebe a Lúcia oculta', !pjVe.some(k => k.includes('fe9xsbrn')), pjVe.join(','));
  const campos = Object.values(P).flatMap(p => Object.keys(p));
  ok('Teste 7: nenhuma peça pública leva campo do mestre (dentro, ausente, presença, fonte, nota)', !campos.some(k => ['dentro', 'ausente', 'semPonto', 'presenca', 'fonte', 'nota', 'excecao'].includes(k)));
  await gm.evaluate(() => SV.elenco.setPresenca('fd8lkrnj', 'ausente')); await sleep(600);
  ({ P, G } = await E());
  ok('Ausente: Cleonice sai do mapa dos jogadores (marcador do mestre com "ausente")', !P.f_fd8lkrnj && G.f_fd8lkrnj && G.f_fd8lkrnj.ausente === true);
  // pelo botão de sempre (Esconder/Mostrar do mapa): passa pelo elenco
  await gm.evaluate(() => SV.M.setVisivel('f_fz6721r1', true)); await sleep(700);
  ({ P, G } = await E());
  ok('O "Mostrar" antigo do mapa passa pelo elenco (Neusa visível onde está: dentro da mercearia, a cópia; na rua, a peça)', !!(P.f_fz6721r1 || (P.c_fz6721r1_mercearia && P.c_fz6721r1_mercearia.cena === 'c-mercearia')) && (await db('mestre/elenco/local/fz6721r1/oculto')) === false);

  // ---------- Teste 8: persistência
  const antes = JSON.stringify(await db('mestre/elenco/local'));
  await gm.reload(); await gm.waitForSelector('#e-lgm'); await gm.click('#e-lgm'); await sleep(2500);
  const depois = JSON.stringify(await db('mestre/elenco/local'));
  ok('Teste 8 (persistência): depois de recarregar, os locais são os mesmos', antes === depois);
  erros = await gm.evaluate(() => SV.elenco.verificar());
  ok('Teste 8: depois de recarregar, o verificador continua sem problemas', erros.length === 0, erros.join(' | '));

  // ---------- Teste 9: integridade
  ({ P, G } = await E());
  const dup = Object.keys(P).filter(k => G[k]);
  ok('Teste 9 (integridade): nenhuma peça em pecas/ e pecas_gm/ ao mesmo tempo', dup.length === 0, dup.join(','));
  const nFichas1 = await gm.evaluate(async () => Object.keys(await SV.db.get('fichas')).length);
  ok('Teste 9: nenhuma ficha criada ou apagada pelo elenco', nFichas0 === nFichas1, nFichas0 + ' → ' + nFichas1);
  const porNPC = {}; for (const k of [...Object.keys(P), ...Object.keys(G)]) { const id = await gm.evaluate(k => SV.elenco.entidadeDaPeca(k), k); porNPC[id] = (porNPC[id] || 0) + 1; }
  ok('Teste 9: no máximo uma peça de vale por NPC (nada de NPC duplicado)', Object.keys(P).concat(Object.keys(G)).filter(k => k.startsWith('f_')).length === new Set(Object.keys(P).concat(Object.keys(G)).filter(k => k.startsWith('f_'))).size);

  // ---------- plano B
  await gm.evaluate(() => SV.elenco.esconderTodos()); await sleep(1000);
  ({ P, G } = await E());
  ok('Plano B: "Esconder todos os NPCs" deixa em pecas/ só os jogadores', Object.keys(P).every(k => k === 'f_fpjana'), Object.keys(P).join(','));
  await gm.evaluate(() => SV.db.update('mestre/elenco/estado', { ativo: false })); await sleep(700);
  ok('Plano B: desligado, o elenco não gere mais ninguém (volta a rotina antiga)', await gm.evaluate(() => !SV.elenco.gere('fe9xsbrn')));
  await gm.evaluate(() => SV.db.update('mestre/elenco/estado', { ativo: true })); await sleep(500);

  // ---------- etapas novas do roteiro do mestre
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'prologo')); await sleep(1000);
  ok('Etapa "prólogo": a tela dos jogadores vai para o sonho; ninguém do elenco à vista', (await db('mesa/cena3d/sonho')) === true && (await db('mesa/cena3d/estr')) === false && !(await E()).P.f_fbjrmeo1);
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'rodoviaria')); await sleep(1000);
  { const { P } = await E(); ok('Etapa "rodoviária": o Diego, o Seu Lauro e a Júlia à vista na rodoviária; a jogadora lá também', P.f_f0l0h6ab && Math.hypot(P.f_f0l0h6ab.x + 122, P.f_f0l0h6ab.z + 60) < 6 && P.p_motorista && P.f_fbjrmeo1 && Math.hypot(P.f_fpjana.x + 122, P.f_fpjana.z + 60) < 6 && (await db('mesa/cena3d/sonho')) === false); }
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'figurinos')); await sleep(1000);
  { const { P } = await E(); ok('Etapa opcional "figurinos": tela no Salão Paroquial; Gema e Pietra à vista no depósito; a jogadora lá, no andar de baixo', (await db('mesa/cena3d/cen')) === 'c-salao' && P.c_f99hj1ys_salao && P.c_f99hj1ys_salao.cena === 'c-salao' && P.c_fh3gj0m9_salao && P.f_fpjana.cena === 'c-salao' && P.f_fpjana.y === -2.8, JSON.stringify(P.f_fpjana)); }
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'depois')); await sleep(1000);
  { const { P } = await E(); ok('Etapa "depois": tela volta ao vale e a jogadora à pousada; Gema e Pietra fora da vista', (await db('mesa/cena3d/cen')) === '' && !P.f_fpjana.cena && Math.hypot(P.f_fpjana.x + 34, P.f_fpjana.z + 86) < 6 && !P.c_f99hj1ys_salao); }
  await gm.evaluate(() => SV.elenco.aplicarEtapa(1, 'manha')); await sleep(1000);
  { const { P } = await E(); ok('Etapa "manhã do dia 29": período manhã; o Alcides no portão à vista; o Seu Lauro fora', (await db('mesa/cena3d/periodo')) === 'manha' && P.f_fk9s47tb && !P.f_fk9s47tb.cena && !P.p_motorista); }
  ok('Verificador sem problemas depois das etapas novas', (await gm.evaluate(() => SV.elenco.verificar())).length === 0);

  // ---------- Central → Elenco desenha
  await gm.evaluate(() => { SV._.irAba('central'); SV.central && SV.central.ver('elenco'); }); await sleep(1200);
  const linhas = await gm.$$eval('.el-np', e => e.length);
  ok('Central → Elenco: uma linha por NPC (27)', linhas === 27, String(linhas));
  await gm.screenshot({ path: '/home/claude/s1work/tela_elenco.png', fullPage: false });
  await gm.click('.el-np [data-c="el-mais"]'); await sleep(600);
  ok('Central → Elenco: "Mais" abre rotina (4 períodos) e histórico', (await gm.$$eval('.el-rot th', e => e.length)) === 4 && (await gm.$('.el-hist')) !== null);
  await gm.screenshot({ path: '/home/claude/s1work/tela_elenco2.png', fullPage: false });

  // ---------- Teste 10: regressão (testes internos das fichas)
  await gm.evaluate(() => SV.irAba('fichas')); await sleep(2000);
  const F = await (await gm.$('#f-fichas')).contentFrame();
  const rt = await F.evaluate(() => { const T = rodarTestes(); return { total: T.length, falhas: T.filter(t => !t.ok).map(t => t.nome) }; });
  ok('Teste 10 (regressão): testes internos das fichas', rt && rt.total > 60 && rt.falhas.length === 0, rt.total + ' testes, falhas: ' + rt.falhas.join(' | '));
  ok('Sem erros de página (mestre e jogador)', errs.length === 0, errs.slice(0, 3).join(' | '));
  for (const r of R) console.log(r.join('  '));
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();
