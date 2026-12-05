# PokéTools

Web con todo lo necesario para jugar y montar equipos competitivos de Pokémon, en un solo sitio:

1. **Pokédex** – buscador con todos los Pokémon (y sus formas). Para cada uno muestra:
   tipos, habilidades (con descripción y la oculta marcada), línea evolutiva con el método de cada evolución,
   estadísticas base con rangos a nivel 100, debilidades/resistencias, movimientos aprendibles
   (por nivel, MT, huevo, tutor y evento) y, al final, **builds recomendadas de Smogon** que se pueden copiar,
   añadir al equipo o probar en la calculadora.
2. **Calculadora de daño** – usa el mismo motor que [calc.pokemonshowdown.com](https://calc.pokemonshowdown.com)
   (`@smogon/calc`): generaciones 1-9, individual/dobles, EVs/IVs/naturaleza, mejoras de estadísticas,
   teracristalización, estados, PS actuales, críticos, número de golpes, clima, terreno, pantallas, trampas,
   Refuerzo, Viento Afín, habilidades Desastre, etc. Carga builds de Smogon, texto de Showdown o Pokémon de tus equipos.
3. **Team Builder** – crea y guarda varios equipos (se guardan en el navegador), edita cada Pokémon
   (objeto, habilidad, teratipo, naturaleza, EVs/IVs con estadísticas finales, movimientos) y
   **copia el equipo en formato Showdown** con un clic. También importa equipos pegando texto.
   Incluye análisis de debilidades, cobertura ofensiva y velocidades del equipo.
   Revisa la **legalidad del formato** (OU, VGC, Ubers, Monotype…) y da **avisos** (debilidades compartidas, sin trampas,
   sin control de velocidad…), **sugiere compañeros**, y permite **compartir el equipo por enlace** o **exportarlo como imagen**.
4. **Buscador** – movimientos, habilidades y objetos (en castellano o inglés) y qué Pokémon los aprenden o tienen.
5. **Tabla de tipos** interactiva: defensa (uno o dos tipos), ataque y tabla completa.

Extras: búsqueda con nombres y formas en castellano y tolerante a erratas, favoritos e historial, datos extra
en la Pokédex (ratio de captura, ciclos de huevo, EVs que da, descripción, dónde encontrarlo), en la calculadora
**"¿A quién debilito?"** contra los Pokémon más usados y **comparativa de velocidad**, botón de variocolor, tema
claro/oscuro, atajos de teclado (pulsa `?`), diseño adaptado al móvil e instalable como app (funciona sin conexión).

## Estructura

- `app/` – código fuente (HTML, JS y CSS) y `app/i18n-es.json` con las traducciones.
- `index.html` + `assets/` (en la raíz) – **web ya compilada**, lista para GitHub Pages
  (Settings → Pages → rama `Main`, carpeta `/ (root)`).
- `scripts/build-i18n.mjs` – regenera las traducciones al castellano desde PokéAPI.

## Desarrollo

```bash
npm install
npm run dev      # servidor de desarrollo
npm run build    # compila la web en la raíz (index.html + assets/)
npm run i18n     # vuelve a descargar las traducciones de PokéAPI
```

Después de cambiar algo en `app/`, ejecuta `npm run build` y sube también `index.html` y `assets/`.

## Datos

- Pokédex, movimientos, habilidades y aprendizaje: [`@pkmn/dex`](https://github.com/pkmn/ps) (datos de Pokémon Showdown).
- Cálculo de daño: [`@smogon/calc`](https://github.com/smogon/damage-calc).
- Builds: se descargan en vivo de [data.pkmn.cc](https://data.pkmn.cc) (análisis de Smogon, incluida Gen 9);
  si no hay conexión, se usan las de `@smogon/sets` incluidas en la web (Gen 1-8).
- Sprites e iconos: servidor de sprites de Pokémon Showdown (`@pkmn/img`) e ilustraciones oficiales de PokéAPI.
- Nombres y descripciones en castellano (España) de movimientos, habilidades y objetos: [PokéAPI](https://github.com/PokeAPI/pokeapi).

Toda la web muestra movimientos, habilidades y objetos en castellano y acepta escribirlos en castellano o en inglés.
El texto que se copia para Pokémon Showdown sale en inglés porque es el único idioma que entiende su importador.
