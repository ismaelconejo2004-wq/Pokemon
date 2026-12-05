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

## Uso

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # genera la web estática en dist/
npm run preview  # sirve dist/ para probar el build
```

### Publicarla en GitHub Pages

El workflow `.github/workflows/deploy.yml` publica la web al hacer push a `main`.
Hay que activarlo una vez en **Settings → Pages → Source: GitHub Actions**.

## Datos

- Pokédex, movimientos, habilidades y aprendizaje: [`@pkmn/dex`](https://github.com/pkmn/ps) (datos de Pokémon Showdown).
- Cálculo de daño: [`@smogon/calc`](https://github.com/smogon/damage-calc).
- Builds: se descargan en vivo de [data.pkmn.cc](https://data.pkmn.cc) (análisis de Smogon, incluida Gen 9);
  si no hay conexión, se usan las de `@smogon/sets` incluidas en la web (Gen 1-8).
- Sprites e iconos: servidor de sprites de Pokémon Showdown (`@pkmn/img`).

Los nombres de Pokémon, movimientos, objetos y habilidades están en inglés a propósito: es lo que
entiende el importador de Pokémon Showdown.
