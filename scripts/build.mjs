// Draws the SVGs used in README.md. Run: node scripts/build.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(OUT, { recursive: true });

// Every picture is a night sky. On GitHub's dark theme it melts into the page;
// on the light theme it becomes a rounded panel.
const NIGHT = { ink: "#f0f6fc", muted: "#9da7b3", line: "#4b535d", ok: "#3fb950", okFill: "#12321d", bg: "#0d1117" };
const THEMES = { light: { ...NIGHT, panel: true }, dark: NIGHT };
const PINK = "#ff7eb6", AMBER = "#f2b84b", CYAN = "#4fd1e0", VIOLET = "#b69cff";
const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace`;
const n = (v) => Number(v.toFixed(1));

// Three layers of stars drifting at different speeds. Each layer is drawn twice, side by side, so it loops without a jump.
function sky(w, h, label) {
  let seed = [...label].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tints = ["#ffffff", "#ffffff", "#cfe3ff", CYAN, VIOLET, AMBER, PINK];
  const area = (w * h) / 10000;
  let css = `
@keyframes drift{to{transform:translateX(-${w}px)}}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:1}}
.tw0{animation:twinkle 3.1s ease-in-out infinite}.tw1{animation:twinkle 4.3s ease-in-out -1.4s infinite}.tw2{animation:twinkle 5.7s ease-in-out -3s infinite}`;
  let body = "<defs>" + tints.slice(2).map((c, k) => `<radialGradient id="g${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".35" stop-color="${c}" stop-opacity=".2"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("") + "</defs>";
  [[1.6, 0.9, 150, 0.55], [0.8, 1.4, 95, 0.8], [0.3, 1.9, 60, 1]].forEach(([density, size, secs, op], layer) => {
    let stars = "";
    for (let k = 0; k < Math.round(area * density); k++) {
      const x = n(rnd() * w), y = n(rnd() * h), c = Math.floor(rnd() * tints.length), tw = Math.floor(rnd() * 3);
      const glow = layer === 2 ? `<circle cx="${x}" cy="${y}" r="10" fill="url(#g${Math.max(0, c - 2)})"/>` : "";
      stars += `<g class="tw${tw}">${glow}<circle cx="${x}" cy="${y}" r="${size}" fill="${tints[c]}"/></g>`;
    }
    css += `\n.sky${layer}{animation:drift ${n((secs * w) / 1000)}s linear infinite}`;
    body += `<g opacity="${op}"><g class="sky${layer}"><g id="l${layer}">${stars}</g><use href="#l${layer}" x="${w}"/></g></g>`;
  });
  return { css, body };
}

