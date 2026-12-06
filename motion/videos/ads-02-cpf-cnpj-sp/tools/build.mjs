// Gera index.html e compositions/*.html do anúncio "Ads 02 · CPF → CNPJ" (talking head 9:16, 58,4 s).
//
// Mesmo estilo aprovado no Ads 01 v5:
// - corte só nas pausas (tools/assemble.py), vídeo contínuo, cor original do Drive (HDR→SDR calibrado);
// - o apresentador fica em tela cheia o tempo todo (#vw), com zoom alternado a cada corte e punch-ins nas palavras
//   fortes; nada cobre o rosto: selos no topo (tc), cartões no terço inferior só quando o queixo fica acima (lc),
//   texto legal logo acima da legenda (lf), legenda palavra a palavra (cap);
// - hospitais: fachada REAL de cada um, no instante do nome, com o apresentador num círculo (hi + #sirC + #pipA):
//   Sírio-Libanês (vídeo do banco de vídeos), Alemão Oswaldo Cruz (foto enviada pelo cliente), São Luiz Itaim
//   (foto enviada pelo cliente);
// - cartão final com o apresentador no círculo (ec + #pipB);
// - cabeçalho fixo (hd): "PLANOS DE SAÚDE" + selo "EXCLUSIVO PARA CNPJ/MEI" + "a partir de 2 vidas · São Paulo";
// - trilha, voz e efeitos sonoros na raiz.
//
//   node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 1080, H = 1920, D = 58.4;
const WORDS = JSON.parse(readFileSync(join(ROOT, "tools/words.json"), "utf8"));
const HITS = JSON.parse(readFileSync(join(ROOT, "assets/audio/sfx_hits.json"), "utf8"));
const SEGS = JSON.parse(readFileSync(join(ROOT, "tools/timeline.json"), "utf8")).segments;
const r3 = (x) => Math.round(x * 1000) / 1000;
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9%]/g, "");
const find = (w, after = 0) => {
  const x = WORDS.find((o) => norm(o.word) === w && o.start >= after - 1e-3);
  if (!x) throw new Error(`palavra não encontrada: ${w} depois de ${after}`);
  return x;
};
const at = (w, after) => find(w, after).start;
const endOf = (w, after) => find(w, after).end;

// ───────────── tempos (absolutos, presos à fala) ─────────────
const T = {};
T.tem = at("tem"); T.cnpj = at("cnpj"); T.ainda = at("ainda"); T.paga = at("paga"); T.cpf = at("cpf");
T.jogando = at("jogando"); T.e1 = at("e", 7); T.explicar = at("explicar"); T.aqui = at("aqui"); T.paulo = at("paulo");
T.cnpj2 = at("cnpj", 10); T.mei = at("mei"); T.empresarial = at("empresarial"); T.duas = at("duas"); T.vidas = at("vidas");
T.e2 = at("e", 15.5); T.regras = at("regras"); T.preco = at("preco"); T.muitas = at("muitas"); T.conta = at("conta");
T.que = at("que", T.conta); T.sabia = at("sabia"); T.voceS = at("voce", 22); T.e3 = at("e", T.sabia); T.fraco = at("fraco");
T.da = at("da"); T.ao = at("ao"); T.sirio = at("siriolibanes"); T.hospital = at("hospital"); T.oswaldo = at("oswaldo");
T.sao2 = at("sao", 29); T.luiz = at("luiz"); T.dependendo = at("dependendo"); T.plano3 = endOf("plano", T.dependendo);
T.tele = at("telemedicina"); T.cobertura = at("cobertura"); T.nacional = at("nacional"); T.e4 = at("e", T.nacional);
T.reembolso = at("reembolso"); T.voce3 = at("voce", 36.4); T.voce4 = at("voce", T.voce3 + 0.5); T.familiares = at("familiares");
T.socios = at("socios"); T.colab = at("colaboradores"); T.tudo = at("tudo"); T.mesmo = at("mesmo"); T.e5 = at("e", 42.9);
T.excl = at("exclusivo"); T.cnpj4 = at("cnpj", T.excl); T.partir2 = at("partir", T.excl); T.duas2 = at("duas", T.excl); T.clique = at("clique");
T.formulario = at("formulario"); T.descubra = at("descubra"); T.economizar = at("economizar"); T.e6 = at("e", 51.4);
T.familia = at("familia"); T.empresa = at("empresa", T.familia); T.esta = at("esta", T.empresa); T.nossos = at("nossos"); T.fim = WORDS[WORDS.length - 1].end;

// tomadas no vídeo cortado: plano aberto (wide) ou selfie, com o ponto de zoom (rosto)
const TAKES = [[0, "wide", "50% 55%"], [7.567, "selfie", "50% 48%"], [15.666, "wide", "50% 32%"], [23.5, "selfie", "50% 46%"],
  [37.467, "selfie", "50% 46%"], [38.134, "wide", "50% 75%"], [51.534, "selfie", "50% 48%"]];
const takeAt = (t) => TAKES.filter(([t0]) => t0 <= t + 1e-6).pop();
const CUTS = SEGS.slice(1).map((s) => s.out_in);           // cortes de pausa

// janelas especiais
const HI = [r3(T.da - 0.1), r3(T.plano3 + 0.05)];          // hospitais em tela cheia ("Dá pra ter acesso…" → "…do plano")
const ENDC = r3(T.fim + 0.1);                               // cartão final

// ───────────── estilo ─────────────
const NAVY = "#0B1F3A", NAVY_D = "#071429", NAVY_DD = "#030A17", INK = "#0B1F3A";
const TEAL = "#14B8A6", TEAL_D = "#0F766E", MINT = "#99F6E4", ORANGE_D = "#C2410C", GREEN = "#16A34A", RED = "#DC2626";
const FONT_FILES = [
  ["Montserrat", 700, "Montserrat-700"], ["Montserrat", 800, "Montserrat-800"], ["Montserrat", 900, "Montserrat-900"],
  ["Poppins", 400, "Poppins-normal-400"], ["Poppins", 500, "Poppins-normal-500"], ["Poppins", 600, "Poppins-normal-600"],
  ["Poppins", 800, "Poppins-800"], ["Saira Semi Condensed", 700, "SairaSemiCondensed-normal-700"],
  ["Saira Semi Condensed", 800, "SairaSemiCondensed-normal-800"],
];
const FONTS = FONT_FILES.map(([f, w, file]) =>
  `@font-face{font-family:"${f}";font-weight:${w};font-style:normal;font-display:block;src:url("assets/fonts/${file}.woff2") format("woff2");}`).join("\n");

const OBS = {
  rede: "A rede credenciada pode variar conforme plano contratado.",
  disp: "Consulte a disponibilidade da rede hospitalar.",
  eleg: "Consulte condições e elegibilidade.",
  analise: "Condições sujeitas à análise comercial.",
  faixa: "Valores sujeitos à faixa etária e região.",
  ref: "Valores referenciais sujeitos às regras da operadora.",
  perfil: "Os valores podem variar conforme perfil do beneficiário.",
  cob: "Cobertura e rede sujeitas à modalidade contratada.",
  img: "Imagem meramente ilustrativa.",
};
const RANKING = "*Ranking: Newsweek/Statista, World's Best Hospitals 2026, Brasil.";
const LEGAL_FIM = [
  "Planos de saúde empresariais para CNPJ/MEI, a partir de 2 vidas. Hospitais citados como exemplos de rede, conforme o plano.",
  OBS.eleg, OBS.analise, OBS.ref, OBS.faixa, OBS.perfil, OBS.rede, OBS.disp, OBS.cob, OBS.img,
].join(" ");

