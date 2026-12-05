// Compartir equipos: enlace con el equipo dentro de la URL e imagen PNG del equipo.
import {
  getSpecies, artworkURLs, moveName, itemName, abilityName, TYPE_ES, TYPE_COLORS, NATURE_ES, dex, STATS,
} from './data.js';

// ---------- Enlace ----------
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = str => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const s = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(s).arrayBuffer());
}
/** Versión compacta del equipo (sólo lo necesario) para que el enlace sea corto. */
function pack(team) {
  return {
    n: team.name, f: team.format,
    m: team.mons.filter(Boolean).map(m => [m.species, m.name || '', m.item || '', m.ability || '', m.nature || '', m.teraType || '',
      m.level || 100, STATS.map(k => m.evs?.[k] || 0), STATS.map(k => m.ivs?.[k] ?? 31), m.moves || [], m.gender || '', m.shiny ? 1 : 0]),
  };
}
function unpack(o) {
  return {
    name: o.n || 'Equipo compartido', format: o.f || '',
    mons: Array.from({length: 6}, (_, i) => {
      const m = o.m?.[i];
      if (!m) return null;
      const [species, name, item, ability, nature, teraType, level, evs, ivs, moves, gender, shiny] = m;
      return {
        species, name, item, ability, nature, teraType, level, gender, shiny: !!shiny, moves,
        evs: Object.fromEntries(STATS.map((k, j) => [k, evs?.[j] || 0])),
        ivs: Object.fromEntries(STATS.map((k, j) => [k, ivs?.[j] ?? 31])),
      };
    }),
  };
}
export async function teamLink(team) {
  const json = new TextEncoder().encode(JSON.stringify(pack(team)));
  let data;
  if (typeof CompressionStream !== 'undefined') data = 'z' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
  else data = 'j' + b64url(json);
  return `${location.origin}${location.pathname}#team/${data}`;
}
export async function decodeTeamLink(data) {
  try {
    const raw = fromB64url(data.slice(1));
    const bytes = data[0] === 'z' ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw;
    const team = unpack(JSON.parse(new TextDecoder().decode(bytes)));
    return team.mons.some(m => m && getSpecies(m.species)) ? team : null;
  } catch { return null; }
}

// ---------- Imagen ----------
function loadImage(urls) {
  return new Promise(resolve => {
    const tryNext = i => {
      if (i >= urls.length) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => tryNext(i + 1);
      // Parámetro extra: evita reutilizar la copia en caché cargada sin CORS (dejaría el canvas sin imagen).
      img.src = urls[i] + (urls[i].includes('?') ? '&' : '?') + 'cors=1';
    };
    tryNext(0);
  });
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > max) text = text.slice(0, -1);
  return text + '…';
}

export async function teamImage(team) {
  const mons = team.mons.filter(m => m && getSpecies(m.species));
  const W = 1500, H = 930, PAD = 36, CW = (W - PAD * 2 - 40) / 3, CH = 360;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  await document.fonts?.ready;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, '#1a1440');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(150, 0, 0, 150, 0, 700);
  glow.addColorStop(0, 'rgba(239,68,68,.35)'); glow.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#fff';
  ctx.font = '800 44px Outfit, Inter, sans-serif';
  ctx.fillText(fit(ctx, team.name || 'Mi equipo', W - 500), PAD, 70);
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText(team.format || '', PAD, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.font = '700 22px Outfit, Inter, sans-serif';
  ctx.fillText('PokéTools', W - PAD, 70);
  ctx.textAlign = 'left';

  const images = await Promise.all(mons.map(m => loadImage(artworkURLs(m.species, m.shiny))));
  mons.forEach((m, i) => {
    const sp = getSpecies(m.species);
    const x = PAD + (i % 3) * (CW + 20), y = 130 + Math.floor(i / 3) * (CH + 20);
    const col = TYPE_COLORS[sp.types[0]] || '#888';
    const g = ctx.createLinearGradient(x, y, x + CW, y + CH);
    g.addColorStop(0, col + '55'); g.addColorStop(1, 'rgba(255,255,255,.04)');
    roundRect(ctx, x, y, CW, CH, 22);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
    if (images[i]) ctx.drawImage(images[i], x + 14, y + 16, 150, 150);
    const tx = x + 178;
    ctx.fillStyle = '#fff'; ctx.font = '700 28px Outfit, Inter, sans-serif';
    ctx.fillText(fit(ctx, m.name || m.species, CW - 190), tx, y + 50);
    let ty = y + 82;
    ctx.font = '500 18px Inter, sans-serif';
    const line = (label, value) => {
      if (!value) return;
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(label, tx, ty);
      ctx.fillStyle = '#e8ecf6'; ctx.fillText(fit(ctx, value, CW - 190 - 80), tx + 80, ty);
      ty += 27;
    };
    line('Objeto', itemName(m.item));
    line('Habil.', abilityName(m.ability));
    line('Natur.', m.nature ? (NATURE_ES[m.nature] || m.nature) : '');
    line('Tera', m.teraType ? (TYPE_ES[m.teraType] || m.teraType) : '');
    // Tipos
    let bx = x + 20;
    sp.types.forEach(t => {
      ctx.font = '700 15px Inter, sans-serif';
      const w = ctx.measureText(TYPE_ES[t].toUpperCase()).width + 22;
      roundRect(ctx, bx, y + 176, w, 26, 13);
      ctx.fillStyle = TYPE_COLORS[t]; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(TYPE_ES[t].toUpperCase(), bx + 11, y + 195);
      bx += w + 8;
    });
    // EVs
    const evs = STATS.filter(k => m.evs?.[k]).map(k => `${m.evs[k]} ${{hp: 'PS', atk: 'Atq', def: 'Def', spa: 'AtE', spd: 'DfE', spe: 'Vel'}[k]}`).join(' / ');
    ctx.font = '500 15px Inter, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText(fit(ctx, evs, CW - 40), x + 20, y + 228);
    // Movimientos
    (m.moves || []).slice(0, 4).forEach((mv, j) => {
      const md = dex.moves.get(mv);
      const mx = x + 20 + (j % 2) * ((CW - 50) / 2 + 10), my = y + 248 + Math.floor(j / 2) * 50;
      const mw = (CW - 50) / 2;
      roundRect(ctx, mx, my, mw, 40, 10);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      ctx.fillStyle = md.exists ? TYPE_COLORS[md.type] : '#888';
      ctx.fillRect(mx, my + 6, 5, 28);
      ctx.fillStyle = '#fff'; ctx.font = '600 17px Inter, sans-serif';
      ctx.fillText(fit(ctx, moveName(mv), mw - 24), mx + 16, my + 26);
    });
  });
  ctx.font = '500 16px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.fillText("Hecho con PokéTools · Datos de Pokémon Showdown, Smogon y PokéAPI", PAD, H - 16);
  return new Promise(res => c.toBlob(res, 'image/png'));
}
