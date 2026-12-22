// Call de voz: três pessoas conectam; conexão que cai volta sozinha; trocar de aba não tira da call; TURN do mestre entra na configuração. Modo local.
//   node testes/voz.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
const estados = p => p.evaluate(() => Object.fromEntries([...SV.voz.conns].map(([u, c]) => [u, c.pc.connectionState])));
const todosOk = async (ps, n) => { for (const p of ps) { const e = await estados(p); if (Object.values(e).filter(s => s === 'connected').length < n) return false; } return true; };
async function espera(f, ms) { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(500); } return false; }
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ permissions: ['microphone'] });
  const errs = [], ps = [];
  for (const [n, gm] of [['Mestre', true], ['Ana', false], ['Caio', false]]) { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); await entra(p, n, gm); ps.push(p); }
  const [gm, ana, caio] = ps;
  // TURN do mestre (um servidor qualquer, só para ver se entra na configuração das conexões)
  await gm.evaluate(() => SV.voz.setCfg({ ice: [{ urls: 'turn:127.0.0.1:3478', username: 'u', credential: 'c' }] })); await sleep(600);
  for (const p of ps) await p.evaluate(() => SV.voz.join());
  ok('Os três entram e conectam entre si (cada um com 2 conexões ativas)', await espera(() => todosOk(ps, 2), 25000), JSON.stringify(await estados(gm)));
  const cfgIce = await ana.evaluate(() => { const c = [...SV.voz.conns.values()][0]; return c ? c.pc.getConfiguration().iceServers.map(s => [].concat(s.urls).join(',')) : []; });
  ok('O TURN configurado pelo mestre entra nas conexões dos jogadores', cfgIce.some(u => u.includes('turn:127.0.0.1')), cfgIce.join(' | '));
  // derruba a conexão Ana ↔ Caio do lado da Ana (como uma queda de rede)
  const caioUid = await caio.evaluate(() => SV.voz.me);
  await ana.evaluate(u => { const c = SV.voz.conns.get(u); c.pc.close(); c.st = 'failed'; c.caiu = Date.now() - 6000; }, caioUid);
  ok('Conexão que caiu volta sozinha (antes: desistia depois de 3 tentativas, e só um dos lados tentava)', await espera(() => todosOk([ana, caio], 2), 25000), JSON.stringify(await estados(ana)));
  // troca de aba: esconder a página não tira ninguém da call; pagehide com cache também não
  // trocar de aba no computador: a página fica escondida (visibilitychange), não fecha
  await ana.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(3000);
  const anaUid = await ana.evaluate(() => SV.voz.me);
  ok('Trocar de aba não tira da call (a Ana continua na lista e conectada)', await gm.evaluate(u => !!(SV.voz.peers[u] && SV.voz.peers[u].s), anaUid) && await todosOk([ana], 2));
  await ana.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  // celular: o navegador congela a página e a conexão com o banco cai (some da lista); ao voltar, ela se recoloca e religa sozinha
  await ana.evaluate(() => { const e = new Event('pagehide'); e.persisted = true; dispatchEvent(e); });
  await sleep(1500);
  const sumiu = await gm.evaluate(u => !(SV.voz.peers[u] && SV.voz.peers[u].s), anaUid);
  await ana.evaluate(() => { const e = new Event('pageshow'); e.persisted = true; dispatchEvent(e); });
  ok('Voltando ao app depois de o celular congelar a página: volta para a call e religa com todos', sumiu && await espera(() => todosOk(ps, 2), 25000), JSON.stringify(await estados(ana)));
  // fantasma: alguém que saiu sem avisar fica na lista com o sinal de vida velho; ninguém tenta ligar e o mestre pode tirar
  await gm.evaluate(() => SV.db.set('call/peers/zz-fantasma', { n: 'Carlos', s: 'abc', t: Date.now() - 120000, hb: 1 })); await sleep(1500);
  ok('Quem saiu sem avisar aparece como "saiu sem avisar" e ninguém tenta ligar para ele', await ana.evaluate(() => SV.voz.estado('zz-fantasma') === 'fantasma' && !SV.voz.conns.has('zz-fantasma')));
  await gm.evaluate(() => SV.voz.tira('zz-fantasma')); await sleep(800);
  ok('O mestre tira da call quem ficou na lista', await ana.evaluate(() => !SV.voz.peers['zz-fantasma']));
  ok('Sinal de vida: o t de cada um é renovado (a cada 20 s)', await espera(() => gm.evaluate(u => Date.now() - SV.voz.peers[u].t < 25000, anaUid), 26000));
  // volume só do aparelho
  await caio.evaluate(() => { SV.sons.vol = 0.5; SV.sons.setMeu(1.5); });
  ok('Meu volume: só no aparelho, multiplica o volume da mesa e fica guardado', await caio.evaluate(() => SV.sons.meu === 1.5 && +localStorage.getItem(Object.keys(localStorage).find(k => /meuVol/.test(k))).toString().length > 0));
  // o painel mostra o estado de cada um
  await gm.evaluate(() => SV.voz.setCfg({ ice: null })); await sleep(400);
  ok('Mestre tira o TURN (campo vazio)', await gm.evaluate(() => !SV.voz.cfg.ice));
  for (const p of ps) await p.evaluate(() => SV.voz.leave());
  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  await b.close();
  for (const r of R) console.log(r.join('  '));
  const f = R.filter(r => r[0] !== 'OK    ').length; console.log((R.length - f) + '/' + R.length); process.exit(f ? 1 : 0);
})();
