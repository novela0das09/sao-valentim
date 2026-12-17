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
  /* ---------- canais ----------
     geral → música · ambiente · efeitos · vozes. Cada canal tem o próprio volume, decidido pelo mestre (sons/vol) e igual para todos.
     Faixas únicas (uma por vez em cada canal): sons/estado/musica, sons/estado/ambf (ambiente de faixa), sons/estado/voz.
     Estado de uma faixa: { id, loop, n, t, ini, fim, g, pausa, pos, corte, silencio, quieto, fade, radio, reserva }
       id: 'p:…' gerado · 'a:…' arquivo do mestre · 'y:<videoId>' YouTube (player oficial)
       t: hora do servidor (ms) em que a posição "ini" começou a tocar; pos = ini + (agora - t)/1000. Quem entra depois cai no mesmo ponto.
       n: muda a cada ordem do mestre; resposta atrasada de uma ordem velha é descartada. */
  const SLOTS = { musica: { g: 'musG', nome: 'Música' }, ambf: { g: 'ambG', nome: 'Ambiente' }, voz: { g: 'vozG', nome: 'Vozes' } };
  const CANAIS = [['geral', 'Geral'], ['musica', 'Música'], ['ambiente', 'Ambiente'], ['efeitos', 'Efeitos'], ['vozes', 'Vozes']];
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /* ---------- YouTube: um player oficial fixo por canal, sempre visível (as regras do YouTube não deixam esconder) ---------- */
  let ytApi = null;
  function carregaYT() {
    if (ytApi) return ytApi;
    ytApi = new Promise((ok, falha) => {
      if (window.YT && window.YT.Player) { ok(window.YT); return; }
      const antes = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { try { antes && antes(); } catch {} ok(window.YT); };
      const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true;
      sc.onerror = () => { ytApi = null; falha(new Error('sem YouTube')); };
      document.head.appendChild(sc);
      setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApi = null; falha(new Error('YouTube não respondeu')); } }, 20000);
    });
    return ytApi;
  }
  function doca() {
    let d = document.getElementById('sv-yt');
    if (!d) {
      d = document.createElement('div'); d.id = 'sv-yt'; d.className = 'sv-yt' + (SV.isGM ? ' gm' : '');
      d.setAttribute('aria-label', 'Players de música da mesa');
      document.body.appendChild(d);
    }
    return d;
  }

  const S = (SV.sons = {
    ac: null, master: null, mudo: !!SV.ls.get('somMudo', false), bloqueado: false,
    vols: { geral: 1, musica: 0.7, ambiente: 0.8, efeitos: 0.8, vozes: 0.9 },
    get vol() { return this.vols.ambiente; }, get musVol() { return this.vols.musica; },
    lib: {}, estado: {}, tocando: new Map(), buffers: new Map(), ultimoEfeito: SV.ls.get('somUltimo', ''), listeners: new Set(),
    off: 0, slots: {}, yt: {}, erros: {}, outraAba: false, IOS, SLOTS, CANAIS,
    agora() { return Date.now() + (this.off || 0); },
    avisa() { for (const f of this.listeners) try { f(); } catch {} },
    onChange(f) { this.listeners.add(f); return () => this.listeners.delete(f); },
    ctx() {
      if (!this.ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
        this.ac = new A(); this.master = this.ac.createGain(); this.master.connect(this.ac.destination);
        for (const k of ['musG', 'ambG', 'efeG']) { this[k] = this.ac.createGain(); this[k].connect(this.master); }
        /* vozes e transmissões: pode passar por um filtro de rádio (banda estreita, um pouco saturado) */
        this.vozG = this.ac.createGain(); this.vozSeco = this.ac.createGain(); this.vozRadio = this.ac.createGain();
        const hp = this.ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450;
        const lp = this.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
        const sat = this.ac.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(2.2 * x); } sat.curve = c;
        this.vozG.connect(this.vozSeco).connect(this.master);
        this.vozG.connect(hp); hp.connect(lp).connect(sat).connect(this.vozRadio).connect(this.master);
        this.vozRadio.gain.value = 0;
        this.aplicaVol();
      }
      if (this.ac.state === 'suspended') this.ac.resume().then(() => { this.bloqueado = false; this.avisa(); this.presenca(); }).catch(() => {});
      this.bloqueado = this.ac.state !== 'running';
      return this.ac;
    },
    /* a música abaixa sozinha enquanto uma voz toca, ou quando o mestre aperta "Narrar" */
    duck() { const v = this.estado && this.estado.voz; return (v && v.id && !v.corte && !v.silencio && !v.pausa) ? (v.duck != null ? clamp(+v.duck, 0, 1) : 0.3) : (this.estado && this.estado.narrar ? 0.35 : 1); },
    volCanal(k) { return this.outraAba || this.mudo ? 0 : clamp((this.vols.geral ?? 1) * (this.vols[k] ?? 1), 0, 1); },
    aplicaVol() {
      if (this.master) {
        const t = this.ac.currentTime;
        this.master.gain.setTargetAtTime(this.mudo || this.outraAba ? 0 : this.vols.geral, t, 0.1);
        this.musG.gain.setTargetAtTime(this.vols.musica * this.duck() * this.ganhoSlot('musica'), t, 0.25);
        this.ambG.gain.setTargetAtTime(this.vols.ambiente, t, 0.1);
        this.efeG.gain.setTargetAtTime(this.vols.efeitos, t, 0.1);
        this.vozG.gain.setTargetAtTime(this.vols.vozes, t, 0.1);
        const radio = !!(this.estado && this.estado.voz && this.estado.voz.radio);
        this.vozRadio.gain.setTargetAtTime(radio ? 1.3 : 0, t, 0.05); this.vozSeco.gain.setTargetAtTime(radio ? 0 : 1, t, 0.05);
      }
      for (const k of Object.keys(SLOTS)) this.ytVol(k);
    },
    ganhoSlot(k) { const m = this.estado && this.estado[k]; return m && m.g != null ? clamp(+m.g, 0, 2) : 1; },
    /* só o mestre muda o volume; vai para o banco e todo mundo aplica o mesmo */
    gravaVol() { clearTimeout(this.tVol); this.tVol = setTimeout(() => { this.tVol = null; SV.db.set('sons/vol', Object.assign({}, this.vols, { sons: this.vols.ambiente, t: Date.now() })).catch(() => SV.toast('Não deu para gravar o volume.', 'err')); }, 250); },
    setCanal(k, v) { if (!SV.isGM || !(k in this.vols)) return; this.vols[k] = clamp(+v, 0, 1); this.aplicaVol(); this.gravaVol(); this.avisa(); },
    setMusVol(v) { this.setCanal('musica', v); },
    /* o controle antigo "Sons" mexe em ambientes e efeitos juntos */
    setVol(v) { if (!SV.isGM) return; this.vols.ambiente = this.vols.efeitos = clamp(+v, 0, 1); this.aplicaVol(); this.gravaVol(); },
    setMudo(m) { this.mudo = !!m; SV.ls.set('somMudo', this.mudo); this.aplicaVol(); this.avisa(); this.presenca(); },
    init() {
      SV.db.on('.info/serverTimeOffset', v => { this.off = +v || 0; });
      SV.db.on('sons/lib', v => { this.lib = v || {}; this.avisa(); this.aplica(); });
      SV.db.on('sons/estado', v => { this.estado = v || {}; this.aplicaVol(); this.aplica(); this.avisa(); this.autoAplica(); });
      SV.db.on('sons/vol', v => {
        if (SV.isGM && this.tVol) return; // o mestre está mexendo: vale o que está na tela dele
        v = v || {};
        const velho = v.sons != null ? clamp(+v.sons, 0, 1) : 0.8;
        this.vols = { geral: v.geral != null ? clamp(+v.geral, 0, 1) : 1, musica: v.musica != null ? clamp(+v.musica, 0, 1) : 0.7,
          ambiente: v.ambiente != null ? clamp(+v.ambiente, 0, 1) : velho, efeitos: v.efeitos != null ? clamp(+v.efeitos, 0, 1) : velho, vozes: v.vozes != null ? clamp(+v.vozes, 0, 1) : 0.9 };
        this.aplicaVol(); this.avisa();
      });
      /* som privado: cada jogador só lê o próprio canal (regras do banco) */
      if (SV.me && SV.me.uid) SV.db.on('sons_priv/' + SV.me.uid, v => { this.priv = v || null; this.tocaPriv(); });
      /* sons automáticos: as regras ficam na mesa; só o mestre aplica (evita ordens repetidas) */
      SV.db.on('sons/auto', v => { this.auto = v || {}; this.avisa(); this.autoAplica(); });
      SV.db.on('mesa/cena3d', v => { this.cena = v || null; this.autoAplica(); this.avisa(); });
      const destrava = () => { this.ctx(); this.destravaYT(); this.aplica(); };
      addEventListener('pointerdown', destrava, { passive: true }); addEventListener('keydown', destrava);
      /* celular: ao voltar para a aba, ressincroniza; em segundo plano o mestre vê o jogador em amarelo */
      document.addEventListener('visibilitychange', () => { this.presenca(); if (document.visibilityState === 'visible') { for (const k of Object.keys(SLOTS)) this.sincYT(k, true); } });
      /* duas abas do mesmo aparelho: só a mais recente toca (nunca a mesma música duas vezes) */
      try {
        this.bc = new BroadcastChannel('sv-som'); const eu = SV.uid(), uid = SV.me && SV.me.uid;
        this.bc.onmessage = e => {
          const d = e.data || {}; if (d.uid !== uid || d.aba === eu) return;
          if (d.sai) { if (this.outraAba) { this.outraAba = false; this.aplicaVol(); this.avisa(); this.presenca(); } return; }
          if (!this.outraAba) { this.outraAba = true; this.aplicaVol(); this.avisa(); this.presenca(); }
        };
        this.bc.postMessage({ aba: eu, uid });
        addEventListener('pagehide', () => { try { this.bc.postMessage({ aba: eu, uid, sai: true }); } catch {} });
      } catch {}
      setInterval(() => { for (const k of Object.keys(SLOTS)) this.sincYT(k); this.presenca(); }, 5000);
    },
    todos() { return [...SV.SONS_PRONTOS, ...Object.values(this.lib || {}).filter(x => x && x.id).sort((a, b) => (a.criado || 0) - (b.criado || 0))]; },
    item(id) { return this.todos().find(x => x.id === id); },
    async buffer(id) {
      if (this.buffers.has(id)) return this.buffers.get(id);
      const p = (async () => {
        const k = id.slice(2), it = (this.lib || {})[k] || {}, partes = Math.max(1, +it.partes || 1);
        let dados = await cache.ler(id, it.criado);
        if (!dados) {
          /* músicas grandes vêm em partes: sons_arq/k, sons_arq/k_p1, sons_arq/k_p2… */
          const ps = await Promise.all(Array.from({ length: partes }, (_, i) => SV.db.get('sons_arq/' + k + (i ? '_p' + i : ''))));
          if (ps.some(x => !x)) throw new Error('sem arquivo');
          dados = ps.join('');
          cache.gravar(id, it.criado, dados);
        }
        const bin = atob(String(dados).split(',').pop()), a = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        return await this.ac.decodeAudioData(a.buffer);
      })();
      this.buffers.set(id, p);
      p.catch(() => this.buffers.delete(id));
      return p;
    },
    /* o = { pos, ini, fim, rapido }: arquivos começam no ponto certo (sincronizado) e o loop respeita o corte de início e fim */
    async toca(id, loop, vol = 1, saida, o = {}) {
      const ac = this.ctx(); if (!ac) return null;
      const g = ac.createGain(); g.gain.value = 0.0001; g.connect(saida || this.master);
      g.gain.setTargetAtTime(vol, ac.currentTime, o.rapido ? 0.02 : loop ? 0.8 : 0.02);
      let parar = () => {}, dur = 0;
      if (id.startsWith('p:')) {
        const k = id.slice(2);
        if (loop && AMB[k]) parar = AMB[k](ac, g);
        else if (EFE[k]) dur = EFE[k](ac, g);
        else if (AMB[k]) { parar = AMB[k](ac, g); dur = 6; }
      } else if (id.startsWith('a:')) {
        try {
          const b = await this.buffer(id), s = ac.createBufferSource(); s.buffer = b; s.loop = !!loop; s.connect(g);
          const ini = clamp(+o.ini || 0, 0, b.duration), fim = o.fim > ini ? Math.min(+o.fim, b.duration) : b.duration;
          if (loop) { s.loopStart = ini; s.loopEnd = fim; }
          let pos = o.pos != null ? +o.pos : ini;
          if (loop && fim > ini && pos > fim) pos = ini + ((pos - ini) % (fim - ini));
          if (!loop && pos >= fim) { try { g.disconnect(); } catch {} return null; }
          s.start(0, Math.max(0, pos), loop ? undefined : Math.max(0.05, fim - pos));
          parar = () => { try { s.stop(); } catch {} }; dur = loop ? 0 : fim - pos;
        } catch { return null; }
      } else return null;
      const h = { id, g, parar, fim: (seco) => { g.gain.setTargetAtTime(0.0001, ac.currentTime, seco ? 0.03 : 0.5); setTimeout(() => { try { parar(); } catch {} g.disconnect(); }, seco ? 300 : 2200); } };
      if (dur) setTimeout(() => { try { parar(); } catch {} setTimeout(() => g.disconnect(), 500); if (o.aoAcabar) o.aoAcabar(); }, dur * 1000 + 400);
      return h;
    },
    /* aplica o estado da mesa: ambientes em loop, as faixas de cada canal e o último efeito */
    aplica() {
      for (const k of Object.keys(SLOTS)) this.aplicaSlot(k);
      if (!this.ac || this.ac.state !== 'running') { this.presenca(); return; }
      const loops = (this.estado && this.estado.loops) || {};
      for (const [id, h] of [...this.tocando]) if (!loops[id]) { h.then(x => x && x.fim()); this.tocando.delete(id); }
      for (const [id, v] of Object.entries(loops)) {
        if (!this.tocando.has(id)) this.tocando.set(id, this.toca(id, true, clamp(+v || 1, 0, 1), this.ambG));
        else this.tocando.get(id).then(x => x && x.g.gain.setTargetAtTime(clamp(+v || 1, 0, 1), this.ac.currentTime, 0.3));
      }
      const e = this.estado && this.estado.efeito;
      if (!e && this.efeitos && this.efeitos.length) { for (const h of this.efeitos) h.then(x => x && x.fim()); this.efeitos = []; }
      if (e && e.n && e.n !== this.ultimoEfeito) {
        this.ultimoEfeito = e.n; SV.ls.set('somUltimo', e.n);
        if (Date.now() - (e.t || 0) < 8000) { this.efeitos = (this.efeitos || []).slice(-6); this.efeitos.push(this.toca(e.id, false, 1, this.efeG)); }
      }
      this.presenca();
    },
    /* posição que a faixa deveria ter agora, em segundos (já com o corte de início/fim e o loop) */
    posDe(m, dur) {
      const ini = +m.ini || 0, fim = m.fim > ini ? +m.fim : (dur || 0);
      let pos = m.pausa ? (+m.pos || ini) : ini + Math.max(0, (this.agora() - (+m.t || this.agora())) / 1000);
      if (fim > ini) { if (pos >= fim) pos = m.loop !== false ? ini + ((pos - ini) % (fim - ini)) : -1; }
      return pos;
    },
    quer(m) { return !!(m && m.id && !m.corte && !m.silencio && !m.pausa); },
    /* uma faixa por canal: a nova só entra depois de mandar a velha sair (fade ou corte seco) */
    aplicaSlot(k) {
      const m = (this.estado && this.estado[k]) || null, sl = this.slots[k] || (this.slots[k] = { n: '', h: null }), n = m ? m.n || '' : '';
      if (n === sl.n && (this.quer(m) === !!sl.h || sl.falhou === n)) return;
      const yt = m && m.id && m.id.startsWith('y:');
      /* mesma faixa do YouTube, só mudou pausa/posição: não recarrega o vídeo */
      if (sl.h && sl.h.yt && yt && sl.h.id === m.id && !m.corte && !m.silencio) { sl.n = n; this.sincYT(k, true); this.avisa(); return; }
      if (!yt && m && m.id && !m.corte && !m.silencio && (!this.ac || this.ac.state !== 'running')) { sl.n = ''; this.presenca(); return; } // espera o toque que libera o som
      sl.n = n; sl.falhou = ''; delete this.erros[k]; // ordem nova: o erro antigo deixa de valer
      const velho = sl.h; sl.h = null;
      const seco = !!(m && (m.corte || m.fade === 'corte'));
      if (velho) velho.then ? velho.then(x => x && x.fim(seco)) : velho.fim(seco);
      if (!this.quer(m)) { if (yt && this.yt[k]) this.sincYT(k, true); this.avisa(); return; }
      if (yt) { sl.h = this.tocaYT(k, m, velho && velho.yt && !seco ? 1400 : 0); this.avisa(); return; }
      const pos = this.posDe(m, 0);
      const h = this.toca(m.id, m.loop !== false, 1, this[SLOTS[k].g], { pos, ini: m.ini, fim: m.fim, rapido: m.fade === 'corte', aoAcabar: () => { if (SV.isGM && sl.n === n && m.loop === false) this.acabou(k, m); } });
      sl.h = h;
      h.then(x => { if (!x && sl.h === h) { sl.h = null; sl.falhou = n; this.falha(k, m, 'arquivo'); this.avisa(); } });
      this.avisa();
    },
    /* ---------- YouTube ---------- */
    tocaYT(k, m, atraso = 0) {
      const vid = m.id.slice(2), st = this.yt[k] || (this.yt[k] = { p: null, vid: '', pronto: false, n: '' });
      st.n = m.n; st.m = m;
      const h = { yt: true, id: m.id, fim: (seco) => this.paraYT(k, seco, m.n) };
      const vai = () => carregaYT().then(YT => {
        if (st.n !== m.n) return;
        if (!st.p) {
          const d = doca(), el = document.createElement('div'), caixa = document.createElement('div');
          caixa.className = 'sv-yt-c'; caixa.dataset.canal = k; caixa.innerHTML = `<small>${SLOTS[k].nome}</small>`; caixa.appendChild(el); d.appendChild(caixa);
          st.p = new YT.Player(el, {
            width: 200, height: 200, videoId: vid,
            playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, start: Math.max(0, Math.floor(this.posDe(m, 0))), origin: location.origin },
            events: {
              onReady: () => {
                st.pronto = true; st.vid = vid; this.ytVol(k);
                const c = this.estado && this.estado[k];
                if (this.quer(c) && c.id.startsWith('y:') && c.id !== 'y:' + vid) { st.vid = c.id.slice(2); st.p.loadVideoById({ videoId: st.vid, startSeconds: Math.max(0, this.posDe(c, 0)) }); }
                this.sincYT(k, true);
              },
              onStateChange: e => this.estadoYT(k, e.data),
              onError: e => { st.erro = e.data; this.falha(k, st.m, 'youtube', e.data); this.presenca(); }
            }
          });
        } else if (st.pronto) {
          st.erro = 0; st.vid = vid; this.ytVol(k, true);
          st.p.loadVideoById({ videoId: vid, startSeconds: Math.max(0, this.posDe(m, 0)) });
          if (m.fade !== 'corte') this.rampaYT(k, 0, this.ytAlvo(k), 1500);
        }
        st.pedido = Date.now(); this.mostraYT(k, true);
      }).catch(() => this.falha(k, m, 'youtube', 'api'));
      if (atraso) setTimeout(vai, atraso); else vai();
      return h;
    },
    mostraYT(k, on) {
      const st = this.yt[k], el = st && st.p && st.p.getIframe && st.p.getIframe(), c = el && el.closest('.sv-yt-c'); if (!c) return;
      c.classList.toggle('on', !!on); const d = doca(); d.classList.toggle('on', !!d.querySelector('.sv-yt-c.on'));
    },
    ytAlvo(k) { return Math.round(100 * this.volCanal(k === 'musica' ? 'musica' : k === 'ambf' ? 'ambiente' : 'vozes') * (k === 'musica' ? this.duck() : 1) * Math.min(1, this.ganhoSlot(k))); },
    ytVol(k, zero) { const st = this.yt[k]; if (!st || !st.p || !st.pronto || st.rampa) return; try { const v = zero ? 0 : this.ytAlvo(k); st.p.setVolume(v); if (v === 0 && !zero) st.p.mute(); else st.p.unMute(); } catch {} },
    rampaYT(k, de, para, ms, depois) {
      const st = this.yt[k]; if (!st || !st.p) return; clearInterval(st.rampa); const t0 = Date.now();
      st.rampa = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / ms); try { st.p.setVolume(Math.round(de + (para - de) * f)); } catch {} if (f >= 1) { clearInterval(st.rampa); st.rampa = null; depois && depois(); } }, 60);
    },
    paraYT(k, seco, n) {
      const st = this.yt[k]; if (!st || !st.p || !st.pronto) return;
      const para = () => { if (st.n !== n && st.vid && this.quer(this.estado[k]) && this.estado[k].id === 'y:' + st.vid) return; try { st.p.pauseVideo(); } catch {} this.ytVol(k); this.mostraYT(k, false); };
      if (seco || IOS) { clearInterval(st.rampa); st.rampa = null; para(); } else { let v = 0; try { v = st.p.getVolume(); } catch {} this.rampaYT(k, v, 0, 1400, para); }
    },
    estadoYT(k, s) {
      const st = this.yt[k]; if (!st) return; st.s = s;
      const m = this.estado && this.estado[k];
      if (s === 0 && m && m.id === 'y:' + st.vid && this.quer(m)) { // acabou
        if (m.loop !== false) { try { st.p.seekTo(+m.ini || 0, true); st.p.playVideo(); } catch {} }
        else if (SV.isGM) this.acabou(k, m);
      }
      if (s === 1) { this.ytBloq = false; if (this.erros[k] && this.erros[k].id === 'y:' + st.vid) delete this.erros[k]; this.sincYT(k); }
      this.presenca(); this.avisa();
    },
    /* corrige a posição só se a diferença passar de 1,5 s; respeita o corte do fim para nunca chegar na tela final do vídeo */
    sincYT(k, forca) {
      const st = this.yt[k]; if (!st || !st.p || !st.pronto) return;
      const m = this.estado && this.estado[k];
      try {
        if (!m || !m.id || m.id !== 'y:' + st.vid || !this.quer(m)) { if (st.s === 1 || st.s === 3) { if (!st.rampa) st.p.pauseVideo(); } if (!st.rampa) this.mostraYT(k, false); return; }
        this.mostraYT(k, true);
        const dur = st.p.getDuration() || 0, fim = m.fim > 0 ? Math.min(+m.fim, dur || 1e9) : dur;
        const alvo = this.posDe(Object.assign({}, m, { fim }), dur), cur = st.p.getCurrentTime() || 0;
        if (alvo < 0) { st.p.pauseVideo(); if (SV.isGM) this.acabou(k, m); return; }
        if (Math.abs(cur - alvo) > 1.5 || forca && Math.abs(cur - alvo) > 0.8) st.p.seekTo(alvo, true);
        if (st.s !== 1 && st.s !== 3) st.p.playVideo();
        if (!st.rampa) this.ytVol(k);
        /* tocou e não saiu do lugar em ~3 s: o navegador quer um toque */
        if (st.s !== 1 && Date.now() - (st.pedido || 0) > 3000) { this.ytBloq = true; this.avisa(); }
        if (fim && m.loop !== false && fim - cur < 0.6 && fim - cur > -1) st.p.seekTo(+m.ini || 0, true);
      } catch {}
    },
    /* dentro do toque do jogador: o único momento em que o navegador aceita começar o vídeo com som */
    destravaYT() { for (const k of Object.keys(this.yt)) { const st = this.yt[k]; const m = this.estado && this.estado[k]; if (st && st.p && st.pronto && this.quer(m) && m.id === 'y:' + st.vid) { try { st.p.unMute(); st.p.playVideo(); } catch {} } } this.ytBloq = false; },
    /* falhou: avisa o mestre, toca a reserva gerada (se a cena tiver) ou fica em silêncio. Nunca pula para outra música. */
    falha(k, m, tipo, cod) {
      this.erros[k] = { tipo, cod, id: m && m.id, t: Date.now() };
      if (SV.isGM) SV.toast(`${SLOTS[k].nome}: ${tipo === 'youtube' ? (cod === 'api' ? 'o YouTube não carregou' : 'o vídeo não pode tocar aqui (código ' + cod + ')') : 'o arquivo não carregou'}. ${m && m.reserva ? 'Tocando a reserva gerada.' : 'Ficou em silêncio.'}`, 'err');
      if (m && m.reserva && this.ac && this.ac.state === 'running') { const sl = this.slots[k]; const h = this.toca(m.reserva, true, 0.8, this[SLOTS[k].g]); if (sl) sl.h = h; }
      this.avisa(); this.presenca();
    },
    /* faixa sem repetir chegou ao fim: o mestre segue a lista (se houver) ou o canal fica em silêncio */
    acabou(k, m) {
      if (this.acabouN === m.n) return; this.acabouN = m.n;
      if (k === 'musica' && m.lista && SV.audio && SV.audio.proximaDaLista) { SV.audio.proximaDaLista(m.lista); return; }
      SV.db.set('sons/estado/' + k, { silencio: true, t: this.agora(), n: SV.uid() }).catch(() => {});
    },
    /* ---------- o que cada aparelho está ouvindo de verdade (o mestre vê "5/5 ouvindo") ----------
       vai em online/<uid>/som, que cada um já pode gravar; some quando a pessoa sai */
    presenca() {
      if (!SV.me || !SV.me.uid || !SV.db) return;
      const yt = {}; for (const [k, st] of Object.entries(this.yt)) if (st && st.p) yt[k] = st.erro ? 'erro' : st.s === 1 ? 'tocando' : st.s === 3 ? 'carregando' : st.s === 2 ? 'pausado' : 'parado';
      const p = { liberado: !!(this.ac && this.ac.state === 'running') && !this.ytBloq, mudo: !!this.mudo, fundo: document.visibilityState !== 'visible', outraAba: !!this.outraAba, ios: IOS,
        musica: this.estado && this.estado.musica && this.estado.musica.n || '', yt, erro: Object.keys(this.erros).length ? Object.values(this.erros).map(e => e.tipo + ':' + e.cod).join(',') : '' };
      const j = JSON.stringify(p);
      if (j === this.presJ && Date.now() - (this.presT || 0) < 60000) return; // sem mudança: só um sinal de vida por minuto
      if (Date.now() - (this.presT || 0) < 1500) { clearTimeout(this.presTm); this.presTm = setTimeout(() => this.presenca(), 1600); return; }
      this.presJ = j; this.presT = Date.now();
      SV.db.update('online/' + SV.me.uid, { som: Object.assign(p, { t: Date.now() }) }).catch(() => {});
    },
    /* precisa de um toque para liberar o som? (o aviso aparece para o jogador) */
    precisaToque() { const algo = this.quer(this.estado && this.estado.musica) || this.quer(this.estado && this.estado.ambf) || this.quer(this.estado && this.estado.voz) || Object.keys((this.estado && this.estado.loops) || {}).length; return !!algo && (!this.ac || this.ac.state !== 'running' || this.ytBloq); },
    musicaAtual() { const m = this.estado && this.estado.musica; return this.quer(m) || (m && m.pausa && m.id) ? m : null; },
    faixaAtual(k) { const m = this.estado && this.estado[k]; return m && m.id && !m.corte && !m.silencio ? m : null; },
    /* ---------- comandos do mestre ---------- */
    ordem(k, o) { return Object.assign({ loop: true }, o, { t: this.agora() - 1000 * Math.max(0, (+o.pos || +o.ini || 0) - (+o.ini || 0)), n: SV.uid(), pos: null, pausa: null }); },
    /* tocar uma faixa num canal. o = { ini, fim, g, fade:'corte'|'suave', radio, reserva, lista, nome } */
    tocar(k, id, o = {}) {
      if (!SV.isGM || !id || !SLOTS[k]) return;
      /* a mesma música não toca em dois canais */
      const up = { [k]: this.ordem(k, Object.assign({ id }, o)), quieto: null };
      for (const j of Object.keys(SLOTS)) if (j !== k && this.estado[j] && this.estado[j].id === id && this.quer(this.estado[j])) up[j] = { corte: true, t: this.agora(), n: SV.uid() };
      return SV.db.update('sons/estado', up);
    },
    musica(id, loop = true, o = {}) { return this.tocar('musica', id, Object.assign({ loop: !!loop }, o)); },
    pausar(k = 'musica') {
      if (!SV.isGM) return; const m = this.estado[k]; if (!m || !m.id) return;
      if (m.pausa) { const pos = +m.pos || 0; return SV.db.set('sons/estado/' + k, Object.assign({}, m, { pausa: null, pos: null, t: this.agora() - 1000 * (pos - (+m.ini || 0)), n: SV.uid() })); }
      let dur = 0; const st = this.yt[k]; try { dur = st && st.p ? st.p.getDuration() : 0; } catch {}
      return SV.db.set('sons/estado/' + k, Object.assign({}, m, { pausa: true, pos: Math.max(0, this.posDe(m, dur)), n: SV.uid() }));
    },
    repetir(k, on) { if (SV.isGM && this.estado[k] && this.estado[k].id) SV.db.update('sons/estado/' + k, { loop: !!on }); },
    parar(k, seco) { if (SV.isGM && SLOTS[k]) SV.db.set('sons/estado/' + k, seco ? { corte: true, t: this.agora(), n: SV.uid() } : { silencio: true, t: this.agora(), n: SV.uid() }); },
    cortar() { this.parar('musica', true); },
    narrar(on) { if (SV.isGM) SV.db.set('sons/estado/narrar', on ? true : null); },
    /* silêncio: música e ambientes somem devagar; efeitos, vozes e sons privados continuam */
    silencio() { if (SV.isGM) SV.db.update('sons/estado', { musica: { silencio: true, quieto: true, t: this.agora(), n: SV.uid() }, ambf: { silencio: true, t: this.agora(), n: SV.uid() }, loops: null, auto: null, quieto: true }); },
    /* pânico: tudo para (com fade de 1 s, ou seco), inclusive vozes e efeitos; nada volta sozinho */
    panico(seco) {
      if (!SV.isGM) return; const t = this.agora(), o = () => (seco ? { corte: true, t, n: SV.uid() } : { silencio: true, quieto: true, t, n: SV.uid() });
      for (const h of this.efeitos || []) h.then(x => x && x.fim(seco)); this.efeitos = [];
      return SV.db.update('sons/estado', { musica: o(), ambf: o(), voz: o(), loops: null, auto: null, efeito: null, narrar: null, quieto: true });
    },
    /* silêncio intencional: enquanto estiver ligado, nenhuma regra automática religa o som (o mestre decide quando o som volta) */
    quieto() { return !!(this.estado && this.estado.quieto); },
    voltarSom() { if (!SV.isGM) return; SV.db.set('sons/estado/quieto', null).then(() => { this.ultAuto = ''; this.autoAplica(); }); },
    /* volta para o ambiente do lugar: tira a música e reaplica os sons automáticos da cena */
    ambiente() { if (!SV.isGM) return; SV.db.update('sons/estado', { musica: { silencio: true, t: this.agora(), n: SV.uid() }, quieto: null }).then(() => { this.ultAuto = ''; this.autoAplica(); }); },
    /* ---------- som privado ---------- */
    tocaPriv() {
      const p = this.priv; if (!p || !p.n || p.n === this.ultimoPriv) return;
      this.ultimoPriv = p.n;
      /* texto: vale pelo número da mensagem (n), não pelo relógio; aparece uma vez por aparelho, mesmo se a aba estava em segundo plano */
      if (p.txt && SV.lab) {
        let visto = ''; try { visto = localStorage.getItem('sv-priv-n') || ''; } catch (e) {}
        if (visto === p.n) return;
        try { localStorage.setItem('sv-priv-n', p.n); } catch (e) {}
        if (p.id) { this.ctx(); this.toca(p.id, false, 1, this.efeG); }
        SV.lab.mostraTexto(p.txt, p.id);
        return;
      }
      /* só som: perde o sentido depois de um tempo; a janela é larga para tolerar relógios um pouco diferentes */
      if (Math.abs(Date.now() - (p.t || 0)) < 60000) { this.ctx(); this.toca(p.id, false, 1, this.efeG); SV.toast('Você ouve algo…'); }
    },
    /* o mestre toca para uma ou mais pessoas; ele também ouve, para acompanhar a cena */
    privado(uids, id) {
      if (!SV.isGM || !id) return;
      for (const u of [].concat(uids)) SV.db.set('sons_priv/' + u, { id, t: Date.now(), n: SV.uid() });
      this.ctx(); this.toca(id, false, 1, this.efeG);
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
    pararTudo() { if (SV.isGM) SV.db.update('sons/estado', { loops: null, auto: null }); },
    pararEfeito() { if (!SV.isGM) return; SV.db.set('sons/estado/efeito', null); for (const h of this.efeitos || []) h.then(x => x && x.fim()); this.efeitos = []; },
    async subir(file, tipo, nome) {
      if (!SV.isGM || !file) return null;
      const max = tipo === 'musica' || tipo === 'voz' ? 15 : 3;
      if (file.size > max * 1024 * 1024) { SV.toast('O arquivo passa de ' + max + ' MB. ' + (max > 3 ? 'Converta para MP3 de 128 kbps.' : 'Corte um trecho menor ou converta para MP3.'), 'err'); return null; }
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
      for (const k2 of Object.keys(SLOTS)) { const m = this.estado && this.estado[k2]; if (m && m.id === id) this.parar(k2, true); }
    }
  });
})();
