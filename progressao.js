/* São Valentim do Vale · PROGRESSÃO (fonte única de verdade)
   Decisão do Conselho aprovada pelo mestre em 16/12/2026. Lido por fichas.html, app.js e testes/gerar_regras.py
   (o gerador lê o JSON entre as marcas JSON e FIM logo abaixo; mantenha esse trecho como JSON puro).
   - perfil: níveis em que o personagem recebe 3 ofertas inéditas do próprio perfil e escolhe 1;
   - trilha: níveis em que escolhe 1 poder de trilha (livre entre os elegíveis);
   - faixa: categoria das ofertas de perfil em cada nível;
   - ben: o que cada nível dá (passos de atributo e de perícia, e de onde vem a habilidade);
   - tetoAtr / tetoPer: a partir de que nível cada dado vira o teto de GANHOS NOVOS (ficha que já passou mantém);
   - pvNivel / pdNivel: +máximo por nível (o atual sobe a mesma quantidade ao concluir: não é cura);
   - descansoPatamar: bônus da noite de sono por patamar (iniciante, veterano, elite, lenda). */
window.SV_PROG = /*JSON*/{
  "versao": 2,
  "nivelMax": 10,
  "perfil": [2, 3, 5, 7, 9, 10],
  "trilha": [4, 6, 8],
  "faixa": { "2": "iniciante", "3": "iniciante", "5": "veterano", "7": "elite", "9": "elite", "10": "elite" },
  "faixas": ["iniciante", "veterano", "elite"],
  "faixaNome": { "iniciante": "Iniciante", "veterano": "Veterano", "elite": "Elite" },
  "ben": {
    "2": { "hab": "perfil" },
    "3": { "per": 1, "hab": "perfil" },
    "4": { "atr": 1, "hab": "trilha" },
    "5": { "per": 1, "hab": "perfil" },
    "6": { "per": 2, "hab": "trilha" },
    "7": { "hab": "perfil" },
    "8": { "atr": 1, "per": 1, "hab": "trilha" },
    "9": { "hab": "perfil" },
    "10": { "atr": 1, "per": 1, "hab": "perfil" }
  },
  "tetoAtr": { "1": "d8", "4": "d10", "8": "d12" },
  "tetoPer": { "1": "d8", "3": "d10", "7": "d12" },
  "pvNivel": 1,
  "pdNivel": 1,
  "descansoPatamar": [0, 1, 2, 2],
  "prefixo": { "executor": "ex-", "analista": "an-", "vigilante": "vi-" }
}/*FIM*/;
(function (P) {
  /* teto vigente num nível: o maior dado cujo nível de liberação já foi alcançado */
  const teto = (tab, n) => { let t = 'd4'; for (const [k, d] of Object.entries(tab)) if (n >= +k) t = d; return t; };
  P.tetoAtrEm = n => teto(P.tetoAtr, n);
  P.tetoPerEm = n => teto(P.tetoPer, n);
  P.ehNivelPerfil = n => P.perfil.includes(+n);
  P.ehNivelTrilha = n => P.trilha.includes(+n);
  /* hash 32 bits (FNV-1a) e gerador mulberry32: o sorteio é sempre o mesmo para a mesma semente */
  P.hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  P.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* oferta guardada no banco como texto "|a|b|c|" (as regras só comparam texto) */
  P.lerOferta = s => typeof s === 'string' ? s.split('|').filter(Boolean) : [];
  P.textoOferta = ks => '|' + ks.join('|') + '|';
})(window.SV_PROG);