const ICON = {
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l8 3v6c0 5-3.4 8.8-8 10-4.6-1.2-8-5-8-10v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`,
  hosp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v6M9 10h6M10 21v-4h4v4"/></svg>`,
  refund: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v10M14.5 9.5c0-1.4-1.1-2-2.5-2s-2.5.7-2.5 2 1.1 1.8 2.5 2.1 2.5.8 2.5 2.2-1.1 2-2.5 2-2.5-.6-2.5-2"/></svg>`,
  down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><path d="M12 7.5v5M9.5 10h5"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 7.5V6a2 2 0 0 1 2-2h10v3.5"/><path d="M16 13.5h4"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.5s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5"/></svg>`,
  brief: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>`,
  team: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.8"/><path d="M16 14.2c3 .2 5.5 2.3 5.5 5.3"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 3c0 5.9-8 10.5-8 10.5z"/></svg>`,
  form: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/></svg>`,
  swap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>`,
};
const icon = (k, size, color) => `<span class="ic" style="width:${size}px;height:${size}px;color:${color}">${ICON[k]}</span>`;

function sceneFile(id, css, body, js) {
  return `<template>
  <style>
${FONTS}
#root{position:absolute;inset:0;overflow:visible;font-family:"Poppins",Arial,sans-serif;color:#fff;}
.ic{display:inline-flex;}
.ic svg{width:100%;height:100%;}
.wcard{background:#fff;color:${INK};border-radius:28px;box-shadow:0 18px 44px rgba(2,8,20,.45);}
.tdot{border-radius:50%;background:${TEAL_D};display:flex;align-items:center;justify-content:center;flex:none;}
.chip{display:flex;align-items:center;gap:14px;height:84px;padding:0 34px 0 12px;border-radius:44px;background:#fff;color:${INK};border:3px solid #fff;font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:46px;line-height:1;text-transform:uppercase;white-space:nowrap;box-shadow:0 14px 34px rgba(2,8,20,.45);}
.chip .cd{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;background:${TEAL_D};}
.chip.or{background:${ORANGE_D};color:#fff;} .chip.or .cd{background:#fff;}
.chip.rd{background:${RED};color:#fff;} .chip.rd .cd{background:#fff;}
.chip.gr{background:${GREEN};color:#fff;} .chip.gr .cd{background:#fff;}
.chip.nv{background:${NAVY};color:#fff;border-color:rgba(153,246,228,.85);} .chip.nv .cd{background:${TEAL};}
${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${js}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}

const scenes = [];
function addScene(id, st, dur, css, body, js, { track = 3, kind = "graphics", z = 3 } = {}) {
  writeFileSync(join(ROOT, "compositions", `${id}.html`), sceneFile(id, css, body, js));
  scenes.push({ id, st: r3(st), dur: r3(dur), track, kind, z });
}
const popIn = (sel, t, { s = 0.6, d = 0.4 } = {}) =>
  `    tl.fromTo("${sel}",{opacity:0,scale:${s}},{opacity:1,scale:1,duration:${d},ease:"back.out(1.9)"},${r3(Math.max(0, t))});`;
const fadeUp = (sel, t, { y = 40, d = 0.38 } = {}) =>
  `    tl.fromTo("${sel}",{opacity:0,y:${y}},{opacity:1,y:0,duration:${d},ease:"power3.out"},${r3(Math.max(0, t))});`;
const stamp = (sel, t, from = 1.9) => [
  `    tl.fromTo("${sel}",{opacity:0,scale:${from}},{opacity:1,scale:1,duration:0.2,ease:"power4.in"},${r3(Math.max(0, t))});`,
  `    tl.fromTo("${sel}",{x:0},{keyframes:[{x:-9,duration:0.04},{x:7,duration:0.04},{x:-3,duration:0.04},{x:0,duration:0.05}],immediateRender:false},${r3(t + 0.2)});`,
].join("\n");
const bump = (sel, t, s = 1.1) =>
  `    tl.fromTo("${sel}",{scale:1},{scale:${s},duration:0.14,ease:"power2.out",yoyo:true,repeat:1,immediateRender:false},${r3(t)});`;

mkdirSync(join(ROOT, "compositions"), { recursive: true });

// ═════════════ hd · cabeçalho fixo ═════════════
{
  const css = `
#hd-band{position:absolute;left:0;width:${W}px;top:240px;display:flex;justify-content:center;}
#hd-band>div{position:relative;overflow:hidden;padding:10px 38px 12px;border-radius:14px;background:${TEAL_D};color:#fff;font-family:"Montserrat",Arial,sans-serif;font-weight:900;font-size:62px;line-height:1;letter-spacing:.01em;white-space:nowrap;box-shadow:0 12px 32px rgba(2,8,20,.4);border:3px solid rgba(255,255,255,.9);}
#hd-sweep{position:absolute;top:-20px;left:-160px;width:110px;height:140px;background:linear-gradient(90deg,rgba(153,246,228,0),rgba(153,246,228,.75),rgba(153,246,228,0));}
#hd-seal{position:absolute;left:0;width:${W}px;top:342px;display:flex;justify-content:center;}
#hd-seal>div{display:flex;align-items:center;gap:14px;padding:9px 30px 9px 10px;border-radius:60px;background:${NAVY};border:3px solid #fff;color:#fff;font-family:"Montserrat",Arial,sans-serif;font-weight:900;font-size:39px;line-height:1;white-space:nowrap;box-shadow:0 12px 32px rgba(2,8,20,.45);}
#hd-seal .sh{width:58px;height:58px;border-radius:50%;background:${TEAL};display:flex;align-items:center;justify-content:center;}
#hd-sub{position:absolute;left:0;width:${W}px;top:426px;display:flex;justify-content:center;}
#hd-sub>div{padding:6px 24px 7px;border-radius:26px;background:rgba(3,10,23,.86);border:2px solid rgba(255,255,255,.75);font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:28px;line-height:1.25;white-space:nowrap;}`;
  const body = `
    <div id="hd-band"><div id="hd-bandi" data-layout-allow-overflow>PLANOS DE SAÚDE<span id="hd-sweep" data-layout-ignore aria-hidden="true"></span></div></div>
    <div id="hd-seal"><div id="hd-seali"><span class="sh">${icon("shield", 34, "#fff")}</span>EXCLUSIVO PARA CNPJ/MEI</div></div>
    <div id="hd-sub"><div id="hd-subi">a partir de 2 vidas · São Paulo</div></div>`;
  const js = [
    `    tl.fromTo("#hd-sweep",{x:0},{x:${W},duration:0.9,ease:"power2.inOut"},0.45);`,
    `    tl.fromTo("#hd-sweep",{x:0},{x:${W},duration:0.9,ease:"power2.inOut",immediateRender:false},${r3(ENDC + 0.4)});`,
    ...[T.cnpj, T.cnpj2, T.cnpj4].map((t) => bump("#hd-seali", t - 0.04, 1.12)),
    ...[T.duas, T.duas2].map((t) => bump("#hd-subi", t - 0.04, 1.15)),
  ].join("\n");
  addScene("hd", 0, D, css, body, js, { track: 6, z: 6 });
}

// ═════════════ tc · selos no topo (logo abaixo do cabeçalho; não cobrem o rosto) ═════════════
const C_CLIQUE = r3(T.clique - 0.08), C_DESC = r3(T.descubra - 0.1), C_E6 = r3(T.e6 - 0.05);
{
  const TOP = 488;
  const C = [];   // [id, início, fim, html, entrada]
  const chip = (cls, ic, icColor, txt, id) => `<div class="chip ${cls}" id="${id}"><span class="cd">${icon(ic, 38, icColor)}</span>${txt}</div>`;
  const j1 = r3(T.jogando - 0.1), x1 = r3(T.e1 - 0.05), sp = r3(T.aqui - 0.08), cn = r3(T.cnpj2 - 0.1), em = r3(T.empresarial - 0.1),
    dv = r3(T.duas - 0.1), l1 = r3(T.e2 + 0.7), qu = r3(T.que - 0.08), sb = r3(T.voceS - 0.08), e3 = r3(T.e3 - 0.05),
    s2 = r3(T.voce3 - 0.08), v4 = r3(T.voce4 - 0.05), tu = r3(T.tudo - 0.08), e5 = r3(T.e5 - 0.08), fa = r3(T.familia - 0.12),
    no = r3(T.esta - 0.1);
  C.push(["c1", 0.15, j1, chip("", "brief", "#fff", "Tem CNPJ?", "c1i"), "pop"]);
  C.push(["c2", j1, x1, chip("or", "wallet", ORANGE_D, "Dinheiro fora todo mês", "c2i"), "stamp"]);
  C.push(["c3", x1, sp, chip("nv", "info", "#fff", "Vou te explicar por quê", "c3i"), "pop"]);
  C.push(["c4", sp, cn, chip("", "pin", "#fff", "Aqui em São Paulo", "c4i"), "pop"]);
  C.push(["c5", cn, em, chip("", "check", "#fff", "CNPJ ou até MEI", "c5i"), "pop"]);
  C.push(["c6", em, dv, chip("nv", "brief", "#fff", "Plano empresarial", "c6i"), "pop"]);
  C.push(["c7", dv, l1, chip("or", "team", ORANGE_D, "A partir de 2 vidas", "c7i"), "stamp"]);
  C.push(["c8", qu, sb, chip("nv", "swap", "#fff", "Que o plano individual", "c8i"), "pop"]);
  C.push(["c9", sb, e3, chip("nv", "info", "#fff", "Você sabia?", "c9i"), "pop"]);
  C.push(["c10", e3, HI[0], chip("gr", "shield", GREEN, "E não é plano fraco!", "c10i"), "stamp"]);
  C.push(["c11", s2, v4, chip("nv", "info", "#fff", "Você sabia?", "c11i"), "pop"]);
  C.push(["c12", tu, e5, chip("gr", "brief", GREEN, "Tudo no mesmo CNPJ", "c12i"), "stamp"]);
  C.push(["c13", C_CLIQUE, C_DESC, chip("nv", "down", "#fff", "Clique no botão abaixo", "c13i"), "pop"]);
  C.push(["c14", C_DESC, C_E6, chip("or", "wallet", ORANGE_D, "Quanto dá pra economizar?", "c14i"), "pop"]);
  C.push(["c15", C_E6, fa, chip("nv", "bell", "#fff", "Não se esqueça", "c15i"), "pop"]);
  C.push(["c16", fa, no,
    `<div class="chip" id="c16a"><span class="cd">${icon("heart", 38, "#fff")}</span>Sua família</div><div class="chip" id="c16b"><span class="cd">${icon("brief", 38, "#fff")}</span>Sua empresa</div>`, "pair"]);
  C.push(["c17", no, ENDC, chip("gr", "shield", GREEN, "Em nossos planos", "c17i"), "stamp"]);
  const css = `.tc{position:absolute;left:0;width:${W}px;top:${TOP}px;display:flex;justify-content:center;gap:16px;}`;
  let body = "";
  const js = [];
  C.forEach(([id, a, b, html, kind]) => {
    a = r3(a); b = r3(b);
    body += `\n    <div class="tc clip" id="${id}" data-start="${a}" data-duration="${r3(b - a)}" data-track-index="0">${html}</div>`;
    if (kind === "stamp") js.push(stamp(`#${id}i`, a));
    else if (kind === "pop") js.push(popIn(`#${id}i`, a, { s: 0.5, d: 0.34 }));
    else if (kind === "pair") {
      js.push(popIn("#c16a", a, { s: 0.5, d: 0.34 }));
      js.push(popIn("#c16b", T.empresa - 0.12, { s: 0.5, d: 0.34 }));
    }
  });
  js.push(bump("#c1i", T.cnpj - 0.04, 1.1));
  js.push(bump("#c5i", T.mei - 0.04, 1.1));
  addScene("tc", 0, D, css, body, js.join("\n"), { track: 4, z: 5 });
}

// ═════════════ lc · cartões no terço inferior (só quando o queixo fica acima: o rosto fica livre) ═════════════
const L_EXCL = r3(T.e5 - 0.08);
{
  const TOP = 1258;
  const L = [];   // [id, início, fim, html, animações]
  const p0 = r3(T.paga - 0.1), x0 = r3(T.e1 - 0.05);
  L.push(["l0", p0, x0, `
      <div class="lcard wcard" id="l0c"><span class="tdot" style="width:80px;height:80px;background:${RED}">${icon("wallet", 46, "#fff")}</span>
        <div><b class="lt">Plano de saúde no CPF</b><i class="lk2">pago como pessoa física</i></div>
        <span class="xx" id="l0x">${icon("x", 54, "#fff")}</span></div>`,
  [popIn("#l0c", p0, { s: 0.7, d: 0.4 }), stamp("#l0x", T.cpf - 0.02, 2.4),
    `    tl.fromTo("#l0c",{x:0},{keyframes:[{x:-12,duration:0.05},{x:10,duration:0.05},{x:-5,duration:0.05},{x:0,duration:0.06}],immediateRender:false},${r3(T.jogando)});`]]);
  const e2 = r3(T.e2 - 0.05), qu = r3(T.voceS - 0.1);
  L.push(["l1", e2, qu, `
      <div class="lcard wcard" id="l1c"><span class="tdot" style="width:80px;height:80px">${icon("brief", 46, "#fff")}</span>
        <div><b class="lt">Plano empresarial</b><div class="mini"><span id="l1a">${icon("check", 24, GREEN)}outras regras de preço</span><span id="l1b">${icon("check", 24, GREEN)}muitas vezes mais em conta</span></div></div></div>`,
  [popIn("#l1c", e2, { s: 0.7, d: 0.4 }), popIn("#l1a", T.regras - 0.1, { s: 0.5, d: 0.3 }), popIn("#l1b", T.muitas - 0.1, { s: 0.5, d: 0.3 }),
    bump("#l1b", T.conta - 0.05, 1.08)]]);
  const BEN = [["phone", "Telemedicina<br>24 horas", "", T.tele], ["globe", "Cobertura<br>nacional", "", T.cobertura],
    ["refund", "Reembolso", "em várias categorias", T.reembolso]];
  const b0 = r3(HI[1]), b1 = r3(T.voce3 - 0.08);
  L.push(["l2", b0, b1, `
      <div class="bens">${BEN.map(([ic, t, sm], i) => `<div class="ben wcard" id="l2b${i}"><span class="tdot" style="width:50px;height:50px">${icon(ic, 30, "#fff")}</span><b>${t}</b>${sm ? `<small>${sm}</small>` : ""}<span class="ok" id="l2k${i}">${icon("check", 26, "#fff")}</span></div>`).join("")}</div>`,
  BEN.flatMap(([, , , t], i) => [
    `    tl.fromTo("#l2b${i}",{opacity:0,y:70,rotationX:-60,transformPerspective:900},{opacity:1,y:0,rotationX:0,duration:0.42,ease:"back.out(1.5)"},${r3(Math.max(b0 + 0.02, t - 0.25))});`,
    popIn(`#l2k${i}`, t + 0.15, { s: 0.2, d: 0.3 }),
  ])]);
  const PEO = [["user", "Você", T.voce4], ["heart", "Familiares", T.familiares], ["team", "Sócios", T.socios], ["brief", "Colaboradores", T.colab]];
  const q0 = r3(T.voce4 - 0.12);
  L.push(["l3", q0, L_EXCL, `
      <div class="peo">${PEO.map(([ic, t], i) => `<div class="pe wcard" id="l3p${i}"><span class="tdot" style="width:58px;height:58px">${icon(ic, 34, "#fff")}</span><b>${t}</b></div>`).join("")}</div>`,
  [...PEO.map(([, , t], i) => `    tl.fromTo("#l3p${i}",{opacity:0,y:60,scale:0.8},{opacity:1,y:0,scale:1,duration:0.36,ease:"back.out(1.7)"},${r3(Math.max(q0 + 0.02, t - 0.12))});`),
    ...PEO.map((_, i) => bump(`#l3p${i}`, T.mesmo + i * 0.06, 1.06))]]);
  L.push(["l4", L_EXCL, C_CLIQUE, `
      <div class="lcard wcard" id="l4c" style="box-shadow:0 18px 44px rgba(2,8,20,.45),0 0 0 7px rgba(20,184,166,.55)"><span class="tdot" style="width:88px;height:88px">${icon("shield", 52, "#fff")}</span>
        <div><i class="lk">Exclusivo para</i><b class="lt" style="font-size:58px;color:${TEAL_D}">CNPJ/MEI</b></div>
        <span class="vid" id="l4v">A partir de<br><b>2 vidas</b></span></div>`,
  [stamp("#l4c", L_EXCL, 1.6), bump("#l4c", T.cnpj4 - 0.04, 1.05), stamp("#l4v", T.partir2 - 0.1, 2.2), bump("#l4v", T.duas2 - 0.04, 1.12)]]);
  L.push(["l5", C_CLIQUE, C_E6, `
      <div class="lcard wcard" id="l5c" style="box-shadow:0 20px 44px rgba(2,8,20,.5),0 0 0 7px rgba(20,184,166,.5)"><span class="tdot" style="width:84px;height:84px">${icon("form", 50, "#fff")}</span>
        <div><b class="lt" style="color:${TEAL_D}">Solicite sua cotação</b><i class="lk2">Preencha o formulário</i></div></div><span id="l5r"></span>`,
  [popIn("#l5c", C_CLIQUE + 0.03, { s: 0.7, d: 0.42 }),
    `    tl.fromTo("#l5c",{scale:1},{scale:0.95,duration:0.1,ease:"power2.out",yoyo:true,repeat:1,immediateRender:false},${r3(T.formulario - 0.05)});`,
    `    tl.fromTo("#l5r",{opacity:0.9,scale:0.4},{opacity:0,scale:4,duration:0.6,ease:"power2.out",immediateRender:false},${r3(T.formulario - 0.02)});`,
    bump("#l5c", T.economizar - 0.05, 1.05)]]);
  const css = `
.lc{position:absolute;left:0;width:${W}px;top:${TOP}px;height:130px;}
.lcard{position:absolute;left:70px;width:940px;height:130px;display:flex;align-items:center;gap:24px;padding:0 30px;}
.lt{display:block;font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:50px;line-height:1;text-transform:uppercase;color:${INK};white-space:nowrap;}
.lk{display:block;font-style:normal;font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:32px;text-transform:uppercase;color:${INK};}
.lk2{display:block;font-style:normal;font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:28px;color:#475569;margin-top:6px;white-space:nowrap;}
.mini{display:flex;gap:18px;margin-top:8px;}
.mini span{display:flex;align-items:center;gap:5px;font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:23px;color:#334155;white-space:nowrap;}
.xx{margin-left:auto;width:84px;height:84px;border-radius:50%;background:${RED};display:flex;align-items:center;justify-content:center;flex:none;box-shadow:0 8px 20px rgba(220,38,38,.45);}
.vid{margin-left:auto;text-align:center;padding:10px 18px;border-radius:20px;background:${ORANGE_D};color:#fff;font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:24px;line-height:1.1;}
.vid b{display:block;font-family:"Montserrat",Arial,sans-serif;font-weight:900;font-size:36px;}
.bens{position:absolute;left:60px;width:960px;top:0;display:flex;gap:18px;}
.ben{position:relative;flex:1;height:130px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:0 10px;}
.ben b{font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:27px;line-height:1.02;text-transform:uppercase;text-align:center;color:${INK};}
.ben small{font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:22px;color:${TEAL_D};}
.ben .ok{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:50%;background:${GREEN};display:flex;align-items:center;justify-content:center;}
.peo{position:absolute;left:50px;width:980px;top:0;display:flex;gap:14px;}
.pe{flex:1;height:130px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;}
.pe b{font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:27px;line-height:1;text-transform:uppercase;color:${INK};white-space:nowrap;}
#l5r{position:absolute;left:500px;top:25px;width:80px;height:80px;border-radius:50%;border:5px solid ${TEAL};opacity:0;}`;
  let body = "";
  const js = [];
  L.forEach(([id, a, b, html, tw]) => {
    a = r3(a); b = r3(b);
    body += `\n    <div class="lc clip" id="${id}" data-start="${a}" data-duration="${r3(b - a)}" data-track-index="0">${html}\n    </div>`;
    js.push(...tw);
    js.push(`    tl.to("#${id}",{opacity:0,y:30,duration:0.18,ease:"power2.in"},${r3(b - 0.2)});`);
  });
  addScene("lc", 0, D, css, body, js.join("\n"), { track: 3, z: 5 });
}

// ═════════════ hi · hospitais: fachada real de cada um, no instante em que o nome é falado ═════════════
// Só imagens do hospital certo:
// - Sírio-Libanês: vídeo real da entrada com o letreiro "HOSPITAL SÍRIO-LIBANÊS" (banco de vídeos, uso autorizado pelo
//   cliente). Como é vídeo, o cartão dele fica na raiz (#sirC), por cima desta cena, com a mesma animação;
// - Alemão Oswaldo Cruz: foto da Unidade Paulista, com o letreiro "OSWALDO CRUZ Hospital Alemão" (enviada pelo cliente);
// - São Luiz Itaim: foto do prédio com o logo e o letreiro (enviada pelo cliente).
// As fotos ganham movimento de câmera (aproximação lenta + deslize), como um plano de vídeo.
const HOS = [
  { n: "Sírio-Libanês", fs: 80, t: T.sirio, video: "assets/video/sirio-fachada.mp4", sub: "Bela Vista · São Paulo", tag: "2º melhor hospital do Brasil*" },
  { n: "Oswaldo Cruz", fs: 86, t: T.hospital, img: "assets/img/oswaldo-cruz-paulista.jpg", pos: "50% 50%", org: "45% 58%",
    sub: "Hospital Alemão · Unidade Paulista", tag: "3º melhor hospital do Brasil*" },
  { n: "São Luiz", fs: 96, t: T.sao2, img: "assets/img/sao-luiz-itaim.jpg", pos: "50% 10%", org: "40% 20%", sub: "Unidade Itaim · São Paulo" },
];
const HP = { left: 60, top: 558, w: 960, h: 640 };          // cartão da fachada
const SIR_IN = r3(HI[0] + 0.42), SIR_OUT = r3(T.hospital - 0.24);
const hpCss = (sel) => `
${sel}{position:absolute;left:${HP.left}px;top:${HP.top}px;width:${HP.w}px;height:${HP.h}px;border-radius:32px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(2,8,20,.6),0 0 0 6px #fff;}
${sel} .gr{position:absolute;left:0;right:0;bottom:0;height:290px;background:linear-gradient(180deg,rgba(3,10,23,0),rgba(3,10,23,.88));}
${sel} .nm{position:absolute;left:40px;bottom:30px;width:880px;}
${sel} .nm b{display:block;font-family:"Montserrat",Arial,sans-serif;font-weight:900;line-height:1;color:#fff;letter-spacing:-.01em;white-space:nowrap;text-shadow:0 6px 24px rgba(0,0,0,.45);}
${sel} .nm i{display:flex;align-items:center;gap:10px;margin-top:10px;font-style:normal;font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:28px;color:${MINT};white-space:nowrap;}
${sel} .tag{position:absolute;left:34px;top:30px;display:flex;align-items:center;gap:10px;padding:8px 22px 8px 10px;border-radius:30px;background:${TEAL_D};color:#fff;font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:31px;line-height:1;text-transform:uppercase;white-space:nowrap;box-shadow:0 10px 26px rgba(2,8,20,.45);}
${sel} .tag .cd{width:42px;height:42px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;}
${sel} .sw{position:absolute;top:-60px;left:-260px;width:160px;height:760px;transform:rotate(18deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0));}`;
const hpInner = (h, i) => `<span class="gr"></span><span class="sw" id="hs${i}"></span>
      ${h.tag ? `<span class="tag" id="ht${i}"><span class="cd">${icon("star", 26, TEAL_D)}</span>${h.tag}</span>` : ""}
      <div class="nm"><b style="font-size:${h.fs}px">${h.n}</b><i>${icon("info", 26, MINT)}${h.sub}</i></div>`;
{
  const [st, et] = HI;
  const L = (t) => r3(t - st);
  const d = et - st;
  const css = `
#hi-all{position:absolute;inset:0;}
#hi-bg{position:absolute;inset:0;background:radial-gradient(110% 60% at 50% 38%, #17406E 0%, ${NAVY} 45%, ${NAVY_DD} 100%);}
#hi-grid{position:absolute;inset:0;opacity:.7;background-image:linear-gradient(rgba(153,246,228,.07) 2px, transparent 2px),linear-gradient(90deg, rgba(153,246,228,.07) 2px, transparent 2px);background-size:60px 60px;}
#hi-t{position:absolute;left:0;width:${W}px;top:494px;text-align:center;font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:40px;letter-spacing:.06em;text-transform:uppercase;color:${MINT};}
${hpCss(".hp")}
.hp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
#hi-dep{position:absolute;left:66px;top:1222px;display:flex;}
#hi-dep>div{display:flex;align-items:center;gap:12px;height:72px;padding:0 30px 0 10px;border-radius:40px;background:${ORANGE_D};font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:40px;text-transform:uppercase;white-space:nowrap;box-shadow:0 14px 34px rgba(2,8,20,.5);}
#hi-dep .cd{width:54px;height:54px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;}
#hi-lg{position:absolute;left:66px;width:690px;top:1312px;text-align:left;font-family:"Poppins",Arial,sans-serif;font-weight:500;font-size:19px;line-height:1.3;color:rgba(255,255,255,.92);}`;
  const body = `
    <div id="hi-all">
    <div id="hi-bg"></div><div id="hi-grid"></div>
    <div id="hi-t">Hospitais de primeira linha em SP</div>
    ${HOS.map((h, i) => (h.img ? `<div class="hp" id="hc${i}"><img id="hm${i}" src="${h.img}" style="object-position:${h.pos};transform-origin:${h.org}" alt="">${hpInner(h, i)}</div>` : "")).join("\n    ")}
    <div id="hi-dep"><div id="hi-depi"><span class="cd">${icon("info", 36, ORANGE_D)}</span>Dependendo do plano</div></div>
    <div id="hi-lg">${OBS.rede} ${OBS.disp} ${OBS.img} ${RANKING}</div>
    </div>`;
  const js = [
    `    tl.fromTo("#hi-all",{clipPath:"circle(0% at 50% 62%)"},{clipPath:"circle(150% at 50% 62%)",duration:0.45,ease:"power3.inOut"},0);`,
    fadeUp("#hi-t", 0.2, { y: 24 }),
    `    tl.fromTo("#hi-lg",{opacity:0},{opacity:1,duration:0.3},0.3);`,
    ...HOS.flatMap((h, i) => {
      if (!h.img) return [];
      const t0 = L(h.t - 0.22);
      const last = i === HOS.length - 1;
      const t1 = last ? r3(d - 0.4) : L(HOS[i + 1].t - 0.24);
      const out = [
        `    tl.fromTo("#hc${i}",{opacity:0,x:520,rotationY:-35,scale:0.92,transformPerspective:1400},{opacity:1,x:0,rotationY:0,scale:1,duration:0.36,ease:"back.out(1.3)"},${t0});`,
        `    tl.fromTo("#hs${i}",{x:0},{x:1500,duration:0.7,ease:"power2.inOut"},${r3(t0 + 0.25)});`,
        `    tl.fromTo("#hm${i}",{scale:1.02,x:${i % 2 ? 26 : -22}},{scale:1.15,x:${i % 2 ? -26 : 22},duration:${r3(t1 - t0 + 0.3)},ease:"none"},${t0});`,
      ];
      if (h.tag) out.push(popIn(`#ht${i}`, t0 + 0.3, { s: 0.5, d: 0.32 }));
      if (!last) out.push(`    tl.to("#hc${i}",{opacity:0,x:-520,rotationY:35,scale:0.92,duration:0.24,ease:"power2.in"},${t1});`);
      return out;
    }),
    stamp("#hi-depi", L(T.dependendo + 0.08), 1.8),
    `    tl.to("#hi-all",{clipPath:"circle(0% at 50% 62%)",duration:0.4,ease:"power3.inOut"},${r3(d - 0.4)});`,
  ].join("\n");
  addScene("hi", st, d, css, body, js, { track: 2, z: 4 });
}

// ═════════════ ec · cartão final ═════════════
const PIPB = { size: 300, left: (W - 300) / 2, top: 985 };
{
  const st = ENDC;
  const RECAP = [["hosp", "Hospitais de<br>primeira linha*"], ["phone", "Telemedicina<br>24 horas"], ["refund", "Reembolso<br>em categorias"]];
  const css = `
#ec-all{position:absolute;inset:0;}
#ec-bg{position:absolute;inset:0;background:radial-gradient(110% 60% at 50% 38%, #17406E 0%, ${NAVY} 45%, ${NAVY_DD} 100%);}
#ec-grid{position:absolute;inset:0;opacity:.7;background-image:linear-gradient(rgba(153,246,228,.07) 2px, transparent 2px),linear-gradient(90deg, rgba(153,246,228,.07) 2px, transparent 2px);background-size:60px 60px;}
#ec-bt{position:absolute;left:90px;width:900px;top:520px;height:156px;border-radius:40px;display:flex;align-items:center;gap:26px;padding:0 38px;box-shadow:0 20px 44px rgba(2,8,20,.5),0 0 0 7px rgba(20,184,166,.5);}
#ec-bt .tdot{width:100px;height:100px;}
#ec-bt b{display:block;font-family:"Montserrat",Arial,sans-serif;font-weight:900;font-size:52px;line-height:1.02;color:${TEAL_D};}
#ec-bt i{display:block;font-style:normal;font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:30px;color:#475569;margin-top:6px;}
#ec-req{position:absolute;left:0;width:${W}px;top:700px;display:flex;justify-content:center;}
#ec-req>div{display:flex;align-items:center;gap:12px;padding:8px 26px 8px 10px;border-radius:40px;background:rgba(3,10,23,.85);border:2px solid rgba(153,246,228,.75);font-family:"Poppins",Arial,sans-serif;font-weight:600;font-size:30px;white-space:nowrap;}
#ec-req .ok{width:48px;height:48px;border-radius:50%;background:${GREEN};display:flex;align-items:center;justify-content:center;}
.ec-rc{position:absolute;top:788px;width:292px;height:164px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;}
.ec-rc .tdot{width:66px;height:66px;}
.ec-rc b{font-family:"Saira Semi Condensed",Arial,sans-serif;font-weight:800;font-size:27px;line-height:1.02;text-transform:uppercase;text-align:center;color:${INK};}
#ec-lg{position:absolute;left:90px;width:${W - 180}px;top:1318px;text-align:center;font-family:"Poppins",Arial,sans-serif;font-weight:500;font-size:19px;line-height:1.32;color:rgba(255,255,255,.92);}`;
  const body = `
    <div id="ec-all">
    <div id="ec-bg"></div><div id="ec-grid"></div>
    <div id="ec-bt" class="wcard"><span class="tdot">${icon("form", 58, "#fff")}</span><div><b>SOLICITE SUA COTAÇÃO</b><i>Preencha o formulário</i></div></div>
    <div id="ec-req"><div><span class="ok">${icon("check", 30, "#fff")}</span>Exclusivo para CNPJ/MEI · a partir de 2 vidas</div></div>
    ${RECAP.map(([ic, txt], i) => `<div class="ec-rc wcard" id="ec-rc${i}" style="left:${76 + i * 316}px"><span class="tdot">${icon(ic, 40, "#fff")}</span><b>${txt}</b></div>`).join("\n    ")}
    <div id="ec-lg">${LEGAL_FIM} *Rede, telemedicina e reembolso conforme o plano contratado. ${RANKING.slice(1)}</div>
    </div>`;
  const js = [
    `    tl.fromTo("#ec-all",{clipPath:"circle(0% at 50% 62%)"},{clipPath:"circle(150% at 50% 62%)",duration:0.5,ease:"power3.inOut"},0);`,
    popIn("#ec-bt", 0.25, { s: 0.7, d: 0.45 }),
    fadeUp("#ec-req", 0.45, { y: 24 }),
    ...RECAP.map((_, i) => `    tl.fromTo("#ec-rc${i}",{opacity:0,y:50},{opacity:1,y:0,duration:0.36,ease:"back.out(1.6)"},${r3(0.55 + i * 0.1)});`),
    `    tl.fromTo("#ec-lg",{opacity:0},{opacity:1,duration:0.3},0.5);`,
    `    tl.fromTo("#ec-bt",{scale:1},{scale:1.04,duration:0.35,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false},1.2);`,
  ].join("\n");
  addScene("ec", st, D - st, css, body, js, { track: 2, z: 4 });
}

// ═════════════ lf · texto legal logo acima da legenda ═════════════
{
  const WIN = [
    [0.3, T.e1 - 0.05, `${OBS.eleg} ${OBS.analise}`],                       // CNPJ, plano no CPF
    [T.e1 - 0.05, T.e2 - 0.05, `${OBS.eleg} ${OBS.faixa}`],                 // CNPJ/MEI, a partir de 2 vidas
    [T.e2 - 0.05, T.voceS - 0.08, `${OBS.ref} ${OBS.faixa}`],              // regras de preço, mais em conta
    [T.voceS - 0.08, HI[0], `${OBS.cob} ${OBS.eleg}`],                     // não é plano fraco
    [HI[1], T.voce3 - 0.08, `${OBS.cob} ${OBS.eleg}`],                     // telemedicina, cobertura, reembolso
    [T.voce3 - 0.08, L_EXCL, `${OBS.eleg} ${OBS.analise}`],                // família, sócios, colaboradores
    [L_EXCL, C_CLIQUE, `${OBS.eleg} ${OBS.faixa}`],                        // exclusivo CNPJ/MEI, 2 vidas (uma linha: há cartão embaixo)
    [C_CLIQUE, C_E6, `${OBS.ref} ${OBS.faixa}`],                           // quanto dá pra economizar
    [C_E6, ENDC, `${OBS.eleg} ${OBS.cob}`],                                // família ou empresa
  ];
  const css = `
.lf{position:absolute;left:0;width:${W}px;bottom:${H - 1433}px;display:flex;justify-content:center;}
.lf>div{max-width:920px;padding:6px 18px;border-radius:12px;background:rgba(3,10,23,.78);text-align:center;font-family:"Poppins",Arial,sans-serif;font-weight:500;font-size:19px;line-height:1.3;color:#fff;}`;
  const body = WIN.map(([a, b, txt], i) => `
    <div class="lf clip" id="lf-${i}" data-start="${r3(a)}" data-duration="${r3(b - a)}" data-track-index="0"><div id="lf-${i}i">${txt}</div></div>`).join("");
  const js = WIN.map(([a], i) => `    tl.fromTo("#lf-${i}i",{opacity:0},{opacity:1,duration:0.25},${r3(a)});`).join("\n");
  addScene("lf", 0, D, css, body, js, { track: 7, z: 6 });
}

// ═════════════ cap · legendas palavra a palavra ═════════════
{
  const EMPH = new Set(["cnpj", "cpf", "jogando", "dinheiro", "explicar", "sao", "paulo", "mei", "empresarial", "duas", "vidas",
    "regras", "preco", "conta", "individual", "sabia", "fraco", "siriolibanes", "hospital", "alemao", "oswaldo", "cruz", "luiz",
    "dependendo", "telemedicina", "24", "horas", "cobertura", "nacional", "reembolso", "categorias", "familiares", "socios",
    "colaboradores", "mesmo", "exclusivo", "botao", "formulario", "economizar", "familia", "empresa", "planos"]);
  const PAIN = new Set(["cpf", "jogando", "dinheiro", "fraco"]);
  const BOUNDS = [HI[0], HI[1]];
  const groups = [];
  let cur = [];
  const flush = () => { if (cur.length) groups.push(cur); cur = []; };
  WORDS.forEach((w, i) => {
    const prev = WORDS[i - 1];
    const crosses = prev && BOUNDS.some((b) => prev.start < b && w.start >= b);
    if (cur.length && (crosses || w.start - prev.end >= 0.15 || cur.length >= 3)) flush();
    cur.push({ ...w, i });
    if (/[.,?!]$/.test(w.word)) flush();
  });
  flush();
  const disp = (w) => w.word.replace(/[.,!]$/, "").toUpperCase();
  const color = (w) => (PAIN.has(norm(w.word)) ? ORANGE_D : TEAL_D);
  let html = "";
  const js = [];
  groups.forEach((g, gi) => {
    const s = r3(Math.max(0.12, g[0].start - 0.06));
    const nextStart = groups[gi + 1] ? groups[gi + 1][0].start - 0.06 : D;
    const e = r3(Math.min(nextStart, g[g.length - 1].end + 0.35, ENDC));
    const chars = g.map(disp).join(" ").length;
    const fs = Math.max(44, Math.min(72, Math.floor(880 / (chars * 0.9))));
    html += `    <div class="cg clip" id="cg${gi}" data-start="${s}" data-duration="${r3(e - s)}" data-track-index="0"><div class="gi" id="cg${gi}i" style="font-size:${fs}px">${g
      .map((w) => `<span class="w" id="cw${w.i}"${EMPH.has(norm(w.word)) ? ` style="color:${color(w)}"` : ""}>${disp(w)}</span>`)
      .join(" ")}</div></div>\n`;
    js.push(`    tl.fromTo("#cg${gi}i",{opacity:0,y:22,scale:0.9},{opacity:1,y:0,scale:1,duration:0.14,ease:"power3.out"},${s});`);
    g.forEach((w) => {
      const em = EMPH.has(norm(w.word));
      js.push(`    tl.fromTo("#cw${w.i}",{scale:1},{scale:${em ? 1.1 : 1.05},duration:0.1,ease:"power2.out",yoyo:true,repeat:1},${r3(w.start)});`);
      if (!em) {
        js.push(`    tl.set("#cw${w.i}",{color:"${TEAL_D}"},${r3(w.start)});`);
        js.push(`    tl.set("#cw${w.i}",{color:"${INK}"},${r3(Math.min(w.end, e - 0.01))});`);
      }
    });
    js.push(`    tl.to("#cg${gi}i",{opacity:0,duration:0.1,ease:"power2.in"},${r3(Math.max(s + 0.15, e - 0.1))});`);
  });
  const css = `
.cg{position:absolute;left:0;width:${W}px;top:1440px;text-align:center;}
.gi{display:inline-block;max-width:960px;padding:10px 26px 14px;border-radius:22px;background:rgba(255,255,255,.97);box-shadow:0 12px 30px rgba(2,8,20,.4);font-family:"Montserrat",Arial,sans-serif;font-weight:900;line-height:1.08;color:${INK};letter-spacing:.005em;}
.gi .w{display:inline-block;margin:0 .17em;}`;
  addScene("cap", 0, D, css, html, js.join("\n"), { track: 8, kind: "captions", z: 7 });
}

// ═════════════ efeitos sonoros ═════════════
const sfx = [];
const hitOf = (k) => (HITS[k.replace(/2$/, "")] || { hit: 0 }).hit;
const durOf = (k) => (HITS[k.replace(/2$/, "")] || { dur: 1 }).dur;
const S = (k, t, vol = 0.5, dur) => sfx.push({ k, t: r3(Math.max(0, t + 1 / 30 - hitOf(k))), vol, dur: dur || durOf(k) });
S("pop2", 0.15, 0.35);
S("card", T.paga - 0.1, 0.3);
S("stamp", T.cpf - 0.02, 0.5);
S("stamp", T.jogando - 0.1, 0.45);
S("pop", T.e1 - 0.05, 0.25);
S("riser", T.aqui - 0.05, 0.3);
S("impact", T.aqui - 0.05, 0.35);
S("pop", T.aqui - 0.08, 0.25);
S("pop2", T.cnpj2 - 0.1, 0.3);
S("check", T.mei, 0.3);
S("pop", T.empresarial - 0.1, 0.25);
S("stamp", T.duas - 0.1, 0.45);
S("card", T.e2 - 0.05, 0.3);
S("check", T.regras, 0.35); S("check", T.muitas, 0.35);
S("pop", T.que - 0.08, 0.25);
S("pop", T.voceS - 0.08, 0.25);
S("stamp", T.e3 - 0.05, 0.45);
S("whoosh", HI[0] + 0.05, 0.45);
S("impact", SIR_IN, 0.3);
S("shimmer", SIR_IN + 0.3, 0.25);
S("whoosh2", T.hospital - 0.24, 0.35); S("impact", T.hospital - 0.2, 0.25);
S("whoosh2", T.sao2 - 0.24, 0.35); S("impact", T.sao2 - 0.2, 0.25);
S("stamp", T.dependendo + 0.08, 0.45);
S("whoosh", HI[1] - 0.4, 0.4);
S("card", HI[1] + 0.05, 0.3);
S("check", T.tele + 0.15, 0.4); S("check", T.cobertura + 0.15, 0.4); S("check", T.reembolso + 0.15, 0.4);
S("pop", T.voce3 - 0.08, 0.25);
S("pop2", T.voce4 - 0.12, 0.3); S("pop2", T.familiares - 0.12, 0.3); S("pop2", T.socios - 0.12, 0.3); S("pop2", T.colab - 0.12, 0.3);
S("stamp", T.tudo - 0.08, 0.45);
S("stamp", L_EXCL, 0.5);
S("impact", L_EXCL, 0.3);
S("stamp", T.partir2 - 0.1, 0.45);
S("pop", C_CLIQUE + 0.03, 0.4);
S("tap", T.formulario - 0.02, 0.55);
S("pop2", C_DESC, 0.3);
S("chime", T.economizar, 0.3);
S("pop", C_E6, 0.25);
S("pop2", T.familia - 0.12, 0.3); S("pop2", T.empresa - 0.12, 0.3);
S("stamp", T.esta - 0.1, 0.4);
S("whoosh", ENDC + 0.02, 0.4);
S("chime", ENDC + 0.3, 0.35);
sfx.sort((a, b) => a.t - b.t);
const laneEnd = [0, 0, 0, 0, 0, 0];
sfx.forEach((s) => { let l = laneEnd.findIndex((e) => e <= s.t); if (l < 0) l = laneEnd.length - 1; s.lane = 12 + l; laneEnd[l] = s.t + s.dur; });

// ═════════════ raiz: zoom do apresentador, cartão do Sírio (vídeo) e círculos ═════════════
// Cada corte de pausa alterna o enquadramento (normal ↔ mais perto): o corte vira um "punch" e o rosto ganha
// destaque. Nas palavras fortes, um punch-in rápido. As tomadas de selfie já são próximas: zoom menor.
const LEVEL = { wide: [1.0, 1.07], selfie: [1.0, 1.06] };
const CAP = { wide: 1.13, selfie: 1.1 };
const PUNCH = [T.cnpj, T.cpf, T.jogando, T.explicar, T.paulo, T.mei, T.vidas, T.empresarial, T.conta, T.sabia, T.fraco,
  T.nacional, T.colab, T.mesmo, T.excl, T.formulario, T.economizar, T.familia, T.nossos].sort((a, b) => a - b);
const R = [];
const bounds = [0, ...CUTS, ...TAKES.map(([t]) => t), ENDC].map(r3).sort((a, b) => a - b)
  .filter((t, i, arr) => i === 0 || t - arr[i - 1] > 0.05).filter((t) => t <= ENDC);
let lvl = 0, prevTake = null;
for (let i = 0; i < bounds.length - 1; i++) {
  const a = bounds[i], b = bounds[i + 1];
  const take = takeAt(a + 0.01);
  const tk = take[1];
  if (take !== prevTake) { lvl = 0; R.push(`      tl.set("#vw",{transformOrigin:"${take[2]}"},${a});`); }
  else lvl = 1 - lvl;
  prevTake = take;
  let s = LEVEL[tk][lvl];
  R.push(`      tl.set("#vw",{scale:${s}},${a});`);
  let t = a;
  for (const p of PUNCH.filter((p) => p > a + 0.25 && p < b - 0.3)) {
    const tp = r3(p - 0.05);
    if (tp - t > 0.05) R.push(`      tl.to("#vw",{scale:${r3(s + 0.012)},duration:${r3(tp - t)},ease:"none"},${r3(t)});`);
    s = r3(Math.min(CAP[tk], s + 0.012 + 0.04));
    R.push(`      tl.to("#vw",{scale:${s},duration:0.16,ease:"power3.out"},${tp});`);
    t = r3(tp + 0.16);
  }
  if (b - t > 0.05) R.push(`      tl.to("#vw",{scale:${r3(Math.min(CAP[tk] + 0.01, s + 0.015))},duration:${r3(b - t)},ease:"none"},${r3(t)});`);
}
// cartão do Sírio-Libanês (vídeo real da fachada), por cima da cena hi, com a mesma entrada e saída dos outros cartões
R.push(`      tl.set("#sirC",{opacity:0},0);`);
R.push(`      tl.fromTo("#sirC",{opacity:0,scale:0.7,transformPerspective:1400},{opacity:1,scale:1,duration:0.36,ease:"back.out(1.3)"},${SIR_IN});`);
R.push(`      tl.fromTo("#hs0",{x:0},{x:1500,duration:0.7,ease:"power2.inOut"},${r3(SIR_IN + 0.25)});`);
R.push(`      tl.fromTo("#ht0",{opacity:0,scale:0.5},{opacity:1,scale:1,duration:0.32,ease:"back.out(1.9)"},${r3(SIR_IN + 0.3)});`);
R.push(`      tl.fromTo("#sirV",{scale:1.0},{scale:1.08,duration:${r3(SIR_OUT - SIR_IN + 0.24)},ease:"none"},${SIR_IN});`);
R.push(`      tl.to("#sirC",{opacity:0,x:-520,rotationY:35,scale:0.92,transformPerspective:1400,duration:0.24,ease:"power2.in"},${SIR_OUT});`);
// círculo do apresentador: nos hospitais, menor, no canto do cartão da fachada; no cartão final, maior e no centro
const pipFrame = (size, k, fx, fy) => ({ w: W * k, h: H * k, x: r3(size / 2 - fx * k), y: r3(size / 2 - fy * k) });
const PIPA = { size: 250, left: 792, top: 1108 };
const P1 = pipFrame(PIPA.size, 0.33, 540, 900), P2 = pipFrame(PIPB.size, 0.37, 540, 935);
R.push(`      tl.set("#pipA,#pipB",{opacity:0,scale:0.4},0);`);
R.push(`      tl.to("#pipA",{opacity:1,scale:1,duration:0.4,ease:"back.out(1.6)"},${r3(HI[0] + 0.25)});`);
R.push(`      tl.to("#pipA",{opacity:0,scale:0.4,duration:0.25,ease:"power2.in"},${r3(HI[1] - 0.45)});`);
R.push(`      tl.to("#pipB",{opacity:1,scale:1,duration:0.4,ease:"back.out(1.6)"},${r3(ENDC + 0.35)});`);
R.push(`      tl.fromTo("#ringA",{rotation:0},{rotation:360,duration:${r3(HI[1] - HI[0])},ease:"none"},${HI[0]});`);
R.push(`      tl.fromTo("#ringB",{rotation:0},{rotation:240,duration:${r3(D - ENDC)},ease:"none"},${ENDC});`);

const hosts = scenes.map((s) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.st}" data-duration="${s.dur}" data-track-index="${s.track}" data-track-kind="${s.kind}" data-width="${W}" data-height="${H}" style="position:absolute;inset:0;z-index:${s.z}"></div>`).join("\n");
const audio = [
  `      <audio id="a-voice" class="clip" data-start="0" data-duration="${D}" data-track-index="10" data-volume="1" src="assets/audio/voice.wav"></audio>`,
  `      <audio id="a-bgm" class="clip" data-start="0" data-duration="${D}" data-track-index="11" data-volume="1.3" src="assets/audio/bgm_duck.wav"></audio>`,
  ...sfx.map((s, i) => `      <audio id="sfx-${i}-${s.k}" class="clip" data-start="${s.t}" data-duration="${s.dur}" data-track-index="${s.lane}" data-volume="${s.vol}" src="assets/audio/sfx_${s.k}.wav"></audio>`),
].join("\n");
const SIR_V0 = r3(HI[0] + 0.3), SIR_V1 = r3(SIR_OUT + 0.3);

const index = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
${FONTS}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${NAVY_D}; }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${NAVY_D}; font-family: "Poppins", Arial, sans-serif; color: #fff; }
      .ic { display: inline-flex; }
      .ic svg { width: 100%; height: 100%; }
      #vw { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; z-index: 1; }
      #v-src { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      #sirW { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
${hpCss("#sirC").split("\n").map((l) => "      " + l).join("\n")}
      #sirV { position: absolute; inset: 0; transform-origin: 40% 45%; }
      #v-sirio { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%; }
      .pip { position: absolute; z-index: 5; }
      #pipA { left: ${PIPA.left}px; top: ${PIPA.top}px; width: ${PIPA.size}px; height: ${PIPA.size}px; }
      #pipB { left: ${PIPB.left}px; top: ${PIPB.top}px; width: ${PIPB.size}px; height: ${PIPB.size}px; }
      .pip-in { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; background: ${NAVY_D}; box-shadow: 0 0 0 7px #fff, 0 18px 50px rgba(2,8,20,.6), 0 0 60px rgba(20,184,166,.55); }
      #v-pip1 { position: absolute; left: ${P1.x}px; top: ${P1.y}px; width: ${P1.w}px; height: ${P1.h}px; object-fit: cover; }
      #v-pip2 { position: absolute; left: ${P2.x}px; top: ${P2.y}px; width: ${P2.w}px; height: ${P2.h}px; object-fit: cover; }
      .pip-ring { position: absolute; inset: -20px; border-radius: 50%; border: 5px dashed rgba(153,246,228,.85); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="${W}" data-height="${H}">
      <div id="vw">
        <video id="v-src" class="clip" data-start="0" data-duration="${D}" data-track-index="0" muted playsinline src="assets/video/src.mp4"></video>
      </div>
      <div id="pipA" class="pip" data-layout-allow-overflow><div id="ringA" class="pip-ring" data-layout-ignore></div><div class="pip-in"><video id="v-pip1" class="clip" data-start="${HI[0]}" data-duration="${r3(HI[1] - HI[0])}" data-media-start="${HI[0]}" data-track-index="1" muted playsinline src="assets/video/src.mp4"></video></div></div>
      <div id="pipB" class="pip" data-layout-allow-overflow><div id="ringB" class="pip-ring" data-layout-ignore></div><div class="pip-in"><video id="v-pip2" class="clip" data-start="${ENDC}" data-duration="${r3(D - ENDC)}" data-media-start="${ENDC}" data-track-index="1" muted playsinline src="assets/video/src.mp4"></video></div></div>
${hosts}
      <div id="sirW"><div id="sirC" data-layout-allow-overflow><div id="sirV"><video id="v-sirio" class="clip" data-start="${SIR_V0}" data-duration="${r3(SIR_V1 - SIR_V0)}" data-media-start="0.2" data-track-index="2" muted playsinline src="${HOS[0].video}"></video></div>${hpInner(HOS[0], 0)}</div></div>
${audio}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
${R.join("\n")}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
writeFileSync(join(ROOT, "index.html"), index);
writeFileSync(join(ROOT, "tools", "timing.json"), JSON.stringify({ T, TAKES, CUTS, HI, ENDC, SIR: [SIR_IN, SIR_OUT], sfx }, null, 1));
console.log(`index.html ${W}x${H} ${D}s · ${scenes.length} cenas · ${sfx.length} efeitos · ${CUTS.length} cortes · hospitais ${HI[0]}–${HI[1]} (Sírio ${SIR_IN}–${SIR_OUT}) · fim ${ENDC}`);
