// Subir e descer escada arrastando a peça (Salão Paroquial: térreo ↔ camarins). Precisa do three pela internet: rode no Chrome (mapa.html?local) se o CDN estiver bloqueado.
//   node testes/escadas.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/mapa.html?local';
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.waitForFunction(() => window.__mapaTeste, null, { timeout: 60000 });
  await p.evaluate(() => __mapaTeste.entrar('c-salao')); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const T = __mapaTeste, s = T.figura('Teste', 11.9, -10.6, 'c-salao'); s.g.position.y = 0.13; s.alvo = { x: 11.9, z: -10.6, y: 0 };
    const cam = [6, 7, -2], passo = (x, y, z) => { const d = [x - cam[0], y - cam[1], z - cam[2]]; return T.arrastaRaio(s, cam, d); };
    const yE = z => -2.8 + 2.8 * (-5.2 - z) / (-5.2 + 10);
    const desce = []; for (let z = -10.6; z <= -4.0; z += 0.25) { const yt = z < -10 ? 0 : z > -5.2 ? -2.8 : yE(z); desce.push(passo(11.9, yt, z)); }
    const fim = desce[desce.length - 1];
    let maxSalto = 0; for (let i = 1; i < desce.length; i++) maxSalto = Math.max(maxSalto, Math.hypot(desce[i].x - desce[i - 1].x, desce[i].z - desce[i - 1].z));
    const monot = desce.every((q, i) => i === 0 || q.y <= desce[i - 1].y + 0.02);
    // no meio da escada, o mouse vai para o lado: a peça não cai nem pula de andar
    s.g.position.set(11.9, yE(-7.6) + 0.13, -7.6); s.yAndar = yE(-7.6);
    const lado = passo(14.5, yE(-7.6), -7.6);
    // sobe de volta até o térreo
    s.g.position.set(11.9, -2.8 + 0.13, -4.4); s.yAndar = -2.8;
    const sobe = []; for (let z = -4.4; z >= -10.8; z -= 0.25) { const yt = z > -5.2 ? -2.8 : z < -10 ? 0 : yE(z); sobe.push(passo(11.9, yt, z)); }
    // andar velho: a peça foi movida por outra pessoa para baixo; a tela que arrastou por último lembrava do térreo
    s.g.position.set(5, -2.8 + 0.13, -6); s.alvo = { x: 5, z: -6, y: -2.8 }; s.yAndar = 0;
    s.yAndar = s.alvo.y; // o que o pointerdown faz agora
    const velho = passo(5.5, -2.8, -6.3);
    return { fim, maxSalto, monot, lado, topo: sobe[sobe.length - 1], velho, local: fim.local };
  });
  ok('Descendo a escada até os camarins: termina embaixo (y −2,8)', Math.abs(r.fim.y + 2.8) < 0.05, JSON.stringify(r.fim));
  ok('Descendo: nenhum salto grande entre um passo e outro', r.maxSalto < 0.6, 'maior salto ' + r.maxSalto.toFixed(2));
  ok('Descendo: a altura só diminui (não pula para cima e para baixo)', r.monot);
  ok('No meio da escada, mouse para o lado: a peça fica na escada (não cai, não pula de andar)', r.lado.x <= 12.6 && r.lado.y < -0.3 && r.lado.y > -2.5, JSON.stringify(r.lado));
  ok('Subindo de volta: termina no térreo (y 0)', Math.abs(r.topo.y) < 0.05 && r.topo.z < -10, JSON.stringify(r.topo));
  ok('Peça movida por outra tela: arrasta no andar em que ela está (não volta para o andar velho)', Math.abs(r.velho.y + 2.8) < 0.05 && Math.abs(r.velho.x - 5.5) < 0.2, JSON.stringify(r.velho));
  ok('A tela passa a mostrar o andar de baixo quando a peça desce', r.local === -2.8, String(r.local));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close(); process.exit(R.some(x => !x[0].startsWith('OK')) ? 1 : 0);
})();
