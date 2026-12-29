// Capacidade do inventário (carga.js): a conta pura, sem navegador.
//   node testes/carga.test.js
require('../carga.js');
const C = globalThis.SVCarga;
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
const F = (fis, itens, cargaGM) => ({ atr: { fisico: fis, mente: 'd6', emocao: 'd6' }, itens, cargaGM, papel: 'pj' });
const it = (nome, qtd = 1, extra) => Object.assign({ nome, qtd }, extra || {});

// 1. Físico 4, 6, 8 e 10
ok('1. Físico d4/d6/d8/d10 = 4/6/8/10 espaços', ['d4', 'd6', 'd8', 'd10'].map(d => C.calc(F(d, [])).cap).join() === '4,6,8,10');
// 2. sem mochila
{ const c = C.calc(F('d6', [it('Lanterna', 2), it('Pé de cabra'), it('Rádio de pilha')]));
  ok('2. Sem mochila: 4/6, capacidade normal, 2 livres', c.usados === 4 && c.cap === 6 && c.estado === 'normal' && c.livres === 2 && C.rotulo(c) === '4/6 espaços — Capacidade normal', C.rotulo(c)); }
// 3. com mochila impermeável
{ const c = C.calc(F('d6', [it('Mochila impermeável'), it('Lanterna', 2), it('Câmera fotográfica')]));
  ok('3. Com mochila: Físico 6 + 3 = 9; a mochila não ocupa', c.cap === 9 && c.usados === 3 && c.mochila === 3 && c.max === 11, JSON.stringify(c));
  const d = C.calc(F('d6', [it('Mochila impermeável', 3)]));
  ok('3b. Três mochilas: o bônus não acumula e as outras ocupam 1 cada', d.cap === 9 && d.usados === 2, JSON.stringify(d));
  const e = C.calc(F('d6', [it('Lanterna'), it('Mochila impermeável', 1, { guardado: 'no carro' })]));
  ok('3c. Mochila guardada não dá bônus', e.cap === 6 && e.mochila === 0); }
// 4 e 5. sobrecarga de 1 e de 2
{ const a = C.calc(F('d6', [it('Lanterna', 7)])), b = C.calc(F('d6', [it('Lanterna', 8)]));
  ok('4. Sobrecarga de um espaço: 7/6, −1 passo', a.estado === 'sobre' && a.penal === 1 && a.acima === 1 && C.rotulo(a) === '7/6 espaços — Sobrecarregado: −1 passo em Físico', C.rotulo(a));
  ok('5. Sobrecarga de dois espaços: 8/6 ainda é sobrecarga', b.estado === 'sobre' && b.acima === 2);
  const m = C.calc(F('d6', [it('Mochila impermeável'), it('Lanterna', 10)]));
  ok('5b. Exemplo do pedido: Físico 6 + mochila, 10/9 sobrecarregado; 11 é o máximo', m.estado === 'sobre' && m.max === 11 && C.rotulo(m) === '10/9 espaços — Sobrecarregado: −1 passo em Físico'); }
// 6. tentativa de ultrapassar
{ const f = F('d6', [it('Lanterna', 8)]), s = C.simula(f, C.comMais(f.itens, 'Lanterna', 1));
  ok('6. Passar de 8/6 para 9/6 é recusado, com explicação', !s.ok && s.c.estado === 'excedida' && /limite é 8/.test(s.aviso), s.aviso);
  const s2 = C.simula(f, C.comMais(f.itens, 'Isqueiro', 3));
  ok('6b. Item de 0 espaço entra mesmo no limite', s2.ok);
  const g = F('d6', [it('Lanterna', 6)]), s3 = C.simula(g, C.comMais(g.itens, 'Lanterna', 1));
  ok('6c. Antes de sobrecarregar, avisa com o efeito no dado', s3.ok && /sobrecarregado/.test(s3.aviso) && /um dado abaixo/.test(s3.aviso), s3.aviso);
  const x = F('d6', [it('Lanterna', 12)]), s4 = C.simula(x, [it('Lanterna', 11)]);
  ok('6d. Quem já passou do limite sempre pode tirar coisa', s4.ok && C.calc(x).estado === 'excedida'); }
