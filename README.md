# ♞ ChessTramp · Laboratorio Táctico & Variantes

Ajedrez serio, en local y sin distracciones. Un laboratorio completo para
entrenar táctica, jugar contra bots con Elo real, construir tus propias líneas,
analizar PGN con Stockfish y retar a un amigo en salas privadas 1vs1.

![ChessTramp](logo.svg)

---

## Arrancar en 10 segundos

Haz doble clic en:

```
INICIAR_CHESSTRAMP.bat
```

Se abre un servidor local en `http://127.0.0.1:8777/index.html` y el navegador
automáticamente. Cierra la ventana negra para detenerlo.

> **Importante:** no abras `index.html` con doble clic. El motor usa Web Workers
> y WebAssembly, y el navegador los bloquea en `file://`. Usa el `.bat` o
> cualquier servidor HTTP.

### Requisitos

- Windows 10/11
- Python 3 (el lanzador usa `py -3` o `python`)
- Un navegador moderno (Chrome, Edge, Firefox)

---

## Qué incluye

### ♟ Jugar contra 6 bots

| Bot | Elo | Estilo |
|---|---:|---|
| 🐣 Novato | 400 | Aprende las reglas, falla mucho |
| 🦊 Aprendiz | 750 | Ya ve capturas sencillas |
| 🐺 Club | 1100 | Táctica básica y desarrollo |
| 🦅 Táctico | 1500 | Castiga errores y piezas colgadas |
| 🐉 Maestro | 2000 | Cálculo profundo |
| 👑 Stockfish Dios | 3200+ | Motor sin límites |

- Reloj opcional: sin reloj, `3+2`, `10+0`, `15+10`.
- Elo K=32 al terminar cada partida.
- Flechas de sugerencia en vivo, barra de evaluación, sonidos y coordenadas.
- Elo real mediante `UCI_LimitStrength`, `UCI_Elo` y `Skill Level`.

### ✧ Puzzles tácticos

- **80 posiciones reales** de la base pública de Lichess (CC0).
- Temas: mate en 1, mate en 2, pieza colgada, clavada, horquilla, rayos X,
  ataque descubierto y ventaja.
- Elo de puzzles independiente, racha, mejor racha y contador de resueltos.
- Filtros por tema y dificultad.
- **Puzzle diario de Lichess** con la API pública (si hay internet).
- Pistas con flecha y solución paso a paso.

### ⌘ Variantes · “Trampas & Líneas”

- Graba líneas jugando en el tablero o pegando SAN.
- Guarda nombre, apertura, lado a entrenar, dificultad y notas.
- Entrenador de memoria: el rival mueve solo y tú repites tu línea.
- Exporta e importa tus variantes en JSON.
- Ejemplos de aperturas: Londres, Caro-Kann, Eslava, Italiana, Najdorf, Francesa,
  Gambito de Dama y personalizadas.

### ⌕ Analizar PGN

- Pega un PGN o sube un archivo `.pgn`.
- Navegación con flechas del teclado (`←`/`→`).
- Barra de evaluación, línea del motor y flecha de la mejor jugada.
- Clasificación automática: **??** blunder, **?** error, **?!** imprecisión, **★** mejor.
- Detección de piezas sin defensa.
- Botón **Analizar todo** para revisar la partida completa.
- Incluye la Partida de la Ópera de Morphy como ejemplo.

### ♜ Amigos y salas 1vs1

- Perfil con nombre, usuario, código de 6 caracteres y Elo.
- Agrega amigos por código.
- Salas privadas con reloj configurable (`3+2`, `10+0`, `15+10`).
- Sincronización en tiempo real por Firestore: jugadas, reloj, resultado y Elo.
- Ranking global, ranking de amigos y bots de referencia.

> El modo online necesita Firebase. Sin configurarlo, ChessTramp funciona al
> 100 % en local. Guía paso a paso: **`CONFIGURAR_FIREBASE_Y_GITHUB.md`**.

---

## Controles

| Acción | Cómo |
|---|---|
| Mover | Arrastrar o pulsar origen y destino |
| Promocionar | Se abre un selector con dama, torre, alfil y caballo |
| Voltear tablero | Botón **Voltear** |
| Navegar PGN | `←` / `→` o los botones del visor |
| Cerrar modal | `Esc` o clic fuera |
| Sonido | Botón **🔊 Sonido** |

---

## Estructura

```
ChessTramp/
├─ index.html                      Interfaz completa
├─ app.js                          Lógica: tablero, motor, puzzles, online
├─ style.css                       Tema oscuro inspirado en Lichess
├─ logo.svg                        Logo propio (caballo/rey)
├─ firebase-config.js              Claves de Firebase (opcional)
├─ server.py                       Servidor local con cabeceras WASM
├─ INICIAR_CHESSTRAMP.bat          Lanzador de Windows
├─ CONFIGURAR_FIREBASE_Y_GITHUB.md Guía de Firebase y Pages
├─ .nojekyll                       Necesario para GitHub Pages
├─ lib/
│  └─ chess.js                     Reglas de ajedrez (chess.js 0.10.3)
├─ engine/
│  ├─ stockfish-19-lite-single.js  Motor Stockfish 19 Lite (WASM)
│  └─ stockfish-19-lite-single.wasm
├─ pieces/                         Piezas SVG cburnett
└─ data/
   └─ puzzles.js                   80 puzzles tácticos (Lichess CC0)
```

Todo es local: no hay build, no hay `npm install`, no hay servidor externo
obligatorio. Solo abrir y jugar.

---

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio.
2. **Settings → Pages → Deploy from a branch → main → / (root)**.
3. Abre `https://TUUSUARIO.github.io/TUREPOSITORIO/`.
4. Si quieres cuentas y salas online, sigue
   `CONFIGURAR_FIREBASE_Y_GITHUB.md` y añade tu dominio a los autorizados.

El proyecto funciona en Pages sin configuración extra: Stockfish es
monohilo (`single`), por lo que no necesita las cabeceras
`Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` de SharedArrayBuffer.

---

## Créditos y licencias

- **Stockfish** — GPLv3 · <https://stockfishchess.org>
- **stockfish.js / stockfish.wasm** — <https://github.com/nmrugg/stockfish.js>
- **chess.js** — BSD · <https://github.com/jhlywa/chess.js>
- **Piezas cburnett** — CC BY-SA 3.0 · Lichess
- **Puzzles** — Lichess Puzzle DB, CC0
- **ChessTramp** — proyecto personal de aprendizaje

---

## Ideas para seguir creciendo

- Motor en un Web Worker dedicado con `MultiPV` visible.
- Guardar partidas completas en Firestore y reproducirlas.
- Modo torneo suizo local.
- PGN con comentarios y variantes.
- Temas de tablero y juego de piezas alternativos.
- Cálculo de Elo en Cloud Functions para un ranking competitivo.

Disfruta del laboratorio. ♞
