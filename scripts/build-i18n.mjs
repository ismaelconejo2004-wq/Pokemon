// Genera app/i18n-es.json con los nombres y descripciones en castellano (España) de
// movimientos, habilidades y objetos, a partir de los CSV de PokéAPI.
// Uso: node scripts/build-i18n.mjs [carpeta-con-csv]
// Si no se indica carpeta, los CSV se descargan de GitHub.
import fs from 'node:fs';
import path from 'node:path';
import {Dex} from '@pkmn/dex';

const SRC = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
const dir = process.argv[2];
const ES = '7'; // id de idioma "es" (España) en PokéAPI

async function read(name) {
  const text = dir ? fs.readFileSync(path.join(dir, name + '.csv'), 'utf8') : await (await fetch(SRC + name + '.csv')).text();
  return parseCSV(text);
}
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const toID = s => ('' + s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const clean = s => s.replace(/\s+/g, ' ').replace(/­/g, '').trim();

// Los juegos "Leyendas" tienen mecánicas de combate distintas: sus descripciones no sirven.
const SKIP_VG = /legends|mega-dimension/;
// Preferimos Escarlata/Púrpura (las mecánicas que usan Showdown y la calculadora); si no, el juego más reciente.
const SV = /scarlet-violet|teal-mask|indigo-disk/;
const vgOrder = Object.fromEntries((await read('version_groups')).map(v => [v.id,
  SKIP_VG.test(v.identifier) ? -1 : SV.test(v.identifier) ? 1000 + +v.order : +v.order]));

async function build(kind, idCol, flavorVg = 'version_group_id', flavorText = 'flavor_text') {
  const base = await read(kind === 'move' ? 'moves' : kind === 'ability' ? 'abilities' : 'items');
  const ident = Object.fromEntries(base.map(r => [r.id, r.identifier]));
  const names = await read(`${kind}_names`);
  const flavor = await read(`${kind}_flavor_text`);
  const out = {};
  for (const r of names) {
    if (r.local_language_id !== ES || !ident[r[idCol]]) continue;
    out[toID(ident[r[idCol]])] = {n: clean(r.name)};
  }
  const best = {};
  for (const r of flavor) {
    if (r.language_id !== ES || !ident[r[idCol]]) continue;
    const id = toID(ident[r[idCol]]);
    const ord = vgOrder[r[flavorVg]] ?? 0;
    if (ord < 0 && best[id]) continue;
    if (best[id] && best[id].ord >= 0 && ord < 0) continue;
    if (!best[id] || ord >= best[id].ord) best[id] = {ord, text: clean(r[flavorText])};
  }
  for (const [id, b] of Object.entries(best)) if (out[id]) out[id].d = b.text;
  return out;
}

const moves = await build('move', 'move_id');
const abilities = await build('ability', 'ability_id');
const items = await build('item', 'item_id');

// Alias para identificadores que difieren entre PokéAPI y Showdown.
const alias = (table, showdownId, ...candidates) => {
  if (table[showdownId]) return;
  const hit = candidates.find(c => table[c]);
  if (hit) table[showdownId] = table[hit];
};
alias(moves, 'visegrip', 'vicegrip');
alias(items, 'prettyfeather', 'prettywing');
for (const m of Dex.forGen(9).moves.all()) {
  if (!moves[m.id]) alias(moves, m.id, m.id + 'physical', m.id + 'special');
}
for (const a of Dex.forGen(9).abilities.all()) {
  if (!abilities[a.id]) alias(abilities, a.id, ...Object.keys(abilities).filter(k => a.id.startsWith(k) && k.length > 8));
}

// Comprobamos la cobertura frente a los datos de Showdown.
const dex = Dex.forGen(9);
const report = (label, all, table) => {
  const missing = all.filter(x => !table[x.id]).map(x => x.name);
  console.log(`${label}: ${all.length - missing.length}/${all.length} traducidos`, missing.length ? '· faltan: ' + missing.slice(0, 40).join(', ') : '');
};
report('Movimientos', [...dex.moves.all()].filter(m => !m.isNonstandard || m.isNonstandard === 'Past'), moves);
report('Habilidades', [...dex.abilities.all()].filter(a => !a.isNonstandard && a.num > 0), abilities);
report('Objetos', [...dex.items.all()].filter(i => !i.isNonstandard), items);

fs.mkdirSync('app', {recursive: true});
fs.writeFileSync('app/i18n-es.json', JSON.stringify({moves, abilities, items}));
console.log('Escrito app/i18n-es.json', (fs.statSync('app/i18n-es.json').size / 1024).toFixed(0) + ' KB');
