// Datos y utilidades compartidas por las tres secciones.
import {Dex} from '@pkmn/dex';
import {Sprites, Icons} from '@pkmn/img';
import {Sets, Team} from '@pkmn/sets';
export {MOVES, ABILITIES, ITEMS, moveName, abilityName, itemName, evoCondition, translateCalcDesc} from './i18n.js';

export const dex = Dex.forGen(9);
export const toID = s => ('' + (s ?? '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

export const TYPES = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
export const TYPE_ES = {
  Normal: 'Normal', Fire: 'Fuego', Water: 'Agua', Electric: 'Eléctrico', Grass: 'Planta', Ice: 'Hielo',
  Fighting: 'Lucha', Poison: 'Veneno', Ground: 'Tierra', Flying: 'Volador', Psychic: 'Psíquico', Bug: 'Bicho',
  Rock: 'Roca', Ghost: 'Fantasma', Dragon: 'Dragón', Dark: 'Siniestro', Steel: 'Acero', Fairy: 'Hada',
  Stellar: 'Astral', '???': '???',
};
export const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_ES = {hp: 'PS', atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', spd: 'Def. Esp.', spe: 'Velocidad'};
export const STAT_SHORT = {hp: 'PS', atk: 'Atq', def: 'Def', spa: 'AtE', spd: 'DfE', spe: 'Vel'};
export const CAT_ES = {Physical: 'Físico', Special: 'Especial', Status: 'Estado'};
export const NATURES = [...dex.natures.all()].map(n => ({name: n.name, plus: n.plus, minus: n.minus}))
  .sort((a, b) => a.name.localeCompare(b.name));
export const NATURE_ES = {
  Adamant: 'Firme', Bashful: 'Tímida', Bold: 'Osada', Brave: 'Audaz', Calm: 'Serena', Careful: 'Cauta',
  Docile: 'Dócil', Gentle: 'Amable', Hardy: 'Fuerte', Hasty: 'Activa', Impish: 'Agitada', Jolly: 'Alegre',
  Lax: 'Floja', Lonely: 'Huraña', Mild: 'Afable', Modest: 'Modesta', Naive: 'Ingenua', Naughty: 'Pícara',
  Quiet: 'Mansa', Quirky: 'Rara', Rash: 'Alocada', Relaxed: 'Plácida', Sassy: 'Grosera', Serious: 'Seria',
  Timid: 'Miedosa',
};
export function natureLabel(n) {
  const nat = typeof n === 'string' ? dex.natures.get(n) : n;
  const mods = nat.plus ? ` (+${STAT_SHORT[nat.plus]} −${STAT_SHORT[nat.minus]})` : ' (neutra)';
  return `${NATURE_ES[nat.name] || nat.name} (${nat.name})${mods}`;
}

export const esc = s => ('' + (s ?? '')).replace(/[&<>"']/g, c => (
  {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const TYPE_COLORS = {
  Normal: '#9fa19f', Fire: '#e62829', Water: '#2980ef', Electric: '#fac000', Grass: '#3fa129', Ice: '#3dcef3',
  Fighting: '#ff8000', Poison: '#9141cb', Ground: '#915121', Flying: '#81b9ef', Psychic: '#ef4179', Bug: '#91a119',
  Rock: '#afa981', Ghost: '#704170', Dragon: '#5060e1', Dark: '#624d4e', Steel: '#60a1b8', Fairy: '#ef70ef',
  Stellar: '#40b5a5', '???': '#68a090',
};
/** Variables CSS --c1/--c2 con los colores de los tipos (para degradados). */
export function typeVars(types) {
  const [a, b = a] = types;
  return `--c1:${TYPE_COLORS[a] || '#888'};--c2:${TYPE_COLORS[b] || '#888'}`;
}
export function typeBadge(t, small = false) {
  return `<span class="type t-${esc(t)}${small ? ' sm' : ''}" title="${esc(t)}">${esc(TYPE_ES[t] || t)}</span>`;
}
export function catBadge(c) {
  return `<span class="cat cat-${esc(c)}">${esc(CAT_ES[c] || c)}</span>`;
}

// ---------- Sprites ----------
export function iconHTML(species) {
  const i = Icons.getPokemon(species);
  return `<span class="picon" style="${i.style}"></span>`;
}
export function itemIconHTML(item) {
  if (!item) return '';
  const i = Icons.getItem(item);
  return `<span class="iicon" style="${i.style}"></span>`;
}
// Lista de URLs de sprite a probar en orden (animado → estático → PokéAPI).
export function spriteURLs(species, shiny = false) {
  const urls = [];
  try { urls.push(Sprites.getPokemon(species, {gen: 'ani', shiny}).url); } catch {}
  try { urls.push(Sprites.getPokemon(species, {gen: 'gen5', shiny}).url); } catch {}
  try { urls.push(Sprites.getDexPokemon(species, {shiny}).url); } catch {}
  // Respaldo: sprites de PokéAPI (sólo formas base, indexadas por número de Pokédex).
  const sp = dex.species.get(species);
  if (sp?.exists && !sp.forme && sp.num > 0) {
    urls.push(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${sp.num}.png`);
  }
  return [...new Set(urls)];
}
// Ilustración oficial (PokéAPI) para las formas base; para el resto, sprites de Showdown.
export function artworkURLs(species, shiny = false) {
  const sp = dex.species.get(species);
  const urls = [];
  if (sp?.exists && !sp.forme && sp.num > 0) {
    urls.push(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${shiny ? 'shiny/' : ''}${sp.num}.png`);
  }
  try { urls.push(Sprites.getDexPokemon(species, {shiny}).url); } catch {}
  return [...new Set([...urls, ...spriteURLs(species, shiny)])];
}
export function artworkImg(species, attrs = '', shiny = false) {
  const urls = artworkURLs(species, shiny);
  return `<img src="${esc(urls[0])}" data-fallback="${esc(JSON.stringify(urls.slice(1)))}" alt="${esc(species)}" ${attrs} onerror="window.__spriteFallback(this)">`;
}
export function spriteImg(species, attrs = '', shiny = false) {
  const urls = spriteURLs(species, shiny);
  const rest = esc(JSON.stringify(urls.slice(1)));
  return `<img src="${esc(urls[0])}" data-fallback="${rest}" alt="${esc(species)}" loading="lazy" ${attrs} onerror="window.__spriteFallback(this)">`;
}
window.__spriteFallback = img => {
  const list = JSON.parse(img.dataset.fallback || '[]');
  if (!list.length) { img.onerror = null; img.style.visibility = 'hidden'; return; }
  img.src = list.shift();
  img.dataset.fallback = JSON.stringify(list);
};

// ---------- Especies ----------
let speciesCache;
export function allSpecies() {
  if (speciesCache) return speciesCache;
  speciesCache = [...dex.species.all()]
    .filter(s => s.exists && s.num > 0 && !['CAP', 'Custom', 'Future'].includes(s.isNonstandard))
    .sort((a, b) => a.num - b.num || (a.forme ? 1 : 0) - (b.forme ? 1 : 0) || a.name.localeCompare(b.name));
  return speciesCache;
}
export const getSpecies = name => {
  const s = dex.species.get(name);
  return s && s.exists ? s : null;
};

// Multiplicador de daño recibido por cada tipo atacante.
export function defensiveMatchups(types) {
  const out = {};
  for (const atk of TYPES) {
    let m = 1;
    for (const def of types) {
      const code = dex.types.get(def)?.damageTaken?.[atk] ?? 0;
      m *= code === 1 ? 2 : code === 2 ? 0.5 : code === 3 ? 0 : 1;
    }
    out[atk] = m;
  }
  return out;
}
export function effectiveness(atkType, defTypes) {
  let m = 1;
  for (const def of defTypes) {
    const code = dex.types.get(def)?.damageTaken?.[atkType] ?? 0;
    m *= code === 1 ? 2 : code === 2 ? 0.5 : code === 3 ? 0 : 1;
  }
  return m;
}

// ---------- Movimientos aprendibles ----------
const lsCache = new Map();
async function rawLearnset(sp) {
  const tryGet = async id => { try { return (await dex.learnsets.get(id))?.learnset; } catch { return undefined; } };
  return (await tryGet(sp.id)) ||
    (sp.changesFrom && await tryGet(toID(sp.changesFrom))) ||
    (sp.baseSpecies !== sp.name && await tryGet(toID(sp.baseSpecies))) || {};
}
/**
 * Devuelve {gen, level:[{lvl,move}], tm:[], egg:[], tutor:[], event:[], all:Set<id>} usando la
 * generación más reciente en la que la especie tiene datos.
 */
export async function getLearnset(species) {
  const sp = typeof species === 'string' ? getSpecies(species) : species;
  if (!sp) return null;
  if (lsCache.has(sp.id)) return lsCache.get(sp.id);
  const own = await rawLearnset(sp);
  let gen = 0;
  for (const srcs of Object.values(own)) for (const s of srcs) gen = Math.max(gen, +s[0] || 0);
  const res = {gen, level: [], tm: [], egg: [], tutor: [], event: [], all: new Set()};
  const seen = {tm: new Set(), egg: new Set(), tutor: new Set(), event: new Set()};
  const add = (bucket, move) => { if (!seen[bucket].has(move)) { seen[bucket].add(move); res[bucket].push(move); } };
  for (const [move, srcs] of Object.entries(own)) {
    for (const s of srcs) {
      if (+s[0] !== gen) continue;
      res.all.add(move);
      const kind = s[1];
      if (kind === 'L') res.level.push({lvl: parseInt(s.slice(2)) || 0, move});
      else if (kind === 'M') add('tm', move);
      else if (kind === 'E') add('egg', move);
      else if (kind === 'T') add('tutor', move);
      else if (kind === 'S') add('event', move);
    }
  }
  // Los movimientos huevo y de evoluciones previas también son aprendibles por la evolución.
  let pre = sp.prevo ? getSpecies(sp.prevo) : null;
  while (pre) {
    const ls = await rawLearnset(pre);
    for (const [move, srcs] of Object.entries(ls)) {
      for (const s of srcs) {
        if (+s[0] !== gen) continue;
        if (!res.all.has(move) && s[1] === 'E') add('egg', move);
        res.all.add(move);
      }
    }
    pre = pre.prevo ? getSpecies(pre.prevo) : null;
  }
  res.level.sort((a, b) => a.lvl - b.lvl || a.move.localeCompare(b.move));
  lsCache.set(sp.id, res);
  return res;
}

// ---------- Builds recomendadas (Smogon) ----------
const LOCAL_SETS = {
  1: () => import('@smogon/sets/gen1.json'), 2: () => import('@smogon/sets/gen2.json'),
  3: () => import('@smogon/sets/gen3.json'), 4: () => import('@smogon/sets/gen4.json'),
  5: () => import('@smogon/sets/gen5.json'), 6: () => import('@smogon/sets/gen6.json'),
  7: () => import('@smogon/sets/gen7.json'), 8: () => import('@smogon/sets/gen8.json'),
};
const REMOTE_SETS = g => [
  `https://data.pkmn.cc/sets/gen${g}.json`,
  `https://pkmn.github.io/smogon/data/sets/gen${g}.json`,
];
const setsCache = new Map();

const FORMAT_NAMES = {
  ou: 'OU', uu: 'UU', ru: 'RU', nu: 'NU', pu: 'PU', zu: 'ZU', lc: 'LC', ubers: 'Ubers', uber: 'Ubers',
  dex: 'Smogon Dex', monotype: 'Monotype', doublesou: 'Doubles OU', nationaldex: 'National Dex',
  nationaldexuu: 'National Dex UU', nationaldexmonotype: 'National Dex Monotype', anythinggoes: 'Anything Goes',
  ag: 'Anything Goes', '1v1': '1v1', cap: 'CAP', balancedhackmons: 'Balanced Hackmons',
  battlestadiumsingles: 'Battle Stadium Singles', battlestadiumdoubles: 'Battle Stadium Doubles',
  bss: 'Battle Stadium Singles', ubersuu: 'Ubers UU', lcuu: 'LC UU', almostanyability: 'Almost Any Ability',
  stabmons: 'STABmons', godlygift: 'Godly Gift', mixandmega: 'Mix and Mega', vgc: 'VGC',
  battlespotsingles: 'Battle Spot Singles', battlespotdoubles: 'Battle Spot Doubles', letsgoou: "Let's Go OU",
};
export function formatLabel(id) {
  const raw = ('' + id).replace(/^gen\d+/, '');
  if (FORMAT_NAMES[raw]) return FORMAT_NAMES[raw];
  const vgc = raw.match(/^vgc(\d{4})(.*)$/);
  if (vgc) return `VGC ${vgc[1]}${vgc[2] ? ' ' + vgc[2].replace(/^reg/, 'Reg. ').toUpperCase().replace('REG. ', 'Reg. ') : ''}`;
  return raw.length <= 4 ? raw.toUpperCase() : raw.charAt(0).toUpperCase() + raw.slice(1);
}
const first = v => (Array.isArray(v) ? first(v[0]) : v);
const alts = v => (Array.isArray(v) ? v.map(first).join(' / ') : v);

function normalizeSet(species, format, name, s, gen) {
  const evs = first(s.evs) || {};
  const ivs = first(s.ivs) || {};
  const isVGC = /vgc|battlestadium|battlespot|bss/.test(format);
  const set = {
    name: '', species: first(s.species) || species, item: first(s.item) || '', ability: first(s.ability) || '',
    nature: first(s.nature) || '', teraType: gen >= 9 ? first(s.teratypes ?? s.teraType ?? s.teraTypes) || '' : '',
    level: s.level || (isVGC ? 50 : 100), gender: '',
    evs: Object.fromEntries(STATS.map(k => [k, evs[k] ?? 0])),
    ivs: Object.fromEntries(STATS.map(k => [k, ivs[k] ?? 31])),
    moves: (s.moves || []).map(first).filter(Boolean),
  };
  // Si no hay EVs (gen 1-2 o datos incompletos) asumimos 252 en todo para gens antiguas.
  if (gen <= 2 && !s.evs) set.evs = Object.fromEntries(STATS.map(k => [k, 252]));
  return {
    format, formatLabel: formatLabel(format), name, set,
    alts: {
      moves: (s.moves || []).map(alts), item: alts(s.item), ability: alts(s.ability), nature: alts(s.nature),
      teraType: alts(s.teratypes ?? s.teraType ?? s.teraTypes),
    },
  };
}

/** Devuelve {[speciesName]: Build[]} para la generación indicada. */
export function getSets(gen) {
  if (setsCache.has(gen)) return setsCache.get(gen);
  const p = (async () => {
    let raw = null;
    for (const url of REMOTE_SETS(gen)) {
      try {
        const r = await fetch(url);
        if (r.ok) { raw = await r.json(); break; }
      } catch { /* sin red: probamos la siguiente fuente */ }
    }
    if (!raw && LOCAL_SETS[gen]) raw = (await LOCAL_SETS[gen]()).default;
    if (!raw) return {};
    // Las fuentes anidan los datos de forma distinta (formato → [fuente] → especie → set, o
    // especie → formato → set), así que recorremos el árbol y reconocemos cada nivel.
    const out = {};
    const walk = (node, path) => {
      for (const [k, v] of Object.entries(node || {})) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
        if (Array.isArray(v.moves)) {
          const species = [...path].reverse().find(x => getSpecies(x));
          if (!species) continue;
          const format = path.find(x => /^gen\d/.test(x)) || path.find(x => x !== species && !['dex', 'stats'].includes(x)) || `gen${gen}`;
          const sp = getSpecies(species).name;
          (out[sp] ||= []).push(normalizeSet(sp, format, k, v, gen));
        } else if (path.length < 4) {
          walk(v, [...path, k]);
        }
      }
    };
    walk(raw, []);
    return out;
  })();
  setsCache.set(gen, p);
  return p;
}
export async function setsFor(gen, speciesName) {
  const all = await getSets(gen);
  const sp = getSpecies(speciesName);
  return all[speciesName] || (sp && all[sp.name]) || [];
}

// ---------- Importar / exportar en formato Showdown ----------
export function exportSet(set) {
  const clean = {...set};
  if (!clean.teraType) delete clean.teraType;
  if (!clean.level || clean.level === 100) delete clean.level;
  return Sets.exportSet(clean).replace(/ +$/gm, '').trim();
}
export function exportTeam(sets) {
  return sets.filter(s => s && s.species).map(exportSet).join('\n\n') + '\n';
}
export function importTeam(text) {
  // Admite varios equipos con cabecera "=== [formato] Nombre ===": tomamos sólo los Pokémon.
  const cleaned = text.replace(/^===.*===\s*$/gm, '');
  const team = Team.import(cleaned);
  return (team?.team || []).filter(s => s.species).map(fillSet);
}
export function fillSet(s) {
  const sp = getSpecies(s.species);
  return {
    name: s.name && s.name !== s.species ? s.name : '',
    species: sp ? sp.name : s.species, item: s.item || '', ability: s.ability || (sp ? sp.abilities[0] : ''),
    nature: s.nature || '', teraType: s.teraType || '', level: s.level || 100, gender: s.gender || '',
    shiny: !!s.shiny, happiness: s.happiness,
    evs: Object.fromEntries(STATS.map(k => [k, s.evs?.[k] ?? 0])),
    ivs: Object.fromEntries(STATS.map(k => [k, s.ivs?.[k] ?? 31])),
    moves: [...(s.moves || [])].slice(0, 4),
  };
}

// ---------- Equipos guardados (localStorage) ----------
const TEAMS_KEY = 'poketools-teams-v1';
export function loadTeams() {
  try { return JSON.parse(localStorage.getItem(TEAMS_KEY)) || []; } catch { return []; }
}
export function saveTeams(teams) {
  localStorage.setItem(TEAMS_KEY, JSON.stringify(teams));
  window.dispatchEvent(new CustomEvent('teams-changed'));
}

// ---------- Utilidades de interfaz ----------
let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
}
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast('¡Copiado al portapapeles!');
}
/** values: lista de cadenas o de pares [valor, etiqueta] (la etiqueta también sirve para buscar). */
export function datalist(id, values) {
  let dl = document.getElementById(id);
  if (!dl) { dl = document.createElement('datalist'); dl.id = id; document.body.appendChild(dl); }
  dl.innerHTML = values.map(v => Array.isArray(v)
    ? `<option value="${esc(v[0])}"${v[1] && v[1] !== v[0] ? ` label="${esc(v[1])}"` : ''}></option>`
    : `<option value="${esc(v)}"></option>`).join('');
  return id;
}
export const bus = new EventTarget();
export function goTab(name) { bus.dispatchEvent(new CustomEvent('tab', {detail: name})); }

// ---------- Estadísticas (gen 3+) ----------
export function calcStat(stat, base, iv = 31, ev = 0, level = 100, nature = null, speciesName = '') {
  if (stat === 'hp') {
    if (toID(speciesName) === 'shedinja') return 1;
    return Math.floor((2 * base + iv + Math.floor(ev / 4)) * level / 100) + level + 10;
  }
  const nat = nature ? dex.natures.get(nature) : null;
  const mod = nat?.plus === stat ? 1.1 : nat?.minus === stat ? 0.9 : 1;
  return Math.floor((Math.floor((2 * base + iv + Math.floor(ev / 4)) * level / 100) + 5) * mod);
}
export function statColor(v) {
  const h = Math.min(v, 200) / 200 * 140;
  return `hsl(${h}, 75%, 50%)`;
}

// ---------- Datos extra de especies en castellano (PokéAPI) ----------
import DEX_ES from '../dex-es.json';
export const speciesES = sp => (sp && sp.num > 0 ? DEX_ES[sp.num] : null) || null;
export const loadEncounters = () => import('../encounters-es.json').then(m => m.default);
export const GROWTH_ES = {1: 'Lento', 2: 'Medio', 3: 'Rápido', 4: 'Parabólico', 5: 'Errático', 6: 'Fluctuante'};

// Nombres de formas en castellano (para mostrar y para buscar).
const FORME_ES = {
  Mega: 'Mega', 'Mega-X': 'Mega X', 'Mega-Y': 'Mega Y', 'Mega-Z': 'Mega Z', Alola: 'de Alola', Galar: 'de Galar',
  Hisui: 'de Hisui', Paldea: 'de Paldea', 'Paldea-Combat': 'de Paldea (combativa)', 'Paldea-Blaze': 'de Paldea (ardiente)',
  'Paldea-Aqua': 'de Paldea (acuática)', Gmax: 'Gigamax', Wash: 'Lavado', Heat: 'Calor', Frost: 'Frío', Fan: 'Ventilador',
  Mow: 'Corte', Therian: 'Tótem', Origin: 'Origen', 'Rapid-Strike': 'Fluido', 'Single-Strike': 'Brusco', Crowned: 'Suprema',
  Shadow: 'Jinete Espectral', Ice: 'Jinete Glacial', Sky: 'Cielo', Attack: 'Ataque', Defense: 'Defensa', Speed: 'Velocidad',
  Wellspring: 'Máscara Fuente', Hearthflame: 'Máscara Horno', Cornerstone: 'Máscara Cimiento', Bloodmoon: 'Luna Carmesí',
  Terastal: 'Teracristal', Stellar: 'Astral', Black: 'Negro', White: 'Blanco', Dusk: 'Crepuscular', Midnight: 'Nocturna',
  'Dusk-Mane': 'Melena Crepuscular', 'Dawn-Wings': 'Alas del Alba', Ultra: 'Ultra', Eternamax: 'Dinamax Infinito',
  Primal: 'Primigenio', Resolute: 'Brío', Pirouette: 'Danza', Sunny: 'Sol', Rainy: 'Lluvia', Snowy: 'Nieve',
  School: 'Banco', Busted: 'Descubierta', Hangry: 'Voraz', Noice: 'Cara Deshielo', Zen: 'Daruma', 'Galar-Zen': 'Daruma de Galar',
  F: 'Hembra', M: 'Macho', Antique: 'Genuina', Artisan: 'Artesana', Masterpiece: 'Obra Maestra', Hero: 'Heroica',
  Complete: 'Completa', '10%': '10%', Unbound: 'Desatado', Sandy: 'Arena', Trash: 'Basura', 'Low-Key': 'Grave',
  'Original': 'Original', Starter: 'Compañero', 'Four': 'Familia de Cuatro', Roaming: 'Andante', Curly: 'Curvada',
  Droopy: 'Lánguida', Stretchy: 'Recta', 'Blue-Striped': 'Raya Azul', 'White-Striped': 'Raya Blanca',
};
export function formeES(sp) {
  if (!sp?.forme) return '';
  return FORME_ES[sp.forme] || sp.forme.replace(/-/g, ' ');
}
/** Nombre en castellano para mostrar (sólo si difiere del oficial en inglés). */
export function speciesNameES(sp) {
  const base = speciesES(sp)?.n || sp.baseSpecies;
  return sp.forme ? `${base} ${formeES(sp)}` : base;
}

// ---------- Búsqueda con tolerancia a erratas ----------
let searchIdx;
function searchIndex() {
  if (searchIdx) return searchIdx;
  searchIdx = allSpecies().map(s => ({s, keys: [toID(s.name), toID(speciesNameES(s)), toID(s.baseSpecies + formeES(s))]}));
  return searchIdx;
}
export function levenshtein(a, b) {
  if (a === b) return 0;
  const prev = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[b.length];
}
/** Devuelve {list, fuzzy}: coincidencias exactas por subcadena o, si no hay, las más parecidas. */
export function searchSpecies(query, pool = null) {
  const q = toID(query);
  const idx = pool ? searchIndex().filter(e => pool.has(e.s)) : searchIndex();
  if (!q) return {list: idx.map(e => e.s), fuzzy: false};
  const exact = idx.filter(e => e.keys.some(k => k.includes(q)));
  if (exact.length) {
    // Primero los que empiezan por el texto buscado.
    exact.sort((a, b) => (b.keys.some(k => k.startsWith(q)) - a.keys.some(k => k.startsWith(q))));
    return {list: exact.map(e => e.s), fuzzy: false};
  }
  const max = Math.max(1, Math.floor(q.length / 3));
  const scored = idx.map(e => ({s: e.s, d: Math.min(...e.keys.map(k => levenshtein(q, k.slice(0, q.length + 1))))}))
    .filter(x => x.d <= max).sort((a, b) => a.d - b.d);
  return {list: scored.map(x => x.s), fuzzy: true};
}
