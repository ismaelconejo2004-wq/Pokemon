// Datos de referencia del metajuego y análisis de equipos: Pokémon más usados, velocidades,
// avisos estratégicos, legalidad por formato y sugerencias de compañeros.
import {Generations, Pokemon} from '@smogon/calc';
import {
  dex, toID, getSpecies, getSets, getLearnset, effectiveness, TYPES, TYPE_ES, STATS, calcStat, moveName, itemName,
  abilityName, speciesNameES,
} from './data.js';

const gen9 = Generations.get(9);

// Listas de Pokémon habituales (orientativas). Si hay builds de Smogon se usan sus EVs reales.
const OU = ['Great Tusk', 'Kingambit', 'Gholdengo', 'Dragapult', 'Iron Valiant', 'Gliscor', 'Corviknight', 'Landorus-Therian',
  'Zamazenta', 'Raging Bolt', 'Ogerpon-Wellspring', 'Ting-Lu', 'Garganacl', 'Samurott-Hisui', 'Iron Moth', 'Darkrai',
  'Primarina', 'Cinderace', 'Slowking-Galar', 'Toxapex', 'Clefable', 'Dondozo', 'Heatran', 'Kyurem', 'Iron Treads',
  'Roaring Moon', 'Walking Wake', 'Gouging Fire', 'Dragonite', 'Volcarona', 'Skeledirge', 'Weavile', 'Ninetales-Alola',
  'Pecharunt', 'Hatterene', 'Alomomola', 'Blissey', 'Iron Crown', 'Enamorus', 'Meowscarada', 'Excadrill', 'Tornadus-Therian',
  'Hydrapple', 'Zapdos', 'Moltres', 'Archaludon', 'Ursaluna-Bloodmoon', 'Iron Boulder', 'Sinistcha', 'Rotom-Wash'];
const VGC = ['Flutter Mane', 'Incineroar', 'Rillaboom', 'Amoonguss', 'Urshifu-Rapid-Strike', 'Urshifu', 'Tornadus', 'Chi-Yu',
  'Iron Hands', 'Ogerpon-Hearthflame', 'Ogerpon-Wellspring', 'Calyrex-Shadow', 'Calyrex-Ice', 'Miraidon', 'Koraidon',
  'Zamazenta-Crowned', 'Terapagos', 'Farigiraf', 'Indeedee-F', 'Whimsicott', 'Pelipper', 'Archaludon', 'Sneasler',
  'Gholdengo', 'Kingambit', 'Dragonite', 'Raging Bolt', 'Landorus', 'Volcarona', 'Grimmsnarl', 'Ursaluna',
  'Ursaluna-Bloodmoon', 'Kyogre', 'Groudon', 'Lunala', 'Iron Crown', 'Chien-Pao', 'Maushold', 'Dondozo', 'Tatsugiri',
  'Garchomp', 'Gastrodon', 'Annihilape', 'Talonflame', 'Glimmora', 'Porygon2', 'Torkoal', 'Smeargle'];

export const REF = {
  ou: {label: 'Más usados en OU (individual)', level: 100, list: OU, formats: /^gen9ou$|^ou$/},
  vgc: {label: 'Más usados en VGC (dobles)', level: 50, list: VGC, formats: /vgc|battlestadiumdoubles/},
};

/** Devuelve [{species, set, smogon}] para la lista de referencia indicada. */
export async function refSets(kind) {
  const ref = REF[kind];
  const all = await getSets(9).catch(() => ({}));
  return ref.list.filter(n => gen9.species.get(toID(n)) && getSpecies(n)).map(name => {
    const sp = getSpecies(name);
    const builds = all[sp.name] || [];
    const b = builds.find(x => ref.formats.test(x.format.replace(/^gen9/, '')) || ref.formats.test(x.format)) || null;
    if (b) return {species: sp.name, set: {...b.set, level: ref.level}, smogon: true, build: b.name};
    // Sin datos de Smogon: reparto genérico (orientativo).
    const fast = sp.baseStats.spe >= 80;
    const physical = sp.baseStats.atk >= sp.baseStats.spa;
    return {
      species: sp.name, smogon: false,
      set: {
        species: sp.name, level: ref.level, ability: sp.abilities[0], item: '',
        nature: fast ? (physical ? 'Jolly' : 'Timid') : (physical ? 'Adamant' : 'Modest'),
        evs: {hp: fast ? 4 : 252, atk: physical ? 252 : 0, def: 0, spa: physical ? 0 : 252, spd: 0, spe: fast ? 252 : 4},
        ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31}, moves: [],
      },
    };
  });
}

