// Información extra de los métodos evolutivos que no viene en los datos de Pokémon Showdown:
// sexo, naturaleza, formas aleatorias, región/juego, cambios entre generaciones, etc.
import {NATURE_ES} from './data.js';
import {itemName, abilityName, moveName} from './i18n.js';

const nat = list => list.map(n => NATURE_ES[n] || n).join(', ');
const AMPED = ['Hardy', 'Brave', 'Adamant', 'Naughty', 'Docile', 'Impish', 'Lax', 'Hasty', 'Jolly', 'Naive', 'Rash', 'Sassy', 'Quirky'];
const LOWKEY = ['Lonely', 'Bold', 'Relaxed', 'Timid', 'Serious', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Calm', 'Gentle', 'Careful'];

const HISUI_ONLY = 'Esta forma solo se consigue evolucionándolo en Leyendas: Arceus; en el resto de juegos evoluciona a la forma normal.';
const REGION = {
  Alola: 'Esta forma solo se consigue evolucionándolo en Alola (Sol, Luna, Ultrasol y Ultraluna); en otros juegos evoluciona a la forma normal.',
  Galar: 'Esta forma solo se consigue evolucionándolo en Galar (Espada y Escudo); en otros juegos evoluciona a la forma normal.',
};
const WALK = 'Caminar 1000 pasos con él fuera de la Poké Ball (modo ¡Vamos!) y después subirlo de nivel';
const BURMY = 'La forma de Wormadam depende del manto de Burmy, que cambia según el terreno de su último combate: Planta (hierba), Arena (cuevas, arena) o Basura (edificios).';
const VIVILLON = 'El diseño de las alas depende de la región configurada en la consola (o la del juego donde se capturó Scatterbug).';
const ALCREMIE = 'La forma de Alcremie depende del confite que lleve, del sentido y la duración del giro y de la hora del día.';

/** Devuelve {text?: string que sustituye al método, notes: string[]} */
export function evoNotes(sp) {
  const name = sp.name;
  const notes = [];
  let text;
  const add = s => notes.push(s);

  if (sp.evoRegion && REGION[sp.evoRegion]) add(REGION[sp.evoRegion]);
  if (['Typhlosion-Hisui', 'Samurott-Hisui', 'Decidueye-Hisui', 'Lilligant-Hisui', 'Braviary-Hisui', 'Avalugg-Hisui', 'Sliggoo-Hisui'].includes(name)) add(HISUI_ONLY);
  if (name.startsWith('Vivillon')) add(VIVILLON);
  if (name.startsWith('Alcremie')) {
    text = `Hacer girar al personaje (moviendo el stick en círculos) mientras Milcery lleva un confite`;
    add(ALCREMIE);
  }

  switch (name) {
    // --- Naturaleza ---
    case 'Toxtricity':
      text = 'Subir al nivel 30 con una de estas naturalezas: ' + nat(AMPED);
      add('Con cualquier otra naturaleza evoluciona a la Forma Grave.'); break;
    case 'Toxtricity-Low-Key':
      text = 'Subir al nivel 30 con una de estas naturalezas: ' + nat(LOWKEY);
      add('Con cualquier otra naturaleza evoluciona a la Forma Aguda.'); break;

    // --- Sexo ---
    case 'Gallade': text = `Usar ${itemName('Dawn Stone')} en un Kirlia macho`; add('Las hembras no pueden evolucionar a Gallade; Kirlia de ambos sexos evoluciona a Gardevoir al nivel 30.'); break;
    case 'Froslass': text = `Usar ${itemName('Dawn Stone')} en un Snorunt hembra`; add('Los machos no pueden evolucionar a Froslass; Snorunt de ambos sexos evoluciona a Glalie al nivel 42.'); break;
    case 'Vespiquen': text = 'Subir al nivel 21 siendo hembra'; add('Los Combee macho no evolucionan.'); break;
    case 'Salazzle': text = 'Subir al nivel 33 siendo hembra'; add('Los Salandit macho no evolucionan.'); break;
    case 'Mothim': text = 'Subir al nivel 20 siendo macho (con cualquier manto)'; break;
    case 'Wormadam': text = 'Subir al nivel 20 siendo hembra con el Manto Planta'; add(BURMY); break;
    case 'Wormadam-Sandy': text = 'Subir al nivel 20 siendo hembra con el Manto Arena'; add(BURMY); break;
    case 'Wormadam-Trash': text = 'Subir al nivel 20 siendo hembra con el Manto Basura'; add(BURMY); break;
    case 'Meowstic': text = 'Subir al nivel 25 siendo macho'; add('Las hembras evolucionan a la forma hembra de Meowstic.'); break;
    case 'Meowstic-F': text = 'Subir al nivel 25 siendo hembra'; add('Los machos evolucionan a la forma macho de Meowstic.'); break;
    case 'Oinkologne': text = 'Subir al nivel 18 siendo macho'; add('Las hembras evolucionan a la forma hembra de Oinkologne.'); break;
    case 'Oinkologne-F': text = 'Subir al nivel 18 siendo hembra'; add('Los machos evolucionan a la forma macho de Oinkologne.'); break;
    case 'Basculegion': add('Basculin Raya Blanca macho → Basculegion macho. Las hembras dan la forma hembra.'); break;
    case 'Basculegion-F': add('Basculin Raya Blanca hembra → Basculegion hembra. Los machos dan la forma macho.'); break;

    // --- Aleatorio / especiales ---
    case 'Silcoon': case 'Cascoon':
      text = 'Subir al nivel 7';
      add('Que Wurmple evolucione a Silcoon o a Cascoon es aleatorio: depende de un valor oculto (su "personalidad"), no se puede elegir.'); break;
    case 'Ninjask': add('Si al evolucionar tienes un hueco libre en el equipo y una Poké Ball en la mochila, también aparece Shedinja.'); break;
    case 'Shedinja':
      text = 'Aparece al evolucionar Nincada a Ninjask (nivel 20)';
      add('Necesitas un hueco libre en el equipo y una Poké Ball normal en la mochila (se gasta).'); break;
    case 'Maushold': text = 'Subir al nivel 25'; add('Sale la Familia de Tres solo 1 de cada 100 veces (es aleatorio); lo normal es la Familia de Cuatro.'); break;
    case 'Maushold-Four': text = 'Subir al nivel 25'; add('Es el resultado habitual (99 de cada 100 veces); la Familia de Tres es rara.'); break;
    case 'Dudunsparce': add('Lo normal es la forma de dos segmentos (99 de cada 100 veces).'); break;
    case 'Dudunsparce-Three-Segment': add('La forma de tres segmentos es rara: sale 1 de cada 100 veces (aleatorio).'); break;
    case 'Palafin': text = 'Subir al nivel 38 mientras estás en el Círculo Unión con otro jugador (en línea o local)'; break;
    case 'Pawmot': case 'Rabsca': case 'Brambleghast': text = WALK; break;
    case 'Annihilape': text = `Usar ${moveName('Rage Fist')} 20 veces en combate y después subir de nivel`; break;
    case 'Kingambit':
      text = 'Derrotar a 3 Bisharp que llevan el Distintivo de Líder (lideran grupos de Pawniard) y después subir de nivel';
      add('Los Bisharp con el Distintivo de Líder aparecen con varios Pawniard alrededor; el que vaya a evolucionar debe ser quien los derrote.'); break;
    case 'Gholdengo': text = 'Subir de nivel teniendo 999 Monedas de Gimmighoul en la mochila'; add('Las monedas se obtienen de Gimmighoul (forma andante) y de cofres por Paldea.'); break;
    case 'Lycanroc': add(`Rockruff con la habilidad ${abilityName('Own Tempo')} no evoluciona a esta forma.`); break;
    case 'Lycanroc-Midnight': add(`Rockruff con la habilidad ${abilityName('Own Tempo')} no evoluciona a esta forma.`); break;
    case 'Lycanroc-Dusk': text = `Subir al nivel 25 entre las 17:00 y las 17:59 con un Rockruff con la habilidad ${abilityName('Own Tempo')}`; break;
    case 'Solgaleo': text = 'Subir al nivel 53 en Sol, Ultrasol o Espada'; break;
    case 'Lunala': text = 'Subir al nivel 53 en Luna, Ultraluna o Escudo'; break;
    case 'Urshifu': text = 'Superar la torre del estilo Brusco (tipo Siniestro) en la Isla de la Armadura y leer el pergamino de su cima (Espada y Escudo)'; add('Se elige qué torre superar; la decisión es definitiva para ese Kubfu.'); break;
    case 'Urshifu-Rapid-Strike': text = 'Superar la torre del estilo Fluido (tipo Agua) en la Isla de la Armadura y leer el pergamino de su cima (Espada y Escudo)'; add('Se elige qué torre superar; la decisión es definitiva para ese Kubfu.'); break;
    case 'Sirfetch’d': add('Solo Farfetch’d de Galar. Los golpes críticos deben darse en el mismo combate sin que se debilite (ayudan Foco Energía, Puerro o movimientos con alto índice de crítico).'); break;
    case 'Runerigus': add('Solo Yamask de Galar, en el Área Silvestre de Espada y Escudo.'); break;
    case 'Obstagoon': add('Solo Linoone de Galar.'); break;
    case 'Perrserker': add('Solo Meowth de Galar.'); break;
    case 'Cursola': add('Solo Corsola de Galar.'); break;
    case 'Mr. Rime': add('Solo Mr. Mime de Galar.'); break;
    case 'Clodsire': add('Solo Wooper de Paldea (el Wooper normal evoluciona a Quagsire).'); break;
    case 'Wyrdeer': text = 'En Leyendas: Arceus, usar 20 veces Asalto Barrera en estilo rápido'; add(`En Escarlata/Púrpura (DLC): subir de nivel conociendo ${moveName('Psyshield Bash')}.`); break;
    case 'Overqwil': text = 'En Leyendas: Arceus, usar 20 veces Mil Púas Tóxicas en estilo fuerte'; add(`Solo Qwilfish de Hisui. En Escarlata/Púrpura (DLC): subir de nivel conociendo ${moveName('Barb Barrage')}.`); break;
    case 'Sneasler': text = `Subir de nivel de día llevando ${itemName('Razor Claw')}`; add('Solo Sneasel de Hisui (en Leyendas: Arceus se usa la Garra Afilada de día).'); break;
    case 'Weavile': add('Con Sneasel de Hisui se obtiene Sneasler (de día).'); break;

    case 'Escavalier': text = 'Intercambiarlo por un Shelmet'; add('Karrablast evoluciona a Escavalier y el Shelmet recibido a Accelgor. Si alguno lleva Piedra Eterna, no evoluciona.'); break;
    case 'Accelgor': text = 'Intercambiarlo por un Karrablast'; add('Shelmet evoluciona a Accelgor y el Karrablast recibido a Escavalier. Si alguno lleva Piedra Eterna, no evoluciona.'); break;

    // --- Métodos que cambiaron entre juegos ---
    case 'Leafeon': add('Desde Espada/Escudo. En juegos anteriores: subir de nivel cerca de la Roca Musgo.'); break;
    case 'Glaceon': add('Desde Espada/Escudo. En juegos anteriores: subir de nivel cerca de la Roca Hielo.'); break;
    case 'Magnezone': case 'Vikavolt': add('Desde Espada/Escudo. En juegos anteriores: subir de nivel en una zona con un campo magnético especial.'); break;
    case 'Probopass': add(`Desde Espada/Escudo (y en Escarlata/Púrpura): usar ${itemName('Thunder Stone')}.`); break;
    case 'Crabominable': add('Desde Espada/Escudo. En Sol/Luna: subir de nivel en el Monte Lanakila.'); break;
    case 'Sylveon': text = 'Subir de nivel conociendo un movimiento de tipo Hada y con mucha amistad'; add('En la 6.ª y 7.ª generación se pedían 2 corazones de afecto (Poké Recreo / Poké Amigos).'); break;
    case 'Milotic': add('En la 3.ª y 4.ª generación se evolucionaba subiendo de nivel con la condición Belleza alta.'); break;
    case 'Espeon': add('Si ya conoce un movimiento de tipo Hada, puede evolucionar antes a Sylveon.'); break;
    case 'Umbreon': add('Si ya conoce un movimiento de tipo Hada, puede evolucionar antes a Sylveon.'); break;
    case 'Mantine': add('Remoraid debe estar en el equipo (no hace falta que combata).'); break;
    case 'Pangoro': add('Basta con tener un Pokémon de tipo Siniestro en el equipo.'); break;
    case 'Goodra': case 'Goodra-Hisui': add('Tiene que estar lloviendo (o haber niebla) en el mapa; la lluvia provocada en combate no cuenta.'); break;
    case 'Polteageist': add('El Sinistea Falsificado usa la Tetera Agrietada; el Genuino, la Tetera Rota (y da Polteageist Genuino).'); break;
    case 'Polteageist-Antique': add('Solo el Sinistea Genuino (marca en la base de la taza) da esta forma.'); break;
    case 'Sinistcha': add('Poltchageist Imitación usa el Cuenco Mediocre; el Original, el Cuenco Exquisito.'); break;
    case 'Sinistcha-Masterpiece': add('Solo Poltchageist Original (sello en la base del cuenco) da esta forma.'); break;
    case 'Armarouge': add('La Armadura Auspiciosa se consigue en Escarlata (en Púrpura, por intercambio).'); break;
    case 'Ceruledge': add('La Armadura Maldita se consigue en Púrpura (en Escarlata, por intercambio).'); break;
    case 'Hitmonlee': case 'Hitmonchan': case 'Hitmontop': add('Se comparan sus estadísticas de Ataque y Defensa en el momento de subir al nivel 20.'); break;
    case 'Marowak-Alola': add('En Sol/Luna y Ultrasol/Ultraluna Cubone evoluciona a esta forma de noche.'); break;
    case 'Exeggutor-Alola': case 'Raichu-Alola': break;
  }
  return {text, notes};
}
