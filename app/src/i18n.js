// Traducciones al castellano (España) de movimientos, habilidades y objetos.
// Los datos internos y la exportación a Showdown siguen en inglés (es lo que entiende Showdown);
// aquí sólo se traduce lo que se muestra y se aceptan nombres en ambos idiomas al escribir.
import ES from '../i18n-es.json';
import {Dex} from '@pkmn/dex';

const dex = Dex.forGen(9);
const toID = s => ('' + (s ?? '')).toLowerCase().replace(/[^a-z0-9]+/g, '');

function table(kind, getter) {
  const es = ES[kind];
  const name = n => {
    if (!n) return '';
    const e = getter(n);
    return (e?.exists && es[e.id]?.n) || e?.name || n;
  };
  const desc = n => {
    const e = getter(n);
    if (!e?.exists) return '';
    return es[e.id]?.d || e.shortDesc || e.desc || '';
  };
  // Índice inverso: id del nombre en castellano o en inglés → nombre canónico en inglés.
  let rev;
  const resolve = text => {
    const id = toID(text);
    if (!id) return '';
    const direct = getter(id);
    if (direct?.exists) return direct.name;
    if (!rev) {
      rev = new Map();
      for (const [enId, v] of Object.entries(es)) {
        const e = getter(enId);
        if (e?.exists && !rev.has(toID(v.n))) rev.set(toID(v.n), e.name);
      }
    }
    return rev.get(id) || '';
  };
  return {name, desc, resolve};
}

export const MOVES = table('moves', n => dex.moves.get(n));
export const ABILITIES = table('abilities', n => dex.abilities.get(n));
export const ITEMS = table('items', n => dex.items.get(n));

export const moveName = MOVES.name;
export const abilityName = ABILITIES.name;
export const itemName = ITEMS.name;

// ---------- Condiciones de evolución ----------
const EVO = {
  'at night': 'de noche', 'during the day': 'de día', 'during rain': 'mientras llueve',
  'with an Atk stat > its Def stat': 'con Ataque mayor que Defensa',
  'with an Atk stat < its Def stat': 'con Ataque menor que Defensa',
  'with an Atk stat equal to its Def stat': 'con Ataque igual a Defensa',
  'with a Remoraid in party': 'con un Remoraid en el equipo',
  'near a special magnetic field': 'cerca de un campo magnético especial',
  'with a Shelmet': 'intercambiándolo por un Shelmet', 'with a Karrablast': 'intercambiándolo por un Karrablast',
  'with a Dark-type in the party': 'con un Pokémon de tipo Siniestro en el equipo',
  'with the console turned upside-down': 'con la consola boca abajo',
  'with a Fairy-type move and two levels of Affection': 'conociendo un movimiento de tipo Hada y con mucho cariño/amistad',
  'from a special Rockruff during the evening': 'un Rockruff especial al atardecer',
  'Land 3 critical hits in 1 battle': 'Asestar 3 golpes críticos en un mismo combate',
  'Have 49+ HP lost and walk under stone sculpture in Dusty Bowl': 'Perder 49 PS o más y pasar bajo el arco de piedra del Desfiladero Polvoriento',
  'spin while holding a Sweet': 'Girar con el personaje mientras lleva un dulce',
  'Use a Scroll of Darkness': 'Usar el Pergamino Siniestro', 'Use a Scroll of Waters': 'Usar el Pergamino Acuático',
  'Use Agile style Psyshield Bash 20 times': 'Usar 20 veces Asalto Barrera en estilo rápido',
  'in Legends: Arceus or Legends: Z-A': 'en Leyendas: Arceus o Leyendas: Z-A',
  "in Legends: Arceus when there's a full moon": 'en Leyendas: Arceus con luna llena',
  'Receive 294+ recoil without fainting': 'Recibir 294 PS o más de daño de retroceso sin debilitarse',
  'Use Strong style Barb Barrage 20 times': 'Usar 20 veces Mil Púas Tóxicas en estilo fuerte',
  "walk 1000 steps in Let's Go": 'caminar 1000 pasos con él fuera de la Poké Ball',
  "Walk 1000 steps in Let's Go": 'Caminar 1000 pasos con él fuera de la Poké Ball',
  'Use Rage Fist 20 times and level-up': 'Usar Puño Furia 20 veces y subir de nivel',
  'Defeat 3 Bisharp leading Pawniard and level-up': 'Derrotar a 3 Bisharp que lideren Pawniard y subir de nivel',
  'Level up with 999 Coins in the bag': 'Subir de nivel con 999 monedas de Gimmighoul en la mochila',
};
export const evoCondition = c => EVO[c] || c;