// Every shape is drawn in its finished state, so it still reads with motion turned off.
const svg = (w, h, label, css, body, t) => {
  const stars = sky(w, h, label);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
<style>${stars.css}${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<clipPath id="c"><rect width="${w}" height="${h}" rx="${t.panel ? 14 : 0}"/></clipPath>
<g clip-path="url(#c)">${t.panel ? `<rect width="${w}" height="${h}" fill="${t.bg}"/>` : ""}
${stars.body}
${body}
</g>
</svg>
`;
};

// ---------------------------------------------------------------- header
// The state machine for /(rokon)+/i. Each letter it reads lights up in the name,
// and the match gets a bounding box, like an image annotation.
function header(t) {
  const T = 8;
  const y = 252, r = 36;
  const xs = [96, 258, 420, 582, 744, 906];
  const letters = [..."rokon"];
  const hue = { r: PINK, o: AMBER, k: CYAN, n: VIOLET };
  const slot = (i) => [i * 13, i * 13 + 8]; // percent of the cycle in which edge i is drawn
  let css = `
text{font-family:${MONO}}
.name{font:700 62px ${SANS};fill:${t.ink}}
.box{fill:none;stroke:${t.ok};stroke-width:3;stroke-dasharray:1;stroke-dashoffset:0;animation:box ${T}s ease-in-out infinite}
.tag{animation:tag ${T}s linear infinite}
.tag text{font-size:20px;font-weight:600;fill:${t.bg}}
.pulse{fill:none;stroke:${t.ok};stroke-width:3;opacity:0;transform-origin:${xs[5]}px ${y}px;animation:pulse ${T}s ease-out infinite}
@keyframes box{0%,60%{stroke-dashoffset:1;opacity:1}69%,90%{stroke-dashoffset:0;opacity:1}97%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes tag{0%,68%{opacity:0}70%{opacity:1}90%{opacity:1}97%,100%{opacity:0}}
@keyframes pulse{0%,60%{opacity:0;transform:scale(1)}61%{opacity:.9}74%,100%{opacity:0;transform:scale(1.7)}}
.rx{font-size:26px;fill:${t.muted}}
.base{fill:none;stroke:${t.line};stroke-width:2.5}
.lit{fill:none;stroke:${t.ok};stroke-width:4;stroke-dasharray:1;stroke-dashoffset:0}
.node{fill:${t.bg};stroke:${t.line};stroke-width:2.5}
.on{fill:${t.okFill};stroke:${t.ok};stroke-width:4}
.q{font-size:22px;fill:${t.muted};text-anchor:middle}
.ch{font-size:32px;font-weight:600;fill:${t.ink};text-anchor:middle}
.tip{fill:${t.line}}`;
  const fade = `90%{opacity:1}97%,100%{opacity:0}`;
  letters.forEach((ch, i) => {
    const c = hue[ch];
    const [a, b] = slot(i);
    css += `
@keyframes e${i}{0%,${a}%{stroke-dashoffset:1;opacity:1}${b}%{stroke-dashoffset:0;opacity:1}90%{stroke-dashoffset:0;opacity:1}97%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes h${i}{0%,${b - 1}%{fill:${t.ink}}${b + 1}%,90%{fill:${c}}97%,100%{fill:${t.ink}}}
.h${i}{fill:${c};animation:h${i} ${T}s linear infinite}
@keyframes s${i + 1}{0%,${b - 1}%{opacity:0}${b + 1}%{opacity:1}${fade}}
.e${i}{stroke:${c};animation:e${i} ${T}s linear infinite}
.s${i + 1} .on{stroke:${i === 4 ? t.ok : c};fill:${i === 4 ? t.ok : c};fill-opacity:.2}
.s${i + 1}{animation:s${i + 1} ${T}s linear infinite}`;
  });
  // First pass enters from q0; every later pass comes back along the loop.
  css += `
.first,.back{stroke:${PINK}}
.first{animation:e0 ${T}s linear 1 both}
.back{animation:e0 ${T}s linear ${T}s infinite both}`;

  const line = (x1, x2) => `M${x1 + r + 3} ${y}H${x2 - r - 12}`;
  const tip = (x) => `<path class="tip" d="M${x - r - 3} ${y}l-13 -7v14z"/>`;
  const loop = `M${xs[5]} ${y + r + 9}C${xs[5] - 20} ${y + 128} ${xs[1] + 20} ${y + 128} ${xs[1]} ${y + r + 14}`;

  let b = `<text class="name" x="20" y="98" textLength="556">MD. Rokonuzzaman</text>
<text class="name" x="600" y="98" textLength="180">${[..."Rokon"].map((c, i) => `<tspan class="hit h${i}">${c}</tspan>`).join("")}</text>
<path class="box" pathLength="1" d="M586 38H794V118H586Z"/>
<g class="tag"><rect x="584.5" y="10" width="84" height="28" fill="${t.ok}"/><text x="626.5" y="31" text-anchor="middle">match</text>${[[586, 38], [794, 38], [794, 118], [586, 118]].map(([x, q]) => `<rect x="${x - 5}" y="${q - 5}" width="10" height="10" fill="${t.bg}" stroke="${t.ok}" stroke-width="2.5"/>`).join("")}</g>
<text class="rx" x="980" y="96" text-anchor="end">/(rokon)+/i</text>
<path class="base" d="M20 ${y}H${xs[0] - r - 12}"/>${tip(xs[0])}`;
  for (let i = 0; i < 5; i++) {
    const inner = i === 4 ? xs[5] - 7 : xs[i + 1];
    b += `
<path class="base" d="${line(xs[i], inner)}"/>${tip(inner)}
<path class="lit ${i === 0 ? "first" : `e${i}`}" pathLength="1" d="${line(xs[i], inner)}"/>
<text class="ch" style="fill:${hue[letters[i]]}" x="${(xs[i] + xs[i + 1]) / 2}" y="${y - 20}">${letters[i]}</text>`;
  }
  b += `
<path class="base" d="${loop}"/><path class="tip" d="M${xs[1]} ${y + r + 3}l-7 13h14z"/>
<path class="lit back" pathLength="1" d="${loop}"/>
<text class="ch" style="fill:${PINK}" x="${(xs[1] + xs[5]) / 2}" y="${y + 88}">r</text>`;
  xs.forEach((x, i) => {
    if (i === 5) b += `<circle class="node" cx="${x}" cy="${y}" r="${r + 7}"/>`;
    b += `<circle class="node" cx="${x}" cy="${y}" r="${r}"/>`;
    if (i > 0) {
      b += `<g class="s${i}">${i === 5 ? `<circle class="on" cx="${x}" cy="${y}" r="${r + 7}"/>` : ""}<circle class="on" cx="${x}" cy="${y}" r="${r}"/></g>`;
    }
    b += `<text class="q" x="${x}" y="${y + 8}">q${i}</text>`;
  });
  // a shooting star, once per match
  css += `
.shoot{opacity:0;animation:shoot ${T}s ease-in infinite}
@keyframes shoot{0%,71%{opacity:0;transform:translate(0,0)}73%{opacity:1}80%{opacity:0;transform:translate(-330px,82px)}100%{opacity:0;transform:translate(-330px,82px)}}`;
  b += `<linearGradient id="sg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></linearGradient><path class="shoot" d="M880 158L960 138" stroke="url(#sg)" stroke-width="2.5" stroke-linecap="round"/>`;
  b += `<circle class="pulse" cx="${xs[5]}" cy="${y}" r="${r + 7}"/>`;
  return svg(1000, 394, "MD. Rokonuzzaman Rokon. A state machine reads the letters r, o, k, o, n and draws a box around the match.", css, b, t);
}

// ---------------------------------------------------------------- project pictures
const W = 480, H = 210;
const cardCss = (t) => `
text{font:600 19px ${MONO};fill:${t.ink}}
.m{fill:${t.muted};font-weight:400}
.base{fill:none;stroke:${t.line};stroke-width:2.5;stroke-linecap:round}
.node{fill:${t.bg};stroke:${t.line};stroke-width:2.5}
.ok{fill:none;stroke:${t.ok};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}`;

// One pattern, ab*, going through RegexForge: syntax tree, Thompson NFA, subset DFA.
// State numbers follow the order thompson.py and subset.py create them in.
function regexforge(t) {
  const T = 12;
  let css = `
text{font:600 21px ${MONO};fill:${t.ink};text-anchor:middle}
.cap{font:400 24px ${MONO};fill:${t.muted}}
.sm{font-size:17px;fill:${t.muted}}
.e{fill:none;stroke:${t.line};stroke-width:2.5}
.eps{stroke-dasharray:5 5}
.tip{fill:${t.line}}
.node{fill:${t.bg};stroke:${t.line};stroke-width:2.5}
.acc{fill:${t.okFill};stroke:${t.ok};stroke-width:3}`;
  const sym = { a: PINK, b: CYAN };
  const tint = (s) => (sym[s] ? ` style="fill:${sym[s]}"` : "");
  for (let k = 0; k < 12; k++) {
    const a = 2 + k * 4.2;
    css += `
@keyframes a${k}{0%,${n(a)}%{opacity:0}${n(a + 3)}%,93%{opacity:1}98%,100%{opacity:0}}
.a${k}{animation:a${k} ${T}s ease-out infinite}`;
  }
  const at = (k, s) => `<g class="a${k}">${s}</g>\n`;
  const y = 122, R = 23;
  const node = (x, cy, s, acc, small) => (acc ? `<circle class="acc" cx="${x}" cy="${cy}" r="${R + 6}"/>` : "") +
    `<circle class="${acc ? "acc" : "node"}" cx="${x}" cy="${cy}" r="${R}"/><text${small ? ' class="sm"' : tint(s)} x="${x}" y="${cy + 7}">${s}</text>`;
  const edge = (x1, x2, s) => `<path class="e${s === "ε" ? " eps" : ""}"${sym[s] ? ` style="stroke:${sym[s]}"` : ""} d="M${x1} ${y}H${x2 - 11}"/><path class="tip" d="M${x2 - 1} ${y}l-11 -6v12z"/>` +
    (s ? `<text${tint(s)} x="${(x1 + x2) / 2 - 3}" y="${y - 14}">${s}</text>` : "");

  // syntax tree
  let b = at(0, node(120, 48, "·"));
  b += at(1, `<path class="e" d="M105 66L77 104M135 66L163 104"/>` + node(64, 122, "a") + node(176, 122, "*"));
  b += at(2, `<path class="e" d="M176 146V173"/>` + node(176, 197, "b"));

  // NFA: a is q0 to q1, b is q2 to q3, the star adds q4 and q5
  const N = [282, 358, 434, 510, 586, 664], names = ["q0", "q1", "q4", "q2", "q3", "q5"], on = [, "a", "ε", "ε", "b", "ε"];
  N.forEach((x, i) => {
    const gap = i === 5 ? R + 6 : R;
    let g = i ? edge(N[i - 1] + R, x - gap, on[i]) : edge(x - 48, x - R);
    if (i === 5) {
      g += `<path class="e eps" d="M${N[4]} ${y - R}C${N[4]} 38 ${N[3]} 38 ${N[3]} ${y - R - 11}"/><path class="tip" d="M${N[3]} ${y - R - 1}l-6 -11h12z"/><text x="${(N[3] + N[4]) / 2}" y="44">ε</text>`;
      g += `<path class="e eps" d="M${N[2]} ${y + R}C${N[2] + 20} 216 ${N[5] - 20} 216 ${N[5]} ${y + R + 17}"/><path class="tip" d="M${N[5]} ${y + R + 7}l-6 11h12z"/><text x="${(N[2] + N[5]) / 2}" y="222">ε</text>`;
    }
    b += at(3 + i, g + node(x, y, names[i], i === 5, true));
  });

  // DFA: b loops on D2
  const D = [782, 864, 952];
  b += at(9, edge(D[0] - 48, D[0] - R) + node(D[0], y, "D0", false, true));
  b += at(10, edge(D[0] + R, D[1] - R - 6, "a") + node(D[1], y, "D1", true, true));
  b += at(11, edge(D[1] + R + 6, D[2] - R - 6, "b") + `<path class="e" d="M${D[2] - 13} ${y - 27}C${D[2] - 34} 34 ${D[2] + 34} 34 ${D[2] + 17} ${y - 36}"/><path class="tip" d="M${D[2] + 13} ${y - 26}l0 -12 11 5z"/><text${tint("b")} x="${D[2]}" y="42">b</text>` + node(D[2], y, "D2", true, true));

  b += `<text class="cap" x="120" y="270">tree of ab*</text><text class="cap" x="473" y="270">NFA</text><text class="cap" x="866" y="270">DFA</text>`;
  return svg(1000, 290, "The pattern ab* as a syntax tree, then an NFA, then a three-state DFA", css, b, t);
}

// A watch that runs in real time.
function renstone(t) {
  const cx = 240, cy = 105;
  let b = `<path class="base" d="M206 34L212 4H268L274 34M206 176L212 206H268L274 176"/><rect class="node" x="318" y="97" width="11" height="16" rx="3"/><circle class="node" style="stroke:${AMBER}" cx="${cx}" cy="${cy}" r="78"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30, big = i % 5 === 0, r1 = big ? 58 : 65;
    b += `<path class="base" style="stroke-width:${big ? 3 : 1.2}${big ? `;stroke:${AMBER}` : ""}" d="M${n(cx + r1 * Math.sin(a))} ${n(cy - r1 * Math.cos(a))}L${n(cx + 69 * Math.sin(a))} ${n(cy - 69 * Math.cos(a))}"/>`;
  }
  const hand = (cls, len, deg, sw, col) => `<g class="${cls}"><path d="M${cx} ${cy + (cls === "sec" ? 14 : 0)}V${cy - len}" transform="rotate(${deg} ${cx} ${cy})" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/></g>`;
  b += hand("hr", 32, 305, 6, t.ink) + hand("min", 48, 54, 4, t.ink) + hand("sec", 56, 200, 2, PINK) + `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${PINK}"/>`;
  const css = cardCss(t) + `
@keyframes turn{to{transform:rotate(360deg)}}
.hr,.min,.sec{transform-origin:${cx}px ${cy}px}
.sec{animation:turn 60s steps(60) infinite}
.min{animation:turn 3600s linear infinite}
.hr{animation:turn 43200s linear infinite}`;
  return svg(W, H, "A wristwatch with a moving second hand", css, b, t);
}

// A lost report and a found report travel towards each other and match.
function lostfound(t) {
  const css = cardCss(t) + `
@keyframes l{0%,12%{transform:translateX(-92px)}42%,90%{transform:none}100%{transform:translateX(-92px)}}
@keyframes r{0%,12%{transform:translateX(92px)}42%,90%{transform:none}100%{transform:translateX(92px)}}
@keyframes tick{0%,44%{stroke-dashoffset:1}54%,88%{stroke-dashoffset:0}92%,100%{stroke-dashoffset:1}}
.l{animation:l 7s cubic-bezier(.6,0,.2,1) infinite}
.r{animation:r 7s cubic-bezier(.6,0,.2,1) infinite}
.t{stroke-dasharray:1;animation:tick 7s ease-out infinite}`;
  const b = `<g class="l"><circle class="base" style="stroke:${PINK};fill:${PINK};fill-opacity:.1" cx="205" cy="92" r="62"/><text style="fill:${PINK}" x="178" y="186" text-anchor="middle">lost</text></g>
<g class="r"><circle class="base" style="stroke:${CYAN};fill:${CYAN};fill-opacity:.1" cx="275" cy="92" r="62"/><text style="fill:${CYAN}" x="302" y="186" text-anchor="middle">found</text></g>
<path class="ok t" style="stroke-width:5" pathLength="1" d="M224 93L236 105L258 80"/>`;
  return svg(W, H, "A lost report and a found report meeting in a match", css, b, t);
}

// Real error history for the app's own 3 x 3 sample system, log scale.
function numerical(t) {
  const A = [[10, -1, 2], [-1, 11, -1], [2, -1, 10]], B = [6, 25, -11];
  const run = (seidel) => {
    let x = [0, 0, 0];
    const errs = [];
    while (errs.length < 50) {
      const next = [...x];
      for (let i = 0; i < 3; i++) {
        const src = seidel ? next : x;
        next[i] = (B[i] - A[i].reduce((s, a, j) => (j === i ? s : s + a * src[j]), 0)) / A[i][i];
      }
      errs.push(Math.max(...next.map((v, i) => Math.abs(v - x[i]))));
      x = next;
      if (errs.at(-1) < 1e-6) break;
    }
    return errs;
  };
  const J = run(false), S = run(true);
  const max = Math.max(J.length, S.length);
  const px = (i) => n(64 + (i * 270) / (max - 1));
  const py = (e) => n(24 + ((Math.log10(J[0]) - Math.log10(e)) / (Math.log10(J[0]) + 7)) * 142);
  const path = (e) => e.map((v, i) => `${i ? "L" : "M"}${px(i)} ${py(v)}`).join("");
  const css = cardCss(t) + `
@keyframes draw{0%,5%{stroke-dashoffset:1;opacity:1}45%,90%{stroke-dashoffset:0;opacity:1}97%,100%{stroke-dashoffset:0;opacity:0}}
.d{stroke-dasharray:1;animation:draw 8s linear infinite}`;
  const b = `<path class="base" d="M44 14V178H440"/>
<text class="m" x="440" y="201" text-anchor="end" style="font-size:16px">iterations</text>
<text class="m" x="54" y="201" style="font-size:16px">error, log scale</text>
<path class="ok d" style="stroke:${VIOLET}" pathLength="1" d="${path(J)}"/>
<path class="ok d" style="stroke:${CYAN}" pathLength="1" d="${path(S)}"/>
<text style="fill:${VIOLET}" x="${px(J.length - 1) + 12}" y="${py(J.at(-1)) - 2}">Jacobi</text>
<text x="${px(3) - 14}" y="${py(S[3]) + 22}" text-anchor="end" style="fill:${CYAN}">Seidel</text>`;
  console.log(`Jacobi ${J.length} iterations, Gauss-Seidel ${S.length}`);
  return svg(W, H, `Error falling over ${S.length} Gauss-Seidel and ${J.length} Jacobi iterations`, css, b, t);
}

// The portfolio's annotation playground: a street scene being labelled.
function portfolio(t) {
  let css = cardCss(t) + `
.b{fill:none;stroke:${t.ok};stroke-width:3;stroke-dasharray:1}
.s{font-size:17px;fill:${t.ok};text-anchor:middle}`;
  const items = [[44, 88, 144, 86, "vehicle"], [232, 80, 60, 94, "pedestrian"], [364, 16, 52, 158, "signal"]], tones = [CYAN, PINK, AMBER];
  let b = `<path class="base" d="M16 168H464"/>
<path class="node" d="M58 157V133Q58 124 72 121L90 99H136L156 121Q174 124 174 134V157Z"/><path class="base" d="M84 121H156M112 99V121"/><circle class="node" cx="86" cy="157" r="12"/><circle class="node" cx="146" cy="157" r="12"/>
<circle class="node" cx="262" cy="97" r="9"/><path class="base" d="M262 107V138L250 167M262 138L274 167M247 130L262 114L277 130"/>
<path class="base" d="M390 168V88"/><rect class="node" x="376" y="26" width="28" height="64" rx="6"/><circle class="node" cx="390" cy="40" r="6"/><circle class="node" cx="390" cy="58" r="6"/><circle cx="390" cy="76" r="7" fill="${t.ok}"/>`;
  items.forEach(([x, y, w, h, label], i) => {
    const a = 6 + i * 16;
    css += `
@keyframes b${i}{0%,${a}%{stroke-dashoffset:1;opacity:1}${a + 11}%,91%{stroke-dashoffset:0;opacity:1}97%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes t${i}{0%,${a + 10}%{opacity:0}${a + 13}%,91%{opacity:1}97%,100%{opacity:0}}
.b${i}{stroke:${tones[i]};animation:b${i} 9s ease-in-out infinite}
.t${i}{fill:${tones[i]};animation:t${i} 9s linear infinite}`;
    b += `<path class="b b${i}" pathLength="1" d="M${x} ${y}h${w}v${h}h${-w}z"/><text class="s t${i}" x="${x + w / 2}" y="196">${label}</text>`;
  });
  return svg(W, H, "A street scene with boxes drawn around a vehicle, a pedestrian and a traffic signal", css, b, t);
}

// Languages as a constellation: bright stars are the core ones, small stars come from project work.
function languages(t) {
  const core = [["C", 74, 112, PINK], ["C++", 206, 58, AMBER], ["Python", 352, 118, CYAN], ["Java", 496, 62, VIOLET]];
  const used = [["TypeScript", 636, 116], ["JavaScript", 772, 60], ["PHP", 872, 118], ["SQL", 950, 68]];
  const all = [...core, ...used];
  let css = `
text{font:600 30px ${MONO};text-anchor:middle}
.u{font-size:22px;fill:${t.ink}}
.cap{font-size:20px;font-weight:400;fill:${t.muted}}
.ln{fill:none;stroke:${t.muted};stroke-width:2;stroke-dasharray:1;animation:ln 5s ease-in-out both}
.dim{stroke:${t.line};stroke-dasharray:3 7}
@keyframes ln{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes breathe{0%,100%{opacity:.45;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
.halo{transform-box:fill-box;transform-origin:center;animation:breathe 4s ease-in-out infinite}`;
  const path = (list) => list.map(([, x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  let b = `<path class="ln" pathLength="1" d="${path(core)}"/><path class="base dim" fill="none" stroke-width="2" d="${path(all.slice(3))}"/>`;
  all.forEach(([name, x, y, c], i) => {
    const big = i < 4, col = c ?? "#cfe3ff", r = big ? 8 : 5;
    b += `<radialGradient id="h${i}"><stop offset="0" stop-color="${col}" stop-opacity=".7"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
<circle class="halo" style="animation-delay:-${n(i * 0.7)}s" cx="${x}" cy="${y}" r="${r * 3.6}" fill="url(#h${i})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>
<text${big ? ` style="fill:${col}"` : ' class="u"'} x="${x}" y="${y + (big ? 48 : 38)}">${name}</text>`;
  });
  b += `<text class="cap" x="285" y="216">core languages</text><text class="cap" x="793" y="216">also used in my projects</text>`;
  return svg(1000, 236, "Core languages: C, C++, Python and Java. Also used in my projects: TypeScript, JavaScript, PHP and SQL.", css, b, t);
}

for (const [name, t] of Object.entries(THEMES)) {
  for (const [file, draw] of Object.entries({ header, regexforge, renstone, lostfound, numerical, portfolio, languages })) {
    writeFileSync(join(OUT, `${file}-${name}.svg`), draw(t));
  }
}