/** Velocidad final de un set (sin mejoras), incluyendo Pañuelo Elegido. */
export function setSpeed(set) {
  const sp = getSpecies(set.species);
  if (!sp) return 0;
  let v = calcStat('spe', sp.baseStats.spe, set.ivs?.spe ?? 31, set.evs?.spe ?? 0, set.level || 100, set.nature);
  if (toID(set.item) === 'choicescarf') v = Math.floor(v * 1.5);
  return v;
}

export function calcPokemon(set) {
  return new Pokemon(gen9, set.species, {
    level: set.level || 100, nature: set.nature || 'Hardy', ability: set.ability || undefined, item: set.item || undefined,
    evs: set.evs, ivs: set.ivs,
  });
}

// ---------- Análisis de equipos ----------
export const ABILITY_MODS = {
  levitate: {Ground: 0}, flashfire: {Fire: 0}, wellbakedbody: {Fire: 0}, waterabsorb: {Water: 0}, stormdrain: {Water: 0},
  dryskin: {Water: 0, Fire: 1.25}, voltabsorb: {Electric: 0}, lightningrod: {Electric: 0}, motordrive: {Electric: 0},
  sapsipper: {Grass: 0}, eartheater: {Ground: 0}, thickfat: {Fire: 0.5, Ice: 0.5}, heatproof: {Fire: 0.5},
  purifyingsalt: {Ghost: 0.5}, waterbubble: {Fire: 0.5},
};
export function defEff(atkType, types, ability) {
  let e = effectiveness(atkType, types);
  const mod = ABILITY_MODS[toID(ability)]?.[atkType];
  if (mod !== undefined) e *= mod;
  return e;
}
/** Para cada tipo atacante: cuántos miembros son débiles y cuántos resisten. */
export function teamWeaknesses(mons) {
  const out = {};
  for (const t of TYPES) {
    let weak = 0, resist = 0;
    for (const m of mons) {
      const sp = getSpecies(m.species);
      if (!sp) continue;
      const e = defEff(t, sp.types, m.ability);
      if (e > 1) weak++;
      if (e < 1) resist++;
    }
    out[t] = {weak, resist};
  }
  return out;
}