// ---------- Descripción del cálculo de daño ----------
const WEATHER_ES = {
  'Harsh Sunshine': 'sol abrasador', 'Heavy Rain': 'diluvio', 'Strong Winds': 'turbulencias',
  Rain: 'lluvia', Sun: 'sol', Sand: 'tormenta de arena', Snow: 'nieve', Hail: 'granizo',
};
const TERRAIN_ES = {Electric: 'Campo Eléctrico', Grassy: 'Campo de Hierba', Psychic: 'Campo Psíquico', Misty: 'Campo de Niebla'};
const PHRASES = [
  [/ vs\. /g, ' contra '],
  [/guaranteed OHKO/g, 'KO de un golpe asegurado (OHKO)'],
  [/guaranteed (\d)HKO/g, 'KO asegurado en $1 golpes ($1HKO)'],
  [/([\d.]+)% chance to OHKO/g, '$1% de probabilidad de KO de un golpe (OHKO)'],
  [/([\d.]+)% chance to (\d)HKO/g, '$1% de probabilidad de KO en $2 golpes ($2HKO)'],
  [/possible (\d)HKO/g, 'posible KO en $1 golpes'],
  [/approx\. /g, 'aprox. '],
  [/ after Stealth Rock/g, ' tras Trampa Rocas'],
  [/(\d) layers? of Spikes/g, (_, n) => `${n} ${n === '1' ? 'capa' : 'capas'} de Púas`],
  [/trapping damage/g, 'daño por atrapamiento'],
  [/burn damage/g, 'daño por quemadura'],
  [/toxic damage/g, 'daño por envenenamiento grave'],
  [/poison damage/g, 'daño por veneno'],
  [/Leech Seed damage/g, 'daño de Drenadoras'],
  [/Salt Cure/g, 'Salazón'],
  [/sandstorm damage/g, 'daño de la tormenta de arena'],
  [/hail damage/g, 'daño del granizo'],
  [/Grassy Terrain recovery/g, 'recuperación del Campo de Hierba'],
  [/ recovery/g, ' (recuperación)'],
  [/ damage/g, ' (daño)'],
  [/ after /g, ' tras '],
  [/ and /g, ' y '],
  [/ through Reflect/g, ' a través de Reflejo'],
  [/ through Light Screen/g, ' a través de Pantalla de Luz'],
  [/ through Aurora Veil/g, ' a través de Velo Aurora'],
  [/ with an ally's Friend Guard/g, ' con Compiescolta de un aliado'],
  [/ on a critical hit/g, ' con golpe crítico'],
  [/Helping Hand /g, 'con Refuerzo '],
  [/Battery boosted /g, 'potenciado por Batería '],
  [/Power Spot boosted /g, 'potenciado por Fuente Energía '],
  [/Steely Spirit boosted /g, 'potenciado por Alma Acerada '],
  [/ in (Harsh Sunshine|Heavy Rain|Strong Winds|Rain|Sun|Sand|Snow|Hail)/g, (_, w) => ` con ${WEATHER_ES[w]}`],
  [/ in (Electric|Grassy|Psychic|Misty) Terrain/g, (_, t) => ` en ${TERRAIN_ES[t]}`],
  [/\((\d+) hits\)/g, '($1 golpes)'],
  [/\bburned\b/g, 'quemado'],
  [/\bHP\b/g, 'PS'], [/\bAtk\b/g, 'Atq'], [/\bSpA\b/g, 'AtEsp'], [/\bSpD\b/g, 'DefEsp'], [/\bSpe\b/g, 'Vel'],
  [/Does not affect/gi, 'No afecta'],
];
/** Traduce la descripción que genera @smogon/calc, sustituyendo también los nombres propios. */
export function translateCalcDesc(desc, names = []) {
  let out = desc;
  // Primero los nombres (movimiento, objetos, habilidades), del más largo al más corto.
  const pairs = [];
  for (const [en, es] of names) if (en && es && en !== es) pairs.push([en, es]);
  pairs.sort((a, b) => b[0].length - a[0].length);
  for (const [en, es] of pairs) out = out.split(en).join(es);
  for (const [re, rep] of PHRASES) out = out.replace(re, rep);
  return out;
}
