/* ==========================================================
   São Valentim do Vale · sons da mesa
   O mestre toca, todos ouvem. Os sons do vale são gerados no
   próprio navegador (sem baixar nada); o mestre também pode
   subir arquivos de áudio curtos.
   ========================================================== */
(function () {
  'use strict';
  const SV = window.SV;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- sons gerados ---------- */
  function ruido(ac, seg = 2) {
    const b = ac.createBuffer(1, ac.sampleRate * seg, ac.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s;
  }
  const env = (g, ac, at, a, peak, rel) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + rel); };
  const AMB = {
    chuva: (ac, out) => {
      const n = ruido(ac), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900;
      const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 7000; const g = ac.createGain(); g.gain.value = 0.35;
      n.connect(f).connect(f2).connect(g).connect(out); n.start();
      const pingos = setInterval(() => {
        const t = ac.currentTime + Math.random() * 0.2, o = ac.createOscillator(), gg = ac.createGain();
        o.frequency.value = 1800 + Math.random() * 2500; o.connect(gg).connect(out); env(gg, ac, t, 0.002, 0.04, 0.05); o.start(t); o.stop(t + 0.08);
      }, 70);
      return () => { clearInterval(pingos); n.stop(); };
    },
    vento: (ac, out) => {
      const n = ruido(ac, 4), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.9;
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency);
      const g = ac.createGain(); g.gain.value = 0.55; const lfo2 = ac.createOscillator(), lg2 = ac.createGain(); lfo2.frequency.value = 0.05; lg2.gain.value = 0.25; lfo2.connect(lg2).connect(g.gain);
      n.connect(f).connect(g).connect(out); n.start(); lfo.start(); lfo2.start();
      return () => { n.stop(); lfo.stop(); lfo2.stop(); };
    },
    lago: (ac, out) => {
      const n = ruido(ac, 3), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      const g = ac.createGain(); g.gain.value = 0.3; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.22; lg.gain.value = 0.22; lfo.connect(lg).connect(g.gain);
      n.connect(f).connect(g).connect(out); n.start(); lfo.start();
      const gotas = setInterval(() => {
        if (Math.random() < 0.5) return;
        const t = ac.currentTime, o = ac.createOscillator(), gg = ac.createGain();
        o.frequency.setValueAtTime(320 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 500, t + 0.12);
        o.connect(gg).connect(out); env(gg, ac, t, 0.01, 0.05, 0.14); o.start(t); o.stop(t + 0.2);
      }, 900);
      return () => { clearInterval(gotas); n.stop(); lfo.stop(); };
    },
    noite: (ac, out) => {
      const grilos = setInterval(() => {
        const t = ac.currentTime + Math.random() * 0.4, fr = 4100 + Math.random() * 600;
        for (let k = 0; k < 3; k++) {
          const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = fr; o.connect(gg).connect(out);
          env(gg, ac, t + k * 0.06, 0.004, 0.035, 0.03); o.start(t + k * 0.06); o.stop(t + k * 0.06 + 0.05);
        }
      }, 520);
      const n = ruido(ac, 3), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; const g = ac.createGain(); g.gain.value = 0.12;
      n.connect(f).connect(g).connect(out); n.start();
      return () => { clearInterval(grilos); n.stop(); };
    },
    radio: (ac, out) => {
      const n = ruido(ac), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.6; const g = ac.createGain(); g.gain.value = 0.22;
      n.connect(f).connect(g).connect(out); n.start();
      const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.value = 540; og.gain.value = 0;
      o.connect(og).connect(out); o.start();
      const t = setInterval(() => { const now = ac.currentTime; og.gain.setTargetAtTime(Math.random() < 0.25 ? 0.05 : 0, now, 0.08); o.frequency.setTargetAtTime(380 + Math.random() * 500, now, 0.2); g.gain.setTargetAtTime(0.12 + Math.random() * 0.2, now, 0.05); }, 400);
      return () => { clearInterval(t); n.stop(); o.stop(); };
    },
    coracao: (ac, out) => {
      const bate = () => {
        const t = ac.currentTime;
        for (const [dt, a] of [[0, 0.9], [0.22, 0.6]]) {
          const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.15);
          o.connect(gg).connect(out); env(gg, ac, t + dt, 0.01, a, 0.18); o.start(t + dt); o.stop(t + dt + 0.25);
        }
      };
      bate(); const i = setInterval(bate, 950);
      return () => clearInterval(i);
    },
    drone: (ac, out) => {
      const g = ac.createGain(); g.gain.value = 0.16; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 3;
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.04; lg.gain.value = 160; lfo.connect(lg).connect(f.frequency); lfo.start();
      const os = [55, 55.4, 82.2, 109.6].map(fr => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o; });
      f.connect(g).connect(out);
      return () => { os.forEach(o => o.stop()); lfo.stop(); };
    }
  };
  const EFE = {
    sino: (ac, out) => {
      const t = ac.currentTime;
      for (const [r, a, d] of [[1, 0.5, 4], [2.76, 0.25, 2.6], [5.4, 0.12, 1.6], [8.9, 0.06, 1]]) {
        const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 196 * r; o.connect(g).connect(out); env(g, ac, t, 0.005, a, d); o.start(t); o.stop(t + d + 0.1);
      }
      return 4.2;
    },
    batida: (ac, out) => {
      const t = ac.currentTime;
      [0, 0.32, 0.64].forEach(dt => {
        const n = ruido(ac, 0.3), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; const g = ac.createGain();
        n.connect(f).connect(g).connect(out); env(g, ac, t + dt, 0.004, 1.4, 0.16); n.start(t + dt); n.stop(t + dt + 0.25);
      });
      return 1.1;
    },
    trovao: (ac, out) => {
      const t = ac.currentTime, n = ruido(ac, 6), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(140, t + 4);
      const g = ac.createGain(); n.connect(f).connect(g).connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.2, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 5); n.start(t); n.stop(t + 5.2);
      return 5.2;
    },
    sussurro: (ac, out) => {
      const t = ac.currentTime;
      for (let k = 0; k < 7; k++) {
        const n = ruido(ac, 0.6), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200 + Math.random() * 2200; f.Q.value = 6;
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null, g = ac.createGain(), dt = k * 0.35 + Math.random() * 0.2;
        n.connect(f).connect(g); if (p) { p.pan.value = Math.random() * 2 - 1; g.connect(p).connect(out); } else g.connect(out);
        env(g, ac, t + dt, 0.08, 0.5, 0.3); n.start(t + dt); n.stop(t + dt + 0.5);
      }
      return 3;
    },
    orelhao: (ac, out) => {
      const t = ac.currentTime;
      for (let k = 0; k < 2; k++) {
        const t0 = t + k * 2.2;
        for (const fr of [425, 440]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fr * 2; o.connect(g).connect(out); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.setValueAtTime(0.12, t0 + 1); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05); o.start(t0); o.stop(t0 + 1.1); }
        const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 20; lg.gain.value = 0;
      }
      return 4.4;
    },
    apito: (ac, out) => {
      const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 2;
      const os = [146.8, 293.6, 440.4].map((fr, i) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr * 0.97, t); o.frequency.linearRampToValueAtTime(fr, t + 0.4); o.connect(f); o.start(t); o.stop(t + 3.4); return o; });
      const n = ruido(ac, 3.5), nf = ac.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2000; const ng = ac.createGain(); ng.gain.value = 0.15; n.connect(nf).connect(ng).connect(g); n.start(t); n.stop(t + 3.4);
      f.connect(g).connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.3); g.gain.setValueAtTime(0.5, t + 2.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.3);
      return 3.5;
    },
    agua: (ac, out) => {
      const t = ac.currentTime, n = ruido(ac, 1.2), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.9);
      const g = ac.createGain(); n.connect(f).connect(g).connect(out); env(g, ac, t, 0.01, 0.9, 0.9); n.start(t); n.stop(t + 1.2);
      return 1.3;
    }
  };
  SV.SONS_PRONTOS = [
    ['chuva', 'Chuva', 'ambiente'], ['vento', 'Vento no vale', 'ambiente'], ['lago', 'Água parada', 'ambiente'], ['noite', 'Noite e grilos', 'ambiente'],
    ['radio', 'Rádio chiando', 'ambiente'], ['coracao', 'Coração', 'ambiente'], ['drone', 'Pressão (grave)', 'ambiente'],
    ['sino', 'Sino da capela', 'efeito'], ['batida', 'Batidas na porta', 'efeito'], ['trovao', 'Trovão', 'efeito'], ['sussurro', 'Sussurros', 'efeito'],
    ['orelhao', 'Orelhão tocando', 'efeito'], ['apito', 'Apito do vapor', 'efeito'], ['agua', 'Algo cai na água', 'efeito']
  ].map(([id, nome, tipo]) => ({ id: 'p:' + id, nome, tipo, pronto: true }));

  /* cópia local dos arquivos (IndexedDB): a música baixa uma vez por aparelho, não a cada sessão */
  const cache = {
    db: null,
    abre() {
      if (this.db) return this.db;
      this.db = new Promise(ok => {
        try { const r = indexedDB.open('sv-sons', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }
        catch { ok(null); }
      });
      return this.db;
    },
    async ler(id, ver) {
      try { const d = await this.abre(); if (!d) return null;
        return await new Promise(ok => { const q = d.transaction('a').objectStore('a').get(id); q.onsuccess = () => ok(q.result && q.result.v === (ver || 0) ? q.result.d : null); q.onerror = () => ok(null); });
      } catch { return null; }
    },
    async gravar(id, ver, dados) { try { const d = await this.abre(); if (d) d.transaction('a', 'readwrite').objectStore('a').put({ v: ver || 0, d: dados }, id); } catch {} },
    async apagar(id) { try { const d = await this.abre(); if (d) d.transaction('a', 'readwrite').objectStore('a').delete(id); } catch {} }
  };
  const S = (SV.sons = {
    /* volume dos sons e da música: o mestre decide e vale para todos (sons/vol). Silenciar é de cada aparelho. */
    ac: null, master: null, vol: 0.8, mudo: !!SV.ls.get('somMudo', false), bloqueado: false, meu: clamp(+SV.ls.get('meuVol', 1) || 0, 0, 1.5), // meu: volume só deste aparelho, por cima do volume da mesa
    musVol: 0.7, musG: null, musH: null, musN: '',
    lib: {}, estado: {}, tocando: new Map(), buffers: new Map(), ultimoEfeito: SV.ls.get('somUltimo', ''), listeners: new Set(),
    avisa() { for (const f of this.listeners) try { f(); } catch {} this.relata(); },
    /* como este aparelho está ouvindo (o mestre vê na aba Sons): som liberado, silenciado, volume próprio, música carregada */
    relata() {
      if (!SV.me || !SV.me.uid || SV.isGM) return; clearTimeout(this.tRel);
      this.tRel = setTimeout(() => { const m = this.musicaAtual();
        const som = { ac: this.ac ? this.ac.state : 'sem', mudo: !!this.mudo, meu: this.meu, mus: !m ? '' : m.id.startsWith('y:') ? (this.ytPronto ? 'ok' : 'carregando') : (this.musEst || 'carregando'), v: 15, t: Date.now() };
        SV.db.update('online/' + SV.me.uid, { som }).catch(() => {}); }, 1500);
    },
    onChange(f) { this.listeners.add(f); return () => this.listeners.delete(f); },
    ctx() {
      if (!this.ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
        this.ac = new A(); this.master = this.ac.createGain(); this.master.connect(this.ac.destination);
        this.musG = this.ac.createGain(); this.musG.connect(this.master); this.aplicaVol();
        this.ac.onstatechange = () => { this.bloqueado = this.ac.state !== 'running'; if (!this.bloqueado) this.aplica(); this.avisa(); }; // liberou ou travou de novo (celular, troca de aba)
      }
      if (this.ac.state === 'suspended') this.ac.resume().then(() => { this.bloqueado = false; this.avisa(); }).catch(() => {});
      this.bloqueado = this.ac.state !== 'running';
      return this.ac;
    },
    aplicaVol() { if (this.master) { this.master.gain.setTargetAtTime(this.mudo ? 0 : this.vol * this.meu, this.ac.currentTime, 0.1); this.musG.gain.setTargetAtTime(this.musVol, this.ac.currentTime, 0.1); } this.ytVol(); },
    /* só o mestre muda o volume; vai para o banco e todo mundo aplica o mesmo */
    gravaVol() { clearTimeout(this.tVol); this.tVol = setTimeout(() => { this.tVol = null; SV.db.set('sons/vol', { sons: this.vol, musica: this.musVol, t: Date.now() }).catch(() => SV.toast('Não deu para gravar o volume.', 'err')); }, 250); },
    setMusVol(v) { if (!SV.isGM) return; this.musVol = clamp(v, 0, 1); this.aplicaVol(); this.gravaVol(); },
    setVol(v) { if (!SV.isGM) return; this.vol = clamp(v, 0, 1); this.aplicaVol(); this.gravaVol(); },
    setMeu(v) { this.meu = clamp(+v || 0, 0, 1.5); SV.ls.set('meuVol', this.meu); this.aplicaVol(); },
    setMudo(m) { this.mudo = !!m; SV.ls.set('somMudo', this.mudo); this.aplicaVol(); this.avisa(); },
    init() {
      SV.db.on('sons/lib', v => { this.lib = v || {}; this.avisa(); this.aplica(); });
      SV.db.on('sons/estado', v => { this.estado = v || {}; this.aplica(); this.avisa(); this.autoAplica(); });
      SV.db.on('sons/vol', v => {
        if (SV.isGM && this.tVol) return; // o mestre está mexendo: vale o que está na tela dele
        this.vol = v && v.sons != null ? clamp(+v.sons, 0, 1) : 0.8; this.musVol = v && v.musica != null ? clamp(+v.musica, 0, 1) : 0.7;
        this.aplicaVol(); this.avisa();
      });
      /* som privado: cada jogador só lê o próprio canal (regras do banco) */
      if (SV.me && SV.me.uid) SV.db.on('sons_priv/' + SV.me.uid, v => { this.priv = v || null; this.tocaPriv(); });
      /* sons automáticos: as regras ficam na mesa; só o mestre aplica (evita ordens repetidas) */
      SV.db.on('sons/auto', v => { this.auto = v || {}; this.avisa(); this.autoAplica(); });
      SV.db.on('mesa/cena3d', v => { this.cena = v || null; this.autoAplica(); this.avisa(); });
      const destrava = () => { this.ctx(); this.aplica(); this.relata(); };
      setInterval(() => this.relata(), 20000);
      addEventListener('pointerdown', destrava, { passive: true }); addEventListener('keydown', destrava);
    },
    todos() { return [...SV.SONS_PRONTOS, ...Object.values(this.lib || {}).filter(x => x && x.id).sort((a, b) => (a.criado || 0) - (b.criado || 0))]; },
    item(id) { return this.todos().find(x => x.id === id); },
    async buffer(id) {
      if (this.buffers.has(id)) return this.buffers.get(id);
      const p = (async () => {
        const k = id.slice(2), it = (this.lib || {})[k] || {}, partes = Math.max(1, +it.partes || 1);
        let dados = await cache.ler(id, it.criado), doCache = !!dados;
        const baixa = async () => {
          /* músicas grandes vêm em partes: sons_arq/k, sons_arq/k_p1, sons_arq/k_p2… */
          const ps = await Promise.all(Array.from({ length: partes }, (_, i) => SV.db.get('sons_arq/' + k + (i ? '_p' + i : ''))));
          if (ps.some(x => !x)) throw new Error('sem arquivo');
          const d = ps.join(''); cache.gravar(id, it.criado, d); return d; };
        const decodifica = async d => { const bin = atob(String(d).split(',').pop()), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return await this.ac.decodeAudioData(a.buffer); };
        if (!dados) dados = await baixa();
        try { return await decodifica(dados); }
        catch (e) { if (!doCache) throw e; cache.apagar(id); return await decodifica(await baixa()); } // cópia guardada no aparelho estragada: baixa de novo
      })();
      this.buffers.set(id, p);
      p.catch(() => this.buffers.delete(id));
      return p;
    },
    async toca(id, loop, vol = 1, saida) {
      const ac = this.ctx(); if (!ac) return null;
      const g = ac.createGain(); g.gain.value = 0.0001; g.connect(saida || this.master);
      g.gain.setTargetAtTime(vol, ac.currentTime, loop ? 0.8 : 0.02);
      let parar = () => {}, dur = 0;
      if (id.startsWith('p:')) {
        const k = id.slice(2);
        if (loop && AMB[k]) parar = AMB[k](ac, g);
        else if (EFE[k]) dur = EFE[k](ac, g);
        else if (AMB[k]) { parar = AMB[k](ac, g); dur = 6; }
      } else if (id.startsWith('a:')) {
        try {
          const b = await this.buffer(id), s = ac.createBufferSource(); s.buffer = b; s.loop = !!loop; s.connect(g); s.start();
          parar = () => { try { s.stop(); } catch {} }; dur = loop ? 0 : b.duration;
        } catch { return null; }
      }
      const h = { id, g, parar, fim: () => { g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.5); setTimeout(() => { try { parar(); } catch {} g.disconnect(); }, 2200); } };
      if (dur) setTimeout(() => { try { parar(); } catch {} setTimeout(() => g.disconnect(), 500); }, dur * 1000 + 400);
      return h;
    },
    /* aplica o estado da mesa: ambientes em loop e o último efeito */
    aplica() {
      if (!this.ac || this.ac.state !== 'running') return;
      const loops = (this.estado && this.estado.loops) || {};
      for (const [id, h] of [...this.tocando]) if (!loops[id]) { h.then(x => x && x.fim()); this.tocando.delete(id); }
      for (const [id, v] of Object.entries(loops)) {
        if (!this.tocando.has(id)) this.tocando.set(id, this.toca(id, true, clamp(+v || 1, 0, 1)));
        else this.tocando.get(id).then(x => x && x.g.gain.setTargetAtTime(clamp(+v || 1, 0, 1), this.ac.currentTime, 0.3));
      }
      this.aplicaMusica();
      const e = this.estado && this.estado.efeito;
      if (!e && this.efeitos && this.efeitos.length) { for (const h of this.efeitos) h.then(x => x && x.fim()); this.efeitos = []; }
      if (e && e.n && e.n !== this.ultimoEfeito) {
        this.ultimoEfeito = e.n; SV.ls.set('somUltimo', e.n);
        if (Date.now() - (e.t || 0) < 8000) { this.efeitos = (this.efeitos || []).slice(-6); this.efeitos.push(this.toca(e.id, false, 1)); }
      }
    },
    /* ---------- trilha: uma música por vez, para todos ----------
       sons/estado/musica = { id, loop, n, t } tocando; { corte: true } corta seco; { silencio: true } some devagar */
    aplicaMusica() {
      const m = (this.estado && this.estado.musica) || null, n = m ? m.n || '' : '', quer = !!(m && m.id && !m.corte && !m.silencio);
      if (n === this.musN && (quer === !!this.musH || (this.musFalhou === n && Date.now() - (this.musFalhouT || 0) < 20000))) return; // falhou: tenta de novo depois de 20 s
      this.musN = n;
      const velho = this.musH; this.musH = null;
      /* música pelo player oficial do YouTube (id 'y:<vídeo>'): um player só, pequeno e visível no canto */
      if (m && m.id && m.id.startsWith('y:') && quer) { if (velho) velho.then(x => { if (!x) return; x.g.gain.setTargetAtTime(0.0001, this.ac.currentTime, 1.2); setTimeout(() => { try { x.parar(); } catch {} x.g.disconnect(); }, 5000); }); this.ytToca(m); this.musH = Promise.resolve(null); this.avisa(); return; }
      if (this.ytAtivo) this.ytPara(m && m.corte);
      if (velho) velho.then(x => { if (!x) return; const rapido = m && m.corte; x.g.gain.setTargetAtTime(0.0001, this.ac.currentTime, rapido ? 0.03 : m && m.silencio && m.quieto ? 0.45 : 1.2); setTimeout(() => { try { x.parar(); } catch {} x.g.disconnect(); }, rapido ? 300 : 5000); });
      if (m && m.id && !m.corte && !m.silencio) {
        const h = this.toca(m.id, m.loop !== false, 1, this.musG);
        this.musH = h; this.musEst = 'carregando'; this.musFalhou = '';
        h.then(x => { if (this.musH !== h) return; if (!x) { this.musH = null; this.musFalhou = n; this.musFalhouT = Date.now(); this.musEst = 'falhou'; setTimeout(() => this.aplica(), 20500); } else this.musEst = 'ok'; this.avisa(); });
      }
      this.avisa();
    },
    /* ---------- YouTube (player oficial; o áudio não é baixado) ---------- */
    ytApi() {
      if (this.ytProm) return this.ytProm;
      this.ytProm = new Promise((ok, falha) => {
        if (window.YT && window.YT.Player) return ok(window.YT);
        const antes = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { try { antes && antes(); } catch {} ok(window.YT); };
        const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.onerror = () => { this.ytProm = null; falha(new Error('YouTube')); }; document.head.appendChild(sc);
      });
      return this.ytProm;
    },
    ytCaixa(on) {
      let c = document.getElementById('sv-yt');
      if (!c) { c = document.createElement('div'); c.id = 'sv-yt'; c.innerHTML = '<div id="sv-yt-p"></div>'; document.body.appendChild(c); }
      c.classList.toggle('on', !!on); return c;
    },
    ytVol() { if (this.ytP && this.ytPronto) try { this.ytP.setVolume(Math.min(100, Math.round(100 * (this.mudo ? 0 : this.vol * this.meu) * this.musVol))); } catch {} },
    ytToca(m) {
      const vid = m.id.slice(2), n = m.n, pos = Math.max(0, (Date.now() - (+m.t || Date.now())) / 1000);
      this.ytN = n; this.ytAtivo = true; this.ytLoop = m.loop !== false; this.ytCaixa(true);
      this.ytApi().then(YT => {
        if (this.ytN !== n) return;
        if (!this.ytP) {
          this.ytP = new YT.Player('sv-yt-p', { width: 200, height: 200, videoId: vid, playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, fs: 0, iv_load_policy: 3, start: Math.floor(pos), origin: location.origin },
            events: {
              onReady: () => { this.ytPronto = true; this.ytVol(); try { this.ytP.playVideo(); } catch {} },
              onStateChange: e => { if (e.data === 0 && this.ytAtivo) { if (this.ytLoop) { this.ytP.seekTo(0, true); this.ytP.playVideo(); } else { this.ytPara(true); } } },
              onError: e => { if (SV.isGM) SV.toast('Esse vídeo não toca fora do YouTube (código ' + e.data + '). Escolha outra versão ou anexe um arquivo.', 'err'); this.ytPara(true); }
            } });
        } else if (this.ytPronto) { this.ytP.loadVideoById({ videoId: vid, startSeconds: pos }); this.ytVol(); }
      }).catch(() => { if (SV.isGM) SV.toast('O YouTube não carregou.', 'err'); });
    },
    ytPara() { this.ytAtivo = false; this.ytN = ''; try { this.ytP && this.ytPronto && this.ytP.pauseVideo(); } catch {} this.ytCaixa(false); },
    musicaAtual() { const m = this.estado && this.estado.musica; return m && m.id && !m.corte && !m.silencio ? m : null; },
    musica(id, loop = true) { if (SV.isGM && id) SV.db.update('sons/estado', { musica: { id, loop: !!loop, t: Date.now(), n: SV.uid() }, quieto: null }); },
    cortar() { if (SV.isGM) SV.db.set('sons/estado/musica', { corte: true, t: Date.now(), n: SV.uid() }); },
    /* silêncio: música e ambientes somem devagar; efeitos e sons privados continuam */
    silencio() { if (SV.isGM) SV.db.update('sons/estado', { musica: { silencio: true, quieto: true, t: Date.now(), n: SV.uid() }, loops: null, auto: null, quieto: true }); },
    /* silêncio intencional: enquanto estiver ligado, nenhuma regra automática religa o som (o mestre decide quando o som volta) */
    quieto() { return !!(this.estado && this.estado.quieto); },
    voltarSom() { if (!SV.isGM) return; SV.db.set('sons/estado/quieto', null).then(() => { this.ultAuto = ''; this.autoAplica(); }); },
    /* volta para o ambiente do lugar: tira a música e reaplica os sons automáticos da cena */
    ambiente() { if (!SV.isGM) return; SV.db.update('sons/estado', { musica: { silencio: true, t: Date.now(), n: SV.uid() }, quieto: null }).then(() => { this.ultAuto = ''; this.autoAplica(); }); },
    /* ---------- som privado ---------- */
    /* um som privado por vez: o novo entra só depois de o anterior sair (não se misturam) */
    tocaPrivSom(id) {
      this.pararPrivLocal();
      if (!id) return;
      this.ctx(); const h = this.toca(id, false, 1); this.privH = h;
      h.then(x => { if (this.privH !== h && x) x.fim(); });
    },
    pararPrivLocal() { const h = this.privH; this.privH = null; if (h) h.then(x => x && x.fim()); },
    tocaPriv() {
      const p = this.priv; if (!p || !p.n || p.n === this.ultimoPriv) return;
      this.ultimoPriv = p.n;
      /* o mestre mandou parar o som privado */
      if (p.parar) { this.pararPrivLocal(); return; }
      /* texto: vale pelo número da mensagem (n), não pelo relógio; aparece uma vez por aparelho, mesmo se a aba estava em segundo plano */
      if (p.txt && SV.lab) {
        let visto = ''; try { visto = localStorage.getItem('sv-priv-n') || ''; } catch (e) {}
        if (visto === p.n) return;
        try { localStorage.setItem('sv-priv-n', p.n); } catch (e) {}
        if (p.id) this.tocaPrivSom(p.id);
        SV.lab.mostraTexto(p.txt, p.id);
        return;
      }
      /* só som: perde o sentido depois de um tempo; a janela é larga para tolerar relógios um pouco diferentes */
      if (p.id && Math.abs(Date.now() - (p.t || 0)) < 60000) { this.tocaPrivSom(p.id); SV.toast('Você ouve algo…'); }
    },
    /* o mestre toca para uma ou mais pessoas; ele também ouve, para acompanhar a cena */
    privado(uids, id) {
      if (!SV.isGM || !id) return;
      for (const u of [].concat(uids)) SV.db.set('sons_priv/' + u, { id, t: Date.now(), n: SV.uid() });
      this.tocaPrivSom(id);
    },
    /* para o som privado de quem estiver na lista (e o que o mestre está ouvindo junto) */
    pararPrivado(uids) {
      if (!SV.isGM) return;
      for (const u of [].concat(uids || [])) SV.db.set('sons_priv/' + u, { parar: true, t: Date.now(), n: SV.uid() });
      this.pararPrivLocal();
    },
    /* ---------- sons automáticos por cena ----------
       Regra: { nome, mapa, periodo, clima, agua, sons: { id: 1 } }. Campo vazio = qualquer.
       O que uma regra liga fica marcado em sons/estado/auto; quando a cena muda, só esses saem.
       Sons ligados à mão pelo mestre nunca são desligados pelo automático. */
    cenaAtual() {
      const c = this.cena || {};
      return { mapa: c.cen ? c.cen : c.sonho ? 'sonho' : c.rem ? 'remanso' : c.mata ? 'mata' : c.estr ? 'estrada' : 'cidade', periodo: c.madr ? 'madrugada' : c.noite ? 'noite' : 'dia', clima: c.nevoa ? 'neblina' : 'limpo', agua: c.nivel || 'normal' };
    },
    regraVale(r, a) { return (!r.mapa || r.mapa === a.mapa) && (!r.periodo || r.periodo === a.periodo || (r.periodo === 'noite' && a.periodo === 'madrugada')) && (!r.clima || r.clima === a.clima) && (!r.agua || r.agua === a.agua); },
    autoAplica() {
      if (!SV.isGM || !this.auto || this.auto.ligado === false || this.quieto()) return;
      const a = this.cenaAtual(), quer = {};
      for (const r of Object.values(this.auto.regras || {})) if (r && this.regraVale(r, a)) for (const id of Object.keys(r.sons || {})) quer[id] = 1;
      const loops = (this.estado && this.estado.loops) || {}, eram = (this.estado && this.estado.auto) || {}, muda = {};
      for (const id of Object.keys(eram)) if (!quer[id]) { muda['loops/' + id] = null; muda['auto/' + id] = null; }
      for (const id of Object.keys(quer)) if (!loops[id]) { muda['loops/' + id] = 1; muda['auto/' + id] = 1; }
      const chave = JSON.stringify(muda);
      if (chave === '{}' || chave === this.ultAuto) return;
      this.ultAuto = chave; setTimeout(() => { if (this.ultAuto === chave) this.ultAuto = ''; }, 1500);
      SV.db.update('sons/estado', muda).catch(() => {});
    },
    salvarRegra(r) { if (SV.isGM) SV.db.set('sons/auto/regras/' + SV.db.key(), r); },
    apagarRegra(k) { if (SV.isGM) SV.db.remove('sons/auto/regras/' + k); },
    setAuto(on) { if (SV.isGM) SV.db.set('sons/auto/ligado', !!on); },
    /* comandos do mestre */
    efeito(id) { if (SV.isGM) SV.db.set('sons/estado/efeito', { id, t: Date.now(), n: SV.uid() }); },
    loop(id, on) { if (!SV.isGM) return; on ? SV.db.update('sons/estado', { ['loops/' + id]: 1, quieto: null }) : SV.db.update('sons/estado', { ['loops/' + id]: null, ['auto/' + id]: null }); },
    /* para tudo o que está tocando: ambientes, música, efeito e os sons privados de todos */
    pararTudo(uids) {
      if (!SV.isGM) return;
      SV.db.update('sons/estado', { loops: null, auto: null, efeito: null, musica: { corte: true, t: Date.now(), n: SV.uid() } });
      for (const h of this.efeitos || []) h.then(x => x && x.fim()); this.efeitos = [];
      this.pararPrivado(uids || []);
    },
    pararEfeito() { if (!SV.isGM) return; SV.db.set('sons/estado/efeito', null); for (const h of this.efeitos || []) h.then(x => x && x.fim()); this.efeitos = []; },
    async subir(file, tipo, nome) {
      if (!SV.isGM || !file) return null;
      const max = tipo === 'musica' ? 15 : 3;
      if (file.size > max * 1024 * 1024) { SV.toast('O arquivo passa de ' + max + ' MB. ' + (tipo === 'musica' ? 'Converta para MP3 de 128 kbps.' : 'Corte um trecho menor ou converta para MP3.'), 'err'); return null; }
      const dados = await new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = falha; r.readAsDataURL(file); });
      const k = SV.db.key(), TAM = 4000000, partes = Math.max(1, Math.ceil(dados.length / TAM));
      for (let i = 0; i < partes; i++) await SV.db.set('sons_arq/' + k + (i ? '_p' + i : ''), dados.slice(i * TAM, (i + 1) * TAM));
      const it = { id: 'a:' + k, nome: (nome || file.name.replace(/\.[^.]+$/, '')).slice(0, 60), tipo, criado: Date.now() };
      if (partes > 1) it.partes = partes;
      await SV.db.set('sons/lib/' + k, it);
      if (tipo !== 'musica') SV.toast('Som adicionado.');
      return it.id;
    },
    async apagar(id) {
      if (!SV.isGM || !id.startsWith('a:')) return;
      const k = id.slice(2), partes = Math.max(1, +((this.lib || {})[k] || {}).partes || 1);
      await SV.db.remove('sons/lib/' + k);
      for (let i = 0; i < partes; i++) await SV.db.remove('sons_arq/' + k + (i ? '_p' + i : ''));
      await SV.db.remove('sons/estado/loops/' + id); cache.apagar(id);
      const m = this.estado && this.estado.musica; if (m && m.id === id) this.cortar();
    }
  });
})();