const HAZARDS = ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'ceaselessedge', 'stoneaxe'];
const REMOVAL = ['rapidspin', 'defog', 'mortalspin', 'tidyup', 'courtchange'];
const PIVOTS = ['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'chillyreception', 'shedtail'];
const SPEED_CONTROL = ['tailwind', 'trickroom', 'icywind', 'electroweb', 'thunderwave', 'stickyweb', 'dragondance', 'quiverdance',
  'shellsmash', 'agility', 'rockpolish', 'nastyplot', 'bulkup', 'scaleshot', 'flamecharge', 'rapidspin', 'trailblaze', 'shiftgear',
  'autotomize', 'victorydance', 'bleakwindstorm', 'nuzzle', 'glare', 'scaryface'];
const SMOGON_BANNED_MOVES = ['batonpass', 'lastrespects', 'shedtail', 'doubleteam', 'minimize', 'fissure', 'guillotine', 'horndrill', 'sheercold'];
const SMOGON_BANNED_ABILITIES = ['moody', 'shadowtag', 'arenatrap', 'powerconstruct'];
const SMOGON_BANNED_ITEMS = ['kingsrock', 'razorfang', 'brightpowder', 'laxincense'];
const SINGLES_TIER_ORDER = ['AG', 'Uber', '(Uber)', 'OU', '(OU)', 'UUBL', 'UU', '(UU)', 'RUBL', 'RU', 'NUBL', 'NU', '(NU)', 'PUBL', 'PU',
  '(PU)', 'ZUBL', 'ZU', 'NFE', 'LC'];

export function detectFormat(f) {
  f = (f || '').toLowerCase();
  if (/champions/.test(f)) return 'champions';
  if (/vgc|battle stadium doubles|bsd/.test(f)) return 'vgc';
  if (/national|natdex/.test(f)) return 'natdex';
  if (/monotype/.test(f)) return 'monotype';
  if (/doubles/.test(f)) return 'doublesou';
  if (/ubers/.test(f)) return 'ubers';
  if (/\buu\b/.test(f)) return 'uu';
  if (/\bou\b|battle stadium|bss|singles/.test(f)) return 'ou';
  return 'libre';
}
export const FORMAT_NAME = {
  ou: 'OU', ubers: 'Ubers', uu: 'UU', doublesou: 'Doubles OU', vgc: 'VGC', natdex: 'National Dex', monotype: 'Monotype',
  champions: 'Pokémon Champions', libre: 'formato libre',
};
const isDoubles = f => ['vgc', 'doublesou', 'champions'].includes(f);

/**
 * Revisa el equipo y devuelve una lista de avisos {level: 'error'|'warn'|'info'|'ok', text}.
 * La comprobación de legalidad es aproximada: Showdown aplica la lista oficial al importar.
 */
export async function analyzeTeam(team) {
  const fmt = detectFormat(team.format);
  const mons = team.mons.filter(m => m && getSpecies(m.species));
  const out = [];
  const add = (level, text) => out.push({level, text});
  if (!mons.length) return [{level: 'info', text: 'Añade Pokémon para ver el análisis del equipo.'}];
  const nameOf = m => m.name || m.species;

  // --- Legalidad ---
  const seen = new Map();
  for (const m of mons) {
    const sp = getSpecies(m.species);
    seen.set(sp.baseSpecies, (seen.get(sp.baseSpecies) || 0) + 1);
    if (fmt !== 'natdex' && fmt !== 'libre' && fmt !== 'champions' && ['Past', 'Unobtainable', 'LGPE', 'Future'].includes(sp.isNonstandard)) {
      add('error', `${nameOf(m)} no está disponible en Escarlata/Púrpura (no es legal en ${FORMAT_NAME[fmt]}).`);
    }
    const item = m.item && dex.items.get(m.item);
    if (item?.exists && item.isNonstandard === 'Past' && fmt !== 'natdex' && fmt !== 'libre') {
      add('error', `${nameOf(m)}: el objeto ${itemName(m.item)} no existe en la generación 9.`);
    }
    for (const mv of m.moves) {
      const md = dex.moves.get(mv);
      if (md.exists && md.isNonstandard === 'Past' && fmt !== 'natdex' && fmt !== 'libre') add('error', `${nameOf(m)}: ${moveName(mv)} no existe en la generación 9.`);
    }
    const ls = await getLearnset(sp);
    const illegal = m.moves.filter(mv => ls?.all.size && !ls.all.has(toID(mv)));
    if (illegal.length) add('warn', `${nameOf(m)} quizá no pueda aprender: ${illegal.map(moveName).join(', ')}.`);
    const evs = STATS.reduce((a, k) => a + (m.evs?.[k] || 0), 0);
    if (evs > 510) add('error', `${nameOf(m)} tiene ${evs} EVs (máximo 510).`);
    if (['ou', 'uu', 'ubers', 'monotype', 'natdex', 'doublesou'].includes(fmt)) {
      if (SMOGON_BANNED_ABILITIES.includes(toID(m.ability))) add('error', `${nameOf(m)}: la habilidad ${abilityName(m.ability)} está prohibida en Smogon.`);
      if (SMOGON_BANNED_ITEMS.includes(toID(m.item))) add('error', `${nameOf(m)}: el objeto ${itemName(m.item)} está prohibido en Smogon.`);
      const banned = m.moves.filter(mv => SMOGON_BANNED_MOVES.includes(toID(mv)) && !(fmt === 'ubers' && toID(mv) === 'shedtail'));
      if (banned.length) add('error', `${nameOf(m)}: ${banned.map(moveName).join(', ')} está prohibido en ${FORMAT_NAME[fmt]}.`);
    }
    const tier = fmt === 'natdex' ? (sp.natDexTier || sp.tier) : sp.tier;
    const rank = SINGLES_TIER_ORDER.indexOf(tier);
    if (fmt === 'ou' && (tier === 'Uber' || tier === 'AG' || tier === '(Uber)')) add('error', `${nameOf(m)} está en Ubers: no se puede usar en OU.`);
    if (fmt === 'ubers' && tier === 'AG') add('error', `${nameOf(m)} sólo se permite en Anything Goes.`);
    if (fmt === 'uu' && rank >= 0 && rank < SINGLES_TIER_ORDER.indexOf('UU')) add('error', `${nameOf(m)} es de un tier superior (${tier}): no se permite en UU.`);
    if (fmt === 'doublesou' && sp.doublesTier === 'DUber') add('error', `${nameOf(m)} está prohibido en Doubles OU.`);
    if (fmt === 'vgc') {
      if (sp.tags?.includes('Mythical')) add('error', `${nameOf(m)} es singular (mítico): prohibido en VGC.`);
      if (m.level && m.level !== 50) add('info', `${nameOf(m)} está a nivel ${m.level}; en VGC se juega a nivel 50 (Showdown lo ajusta solo).`);
    }
  }
  for (const [base, n] of seen) if (n > 1) add('error', `Cláusula de especie: hay ${n} ${base}.`);
  if (fmt === 'vgc' || fmt === 'champions' || fmt === 'doublesou') {
    const items = mons.map(m => m.item).filter(Boolean);
    const dup = [...new Set(items.filter((x, i) => items.indexOf(x) !== i))];
    if (dup.length && fmt !== 'doublesou') add('error', `Cláusula de objetos: ${dup.map(itemName).join(', ')} está repetido.`);
  }
  if (fmt === 'vgc') {
    const restricted = mons.filter(m => getSpecies(m.species).tags?.includes('Restricted Legendary'));
    if (restricted.length) add('info', `Llevas ${restricted.length} legendario(s) restringido(s) (${restricted.map(nameOf).join(', ')}). Según la regulación se permiten 0, 1 o 2.`);
  }
  if (fmt === 'monotype') {
    const common = TYPES.filter(t => mons.every(m => getSpecies(m.species).types.includes(t)));
    if (!common.length) add('error', 'En Monotype todos los Pokémon deben compartir un tipo.');
  }

  // --- Estrategia ---
  if (mons.length < 6) add('info', `Te quedan ${6 - mons.length} hueco(s) libre(s).`);
  for (const m of mons) {
    if (m.moves.length < 4) add('warn', `${nameOf(m)} sólo tiene ${m.moves.length} movimiento(s).`);
    const evs = STATS.reduce((a, k) => a + (m.evs?.[k] || 0), 0);
    if (evs < 508 && evs <= 510) add('info', `${nameOf(m)} tiene ${510 - evs} EVs sin repartir.`);
    if (!m.item) add('info', `${nameOf(m)} no lleva objeto.`);
  }
  const weak = teamWeaknesses(mons);
  for (const t of TYPES) {
    const {weak: w, resist: r} = weak[t];
    if (w >= 3 && w > r) add('warn', `${w} Pokémon son débiles a ${TYPE_ES[t]} y sólo ${r} lo resiste(n).`);
    else if (mons.length >= 4 && w >= 2 && r === 0) add('info', `Nadie resiste ${TYPE_ES[t]} y ${w} son débiles.`);
  }
  const allMoves = mons.flatMap(m => m.moves.map(toID));
  const has = list => allMoves.some(x => list.includes(x));
  if (!isDoubles(fmt) && mons.length >= 3) {
    if (!has(HAZARDS)) add('warn', 'Nadie coloca trampas (Trampa Rocas, Púas…).');
    if (!has(REMOVAL)) add('warn', 'Nadie quita trampas (Giro Rápido, Despejar, Giro Mortal, Limpieza General…).');
    if (!has(PIVOTS)) add('info', 'No hay movimientos de pivote (Ida y Vuelta, Voltiocambio, Viraje…).');
  }
  const lvl = isDoubles(fmt) ? 50 : 100;
  const fastest = Math.max(...mons.map(m => setSpeed({...m, level: m.level || lvl})));
  const fastThreshold = lvl === 50 ? 150 : 300;
  const hasPriority = mons.some(m => m.moves.some(mv => dex.moves.get(mv).priority > 0 && dex.moves.get(mv).category !== 'Status'));
  if (fastest < fastThreshold && !has(SPEED_CONTROL)) add('warn', `El equipo es lento (el más rápido tiene ${fastest} de Velocidad) y no tiene control de velocidad.`);
  if (!hasPriority && mons.length >= 4) add('info', 'Ningún Pokémon tiene movimientos con prioridad.');
  if (isDoubles(fmt)) {
    const noProtect = mons.filter(m => !m.moves.some(mv => ['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark'].includes(toID(mv))));
    if (noProtect.length >= 3) add('info', `${noProtect.length} Pokémon no llevan Protección; en dobles es casi imprescindible.`);
  }
  const cats = mons.map(m => {
    const c = m.moves.map(mv => dex.moves.get(mv)).filter(x => x.exists && x.category !== 'Status').map(x => x.category);
    return c.length ? (c.every(x => x === 'Physical') ? 'P' : c.every(x => x === 'Special') ? 'S' : 'M') : null;
  }).filter(Boolean);
  if (cats.length >= 4 && cats.every(c => c === 'P')) add('warn', 'Todos tus atacantes son físicos: un rival con Fuego Fatuo o Intimidación te frena mucho.');
  if (cats.length >= 4 && cats.every(c => c === 'S')) add('warn', 'Todos tus atacantes son especiales: un muro especial (Blissey, Toxapex…) te frena mucho.');
  const coverage = TYPES.filter(t => !mons.some(m => m.moves.some(mv => {
    const md = dex.moves.get(mv);
    return md.exists && md.category !== 'Status' && effectiveness(md.type, [t]) > 1;
  })));
  if (mons.length >= 4 && coverage.length) add('info', `Ningún ataque es supereficaz contra: ${coverage.map(t => TYPE_ES[t]).join(', ')}.`);

  if (!out.some(x => x.level === 'error' || x.level === 'warn')) add('ok', mons.length < 6 ? 'Vas bien: de momento no hay problemas importantes.' : '¡Buen equipo! No se han encontrado problemas importantes.');
  const order = {error: 0, warn: 1, info: 2, ok: 3};
  return out.sort((a, b) => order[a.level] - order[b.level]);
}

/** Sugiere Pokémon de la lista de referencia que tapen las debilidades del equipo. */
export async function suggestTeammates(team, n = 6) {
  const fmt = detectFormat(team.format);
  const mons = team.mons.filter(m => m && getSpecies(m.species));
  const kind = isDoubles(fmt) ? 'vgc' : 'ou';
  const candidates = await refSets(kind);
  const weak = teamWeaknesses(mons);
  const minWeak = mons.length <= 2 ? 1 : 2;
  const problem = TYPES.filter(t => weak[t].weak >= minWeak && weak[t].weak > weak[t].resist);
  const allMoves = mons.flatMap(m => m.moves.map(toID));
  const needHazard = !isDoubles(fmt) && !allMoves.some(x => HAZARDS.includes(x));
  const needRemoval = !isDoubles(fmt) && !allMoves.some(x => REMOVAL.includes(x));
  const bases = new Set(mons.map(m => getSpecies(m.species).baseSpecies));
  const scored = [];
  for (const c of candidates) {
    const sp = getSpecies(c.species);
    if (bases.has(sp.baseSpecies)) continue;
    if (fmt === 'ou' && ['Uber', 'AG'].includes(sp.tier)) continue;
    let score = 0;
    const reasons = [];
    const covers = [];
    for (const t of problem) {
      const e = defEff(t, sp.types, c.set.ability);
      if (e === 0) { score += 2.5; covers.push(`inmune a ${TYPE_ES[t]}`); }
      else if (e < 1) { score += 1.5; covers.push(`resiste ${TYPE_ES[t]}`); }
      else if (e > 1) score -= 1.2;
    }
    if (covers.length) reasons.push(covers.join(', '));
    const moves = (c.set.moves || []).map(toID);
    if (needHazard && moves.some(x => HAZARDS.includes(x))) { score += 1.2; reasons.push('coloca trampas'); }
    if (needRemoval && moves.some(x => REMOVAL.includes(x))) { score += 1.2; reasons.push('quita trampas'); }
    // Pequeño desempate por la posición en la lista de uso.
    score += (candidates.length - candidates.indexOf(c)) / candidates.length * 0.5;
    if (reasons.length) scored.push({...c, score, reasons, nameES: speciesNameES(sp)});
  }
  return {problem, list: scored.sort((a, b) => b.score - a.score).slice(0, n)};
}