// 7. retirada da mochila enquanto sobrecarregado
{ const f = F('d6', [it('Mochila impermeável'), it('Lanterna', 10)]);
  const s = C.simula(f, [it('Lanterna', 10)]);
  ok('7. Tirar a mochila com 10/9 deixaria 10/6: recusado', !s.ok && s.c.cap === 6, JSON.stringify(s.c));
  const g = F('d6', [it('Mochila impermeável'), it('Lanterna', 8)]), s2 = C.simula(g, [it('Lanterna', 8)]);
  ok('7b. Tirar a mochila com 8/9 vira 8/6 (sobrecarga): pode, com aviso', s2.ok && s2.c.estado === 'sobre' && !!s2.aviso, s2.aviso);
  const h = F('d6', [it('Mochila impermeável'), it('Lanterna', 8)]), s3 = C.simula(h, [it('Mochila impermeável', 1, { guardado: 'no quarto' }), it('Lanterna', 8)]);
  ok('7c. Guardar a mochila conta igual a tirar', s3.ok && s3.c.cap === 6); }
// 8. transferência (pelo resumo público de quem recebe)
{ const quem = F('d6', [it('Lanterna', 7)]), r = C.resumo(quem), dador = F('d8', []);
  ok('8. Resumo público tem usados, capacidade e limite', r.u === 7 && r.c === 6 && r.m === 8);
  ok('8b. Dar 1 lanterna a quem está em 7/6: cabe (8), avisa sobrecarga', (() => { const x = C.cabeNoOutro(r, dador, 'Lanterna', 1); return x.ok && x.sobre && x.u === 8; })());
  ok('8c. Dar 2 lanternas: não cabe (9 > 8)', !C.cabeNoOutro(r, dador, 'Lanterna', 2).ok);
  ok('8d. Sem resumo (perfil antigo), não trava', C.cabeNoOutro(null, dador, 'Lanterna', 5).ok); }
// 9. mudança de Físico depois da evolução
{ const f = F('d6', [it('Lanterna', 7)]); const a = C.calc(f).estado; f.atr.fisico = 'd8'; const b = C.calc(f);
  ok('9. Físico d6 → d8: capacidade 6 → 8 e sai da sobrecarga', a === 'sobre' && b.cap === 8 && b.estado === 'normal'); }
// 10. itens que não ocupam espaço
{ const c = C.calc(F('d4', [it('Isqueiro'), it('Cigarro de palha', 5), it('Munição 9 mm', 30), it('Mapa da cidade'), it('Analgésico', 3), it('Foto da família'), it('Chave do porão'), it('Carta antiga'), it('Aliança de ouro'), it('Vela de igreja')]));
  ok('10. Isqueiro, cigarros, munição, mapa, remédio, foto, chave, carta, aliança, vela: 0', c.usados === 0, JSON.stringify(c)); }
// 11. itens volumosos
{ ok('11. Machado, pá e espingarda ocupam 2', C.espDe(it('Machado')) === 2 && C.espDe(it('Pá')) === 2 && C.espDe(it('Espingarda')) === 2);
  ok('11b. Fora do catálogo: "Caixa velha" 2, "Chave inglesa" 1, "Foto do machado" 0, "Figurino" 1', C.espPadrao('Caixa velha') === 2 && C.espPadrao('Chave inglesa') === 1 && C.espPadrao('Foto do machado') === 0 && C.espPadrao('Figurino rasgado') === 1);
  const c = C.calc(F('d6', [it('Machado'), it('Espingarda'), it('Lanterna', 2)]));
  ok('11c. Machado + espingarda + 2 lanternas = 6/6', c.usados === 6 && c.estado === 'normal'); }
// exceções do mestre
{ const f = F('d6', [it('Baú velho')], { esp: { 'Baú velho': 4 }, extra: 2, motivo: 'carroça' });
  const c = C.calc(f);
  ok('Mestre: espaço fixado (4) e +2 extras entram na conta', c.usados === 4 && c.cap === 8 && C.conta(c) === 'Físico d6 (6) + extra do mestre (2)', C.conta(c));
  ok('Mestre: renomear o item volta ao padrão (a exceção é daquele nome)', C.espDe(it('Arca velha'), f) === 1); }
// a penalidade não mexe no Físico guardado
{ const f = F('d6', [it('Lanterna', 8)]); C.calc(f);
  ok('A conta não grava nada na ficha (Físico continua d6)', f.atr.fisico === 'd6' && f.itens[0].qtd === 8 && !('carga' in f)); }
// itens antigos sem qtd
{ const c = C.calc(F('d6', [{ nome: 'Lanterna' }, { nome: '' }, null, { nome: 'Corda', qtd: '2' }]));
  ok('Itens antigos sem qtd, vazios ou com qtd em texto não quebram', c.usados === 3, JSON.stringify(c)); }

for (const [r, n, d] of R) console.log(r, n, d && r.startsWith('F') ? '· ' + d : '');
console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
process.exit(R.every(r => r[0].startsWith('OK')) ? 0 : 1);
