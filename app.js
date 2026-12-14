/* ============================================================
   ChessTramp · app.js
   Laboratorio Táctico & Variantes
   Motor: Stockfish 19 Lite (WASM) · Reglas: chess.js
   ============================================================ */

import { firebaseConfig, firebaseEnabled, firebaseVersion } from "./firebase-config.js";

const { Chess } = window;
const FILES = "abcdefgh";
const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAME = { p: "Peón", n: "Caballo", b: "Alfil", r: "Torre", q: "Dama", k: "Rey" };

const BOTS = [
  { id: "novato", name: "Novato", elo: 400, skill: 0, depth: 1, limit: true, blunder: 0.46, desc: "Aprende las reglas", color: "#8fbf6a" },
  { id: "aprendiz", name: "Aprendiz", elo: 750, skill: 3, depth: 2, limit: true, blunder: 0.30, desc: "Ya ve capturas", color: "#d8a657" },
  { id: "club", name: "Club", elo: 1100, skill: 6, depth: 4, limit: true, blunder: 0.18, desc: "Táctica básica", color: "#6b9bd2" },
  { id: "tactico", name: "Táctico", elo: 1500, skill: 10, depth: 6, limit: true, blunder: 0.10, desc: "Castiga errores", color: "#5fcfc0" },
  { id: "maestro", name: "Maestro", elo: 2000, skill: 15, depth: 9, limit: true, blunder: 0.035, desc: "Cálculo profundo", color: "#a98bd4" },
  { id: "experto", name: "Experto", elo: 2400, skill: 18, depth: 12, limit: true, blunder: 0.015, desc: "Nivel titular", color: "#F97316" },
  { id: "gm", name: "Gran Maestro", elo: 2700, skill: 19, depth: 14, limit: true, blunder: 0.005, desc: "Candidato a GM", color: "#EC4899" },
  { id: "dios", name: "Stockfish Dios", elo: 3200, skill: 20, depth: 15, limit: false, blunder: 0, desc: "Sin piedad", color: "#e05d5d" }
];

/* Retratos vectoriales planos: sin emojis, una silueta por personalidad. */
const BOT_GLYPHS = {
  novato: '<path d="M32 13a7.5 7.5 0 0 1 4.2 13.7c2.5 1.8 4 4.6 4 7.8H23.8c0-3.2 1.5-6 4-7.8A7.5 7.5 0 0 1 32 13z"/><rect x="19" y="37" width="26" height="5" rx="2.5"/><rect x="16" y="45" width="32" height="6" rx="2.5"/>',
  aprendiz: '<path d="M32 21a6 6 0 0 1 3.3 11c1.8 1.4 2.9 3.5 2.9 5.9H25.8c0-2.4 1.1-4.5 2.9-5.9A6 6 0 0 1 32 21z"/><rect x="22.5" y="40" width="19" height="4.5" rx="2"/><rect x="19" y="47" width="26" height="5" rx="2"/><path d="M19 16l13-4.5L45 16l-13 4.5z"/><rect x="43.4" y="16" width="2.2" height="8" rx="1.1"/>',
  club: '<path d="M21 13h6v5h10v-5h6v12l-4 3v12l4 3v7H21v-7l4-3V28l-4-3z"/>',
  tactico: '<circle cx="32" cy="32" r="13" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="32" r="3.6"/><rect x="30" y="9" width="4" height="9" rx="2"/><rect x="30" y="46" width="4" height="9" rx="2"/><rect x="9" y="30" width="9" height="4" rx="2"/><rect x="46" y="30" width="9" height="4" rx="2"/>',
  maestro: '<path d="M20 21l6 6 6-10 6 10 6-6-3 20H23z"/><rect x="20" y="43" width="24" height="5" rx="2.5"/><rect x="17" y="50" width="30" height="5" rx="2.5"/>',
  experto: '<path d="M32 11l6 7-3 5c3.5 3.5 5 7.5 5 13H24c0-5.5 1.5-9.5 5-13l-3-5z"/><rect x="20" y="38" width="24" height="5" rx="2.5"/><rect x="17" y="46" width="30" height="5" rx="2.5"/>',
  gm: '<path d="M17 22l7 6 8-12 8 12 7-6-4 19H21z"/><circle cx="32" cy="12" r="2.8"/><rect x="18" y="43" width="28" height="5" rx="2.5"/><rect x="15" y="50" width="34" height="5" rx="2.5"/>',
  dios: '<path d="M18 25l7 7 7-12 7 12 7-7-4 20H22z"/><rect x="18" y="47" width="28" height="5" rx="2.5"/><path d="M11 17l5 3M53 17l-5 3M9 31h6M49 31h6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>'
};

function botAvatar(bot, extra = "", withElo = false) {
  const glyph = BOT_GLYPHS[bot.id] || BOT_GLYPHS.club;
  const band = withElo
    ? `<path d="M0 46h64v18H0z" fill="rgba(0,0,0,.36)"/><text x="32" y="59.5" text-anchor="middle" font-family="Segoe UI, Inter, sans-serif" font-size="13" font-weight="700" fill="#fff">${bot.elo}</text>`
    : "";
  return `<span class="bot-badge ${extra}" style="--bot:${bot.color || "#81b64c"}" aria-hidden="true">
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="${bot.color || "#81b64c"}"/><circle cx="32" cy="29" r="23.5" fill="rgba(0,0,0,.16)"/><g fill="#fff">${glyph}</g>${band}</svg>
  </span>`;
}

const VIEW_META = {
  home: ["Inicio", "Tu laboratorio de ajedrez, sin ruido y sin conexión."],
  play: ["Jugar", "Bots con Elo real, salas privadas y reloj configurable."],
  puzzles: ["Puzzles", "Táctica real con Elo, racha y detección de motivos."],
  variants: ["Variantes", "Construye, guarda y memoriza tus propias líneas."],
  analysis: ["Analizar PGN", "Revisión profunda con flechas, evaluación y blunders."],
  friends: ["Amigos", "Códigos, perfiles y desafíos 1vs1."],
  ranking: ["Ranking", "Clasificación Elo local y global."],
  openings: ["Aperturas", "Explora el libro de ECO A00–E99 con filtros por familia."]
};

const LS = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
  del(key) { try { localStorage.removeItem(key); } catch {} }
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const nowMs = () => Date.now();
const escapeHtml = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function randomCode(len = 6) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const c = window.crypto || {};
  if (c.getRandomValues) {
    const bytes = new Uint8Array(len);
    c.getRandomValues(bytes);
    for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  } else {
    for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function makeId() {
  try { return crypto.randomUUID(); } catch { return "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8); }
}

function initials(name = "?") {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() || "CT";
}

function fmtClock(ms) {
  if (ms === null || ms === undefined || !isFinite(ms)) return "—";
  ms = Math.max(0, ms);
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function parseTimeControl(value) {
  if (!value || value === "0") return null;
  const [base, inc] = value.split("|").map(Number);
  return { base: base * 1000, inc: (inc || 0) * 1000, label: `${Math.round(base / 60)}+${inc || 0}` };
}

function formatEval(cp, mate) {
  if (mate !== null && mate !== undefined) {
    const v = Math.abs(mate);
    return `${mate > 0 ? "+" : "−"}M${v}`;
  }
  if (cp === null || cp === undefined) return "0.0";
  const v = cp / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
}

function evalWinPercent(cp, mate) {
  if (mate !== null && mate !== undefined) return mate > 0 ? 100 : 0;
  if (cp === null || cp === undefined) return 50;
  return 50 + 50 * (2 / (1 + Math.exp(-cp / 380)) - 1);
}

function normalizeSan(san = "") {
  return san.replace(/[+#?!]+$/g, "").replace(/[+#?!]/g, "").trim();
}

function uciMove(from, to, promotion) {
  return `${from}${to}${promotion || ""}`;
}

function applyUci(chess, uci) {
  if (!uci || uci === "(none)") return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  try { return chess.move({ from, to, promotion: promotion || "q" }); } catch { return null; }
}

function pvToSan(chess, pv = [], max = 6) {
  const c = new Chess(chess.fen());
  const out = [];
  for (const uci of pv.slice(0, max)) {
    const m = applyUci(c, uci);
    if (!m) break;
    out.push(m.san);
  }
  return out.join(" ");
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch {}
  ta.remove();
}

/* ------------------------------------------------------------
   Estado
   ------------------------------------------------------------ */
function defaultProfile() {
  return {
    id: "local-" + makeId(),
    name: "Invitado",
    username: "@invitado",
    code: randomCode(),
    elo: 1200,
    puzzleElo: 1000,
    wins: 0,
    losses: 0,
    draws: 0,
    games: 0,
    puzzleSolved: 0,
    puzzleAttempts: 0,
    streak: 0,
    bestStreak: 0,
    createdAt: nowMs(),
    cloud: false
  };
}

function defaultSettings() {
  return { sound: true, showHints: true, flip: false, boardTheme: "wood" };
}

const state = {
  profile: defaultProfile(),
  settings: defaultSettings(),
  friends: [],
  games: [],
  variants: [],
  bots: BOTS,
  selectedBot: "club",
  view: "home",
  game: null,
  puzzle: null,
  daily: null,
  variantEditor: null,
  trainer: null,
  analysis: null,
  online: null,
  ranking: null,
  engineReady: false
};

const boards = {};
let engine = null;
let cloud = null;
let toastTimer = null;
let clockTimer = null;
let bootHidden = false;

/* ------------------------------------------------------------
   Sonido (WebAudio, sin archivos externos)
   ------------------------------------------------------------ */
let audioCtx = null;
function audio() {
  if (!state.settings.sound) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch { return null; }
}
function tone(freq, dur = 0.07, type = "sine", vol = 0.09, delay = 0) {
  const ctx = audio();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
function playSound(kind) {
  if (!state.settings.sound) return;
  if (kind === "move") { tone(330, 0.05, "triangle", 0.07); tone(220, 0.04, "sine", 0.04, 0.01); }
  else if (kind === "capture") { tone(170, 0.09, "square", 0.07); tone(110, 0.07, "sawtooth", 0.035, 0.01); }
  else if (kind === "check") { tone(700, 0.08, "triangle", 0.08); tone(900, 0.09, "triangle", 0.06, 0.07); }
  else if (kind === "castle") { tone(300, 0.05, "triangle", 0.06); tone(380, 0.05, "triangle", 0.06, 0.05); }
  else if (kind === "promote") { tone(520, 0.07, "triangle", 0.06); tone(660, 0.08, "triangle", 0.06, 0.06); tone(880, 0.1, "triangle", 0.05, 0.13); }
  else if (kind === "success") { tone(523, 0.09, "sine", 0.07); tone(659, 0.1, "sine", 0.07, 0.08); tone(784, 0.14, "sine", 0.06, 0.17); }
  else if (kind === "fail") { tone(220, 0.1, "sawtooth", 0.06); tone(165, 0.16, "sawtooth", 0.05, 0.09); }
  else if (kind === "end") { tone(392, 0.12, "sine", 0.06); tone(330, 0.15, "sine", 0.05, 0.12); }
  else if (kind === "tick") { tone(800, 0.025, "square", 0.025); }
}
function moveSound(move, chess) {
  if (!move) return;
  if (chess.in_checkmate()) playSound("end");
  else if (chess.in_check()) playSound("check");
  else if (move.flags.includes("k") || move.flags.includes("q")) playSound("castle");
  else if (move.flags.includes("p")) playSound("promote");
  else if (move.flags.includes("c") || move.flags.includes("e")) playSound("capture");
  else playSound("move");
}

/* ------------------------------------------------------------
   Tablero propio (DOM + SVG, sin dependencias externas)
   ------------------------------------------------------------ */
class Board {
  constructor(element, opts = {}) {
    this.el = element;
    this.opts = opts;
    this.flip = false;
    this.game = null;
    this.interactive = false;
    this.selected = null;
    this.legal = [];
    this.lastMove = null;
    this.checkSquare = null;
    this.arrows = [];
    this.hint = null;
    this.squares = [];
    this.drag = null;
    // Right-click state for circles and preliminary arrows
    this.rightClick = { square: null, circles: new Set(), previewArrow: null };
    this._build();
    this._bind();
  }

  _build() {
    this.el.innerHTML = "";
    this.el.classList.add("ct-board");
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = document.createElement("div");
        sq.className = "ct-square " + ((row + col) % 2 === 0 ? "light" : "dark");
        sq.dataset.row = row;
        sq.dataset.col = col;
        this.el.appendChild(sq);
        this.squares.push(sq);
      }
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "arrows");
    svg.setAttribute("viewBox", "0 0 8 8");
    svg.setAttribute("preserveAspectRatio", "none");
    this.el.appendChild(svg);
    this.arrowSvg = svg;
  }

  _bind() {
    this.el.addEventListener("pointerdown", (e) => this._onDown(e));
    this.el.addEventListener("pointermove", (e) => this._onMove(e));
    this.el.addEventListener("pointerup", (e) => this._onUp(e));
    this.el.addEventListener("pointercancel", () => this._endDrag(false));
    this.el.addEventListener("contextmenu", (e) => e.preventDefault());
    // Right-click handling for circles and preliminary arrows
    this.el.addEventListener("pointerdown", (e) => this._onRightDown(e), { passive: false });
    this.el.addEventListener("pointermove", (e) => this._onRightMove(e), { passive: false });
    this.el.addEventListener("pointerup", (e) => this._onRightUp(e), { passive: false });
  }

  _displayToSquare(col, row) {
    const file = this.flip ? 7 - col : col;
    const rank = this.flip ? row : 7 - row;
    if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
    return FILES[file] + (rank + 1);
  }

  _squareAt(clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    if (clientX < r.left || clientX >= r.right || clientY < r.top || clientY >= r.bottom) return null;
    const col = Math.floor(((clientX - r.left) / r.width) * 8);
    const row = Math.floor(((clientY - r.top) / r.height) * 8);
    return this._displayToSquare(clamp(col, 0, 7), clamp(row, 0, 7));
  }

  _xy(square) {
    const file = FILES.indexOf(square[0]);
    const rank = Number(square[1]) - 1;
    return {
      x: this.flip ? 7 - file : file,
      y: this.flip ? rank : 7 - rank
    };
  }

  setGame(game, opts = {}) {
    this.game = game;
    if (opts.flip !== undefined) this.flip = opts.flip;
    if (opts.interactive !== undefined) this.interactive = opts.interactive;
    if (opts.lastMove !== undefined) this.lastMove = opts.lastMove;
    if (opts.checkSquare !== undefined) this.checkSquare = opts.checkSquare;
    if (opts.arrows !== undefined) this.arrows = opts.arrows;
    this.hint = opts.hint || null;
    this.selected = null;
    this.legal = [];
    this._endDrag(false);
    this.render();
  }

  setInteractive(value) { this.interactive = !!value; this.render(); }
  setFlip(value) { this.flip = !!value; this.selected = null; this.legal = []; this.render(); }
  setArrows(arrows) { this.arrows = arrows || []; this._renderArrows(); }
  setHint(hint) { this.hint = hint; this.render(); }

  clearSelection() {
    this.selected = null;
    this.legal = [];
    this.render();
  }

  select(square) {
    if (!this.game) return;
    const piece = this.game.get(square);
    if (!piece || piece.color !== this.game.turn()) {
      this.clearSelection();
      return;
    }
    this.selected = square;
    this.legal = this.game.moves({ square, verbose: true });
    this.render();
  }

  tryMove(to) {
    if (!this.selected || !this.game) return;
    const from = this.selected;
    const isLegal = this.legal.find((m) => m.to === to);
    if (!isLegal) {
      const piece = this.game.get(to);
      if (piece && piece.color === this.game.turn()) this.select(to);
      else this.clearSelection();
      return;
    }
    const needsPromotion = isLegal.flags.includes("p") || (this.game.get(from)?.type === "p" && (to[1] === "8" || to[1] === "1"));
    const payload = { from, to, needsPromotion, promotion: needsPromotion ? "q" : undefined };
    this.selected = null;
    this.legal = [];
    this.render();
    if (this.opts.onMove) this.opts.onMove(payload);
  }

  _onDown(e) {
    if (!this.game || !this.interactive || e.button !== 0) return;
    e.preventDefault();
    const square = this._squareAt(e.clientX, e.clientY);
    if (!square) return;
    const piece = this.game.get(square);
    if (piece && piece.color === this.game.turn()) {
      if (this.selected !== square) this.select(square);
      this.drag = { from: square, startX: e.clientX, startY: e.clientY, started: false, ghost: null, pointerId: e.pointerId };
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    } else if (this.selected) {
      this.tryMove(square);
    }
  }

  _onMove(e) {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.startX;
    const dy = e.clientY - this.drag.startY;
    if (!this.drag.started && Math.hypot(dx, dy) < 6) return;
    if (!this.drag.started) {
      this.drag.started = true;
      const piece = this.game.get(this.drag.from);
      if (!piece) return;
      const r = this.el.getBoundingClientRect();
      const size = r.width / 8;
      const ghost = document.createElement("img");
      ghost.src = `pieces/${piece.color}${piece.type.toUpperCase()}.svg`;
      ghost.className = "ct-piece";
      ghost.style.position = "fixed";
      ghost.style.width = size * 0.92 + "px";
      ghost.style.height = size * 0.92 + "px";
      ghost.style.zIndex = "999";
      ghost.style.pointerEvents = "none";
      ghost.style.transform = "translate(-50%,-50%)";
      ghost.style.filter = "drop-shadow(0 8px 12px rgba(0,0,0,.45))";
      document.body.appendChild(ghost);
      this.drag.ghost = ghost;
      const sel = this.squares.find((s) => {
        const sq = this._displayToSquare(Number(s.dataset.col), Number(s.dataset.row));
        return sq === this.drag.from;
      });
      if (sel) sel.style.opacity = ".28";
      this.drag.hiddenSquare = sel;
    }
    if (this.drag.ghost) {
      this.drag.ghost.style.left = e.clientX + "px";
      this.drag.ghost.style.top = e.clientY + "px";
    }
  }

  _onUp(e) {
    if (!this.drag) return;
    const drag = this.drag;
    this._endDrag(true);
    if (drag.started) {
      const target = this._squareAt(e.clientX, e.clientY);
      if (target && target !== drag.from) this.tryMove(target);
    }
  }

  // ----------------- Right-click: circles & preliminary arrows -----------------
  _onRightDown(e) {
    if (!this.game || !this.interactive || e.button !== 2) return;
    e.preventDefault();
    const square = this._squareAt(e.clientX, e.clientY);
    if (!square) return;
    // If already a circle on this square, remove it; otherwise add one
    if (this.rightClick.square === square) {
      // Remove circle from this square
      this.rightClick.circles.delete(square);
      this._renderRightCircles();
      this.rightClick.square = null;
    } else {
      // Add circle to this square
      this.rightClick.circles.add(square);
      this.rightClick.square = square;
      this._renderRightCircles();
    }
  }

  _onRightMove(e) {
    if (!this.game || !this.interactive || e.button !== 2) return;
    e.preventDefault();
    const square = this._squareAt(e.clientX, e.clientY);
    if (!square || this.rightClick.square === square) return;
    // Update preview arrow from rightClick.square -> current square
    this._updateRightPreviewArrow(this.rightClick.square, square);
  }

  _onRightUp(e) {
    if (!this.game || !this.interactive || e.button !== 2) return;
    e.preventDefault();
    const targetSquare = this._squareAt(e.clientX, e.clientY);
    if (!targetSquare) {
      // Remove preview, keep circles
      this._clearRightPreviewArrow();
      return;
    }
    const fromSquare = this.rightClick.square;
    if (!fromSquare || fromSquare === targetSquare) {
      // Remove circles if clicking same square
      this.rightClick.circles.clear();
      this.rightClick.square = null;
      this._renderRightCircles();
      this._clearRightPreviewArrow();
      return;
    }
    // Create arrow from rightClick.square to targetSquare
    const color = this._getArrowColorFromEvent(e);
    const newArrow = { from: fromSquare, to: targetSquare, color };
    // Check if same arrow already exists -> remove it
    const alreadyExists = this.arrows.some(
      (a) => a.from === fromSquare && a.to === targetSquare && a.color === newArrow.color
    );
    if (alreadyExists) {
      this.arrows = this.arrows.filter(
        (a) => !(a.from === fromSquare && a.to === targetSquare && a.color === newArrow.color)
      );
    } else {
      this.arrows.push(newArrow);
    }
    this.rightClick.circles.clear();
    this.rightClick.square = null;
    this._renderRightCircles();
    this._renderArrows();
    this._clearRightPreviewArrow();
  }

  _getArrowColorFromEvent(e) {
    if (e.shiftKey) return "#ff0000"; // red
    if (e.altKey) return "#0000ff"; // blue
    if (e.ctrlKey) return "#ffff00"; // yellow
    return "#7fa650"; // normal (green)
  }

  _updateRightPreviewArrow(fromSquare, toSquare) {
    this._clearRightPreviewArrow();
    if (!fromSquare) return;
    const a = this._xy(fromSquare);
    const b = this._xy(toSquare);
    const x1 = a.x + 0.5, y1 = a.y + 0.5, x2 = b.x + 0.5, y2 = b.y + 0.5;
    const svg = this.arrowSvg;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("class", "arrow-line arrow-preview");
    line.setAttribute("stroke", "#888");
    line.setAttribute("stroke-width", "1");
    line.setAttribute("opacity", "0.6");
    svg.appendChild(line);
    // arrowhead
    const head = 0.28;
    const dx = x2 - x1, dy = y2 - y1;
    const ux = dx / Math.hypot(dx, dy) || 0, uy = dy / Math.hypot(dx, dy) || 0;
    const ex = x2 - ux * head * 0.9, ey = y2 - uy * head * 0.9;
    const px = -uy, py = ux;
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("class", "arrow-head arrow-preview");
    poly.setAttribute("fill", "#888");
    poly.setAttribute("opacity", "0.6");
    poly.setAttribute("points", [
      `${x2},${y2}`,
      `${ex + px * head * 0.55},${ey + py * head * 0.55}`,
      `${ex - px * head * 0.55},${ey - py * head * 0.55}`
    ].join(" "));
    svg.appendChild(poly);
    this.rightClick.previewArrow = { line, poly };
  }

  _clearRightPreviewArrow() {
    if (!this.rightClick.previewArrow) return;
    const { line, poly } = this.rightClick.previewArrow;
    try { if (line.parentNode) line.parentNode.removeChild(line); } catch {}
    try { if (poly.parentNode) poly.parentNode.removeChild(poly); } catch {}
    this.rightClick.previewArrow = null;
  }

  _renderRightCircles() {
    // Remove existing circles
    const existing = this.el.querySelectorAll(".circle-ring");
    existing.forEach((el) => el.remove());
    // Draw circles for squares in rightClick.circles
    for (const sq of this.rightClick.circles) {
      const coords = this._xy(sq);
      const cx = coords.x + 0.5, cy = coords.y + 0.5;
      const r = 0.35;
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", cx);
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", r);
      circle.setAttribute("fill", "#ff6b6b"); // red circle
      circle.setAttribute("class", "circle-ring");
      this.arrowSvg.appendChild(circle);
    }
  }

  _endDrag(keepSelection) {
    if (!this.drag) return;
    if (this.drag.ghost) this.drag.ghost.remove();
    if (this.drag.hiddenSquare) this.drag.hiddenSquare.style.opacity = "";
    this.drag = null;
    if (!keepSelection) this.render();
  }

  render() {
    if (!this.game) return;
    const board = this.game.board();
    const last = this.lastMove;
    const checkSq = this.checkSquare;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const idx = row * 8 + col;
        const squareEl = this.squares[idx];
        const sq = this._displayToSquare(col, row);
        if (!sq) continue;
        const piece = this.game.get(sq);
        const isLight = (row + col) % 2 === 0;
        let cls = "ct-square " + (isLight ? "light" : "dark");
        if (last && (last.from === sq || last.to === sq)) cls += " last";
        if (this.selected === sq) cls += " selected";
        if (checkSq === sq) cls += " check";
        const legal = this.legal.find((m) => m.to === sq);
        if (legal) {
          cls += " legal";
          if (legal.flags.includes("c") || legal.flags.includes("e") || piece) cls += " capture";
        }
        if (this.hint && (this.hint.from === sq || this.hint.to === sq)) cls += " hint-from";
        squareEl.className = cls;
        squareEl.innerHTML = "";
        const fileLabel = this._displayToSquare(col, 7) ? FILES[this._displayToSquare(col, 7)[0]] : "";
        if (row === 7 && fileLabel) {
          const f = document.createElement("span");
          f.className = "coord-file";
          f.textContent = fileLabel;
          squareEl.appendChild(f);
        }
        if (col === 0) {
          const rankLabel = this._displayToSquare(0, row)?.[1];
          if (rankLabel) {
            const r = document.createElement("span");
            r.className = "coord-rank";
            r.textContent = rankLabel;
            squareEl.appendChild(r);
          }
        }
        if (piece) {
          const img = document.createElement("img");
          img.src = `pieces/${piece.color}${piece.type.toUpperCase()}.svg`;
          img.alt = "";
          img.className = "ct-piece";
          img.draggable = false;
          squareEl.appendChild(img);
        }
      }
    }
    this._renderArrows();
  }

  _renderArrows() {
    if (!this.arrowSvg) return;
    this.arrowSvg.innerHTML = "";
    // Render regular arrows
    for (const arrow of this.arrows) {
      if (!arrow || !arrow.from || !arrow.to || arrow.from === arrow.to) continue;
      const a = this._xy(arrow.from);
      const b = this._xy(arrow.to);
      const x1 = a.x + 0.5, y1 = a.y + 0.5, x2 = b.x + 0.5, y2 = b.y + 0.5;
      const color = arrow.color || "#7fa650";
      // Lichess-style straight line from center to center
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1);
      line.setAttribute("y1", y1);
      line.setAttribute("x2", x2);
      line.setAttribute("y2", y2);
      line.setAttribute("class", "arrow-line");
      line.setAttribute("stroke", color);
      line.setAttribute("stroke-width", "1.3");
      line.setAttribute("opacity", "0.82");
      this.arrowSvg.appendChild(line);
      // Arrowhead at end
      const head = 0.28;
      const dx = x2 - x1, dy = y2 - y1;
      const ux = dx / Math.hypot(dx, dy) || 0, uy = dy / Math.hypot(dx, dy) || 0;
      const ex = x2 - ux * head * 0.9;
      const ey = y2 - uy * head * 0.9;
      const px = -uy, py = ux;
      const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("class", "arrow-head");
      poly.setAttribute("fill", color);
      poly.setAttribute("opacity", "0.88");
      poly.setAttribute("points", [
        `${x2},${y2}`,
        `${ex + px * head * 0.55},${ey + py * head * 0.55}`,
        `${ex - px * head * 0.55},${ey - py * head * 0.55}`
      ].join(" "));
      this.arrowSvg.appendChild(poly);
    }
    // Render right-click preview arrow (if any)
    if (this.rightClick.previewArrow) {
      const { line, poly } = this.rightClick.previewArrow;
      if (line.parentNode) this.arrowSvg.removeChild(line);
      if (poly.parentNode) this.arrowSvg.removeChild(poly);
      this.arrowSvg.appendChild(line);
      this.arrowSvg.appendChild(poly);
    }
    // Render right-click circles
    this._renderRightCircles();
  }
}

/* ------------------------------------------------------------
   Motor Stockfish (WASM worker)
   ------------------------------------------------------------ */
class Stockfish {
  constructor(url = "engine/stockfish-19-lite-single.js") {
    this.url = url;
    this.worker = null;
    this.ready = false;
    this.uciok = false;
    this.queue = [];
    this.busy = null;
    this.lines = {};
    this.waiters = new Map();
    this.onStatus = null;
    this.error = null;
  }

  _send(cmd) {
    if (this.worker) this.worker.postMessage(cmd);
  }

  _waitFor(token, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.waiters.delete(token); reject(new Error("Timeout " + token)); }, timeout);
      this.waiters.set(token, { resolve, reject, timer });
    });
  }

  _notify(token) {
    const w = this.waiters.get(token);
    if (w) {
      clearTimeout(w.timer);
      this.waiters.delete(token);
      w.resolve();
    }
  }

  async init() {
    this.onStatus?.("Cargando Stockfish…");
    this.worker = new Worker(this.url);
    this.worker.onmessage = (e) => this._onLine(String(e.data));
    this.worker.onerror = (e) => {
      this.error = e.message || "Worker error";
      this.ready = false;
      this.onStatus?.("Motor no disponible");
      for (const w of this.waiters.values()) w.reject(new Error(this.error));
      this.waiters.clear();
    };
    this._send("uci");
    await this._waitFor("uciok", 25000);
    this.uciok = true;
    this._send("setoption name Threads value 1");
    this._send("setoption name Hash value 32");
    this._send("setoption name UCI_Chess960 value false");
    this._send("isready");
    await this._waitFor("readyok", 25000);
    this.ready = true;
    this.onStatus?.("Stockfish listo");
    this._next();
  }

  _onLine(line) {
    if (line === "uciok") { this._notify("uciok"); return; }
    if (line === "readyok") { this._notify("readyok"); return; }
    if (line.startsWith("info ") && this.busy) {
      this._parseInfo(line);
      return;
    }
    if (line.startsWith("bestmove")) this._finish(line);
  }

  _parseInfo(line) {
    const t = line.trim().split(/\s+/);
    let depth = 0, multipv = 1, cp = null, mate = null, pv = [];
    for (let i = 1; i < t.length; i++) {
      if (t[i] === "depth") depth = Number(t[i + 1]) || 0;
      else if (t[i] === "multipv") multipv = Number(t[i + 1]) || 1;
      else if (t[i] === "score") {
        if (t[i + 1] === "cp") cp = Number(t[i + 2]);
        else if (t[i + 1] === "mate") mate = Number(t[i + 2]);
      } else if (t[i] === "pv") { pv = t.slice(i + 1); break; }
    }
    const cur = this.busy;
    if (!cur) return;
    cur.lines[multipv] = { depth, cp, mate, pv };
    cur.maxDepth = Math.max(cur.maxDepth || 0, depth);
  }

  _finish(line) {
    const t = line.trim().split(/\s+/);
    const bestMove = t[1] || "(none)";
    const ponder = t[3] || null;
    const cur = this.busy;
    this.busy = null;
    if (cur) {
      const first = cur.lines[1] || Object.values(cur.lines)[0] || { cp: null, mate: null, pv: [], depth: 0 };
      const turn = cur.fen.split(" ")[1] || "w";
      const sign = turn === "w" ? 1 : -1;
      const cpWhite = first.cp === null || first.cp === undefined ? null : first.cp * sign;
      const mateWhite = first.mate === null || first.mate === undefined ? null : first.mate * sign;
      cur.resolve({
        bestMove,
        ponder,
        cp: cpWhite,
        mate: mateWhite,
        pv: first.pv || [],
        depth: first.depth || cur.maxDepth || 0,
        lines: Object.entries(cur.lines).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => ({ multipv: Number(k), ...v })),
        fen: cur.fen
      });
    }
    this._next();
  }

  analyze(fen, opts = {}) {
    if (!this.ready) return Promise.reject(new Error("Motor no listo"));
    return new Promise((resolve, reject) => {
      this.queue.push({
        fen,
        depth: opts.depth ?? 12,
        movetime: opts.movetime || 0,
        multipv: opts.multipv || 1,
        skill: opts.skill,
        limit: opts.limit,
        elo: opts.elo,
        resolve,
        reject,
        lines: {},
        maxDepth: 0
      });
      this._next();
    });
  }

  _next() {
    if (this.busy || !this.ready || !this.queue.length) return;
    const job = this.queue.shift();
    this.busy = job;
    if (job.skill !== undefined && job.skill !== null) this._send(`setoption name Skill Level value ${job.skill}`);
    if (job.limit === true) {
      this._send("setoption name UCI_LimitStrength value true");
      this._send(`setoption name UCI_Elo value ${clamp(job.elo || 1320, 1320, 3190)}`);
    } else if (job.limit === false) {
      this._send("setoption name UCI_LimitStrength value false");
    }
    this._send(`setoption name MultiPV value ${clamp(job.multipv, 1, 5)}`);
    this._send("position fen " + job.fen);
    if (job.movetime) this._send(`go movetime ${Math.max(30, Math.round(job.movetime))}`);
    else this._send(`go depth ${clamp(job.depth, 1, 30)}`);
  }

  newGame() {
    if (!this.ready) return;
    this._send("stop");
    this._send("ucinewgame");
    this._send("isready");
  }

  stop() { this._send("stop"); }

  clearQueue() {
    for (const job of this.queue) job.reject(new Error("Cancelado"));
    this.queue = [];
  }
}

/* ------------------------------------------------------------
   Firebase (carga diferida; opcional)
   ------------------------------------------------------------ */
const Cloud = {
  available: firebaseEnabled,
  ready: false,
  auth: null,
  db: null,
  api: null,
  authApi: null,
  user: null,
  profileUnsub: null,
  roomUnsub: null,
  initError: null,

  async init() {
    this.updateBadge();
    if (!this.available) return;
    try {
      const base = `https://www.gstatic.com/firebasejs/${firebaseVersion}/`;
      const appMod = await import(base + "firebase-app.js");
      this.authApi = await import(base + "firebase-auth.js");
      this.api = await import(base + "firebase-firestore.js");
      const app = appMod.initializeApp(firebaseConfig);
      this.auth = this.authApi.getAuth(app);
      this.db = this.api.getFirestore(app);
      this.ready = true;
      this.updateBadge("Nube lista");
      this.authApi.onAuthStateChanged(this.auth, async (user) => {
        this.user = user;
        if (user) {
          await this.loadProfile(user);
          this.updateBadge("Cuenta");
        } else {
          this.updateBadge("Nube");
        }
      });
    } catch (err) {
      console.warn("Firebase no disponible", err);
      this.initError = err?.message || String(err);
      this.ready = false;
      this.updateBadge("Local");
      toast("Firebase no cargó. ChessTramp sigue en modo local.", "bad");
    }
  },

  updateBadge(extra) {
    const badge = $("#btn-cloud");
    const modeTag = $("#profile-mode-tag");
    const rankTag = $("#ranking-status");
    const onlineTag = $("#online-mode-tag");
    const help = $("#online-help");
    const dot = $("#nav-cloud-dot");
    let text = "Local";
    if (this.available && this.ready && this.user) text = "Nube · " + (this.user.displayName || "Cuenta");
    else if (this.available && this.ready) text = "Nube · entrar";
    else if (this.available) text = "Nube · …";
    if (badge) badge.textContent = text;
    if (modeTag) modeTag.textContent = this.user ? "Firebase conectado" : "Modo local";
    if (rankTag) rankTag.textContent = this.user ? "Ranking global" : "Modo local";
    if (onlineTag) onlineTag.textContent = this.ready && this.user ? "Online" : "Local";
    if (dot) dot.classList.toggle("on", !!(this.ready && this.user));
    if (help) help.textContent = this.ready && this.user
      ? "Online activo: crea una sala y comparte el código. El reloj y las jugadas se sincronizan por Firestore."
      : "Firebase no configurado: el modo online se activa pegando tus claves en firebase-config.js.";
  },

  async loadProfile(user) {
    const ref = this.api.doc(this.db, "users", user.uid);
    const snap = await this.api.getDoc(ref);
    let data;
    if (!snap.exists()) {
      data = {
        uid: user.uid,
        name: user.displayName || state.profile.name || "Jugador",
        username: "@" + (user.email ? user.email.split("@")[0] : "jugador").replace(/[^a-z0-9_]/gi, "").toLowerCase(),
        code: randomCode(),
        elo: state.profile.elo || 1200,
        puzzleElo: state.profile.puzzleElo || 1000,
        wins: state.profile.wins || 0,
        losses: state.profile.losses || 0,
        draws: state.profile.draws || 0,
        games: state.profile.games || 0,
        puzzleSolved: state.profile.puzzleSolved || 0,
        puzzleAttempts: state.profile.puzzleAttempts || 0,
        streak: state.profile.streak || 0,
        bestStreak: state.profile.bestStreak || 0,
        friends: [],
        createdAt: nowMs()
      };
      await this.api.setDoc(ref, data);
    } else {
      data = snap.data();
    }
    state.profile = { ...state.profile, ...data, id: user.uid, cloud: true, email: user.email || "" };
    persistProfile();
    renderAll();
    this.subscribeProfile();
    await this.loadCloudFriends();
  },

  subscribeProfile() {
    if (!this.ready || !this.user) return;
    if (this.profileUnsub) this.profileUnsub();
    const ref = this.api.doc(this.db, "users", this.user.uid);
    this.profileUnsub = this.api.onSnapshot(ref, (snap) => {
      if (!snap.exists()) return;
      state.profile = { ...state.profile, ...snap.data(), id: this.user.uid, cloud: true };
      persistProfile();
      renderAll();
    }, () => {});
  },

  async saveUser(patch) {
    if (!this.ready || !this.user) return;
    try { await this.api.updateDoc(this.api.doc(this.db, "users", this.user.uid), patch); } catch (e) { console.warn(e); }
  },

  async loadCloudFriends() {
    if (!this.ready || !this.user) return;
    try {
      const me = await this.api.getDoc(this.api.doc(this.db, "users", this.user.uid));
      const ids = me.data()?.friends || [];
      const out = [];
      for (const id of ids) {
        const s = await this.api.getDoc(this.api.doc(this.db, "users", id));
        if (s.exists()) out.push({ ...s.data(), id });
      }
      state.friends = out.map((f) => ({
        id: f.id,
        name: f.name || "Jugador",
        username: f.username || "",
        code: f.code || "",
        elo: f.elo || 1200
      }));
      LS.set("chesstramp.friends", state.friends);
      renderFriends();
      renderRanking();
    } catch (e) { console.warn("amigos", e); }
  },

  async signInGoogle() {
    if (!this.ready) throw new Error("Firebase no está configurado");
    const provider = new this.authApi.GoogleAuthProvider();
    await this.authApi.signInWithPopup(this.auth, provider);
  },

  async signInEmail(email, password) {
    if (!this.ready) throw new Error("Firebase no está configurado");
    await this.authApi.signInWithEmailAndPassword(this.auth, email, password);
  },

  async signUpEmail(email, password, name) {
    if (!this.ready) throw new Error("Firebase no está configurado");
    const cred = await this.authApi.createUserWithEmailAndPassword(this.auth, email, password);
    if (name) await this.authApi.updateProfile(cred.user, { displayName: name });
    return cred;
  },

  async signOut() {
    if (!this.ready) return;
    await this.authApi.signOut(this.auth);
    state.profile = { ...state.profile, cloud: false, id: "local-" + makeId() };
    persistProfile();
    this.updateBadge("Local");
    renderAll();
  },

  async addFriend(code) {
    if (!this.ready || !this.user) throw new Error("Configura Firebase para agregar amigos online");
    const clean = code.trim().toUpperCase();
    const q = this.api.query(this.api.collection(this.db, "users"), this.api.where("code", "==", clean), this.api.limit(2));
    const snap = await this.api.getDocs(q);
    if (snap.empty) throw new Error("No existe ningún jugador con ese código");
    const friendDoc = snap.docs.find((d) => d.id !== this.user.uid);
    if (!friendDoc) throw new Error("Ese código es tuyo. Compártelo con un amigo.");
    const friend = friendDoc.data();
    await this.api.updateDoc(this.api.doc(this.db, "users", this.user.uid), { friends: this.api.arrayUnion(friendDoc.id) });
    await this.loadCloudFriends();
    return { ...friend, id: friendDoc.id };
  },

  async createRoom(timeControl, color) {
    if (!this.ready || !this.user) throw new Error("El modo online requiere Firebase configurado");
    const tc = parseTimeControl(timeControl);
    const hostColor = color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color;
    const code = randomCode();
    const room = {
      code,
      hostUid: this.user.uid,
      hostName: state.profile.name || "Jugador",
      hostUsername: state.profile.username || "",
      hostElo: state.profile.elo || 1200,
      hostColor,
      guestUid: null,
      guestName: null,
      guestElo: null,
      timeControl,
      status: "waiting",
      fen: START_FEN,
      moves: [],
      whiteTime: tc ? tc.base : 0,
      blackTime: tc ? tc.base : 0,
      increment: tc ? tc.inc : 0,
      lastMoveAt: nowMs(),
      createdAt: nowMs(),
      result: null,
      reason: null,
      eloApplied: false
    };
    const ref = await this.api.addDoc(this.api.collection(this.db, "rooms"), room);
    this.subscribeRoom(ref.id);
    return { id: ref.id, code, hostColor };
  },

  async joinRoom(code) {
    if (!this.ready || !this.user) throw new Error("El modo online requiere Firebase configurado");
    const clean = code.trim().toUpperCase();
    const q = this.api.query(this.api.collection(this.db, "rooms"), this.api.where("code", "==", clean), this.api.limit(5));
    const snap = await this.api.getDocs(q);
    if (snap.empty) throw new Error("Sala no encontrada. Revisa el código.");
    const roomDoc = snap.docs.find((d) => {
      const data = d.data();
      return data.status === "waiting" || data.hostUid === this.user.uid || data.guestUid === this.user.uid;
    });
    if (!roomDoc) throw new Error("La sala ya está llena o terminó");
    const data = roomDoc.data();
    if (data.hostUid !== this.user.uid && data.status === "waiting") {
      await this.api.updateDoc(roomDoc.ref, {
        guestUid: this.user.uid,
        guestName: state.profile.name || "Jugador",
        guestUsername: state.profile.username || "",
        guestElo: state.profile.elo || 1200,
        status: "playing",
        lastMoveAt: nowMs()
      });
    }
    this.subscribeRoom(roomDoc.id);
    return { id: roomDoc.id, code: clean };
  },

  subscribeRoom(id) {
    if (!this.ready) return;
    if (this.roomUnsub) this.roomUnsub();
    this.roomUnsub = this.api.onSnapshot(this.api.doc(this.db, "rooms", id), (snap) => {
      if (!snap.exists()) return;
      handleRoomUpdate({ id: snap.id, ...snap.data() });
    }, (e) => console.warn("sala", e));
  },

  leaveRoom() {
    if (this.roomUnsub) this.roomUnsub();
    this.roomUnsub = null;
    state.online = null;
  },

  async submitMove(move) {
    if (!this.ready || !this.user || !state.game?.roomId) throw new Error("Sin sala online");
    const g = state.game;
    const roomRef = this.api.doc(this.db, "rooms", g.roomId);
    await this.api.runTransaction(this.db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) throw new Error("Sala eliminada");
      const room = snap.data();
      if (room.status !== "playing") throw new Error("La partida no está activa");
      const c = new Chess(room.fen);
      if (c.turn() !== g.humanColor) throw new Error("No es tu turno");
      const mv = c.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
      if (!mv) throw new Error("Jugada ilegal");
      const at = nowMs();
      const elapsed = Math.max(0, at - (room.lastMoveAt || at));
      const mover = room.fen.split(" ")[1];
      let whiteTime = room.whiteTime || 0;
      let blackTime = room.blackTime || 0;
      if (mover === "w") whiteTime = Math.max(0, whiteTime - elapsed) + (room.increment || 0);
      else blackTime = Math.max(0, blackTime - elapsed) + (room.increment || 0);
      tx.update(roomRef, {
        fen: c.fen(),
        moves: this.api.arrayUnion({
          san: mv.san,
          uci: uciMove(mv.from, mv.to, mv.promotion),
          fen: c.fen(),
          by: this.user.uid,
          at
        }),
        lastMoveAt: at,
        whiteTime,
        blackTime
      });
    });
  },

  async finishRoom(roomResult, reason) {
    if (!this.ready || !state.game?.roomId) return;
    const ref = this.api.doc(this.db, "rooms", state.game.roomId);
    try {
      await this.api.runTransaction(this.db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const room = snap.data();
        if (room.status === "finished") return;
        tx.update(ref, { status: "finished", result: roomResult, reason, finishedAt: nowMs() });
      });
    } catch (e) { console.warn("finishRoom", e); }
  },

  async applyElo(room) {
    if (!this.ready || !this.user || !room || !room.guestUid) return false;
    if (room.status !== "finished" || !room.result) return false;
    const meRef = this.api.doc(this.db, "users", this.user.uid);
    const isHost = room.hostUid === this.user.uid;
    const myColor = isHost ? room.hostColor : (room.hostColor === "w" ? "b" : "w");
    const myScore = room.result === "1/2-1/2" ? 0.5 : (myColor === "w" ? (room.result === "1-0" ? 1 : 0) : (room.result === "0-1" ? 1 : 0));
    const oppElo = Number(isHost ? room.guestElo : room.hostElo) || 1200;
    try {
      const snap = await this.api.getDoc(meRef);
      if (!snap.exists()) return false;
      const p = snap.data();
      const rated = Array.isArray(p.ratedRooms) ? p.ratedRooms : [];
      if (rated.includes(room.id)) return false;
      const before = Number(p.elo) || 1200;
      const expected = 1 / (1 + Math.pow(10, (oppElo - before) / 400));
      const after = Math.max(100, Math.round(before + 32 * (myScore - expected)));
      await this.api.updateDoc(meRef, {
        elo: after,
        wins: (p.wins || 0) + (myScore === 1 ? 1 : 0),
        losses: (p.losses || 0) + (myScore === 0 ? 1 : 0),
        draws: (p.draws || 0) + (myScore === 0.5 ? 1 : 0),
        games: (p.games || 0) + 1,
        ratedRooms: this.api.arrayUnion(room.id)
      });
      state.profile = {
        ...state.profile,
        elo: after,
        games: (p.games || 0) + 1,
        wins: (p.wins || 0) + (myScore === 1 ? 1 : 0),
        losses: (p.losses || 0) + (myScore === 0 ? 1 : 0),
        draws: (p.draws || 0) + (myScore === 0.5 ? 1 : 0)
      };
      persistProfile();
      renderAll();
      return true;
    } catch (e) { console.warn("applyElo", e); return false; }
  },

  async topPlayers(limit = 20) {
    if (!this.ready) return [];
    const q = this.api.query(this.api.collection(this.db, "users"), this.api.orderBy("elo", "desc"), this.api.limit(limit));
    const snap = await this.api.getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
};

/* ------------------------------------------------------------
   Inicio
   ------------------------------------------------------------ */
function loadPersisted() {
  state.profile = { ...defaultProfile(), ...LS.get("chesstramp.profile", {}) };
  state.settings = { ...defaultSettings(), ...LS.get("chesstramp.settings", {}) };
  state.friends = LS.get("chesstramp.friends", []);
  state.games = LS.get("chesstramp.games", []);
  state.variants = LS.get("chesstramp.variants", []);
  if (!state.profile.code) state.profile.code = randomCode();
  if (!state.profile.id) state.profile.id = "local-" + makeId();
  persistProfile();
  LS.set("chesstramp.settings", state.settings);
}

function persistProfile() {
  LS.set("chesstramp.profile", state.profile);
}

function saveProfilePatch(patch) {
  state.profile = { ...state.profile, ...patch };
  persistProfile();
  if (Cloud.ready && Cloud.user) Cloud.saveUser(patch);
  renderAll();
}

function persistGames() {
  state.games = state.games.slice(0, 60);
  LS.set("chesstramp.games", state.games);
}

function persistVariants() {
  LS.set("chesstramp.variants", state.variants);
}

function initBoards() {
  boards.game = new Board($("#game-board"), { onMove: onGameBoardMove });
  boards.puzzle = new Board($("#puzzle-board"), { onMove: onPuzzleBoardMove });
  boards.variant = new Board($("#variant-board"), { onMove: onVariantBoardMove });
  boards.trainer = new Board($("#trainer-board"), { onMove: onTrainerBoardMove });
  boards.analysis = new Board($("#analysis-board"), { onMove: null });
  boards.openings = new Board($("#opening-board"), { onMove: null });
  boards.game.setGame(new Chess(), { interactive: false });
  boards.puzzle.setGame(new Chess(), { interactive: false });
  boards.variant.setGame(new Chess(), { interactive: true, flip: false });
  boards.trainer.setGame(new Chess(), { interactive: false });
  boards.analysis.setGame(new Chess(), { interactive: false });
  boards.openings.setGame(new Chess(), { interactive: false });
}

// Analyze variant position with Stockfish in real-time
function analyzeVariantPosition() {
  if (!state.engineReady || !boards.variant.game) return;
  const c = boards.variant.game;
  const fen = c.fen();
  state.variantEngineToken++;
  const token = state.variantEngineToken;
  engine.analyze(fen, { depth: 10 }).then((result) => {
    if (token !== state.variantEngineToken) return;
    const evalEl = $("#variant-eval-white");
    const scoreEl = $("#variant-eval-score");
    if (evalEl) {
      const cp = result.cp ?? 0;
      evalEl.style.width = `${clamp(50 + cp / 10, 0, 100)}%`;
      if (cp > 100) evalEl.style.background = "linear-gradient(90deg, #48d964, #48d964)";
      else if (cp < -100) evalEl.style.background = "linear-gradient(90deg, #ff5252, #ff5252)";
      else evalEl.style.background = "linear-gradient(90deg, #fbbc04, #fbbc04)";
      scoreEl.textContent = `${cp >= 0 ? "+" : ""}${cp}`;
    }
  }).catch((err) => {
    if (token !== state.variantEngineToken) return;
    console.warn("Stockfish variant analysis error:", err);
  });
}

function onVariantEngineReady() {
  if (state.engineReady && boards.variant.game) {
    analyzeVariantPosition();
    if (state.variantAnalysisInterval) clearInterval(state.variantAnalysisInterval);
    state.variantAnalysisInterval = setInterval(analyzeVariantPosition, 1000);
  }
}

// Boot status functions (moved outside init)
function bootStatus(text) {
  const el = $("#boot-status");
  if (el) el.textContent = text;
}

function hideBoot() {
  bootHidden = true;
  const overlay = $("#boot-overlay");
  if (overlay) overlay.classList.add("done");
}

function routeFromHash() {
  const hash = (location.hash || "").replace("#", "");
  if (hash && VIEW_META[hash]) navigate(hash, false);
}

async function init() {
  try {
    loadPersisted();
    cloud = Cloud;
    initThemeToggle();
    initBoards();
    bindStaticEvents();
    state.variantEditor = { chess: new Chess(), moves: [], editingId: null };
    renderAll();
    initDailyLocal();
    renderVariantEditor();
    renderAnalysisEmpty();
    updateSoundButton();
    bootStatus("Cargando motor Stockfish…");
    engine = new Stockfish();
    engine.onStatus = (text) => {
      state.engineReady = engine.ready;
      const pill = $("#engine-pill");
      const label = $("#engine-pill-text");
      if (pill) pill.classList.toggle("ready", engine.ready);
      if (label) label.textContent = engine.ready ? "Stockfish 19 · listo" : text;
      if (!bootHidden) bootStatus(text);
    };
    engine.init().then(() => {
      state.engineReady = true;
      const pill = $("#engine-pill");
      if (pill) pill.classList.add("ready");
      const label = $("#engine-pill-text");
      if (label) label.textContent = "Stockfish 19 · listo";
      $("#game-engine-label").textContent = "Stockfish 19 Lite · listo";
    }).catch((err) => {
      console.warn("Motor", err);
      toast("Stockfish no pudo iniciar. Revisa que uses INICIAR_CHESSTRAMP.bat.", "bad");
      const label = $("#engine-pill-text");
      if (label) label.textContent = "Motor sin iniciar";
    });

    onVariantEngineReady();

    state.variantEngineToken = 0;
    boards.variant.onStatus = (text) => {
      const label = $("#variant-engine-label");
      if (label) label.textContent = text || "Stockfish · listo";
    };
    boards.variant.onError = (text) => {
      const label = $("#variant-engine-label");
      if (label) label.textContent = text || "Stockfish · error";
    };

    routeFromHash();
    window.addEventListener("hashchange", routeFromHash);
    hideBoot();
  } catch (err) {
    console.error("Fallo crítico en inicio", err);
    bootStatus("Error grave al iniciar. Revisa la consola.");
  }
}

/* ------------------------------------------------------------
   UI: toasts, modales, navegación
   ------------------------------------------------------------ */
function toast(message, type = "") {
  const root = $("#toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3000);
}

function openModal({ title, body, footer = "", wide = false, onMount = null }) {
  const root = $("#modal-root");
  root.classList.remove("hidden");
  root.setAttribute("aria-hidden", "false");
  root.innerHTML = `
    <div class="modal" style="${wide ? "max-width:620px" : ""}">
      <div class="modal-head">
        <h3>${escapeHtml(title || "")}</h3>
        <button class="modal-close" data-modal-close aria-label="Cerrar">×</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ""}
    </div>`;
  root.onclick = (e) => { if (e.target === root) closeModal(); };
  $$("[data-modal-close]", root).forEach((b) => b.addEventListener("click", closeModal));
  if (onMount) onMount(root);
}

function closeModal() {
  const root = $("#modal-root");
  root.classList.add("hidden");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = "";
}

function navigate(view, updateHash = true) {
  if (!VIEW_META[view]) view = "home";
  state.view = view;

  // === Phase 1: Close all views, trigger exit animations ===
  $$(".view").forEach((v) => v.classList.remove("active"));
  $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.viewLink === view));

  // === Phase 2: Open target view with staggered entrance ===
  const target = document.getElementById("view-" + view);
  if (target) {
    target.classList.add("active");
  }

  // === Phase 3: Update UI content ===
  const meta = VIEW_META[view];
  $("#page-title").textContent = meta[0];
  $("#page-subtitle").textContent = meta[1];
  if (updateHash) {
    try { history.replaceState(null, "", "#" + view); } catch {}
  }
  $("#sidebar").classList.remove("open");

  if (view === "puzzles" && !state.puzzle) loadPuzzle(pickPuzzle());
  if (view === "variants") renderVariants();
  if (view === "friends") { renderFriends(); loadCloudFriendsIfNeeded(); }
  if (view === "ranking") { renderRanking(); loadGlobalRanking(); }
  if (view === "analysis" && state.analysis) renderAnalysis();
  if (view === "openings") {
    openOpeningsView();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateSoundButton() {
  const b = $("#btn-sound");
  if (!b) return;
  b.textContent = state.settings.sound ? "Sonido" : "Silencio";
  b.classList.toggle("on", state.settings.sound);
  b.setAttribute("title", state.settings.sound ? "Desactivar sonido" : "Activar sonido");
}

/* ------------------------------------------------------------
   Bindings
   ------------------------------------------------------------ */
function bindStaticEvents() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-view-link]");
    if (link) {
      e.preventDefault();
      if (link.closest("#modal-root")) closeModal();
      navigate(link.dataset.viewLink);
      return;
    }
    const close = e.target.closest("[data-modal-close]");
    if (close) closeModal();
  });

  $("#btn-menu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#btn-sound").addEventListener("click", () => {
    state.settings.sound = !state.settings.sound;
    LS.set("chesstramp.settings", state.settings);
    updateSoundButton();
    if (state.settings.sound) playSound("move");
    toast(state.settings.sound ? "Sonido activado" : "Sonido desactivado", "info");
  });
  $("#btn-cloud").addEventListener("click", () => {
    if (!Cloud.available) openFirebaseHelp();
    else if (!Cloud.user) openAuthModal();
    else openProfileModal();
  });
  $("#btn-profile").addEventListener("click", openProfileModal);
  $("#mini-profile").addEventListener("click", openProfileModal);

  $("#btn-daily-start").addEventListener("click", () => {
    navigate("puzzles");
    if (state.daily) loadPuzzle(state.daily);
  });
  $("#btn-daily-load").addEventListener("click", () => fetchDailyLichess(false));

  // Play tabs
  $$("#play-tabs .seg").forEach((btn) => btn.addEventListener("click", () => {
    $$("#play-tabs .seg").forEach((b) => b.classList.toggle("active", b === btn));
    const bot = btn.dataset.playTab === "bot";
    $("#play-bot-config").classList.toggle("hidden", !bot);
    $("#play-online-config").classList.toggle("hidden", bot);
  }));
  $("#btn-start-bot").addEventListener("click", startBotGame);
  $("#btn-create-room").addEventListener("click", createOnlineRoom);
  $("#btn-join-room").addEventListener("click", joinOnlineRoom);
  $("#btn-copy-room").addEventListener("click", () => {
    const code = $("#room-code").textContent;
    if (code && code !== "------") { copyText(code); toast("Código copiado: " + code, "info"); }
  });
  $("#btn-game-new").addEventListener("click", () => {
    if (state.game && state.game.status === "playing" && !confirm("¿Abandonar la partida actual?")) return;
    resetGamePanel();
  });

  // Handle opening "Jugar" and "Libro" clicks
  document.addEventListener("click", (e) => {
    const playBtn = e.target.closest("[data-opening-play]");
    const bookBtn = e.target.closest("[data-opening-book]");
    const item = e.target.closest(".variant-item[data-opening-idx]");
    const ops = window.CHESSTRAMP_OPENINGS || [];

    if (playBtn) {
      const idx = Number(playBtn.dataset.openingPlay);
      const opening = ops[idx];
      if (opening) loadOpeningToGame(opening);
    } else if (bookBtn) {
      const idx = Number(bookBtn.dataset.openingBook);
      const opening = ops[idx];
      if (opening) playOpeningBook(opening);
    } else if (item) {
      const idx = Number(item.dataset.openingIdx);
      const opening = ops[idx];
      if (opening) selectOpeningPreview(opening, idx);
    }
  });
  $("#btn-opening-book")?.addEventListener("click", () => {
    const op = state.currentOpening || (window.CHESSTRAMP_OPENINGS || [])[0];
    if (op) playOpeningBook(op);
  });
  $("#btn-opening-play")?.addEventListener("click", () => {
    const op = state.currentOpening || (window.CHESSTRAMP_OPENINGS || [])[0];
    if (op) loadOpeningToGame(op);
  });
  $("#openings-search")?.addEventListener("input", renderOpenings);
  $("#openings-family-filter")?.addEventListener("change", renderOpenings);

  $("#btn-game-flip").addEventListener("click", () => {
    if (boards.game) boards.game.setFlip(!boards.game.flip);
    if (state.game) renderGamePlayers();
  });
  $("#btn-game-hint").addEventListener("click", showGameHint);
  $("#btn-game-resign").addEventListener("click", resignGame);
  $("#btn-game-copy").addEventListener("click", copyGamePgn);

  // Puzzles
  $("#btn-next-puzzle").addEventListener("click", () => loadPuzzle(pickPuzzle()));
  $("#puzzle-theme").addEventListener("change", () => { if (state.puzzle) loadPuzzle(pickPuzzle()); });
  $("#puzzle-level").addEventListener("change", () => { if (state.puzzle) loadPuzzle(pickPuzzle()); });
  $("#btn-puzzle-hint").addEventListener("click", puzzleHint);
  $("#btn-puzzle-solution").addEventListener("click", showPuzzleSolution);
  $("#btn-pz-daily").addEventListener("click", openDailyPuzzle);

  // Variants
  $("#btn-variant-reset").addEventListener("click", resetVariantEditor);
  $("#btn-variant-apply").addEventListener("click", applyVariantTextInput);
  $("#btn-save-variant").addEventListener("click", saveVariant);
  $("#btn-new-variant").addEventListener("click", resetVariantEditor);
  $("#btn-export-variants").addEventListener("click", exportVariants);
  $("#btn-import-variants").addEventListener("click", () => $("#variant-file").click());
  $("#variant-file").addEventListener("change", importVariantsFile);
  $("#btn-trainer-hint").addEventListener("click", trainerHint);
  $("#btn-trainer-restart").addEventListener("click", () => state.trainer && startTrainer(state.trainer.variant));
  $("#btn-trainer-close").addEventListener("click", () => {
    state.trainer = null;
    $("#variant-trainer").classList.add("hidden");
  });

  // Analysis
  $("#btn-load-pgn").addEventListener("click", () => loadPgnFromInput(false));
  $("#pgn-file").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { $("#pgn-input").value = String(reader.result || ""); loadPgnFromInput(true); };
    reader.readAsText(file);
    e.target.value = "";
  });
  $("#btn-pgn-example").addEventListener("click", loadExamplePgn);
  $("#btn-analyze-all").addEventListener("click", analyzeAll);
  $("#btn-an-first").addEventListener("click", () => setAnalysisIndex(0));
  $("#btn-an-prev").addEventListener("click", () => setAnalysisIndex((state.analysis?.index || 0) - 1));
  $("#btn-an-next").addEventListener("click", () => setAnalysisIndex((state.analysis?.index || 0) + 1));
  $("#btn-an-last").addEventListener("click", () => setAnalysisIndex(state.analysis?.moves.length || 0));
  $("#btn-an-flip").addEventListener("click", () => {
    if (!state.analysis) return;
    state.analysis.flip = !state.analysis.flip;
    renderAnalysis();
  });
  $("#btn-an-hint").addEventListener("click", showAnalysisHint);

  // Friends
  $("#btn-add-friend").addEventListener("click", addFriend);
  $("#friend-code-input").addEventListener("keydown", (e) => { if (e.key === "Enter") addFriend(); });
  $("#btn-copy-code").addEventListener("click", () => { copyText(state.profile.code); toast("Código copiado: " + state.profile.code, "info"); });
  $("#btn-edit-profile").addEventListener("click", openEditProfileModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    const tag = (e.target.tagName || "").toLowerCase();
    if (["input", "textarea", "select"].includes(tag)) return;
    if (state.view === "analysis") {
      if (e.key === "ArrowLeft") { e.preventDefault(); setAnalysisIndex((state.analysis?.index || 0) - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); setAnalysisIndex((state.analysis?.index || 0) + 1); }
    }
  });

  bindDynamicActions();
}

function bindDynamicActions() {
  document.addEventListener("click", (e) => {
    const bot = e.target.closest("[data-bot]");
    if (bot) {
      state.selectedBot = bot.dataset.bot;
      renderBots();
      return;
    }
    const variantBtn = e.target.closest("[data-variant-action]");
    if (variantBtn) {
      const v = state.variants.find((x) => x.id === variantBtn.dataset.id);
      if (!v) return;
      if (variantBtn.dataset.variantAction === "train") startTrainer(v);
      else if (variantBtn.dataset.variantAction === "edit") editVariant(v);
      else if (variantBtn.dataset.variantAction === "delete") deleteVariant(v);
      return;
    }
    const friendBtn = e.target.closest("[data-friend-action]");
    if (friendBtn) {
      const f = state.friends.find((x) => x.id === friendBtn.dataset.id);
      if (!f) return;
      if (friendBtn.dataset.friendAction === "challenge") challengeFriend(f);
      else if (friendBtn.dataset.friendAction === "remove") removeFriend(f);
      return;
    }
    const plyBtn = e.target.closest("[data-ply]");
    if (plyBtn) {
      setAnalysisIndex(Number(plyBtn.dataset.ply));
      return;
    }
    const pzMove = e.target.closest("[data-pz-reset]");
    if (pzMove && state.puzzle) loadPuzzle(state.puzzle.p);
  });
}

/* ------------------------------------------------------------
   Render: perfil, home, bots, ranking local
   ------------------------------------------------------------ */
function renderAll() {
  renderProfile();
  renderHome();
  renderBots();
  renderPuzzleStats();
  renderFriends();
  renderRanking();
  renderHomeDaily();
}

function renderProfile() {
  const p = state.profile;
  const ini = initials(p.name);
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set("#mini-name", p.name || "Invitado");
  set("#mini-elo", p.elo || 1200);
  set("#top-name", p.name || "Invitado");
  set("#top-elo", p.elo || 1200);
  ["#mini-avatar", "#top-avatar"].forEach((s) => { const el = $(s); if (el) el.textContent = ini; });
  set("#profile-name", p.name || "Invitado");
  set("#profile-username", p.username || "@invitado");
  set("#profile-code-tag", "Código: " + (p.code || "------"));
  set("#profile-elo-tag", (p.elo || 1200) + " Elo");
  set("#profile-games", p.games || 0);
  set("#profile-wins", p.wins || 0);
  set("#profile-losses", p.losses || 0);
  set("#profile-puzzles", p.puzzleSolved || 0);
  const av = $("#profile-avatar");
  if (av) av.textContent = ini;
}

function renderHome() {
  const p = state.profile;
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set("#stat-elo", p.elo || 1200);
  set("#stat-record", `${p.wins || 0}V · ${p.losses || 0}D · ${p.draws || 0}E`);
  set("#stat-puzzle-elo", p.puzzleElo || 1000);
  set("#stat-puzzles", `${p.puzzleSolved || 0} resueltos`);
  set("#stat-streak", p.streak || 0);
  set("#stat-best-streak", "Mejor: " + (p.bestStreak || 0));
  set("#stat-games", p.games || 0);
  set("#local-rank-elo", p.elo || 1200);
  set("#local-rank-games", p.games || 0);
  renderRecentGames();
}

function renderRecentGames() {
  const root = $("#home-recent");
  if (!root) return;
  if (!state.games.length) {
    root.innerHTML = `<div class="empty-note">Aún no hay partidas. Estrena un bot o un puzzle.</div>`;
    return;
  }
  root.innerHTML = state.games.slice(0, 5).map((g) => {
    const cls = g.result === "win" ? "win" : g.result === "loss" ? "loss" : "draw";
    const sym = g.result === "win" ? "V" : g.result === "loss" ? "D" : "E";
    return `<div class="recent-item">
      <span class="res ${cls}">${sym}</span>
      <div><b>${escapeHtml(g.opponent || "Rival")}</b><br><small>${escapeHtml(g.mode || "Partida")}</small></div>
      <small>${g.eloAfter ? (g.eloAfter >= g.eloBefore ? "+" : "") + (g.eloAfter - g.eloBefore) + " Elo" : ""}</small>
    </div>`;
  }).join("");
}

function renderBots() {
  const grid = $("#bot-grid");
  if (grid) {
    grid.innerHTML = BOTS.map((b) => `
      <button class="bot-card ${state.selectedBot === b.id ? "active" : ""}" data-bot="${b.id}" title="${escapeHtml(b.desc)} · ${b.elo} Elo">
        ${botAvatar(b, "card", true)}
        <b>${escapeHtml(b.name)}</b>
      </button>`).join("");
  }
  const strip = $("#home-bots");
  if (strip) {
    strip.innerHTML = BOTS.slice(0, 8).map((b) => `
      <button class="bot-mini" data-bot="${b.id}" title="${escapeHtml(b.desc)}">
        ${botAvatar(b, "sm")}
        <b>${escapeHtml(b.name)}</b>
        <small>${b.elo} Elo</small>
      </button>`).join("");
  }
  const tag = $("#bot-selected-tag");
  const sel = BOTS.find((b) => b.id === state.selectedBot);
  if (tag && sel) tag.textContent = `${sel.name} ${sel.elo}`;
}

function renderPuzzleStats() {
  const p = state.profile;
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set("#pz-elo", p.puzzleElo || 1000);
  set("#pz-streak", p.streak || 0);
  set("#pz-best", p.bestStreak || 0);
  set("#pz-solved", p.puzzleSolved || 0);
}

function renderRanking() {
  const meName = state.profile.name || "Tú";
  const entries = [
    ...BOTS.map((b) => ({ name: b.name, elo: b.elo, avatar: botAvatar(b, "xs"), bot: true })),
    { name: meName, elo: state.profile.elo || 1200, avatar: `<span class="avatar xs">${escapeHtml(initials(meName))}</span>`, me: true },
    ...state.friends.map((f) => ({ name: f.name, elo: f.elo || 1200, avatar: `<span class="avatar xs">${escapeHtml(initials(f.name))}</span>` }))
  ].sort((a, b) => b.elo - a.elo);
  const top = entries.slice(0, 3);
  const podium = $("#rank-podium");
  if (podium) {
    const order = [top[1], top[0], top[2]].filter(Boolean);
    podium.innerHTML = order.map((x) => {
      const pos = entries.indexOf(x) + 1;
      return `<div class="podium p${pos}"><div class="pav">${x.avatar || escapeHtml(initials(x.name))}</div><b>${escapeHtml(x.name)}</b><small>${x.elo}</small></div>`;
    }).join("");
  }
  const localTable = $("#global-ranking");
  if (localTable && !Cloud.user) {
    localTable.innerHTML = entries.map((x, i) => `
      <div class="rank-row ${x.me ? "me" : ""}">
        <span class="pos">#${i + 1}</span>
        <span class="name">${x.avatar || ""} <span>${escapeHtml(x.name)}</span></span>
        <span class="elo">${x.elo}</span>
      </div>`).join("");
  }
  const pos = entries.findIndex((x) => x.me) + 1;
  const posEl = $("#local-rank-pos");
  if (posEl) posEl.textContent = pos ? "#" + pos : "—";
  const botRank = $("#bot-ranking");
  if (botRank) {
    botRank.innerHTML = BOTS.map((b) => `<div class="bot-rank">${botAvatar(b, "xs")}<span>${escapeHtml(b.name)}</span><span class="elo">${b.elo}</span></div>`).join("");
  }
  const fr = $("#friends-ranking");
  if (fr) {
    fr.innerHTML = state.friends.length ? state.friends.slice().sort((a, b) => (b.elo || 0) - (a.elo || 0)).map((f, i) => `
      <div class="rank-row"><span class="pos">#${i + 1}</span><span class="name">${escapeHtml(f.name)}</span><span class="elo">${f.elo || 1200}</span></div>`).join("") : `<div class="empty-note">Agrega amigos con su código.</div>`;
  }
}

async function loadGlobalRanking() {
  if (!Cloud.ready || !Cloud.user) { renderRanking(); return; }
  try {
    const players = await Cloud.topPlayers(20);
    if (!players.length) return;
    state.ranking = players;
    const table = $("#global-ranking");
    if (!table) return;
    table.innerHTML = players.map((p, i) => `
      <div class="rank-row ${p.uid === Cloud.user?.uid ? "me" : ""}">
        <span class="pos">#${i + 1}</span>
        <span class="name">${escapeHtml(p.name || "Jugador")}</span>
        <span class="elo">${p.elo || 1200}</span>
      </div>`).join("");
    const top = players.slice(0, 3);
    const podium = $("#rank-podium");
    if (podium && top.length) {
      const order = [top[1], top[0], top[2]].filter(Boolean);
      podium.innerHTML = order.map((x) => {
        const pos = players.indexOf(x) + 1;
        return `<div class="podium p${pos}"><div class="pav">${initials(x.name || "?")}</div><b>${escapeHtml(x.name || "Jugador")}</b><small>${x.elo || 1200}</small></div>`;
      }).join("");
    }
  } catch (e) { console.warn("ranking", e); }
}

function loadCloudFriendsIfNeeded() {
  if (Cloud.ready && Cloud.user) Cloud.loadCloudFriends();
}

/* ------------------------------------------------------------
   Mini tablero / puzzle diario
   ------------------------------------------------------------ */
function renderMiniBoard(el, fen, flip = false) {
  if (!el) return;
  let chess;
  try { chess = new Chess(fen); } catch { el.innerHTML = ""; return; }
  const board = chess.board();
  el.innerHTML = "";
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const dr = flip ? 7 - row : row;
      const dc = flip ? 7 - col : col;
      const cell = document.createElement("div");
      cell.className = "mini-sq " + ((dr + dc) % 2 === 0 ? "light" : "dark");
      const piece = board[dr][dc];
      if (piece) {
        const img = document.createElement("img");
        img.src = `pieces/${piece.color}${piece.type.toUpperCase()}.svg`;
        img.alt = "";
        cell.appendChild(img);
      }
      el.appendChild(cell);
    }
  }
}

function dailyKey() {
  return new Date().toISOString().slice(0, 10);
}

function initDailyLocal() {
  const bank = window.CHESSTRAMP_PUZZLES || [];
  if (!bank.length) return;
  const seed = dailyKey().split("-").reduce((a, b) => a + Number(b), 0);
  const p = bank[seed % bank.length];
  state.daily = { ...p, kind: "bank", source: "Banco local" };
  renderHomeDaily();
}

async function fetchDailyLichess(silent = false) {
  try {
    const res = await fetch("https://lichess.org/api/puzzle/daily", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const pgn = data.game?.pgn || "";
    const chess = new Chess();
    if (!pgn || !chess.load_pgn(pgn, { sloppy: true })) throw new Error("PGN diario inválido");
    const hist = chess.history();
    const start = new Chess();
    const initialPly = Number(data.puzzle?.initialPly || 0);
    for (let i = 0; i < Math.min(initialPly, hist.length); i++) start.move(hist[i]);
    const p = {
      id: data.puzzle?.id || "daily",
      fen: start.fen(),
      moves: data.puzzle?.solution || [],
      rating: data.puzzle?.rating || 1500,
      themes: data.puzzle?.themes || ["daily"],
      kind: "daily",
      source: "Lichess daily",
      title: "Puzzle diario de Lichess"
    };
    if (!p.moves.length) throw new Error("Sin solución");
    state.daily = p;
    renderHomeDaily();
    if (!silent) toast("Puzzle diario de Lichess cargado", "info");
  } catch (e) {
    if (!silent) toast("No se pudo cargar Lichess. Usando banco local.", "bad");
    if (!state.daily) initDailyLocal();
  }
}

function renderHomeDaily() {
  const d = state.daily;
  if (!d) return;
  let fen = d.fen;
  if (d.kind !== "daily") {
    try { const c = new Chess(d.fen); c.move(d.moves[0]); fen = c.fen(); } catch {}
  }
  renderMiniBoard($("#daily-board"), fen, false);
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set("#daily-rating", (d.rating || 1200) + " Elo");
  set("#daily-title", d.title || "Táctica del día");
  set("#daily-source", "Fuente: " + (d.source || "Lichess"));
  const themes = (d.themes || []).slice(0, 4).join(" · ");
  set("#daily-desc", themes ? `Tema: ${themes}. Encuentra la mejor jugada.` : "Encuentra la mejor jugada.");
}

function openDailyPuzzle() {
  navigate("puzzles");
  if (state.daily) loadPuzzle(state.daily);
}

/* ------------------------------------------------------------
   Modales de perfil / auth / Firebase
   ------------------------------------------------------------ */
function openAuthModal() {
  if (!Cloud.available) { openFirebaseHelp(); return; }
  if (!Cloud.ready) { toast("Firebase aún se está conectando…", "info"); return; }
  openModal({
    title: "Cuenta ChessTramp",
    body: `
      <div class="auth-tabs">
        <button class="auth-tab active" data-auth-tab="login">Entrar</button>
        <button class="auth-tab" data-auth-tab="register">Crear cuenta</button>
      </div>
      <div class="form-stack" id="auth-form">
        <label class="field"><span>Email</span><input id="auth-email" type="email" placeholder="tu@email.com" autocomplete="email"></label>
        <label class="field"><span>Contraseña</span><input id="auth-pass" type="password" placeholder="Mínimo 6 caracteres" autocomplete="current-password"></label>
        <label class="field hidden" id="auth-name-row"><span>Nombre</span><input id="auth-name" placeholder="Tu nombre de jugador"></label>
        <button class="btn btn-primary" id="auth-submit">Entrar</button>
        <button class="btn btn-google" id="auth-google">Continuar con Google</button>
        <small class="muted" style="font-size:10px">Tus datos se guardan en Firebase. Sin configurar, ChessTramp funciona en local.</small>
      </div>`,
    onMount: (root) => {
      let mode = "login";
      const tabs = $$("[data-auth-tab]", root);
      tabs.forEach((t) => t.addEventListener("click", () => {
        mode = t.dataset.authTab;
        tabs.forEach((x) => x.classList.toggle("active", x === t));
        $("#auth-name-row", root).classList.toggle("hidden", mode !== "register");
        $("#auth-submit", root).textContent = mode === "login" ? "Entrar" : "Crear cuenta";
        $("#auth-pass", root).autocomplete = mode === "login" ? "current-password" : "new-password";
      }));
      $("#auth-submit", root).addEventListener("click", async () => {
        const email = $("#auth-email", root).value.trim();
        const pass = $("#auth-pass", root).value;
        const name = $("#auth-name", root).value.trim();
        if (!email || pass.length < 6) { toast("Email válido y contraseña de 6+ caracteres", "bad"); return; }
        try {
          if (mode === "login") await Cloud.signInEmail(email, pass);
          else await Cloud.signUpEmail(email, pass, name);
          closeModal();
          toast("Sesión iniciada", "info");
        } catch (e) { toast("No se pudo autenticar: " + (e.message || e), "bad"); }
      });
      $("#auth-google", root).addEventListener("click", async () => {
        try { await Cloud.signInGoogle(); closeModal(); toast("Sesión iniciada con Google", "info"); }
        catch (e) { toast("Google: " + (e.message || e), "bad"); }
      });
    }
  });
}

function openProfileModal() {
  if (!Cloud.user) { openAuthModal(); return; }
  const p = state.profile;
  openModal({
    title: "Mi cuenta",
    body: `
      <div class="row gap" style="margin-bottom:14px">
        <div class="avatar">${initials(p.name)}</div>
        <div><b>${escapeHtml(p.name)}</b><br><small class="muted">${escapeHtml(p.email || p.username || "")}</small></div>
      </div>
      <div class="stat-line"><span>Código de amigo</span><b>${escapeHtml(p.code)}</b></div>
      <div class="stat-line"><span>Elo</span><b>${p.elo}</b></div>
      <div class="stat-line"><span>Elo puzzles</span><b>${p.puzzleElo}</b></div>
      <div class="stat-line"><span>Partidas</span><b>${p.games || 0}</b></div>`,
    footer: `<button class="btn btn-ghost sm" data-modal-close>Volver</button>
      <button class="btn btn-ghost sm" id="modal-edit-profile">Editar perfil</button>
      <button class="btn btn-ghost sm" id="modal-signout">Cerrar sesión</button>`,
    onMount: (root) => {
      $("#modal-edit-profile", root).addEventListener("click", () => { closeModal(); openEditProfileModal(); });
      $("#modal-signout", root).addEventListener("click", async () => { await Cloud.signOut(); closeModal(); toast("Sesión cerrada", "info"); });
    }
  });
}

function openEditProfileModal() {
  const p = state.profile;
  openModal({
    title: "Editar perfil",
    body: `<div class="form-stack">
      <label class="field"><span>Nombre</span><input id="edit-name" value="${escapeHtml(p.name)}" maxlength="30"></label>
      <label class="field"><span>Usuario</span><input id="edit-username" value="${escapeHtml(p.username || "")}" maxlength="24"></label>
      <label class="field"><span>Código de amigo (no editable)</span><input value="${escapeHtml(p.code)}" disabled></label>
      <small class="muted">Máximo 30 caracteres. Tu Elo y progreso se conservan.</small>
    </div>`,
    footer: `<button class="btn btn-ghost sm" data-modal-close>Cancelar</button><button class="btn btn-primary sm" id="edit-save">Guardar</button>`,
    onMount: (root) => {
      $("#edit-save", root).addEventListener("click", async () => {
        const name = $("#edit-name", root).value.trim() || "Invitado";
        const username = $("#edit-username", root).value.trim() || "@invitado";
        saveProfilePatch({ name, username });
        if (Cloud.ready && Cloud.user) await Cloud.saveUser({ name, username });
        closeModal();
        toast("Perfil actualizado", "info");
      });
    }
  });
}

function openFirebaseHelp() {
  openModal({
    title: "Activar Firebase + GitHub Pages",
    wide: true,
    body: `
      <p class="muted" style="font-size:12px;margin-top:0">ChessTramp ya funciona al 100% en local. Para cuentas, amigos, salas online y ranking global necesitas Firebase gratis.</p>
      <ol style="font-size:12px;line-height:1.7;padding-left:18px">
        <li>Crea un proyecto en <b>console.firebase.google.com</b>.</li>
        <li>Activa <b>Authentication → Email/Password</b> y <b>Google</b>.</li>
        <li>Crea una base <b>Firestore</b> en modo producción.</li>
        <li>En Configuración del proyecto copia el objeto <code>firebaseConfig</code> y pégalo en <code>firebase-config.js</code>.</li>
        <li>Publica las reglas de Firestore que están en <code>CONFIGURAR_FIREBASE_Y_GITHUB.md</code>.</li>
        <li>En Authentication → Settings → Authorized domains agrega tu dominio <code>usuario.github.io</code>.</li>
        <li>Sube la carpeta a GitHub y activa Pages (rama main, carpeta raíz).</li>
      </ol>
      <div class="divider"></div>
      <p class="muted" style="font-size:11px;margin:0">Estado actual: <b>${Cloud.available ? (Cloud.ready ? "Firebase inicializado" : "cargando") : "firebase-config.js vacío"}</b>. La guía completa está en el archivo <code>CONFIGURAR_FIREBASE_Y_GITHUB.md</code>.</p>`,
    footer: `<button class="btn btn-primary sm" data-modal-close>Entendido</button>`
  });
}

function openPromotionModal(color, onPick) {
  const pieces = [
    ["q", "Dama"], ["r", "Torre"], ["b", "Alfil"], ["n", "Caballo"]
  ];
  openModal({
    title: "Elige promoción",
    body: `<div class="promo-grid">${pieces.map(([t, name]) => `
      <button class="promo-btn" data-promo="${t}"><img src="pieces/${color}${t.toUpperCase()}.svg" alt="${name}"><small>${name}</small></button>`).join("")}</div>`,
    onMount: (root) => {
      $$("[data-promo]", root).forEach((b) => b.addEventListener("click", () => {
        const promo = b.dataset.promo;
        closeModal();
        onPick(promo);
      }));
    }
  });
}

/* ------------------------------------------------------------
   Jugar vs Stockfish
   ------------------------------------------------------------ */
function findKingSquare(chess, color = chess.turn()) {
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + (8 - r);
      const p = chess.get(sq);
      if (p && p.type === "k" && p.color === color) return sq;
    }
  }
  return null;
}

function resetGamePanel() {
  if (state.game?.type === "online") Cloud.leaveRoom();
  state.game = null;
  state.online = null;
  boards.game.setGame(new Chess(), { interactive: false, flip: false, arrows: [], lastMove: null });
  $("#game-board-status").classList.add("hidden");
  $("#game-moves").innerHTML = `<div class="empty-note">Empieza una partida para ver los movimientos.</div>`;
  $("#game-status-tag").textContent = "Listo";
  $("#game-mode-title").textContent = "Partida vs bot";
  $("#game-note").textContent = "Consejo: activa las flechas para ver la mejor jugada del motor.";
  $("#game-eval-score").textContent = "0.0";
  $("#game-eval-white").style.height = "50%";
  $("#game-engine-line").textContent = "Esperando posición…";
  $("#game-top-clock").textContent = "—";
  $("#game-bottom-clock").textContent = "—";
  $("#game-top-name").textContent = "Stockfish";
  $("#game-top-sub").textContent = "Bot · 1100";
  $("#game-bottom-name").textContent = state.profile.name || "Tú";
  $("#game-bottom-sub").textContent = "Blancas";
  $("#game-top-avatar").textContent = "SF";
  $("#game-bottom-avatar").textContent = initials(state.profile.name);
  renderGameMoves();
}

function startBotGame() {
  if (state.game && state.game.status === "playing") {
    if (!confirm("Hay una partida en curso. ¿Empezar otra?")) return;
  }
  if (state.game?.type === "online") Cloud.leaveRoom();
  const bot = BOTS.find((b) => b.id === state.selectedBot) || BOTS[2];
  let color = $("#bot-color").value;
  if (color === "random") color = Math.random() < 0.5 ? "w" : "b";
  const tcValue = $("#bot-time").value;
  const hints = $("#bot-hints").value === "1";
  const g = {
    type: "bot",
    bot,
    humanColor: color,
    chess: new Chess(),
    moves: [],
    lastMove: null,
    status: "playing",
    thinking: false,
    hints,
    arrows: [],
    clock: null,
    clockValue: tcValue,
    modeLabel: `vs ${bot.name} · ${bot.elo}`,
    opponentName: bot.name,
    startedAt: nowMs(),
    evalToken: 0,
    lastEval: null,
    result: null
  };
  const tc = parseTimeControl(tcValue);
  if (tc) g.clock = { w: tc.base, b: tc.base, inc: tc.inc, last: nowMs() };
  state.game = g;
  engine?.newGame();
  boards.game.setFlip(color === "b");
  renderGame();
  startClockLoop();
  showBoardStatus("", "");
  $("#game-panel").scrollIntoView({ behavior: "smooth", block: "center" });
  if (color === "b") setTimeout(() => botMove(), 420);
  else setTimeout(() => updateLiveEval(), 350);
  toast(`${bot.name} (${bot.elo}) prepara su jugada`, "info");
}

function onGameBoardMove(move) {
  const g = state.game;
  if (!g || g.status !== "playing" || g.thinking) return;
  if (g.chess.turn() !== g.humanColor) return;
  if (move.needsPromotion) {
    openPromotionModal(g.humanColor, (promo) => {
      if (g.type === "online") onOnlineMove({ from: move.from, to: move.to, promotion: promo });
      else applyGameMove({ from: move.from, to: move.to, promotion: promo });
    });
    return;
  }
  if (g.type === "online") onOnlineMove({ from: move.from, to: move.to, promotion: move.promotion || "q" });
  else applyGameMove({ from: move.from, to: move.to, promotion: "q" });
}

function applyGameMove(move) {
  const g = state.game;
  if (!g || g.status !== "playing") return;
  if (g.chess.turn() !== g.humanColor) return;
  const mover = g.chess.turn();
  let mv;
  try { mv = g.chess.move({ from: move.from, to: move.to, promotion: move.promotion || "q" }); } catch { mv = null; }
  if (!mv) { toast("Jugada ilegal", "bad"); return; }
  if (g.clock) {
    const elapsed = nowMs() - g.clock.last;
    g.clock[mover] = Math.max(0, g.clock[mover] - elapsed) + g.clock.inc;
    g.clock.last = nowMs();
  }
  g.moves.push(mv.san);
  g.lastMove = mv;
  moveSound(mv, g.chess);
  if (checkGameEndLocal()) return;
  renderGame();
  if (g.type === "bot") setTimeout(() => botMove(), 240);
  else setTimeout(() => updateLiveEval(), 250);
}

async function botMove() {
  const g = state.game;
  if (!g || g.status !== "playing" || g.chess.turn() === g.humanColor) return;
  const legal = g.chess.moves({ verbose: true });
  if (!legal.length) { checkGameEndLocal(); return; }
  g.thinking = true;
  renderGameStatus();
  renderGamePlayers();
  let chosen = null;
  const bot = g.bot;
  if (bot.blunder > 0 && Math.random() < bot.blunder) {
    chosen = legal[Math.floor(Math.random() * legal.length)];
  } else if (engine && engine.ready) {
    try {
      const res = await engine.analyze(g.chess.fen(), {
        depth: bot.depth,
        skill: bot.skill,
        limit: bot.limit,
        elo: bot.elo,
        movetime: bot.depth <= 2 ? 120 : 0
      });
      if (state.game !== g || g.status !== "playing") return;
      if (res?.bestMove && res.bestMove !== "(none)") {
        const u = res.bestMove;
        chosen = legal.find((m) => uciMove(m.from, m.to, m.promotion) === u || (m.from === u.slice(0, 2) && m.to === u.slice(2, 4)));
      }
    } catch (e) { console.warn("bot", e); }
  }
  if (!chosen) chosen = legal[Math.floor(Math.random() * legal.length)];
  if (state.game !== g || g.status !== "playing") return;
  const mv = g.chess.move({ from: chosen.from, to: chosen.to, promotion: chosen.promotion || "q" });
  if (!mv) { g.thinking = false; return; }
  const mover = mv.color;
  if (g.clock) {
    const elapsed = nowMs() - g.clock.last;
    g.clock[mover] = Math.max(0, g.clock[mover] - elapsed) + g.clock.inc;
    g.clock.last = nowMs();
  }
  g.moves.push(mv.san);
  g.lastMove = mv;
  g.thinking = false;
  moveSound(mv, g.chess);
  if (checkGameEndLocal()) return;
  renderGame();
  setTimeout(() => updateLiveEval(), 280);
}

function checkGameEndLocal() {
  const g = state.game;
  if (!g) return false;
  const chess = g.chess;
  if (!chess.game_over()) return false;
  let outcome = "draw";
  let reason = "Tablas";
  if (chess.in_checkmate()) {
    const loser = chess.turn();
    outcome = loser === g.humanColor ? "loss" : "win";
    reason = outcome === "win" ? "Jaque mate" : "Te dieron mate";
  } else if (chess.in_stalemate()) { outcome = "draw"; reason = "Ahogado"; }
  else if (chess.insufficient_material()) { outcome = "draw"; reason = "Material insuficiente"; }
  else if (chess.in_threefold_repetition()) { outcome = "draw"; reason = "Triple repetición"; }
  else if (chess.in_draw()) { outcome = "draw"; reason = "Regla de 50 jugadas"; }
  finishGame(outcome, reason);
  return true;
}

function resignGame() {
  const g = state.game;
  if (!g || g.status !== "playing") { toast("No hay partida activa", "info"); return; }
  if (!confirm("¿Seguro que quieres rendirte?")) return;
  finishGame("loss", "Te rendiste");
}

function finishGame(outcome, reason, opts = {}) {
  const g = state.game;
  if (!g || g.status === "finished") return;
  g.status = "finished";
  g.result = outcome;
  g.reason = reason;
  g.thinking = false;
  if (g.clock) g.clock.active = null;
  playSound("end");
  if (g.type === "online") {
    let roomResult = "1/2-1/2";
    if (outcome !== "draw") {
      const whiteWins = (outcome === "win" && g.humanColor === "w") || (outcome === "loss" && g.humanColor === "b");
      roomResult = whiteWins ? "1-0" : "0-1";
    }
    Cloud.finishRoom(roomResult, reason);
    state.online = { ...(state.online || {}), finished: true, result: roomResult };
    g.eloBefore = state.profile.elo;
    g.eloAfter = state.profile.elo;
    state.games.unshift({
      opponent: g.opponentName || "Amigo",
      mode: "Online 1vs1",
      result: outcome,
      eloBefore: g.eloBefore,
      eloAfter: g.eloAfter,
      date: nowMs(),
      pgn: g.chess.pgn()
    });
    persistGames();
    renderAll();
    renderGame();
    showResultModal(g, "online");
    return;
  }
  const before = Number(state.profile.elo) || 1200;
  const opponentElo = g.bot?.elo || 1200;
  const score = outcome === "win" ? 1 : outcome === "loss" ? 0 : 0.5;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - before) / 400));
  const after = Math.max(100, Math.round(before + 32 * (score - expected)));
  state.profile = {
    ...state.profile,
    elo: after,
    games: (state.profile.games || 0) + 1,
    wins: (state.profile.wins || 0) + (outcome === "win" ? 1 : 0),
    losses: (state.profile.losses || 0) + (outcome === "loss" ? 1 : 0),
    draws: (state.profile.draws || 0) + (outcome === "draw" ? 1 : 0)
  };
  persistProfile();
  if (Cloud.ready && Cloud.user) {
    Cloud.saveUser({
      elo: after,
      games: state.profile.games,
      wins: state.profile.wins,
      losses: state.profile.losses,
      draws: state.profile.draws
    });
  }
  g.eloBefore = before;
  g.eloAfter = after;
  state.games.unshift({
    opponent: g.bot ? g.bot.name : "Rival",
    mode: g.bot ? `vs ${g.bot.name} · ${g.bot.elo}` : "Partida",
    result: outcome,
    eloBefore: before,
    eloAfter: after,
    date: nowMs(),
    pgn: g.chess.pgn()
  });
  persistGames();
  renderAll();
  renderGame();
  showResultModal(g);
}

function showResultModal(g, mode = "bot") {
  const win = g.result === "win";
  const draw = g.result === "draw";
  const icon = win
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0V4z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 13v5M8 21h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 6H4v1a4 4 0 0 0 4 4M17 6h3v1a4 4 0 0 1-4 4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`
    : draw
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14M5 14h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>`;
  const title = win ? "¡Victoria!" : draw ? "Tablas" : "Derrota";
  const delta = (g.eloAfter || 0) - (g.eloBefore || 0);
  const deltaClass = delta > 0 ? "up" : delta < 0 ? "down" : "";
  const deltaText = mode === "online" ? "Nube" : (delta > 0 ? "+" : "") + delta;
  openModal({
    title: "Partida terminada",
    body: `
      <div class="result-icon ${win ? "win" : draw ? "draw" : "loss"}">${icon}</div>
      <div class="result-title">${title}</div>
      <div class="result-sub">${escapeHtml(g.reason || "Partida finalizada")}</div>
      <div class="result-stats">
        <div class="result-stat"><span>Elo ${mode === "online" ? "sincronizado" : "antes"}</span><b>${g.eloBefore || state.profile.elo}</b></div>
        <div class="result-stat"><span>Elo ${mode === "online" ? "en nube" : "después"}</span><b class="${deltaClass}">${deltaText}</b></div>
      </div>
      ${mode === "online" ? `<p class="muted" style="font-size:11px;text-align:center">El resultado y el Elo se están sincronizando con Firestore.</p>` : ""}`,
    footer: `
      ${mode === "bot" ? `<button class="btn btn-primary sm" id="result-rematch">Revancha</button>` : `<button class="btn btn-ghost sm" data-view-link="friends">Ver amigos</button>`}
      <button class="btn btn-ghost sm" data-view-link="puzzles">Puzzles</button>
      <button class="btn btn-ghost sm" data-modal-close>Cerrar</button>`,
    onMount: (root) => {
      const r = $("#result-rematch", root);
      if (r) r.addEventListener("click", () => { closeModal(); startBotGame(); });
    }
  });
}

function showBoardStatus(title, text) {
  const el = $("#game-board-status");
  if (!title) { el.classList.add("hidden"); el.innerHTML = ""; return; }
  el.innerHTML = `<div class="bs-card"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text || "")}</p></div>`;
  el.classList.remove("hidden");
}

function renderGame() {
  const g = state.game;
  if (!g) { resetGamePanel(); return; }
  const chess = g.chess;
  const checkSq = chess.in_check() ? findKingSquare(chess) : null;
  boards.game.setGame(chess, {
    flip: boards.game.flip,
    interactive: g.status === "playing" && chess.turn() === g.humanColor && !g.thinking,
    lastMove: g.lastMove,
    checkSquare: checkSq,
    arrows: g.arrows || []
  });
  renderGamePlayers();
  renderGameMoves();
  renderGameStatus();
  renderClocks();
  if (g.lastEval) setEvalUI(g.lastEval.cp, g.lastEval.mate, "#game-eval-white", "#game-eval-score");
  else setEvalUI(0, null, "#game-eval-white", "#game-eval-score");
}

function renderGamePlayers() {
  const g = state.game;
  if (!g) return;
  const bottomColor = boards.game.flip ? "b" : "w";
  const topColor = bottomColor === "w" ? "b" : "w";
  const isBot = g.type === "bot";
  const human = state.profile.name || "Tú";
  const bot = g.bot;
  const room = state.online?.room;
  const nameFor = (color) => {
    if (isBot) return color === g.humanColor ? human : bot.name;
    if (room) {
      const isHost = room.hostUid === Cloud.user?.uid;
      const hostName = room.hostName || "Anfitrión";
      const guestName = room.guestName || "Invitado";
      return color === room.hostColor ? hostName : guestName;
    }
    return color === g.humanColor ? human : "Rival";
  };
  const subFor = (color) => {
    if (isBot) return color === g.humanColor ? "Tú" : `Bot · ${bot.elo} Elo`;
    if (room) return color === room.hostColor ? `Anfitrión · ${room.hostElo || "?"}` : `Invitado · ${room.guestElo || "?"}`;
    return color === g.humanColor ? "Tú" : "Online";
  };
  const isBotSide = (color) => isBot && color !== g.humanColor;
  const avatarFor = (color) => {
    if (isBotSide(color)) return botAvatar(bot, "sm");
    const n = nameFor(color);
    return `<span>${escapeHtml(initials(n.replace(/^\S+\s/, "")))}</span>`;
  };
  $("#game-top-name").textContent = nameFor(topColor);
  $("#game-top-sub").textContent = subFor(topColor);
  $("#game-top-avatar").innerHTML = avatarFor(topColor);
  $("#game-top-avatar").classList.toggle("bot-avatar", isBotSide(topColor));
  $("#game-bottom-name").textContent = nameFor(bottomColor);
  $("#game-bottom-sub").textContent = subFor(bottomColor);
  $("#game-bottom-avatar").innerHTML = avatarFor(bottomColor);
  $("#game-bottom-avatar").classList.toggle("bot-avatar", isBotSide(bottomColor));
  $("#game-mode-title").textContent = g.type === "online" ? "Online 1vs1" : "Partida vs bot";
  const topClock = $("#game-top-clock");
  const bottomClock = $("#game-bottom-clock");
  topClock.dataset.color = topColor;
  bottomClock.dataset.color = bottomColor;
  renderClocks();
}

function renderGameMoves() {
  const g = state.game;
  const root = $("#game-moves");
  if (!root) return;
  if (!g || !g.moves.length) {
    root.innerHTML = `<div class="empty-note">Empieza una partida para ver los movimientos.</div>`;
    return;
  }
  let html = "";
  for (let i = 0; i < g.moves.length; i += 2) {
    const n = i / 2 + 1;
    const w = g.moves[i];
    const b = g.moves[i + 1];
    const lastW = i === g.moves.length - 1 ? " current" : "";
    const lastB = i + 1 === g.moves.length - 1 ? " current" : "";
    html += `<div class="move-line"><span class="move-num">${n}.</span>
      <button class="move-san${lastW}">${escapeHtml(w || "")}</button>
      <button class="move-san${lastB}">${escapeHtml(b || "")}</button></div>`;
  }
  root.innerHTML = html;
  root.scrollTop = root.scrollHeight;
}

function renderGameStatus() {
  const g = state.game;
  if (!g) return;
  const tag = $("#game-status-tag");
  const note = $("#game-note");
  if (g.status === "finished") {
    tag.textContent = g.result === "win" ? "Victoria" : g.result === "loss" ? "Derrota" : "Tablas";
    tag.className = "tag " + (g.result === "win" ? "green" : g.result === "loss" ? "red" : "");
  } else if (g.type === "online" && state.online?.room?.status === "waiting") {
    tag.textContent = "Esperando";
    tag.className = "tag";
  } else if (g.thinking || (g.chess.turn() !== g.humanColor && g.type === "bot")) {
    tag.textContent = "Pensando…";
    tag.className = "tag";
  } else if (g.chess.turn() === g.humanColor) {
    tag.textContent = "Tu turno";
    tag.className = "tag green";
  } else {
    tag.textContent = "Turno rival";
    tag.className = "tag";
  }
  if (g.status === "playing") {
    if (g.type === "online" && state.online?.room?.status === "waiting") note.textContent = "Comparte el código de sala con tu amigo.";
    else if (g.chess.in_check()) note.textContent = "¡Estás en jaque! Encuentra la mejor defensa.";
    else if (g.type === "bot" && g.chess.turn() === g.humanColor && g.hints) note.textContent = "Flecha verde = sugerencia de Stockfish. Puedes desactivarla en la configuración.";
    else note.textContent = "Calculando líneas con Stockfish…";
  }
}

function renderClocks() {
  const g = state.game;
  if (!g) return;
  let clocks = null;
  if (g.type === "online" && state.online?.room) clocks = currentOnlineClocks(state.online.room);
  else if (g.clock) clocks = g.clock;
  if (!clocks) {
    $("#game-top-clock").textContent = "—";
    $("#game-bottom-clock").textContent = "—";
    return;
  }
  const active = g.chess.turn();
  const topColor = $("#game-top-clock").dataset.color || (boards.game.flip ? "b" : "w");
  const bottomColor = $("#game-bottom-clock").dataset.color || (boards.game.flip ? "w" : "b");
  const paint = (el, color) => {
    if (!el) return;
    const ms = Math.max(0, clocks[color] || 0);
    el.textContent = fmtClock(ms);
    el.classList.toggle("active", g.status === "playing" && active === color);
    el.classList.toggle("low", ms > 0 && ms < 20000);
  };
  paint($("#game-top-clock"), topColor);
  paint($("#game-bottom-clock"), bottomColor);
}

function startClockLoop() {
  if (clockTimer) return;
  clockTimer = setInterval(tickClocks, 200);
}

function tickClocks() {
  const g = state.game;
  if (!g) return;
  if (g.type === "online" && state.online?.room) {
    renderClocks();
    const room = state.online.room;
    if (room.status === "playing" && !state.online.flagging) {
      const clocks = currentOnlineClocks(room);
      const active = room.fen.split(" ")[1];
      if ((clocks[active] || 0) <= 0) {
        state.online.flagging = true;
        finishGame(active === g.humanColor ? "loss" : "win", "Tiempo agotado", { online: true });
      }
    }
    return;
  }
  if (!g.clock || g.status !== "playing") return;
  const active = g.chess.turn();
  const t = nowMs();
  const dt = Math.max(0, t - g.clock.last);
  g.clock.last = t;
  g.clock[active] = Math.max(0, g.clock[active] - dt);
  renderClocks();
  if (g.clock[active] <= 0) {
    finishGame(active === g.humanColor ? "loss" : "win", "Tiempo agotado");
    return;
  }
  if (g.clock[active] < 15000 && g.clock[active] > 0 && !g.lowNotified) {
    g.lowNotified = true;
    playSound("tick");
  }
}

function currentOnlineClocks(room) {
  if (!room) return { w: 0, b: 0 };
  const active = room.fen.split(" ")[1];
  const elapsed = room.status === "playing" ? Math.max(0, nowMs() - (room.lastMoveAt || nowMs())) : 0;
  return {
    w: Math.max(0, (room.whiteTime || 0) - (active === "w" ? elapsed : 0)),
    b: Math.max(0, (room.blackTime || 0) - (active === "b" ? elapsed : 0))
  };
}

function setEvalUI(cp, mate, whiteSel = "#game-eval-white", scoreSel = "#game-eval-score") {
  const pct = clamp(evalWinPercent(cp, mate), 2, 98);
  const white = $(whiteSel);
  const score = $(scoreSel);
  if (white) white.style.height = pct + "%";
  if (score) score.textContent = formatEval(cp, mate);
}

async function updateLiveEval() {
  const g = state.game;
  if (!g || g.status !== "playing" || !engine?.ready) return;
  if (g.type === "bot" && g.chess.turn() !== g.humanColor) return;
  const token = ++g.evalToken;
  try {
    const res = await engine.analyze(g.chess.fen(), { depth: 13, movetime: 750, multipv: 1 });
    if (!res || state.game !== g || token !== g.evalToken || g.status !== "playing") return;
    g.lastEval = { cp: res.cp, mate: res.mate };
    setEvalUI(res.cp, res.mate);
    const line = pvToSan(g.chess, res.pv, 7);
    $("#game-engine-line").textContent = line || `Mejor: ${res.bestMove}`;
    if (g.hints && g.chess.turn() === g.humanColor && res.pv?.length) {
      g.arrows = [{ from: res.pv[0].slice(0, 2), to: res.pv[0].slice(2, 4), color: "#7fa650" }];
      boards.game.setArrows(g.arrows);
    }
  } catch (e) { /* motor ocupado o cancelado */ }
}

function showGameHint() {
  const g = state.game;
  if (!g || g.status !== "playing" || !engine?.ready) { toast("No hay partida activa o el motor no está listo", "info"); return; }
  openModal({ title: "Sugerencia de Stockfish", body: `<p class="muted">Calculando la mejor jugada para la posición actual…</p>`, footer: `<button class="btn btn-ghost sm" data-modal-close>Cerrar</button>`, onMount: () => {
    engine.analyze(g.chess.fen(), { depth: 15, movetime: 1000 }).then((res) => {
      if (!res) return;
      closeModal();
      const san = pvToSan(g.chess, res.pv, 5) || res.bestMove;
      g.arrows = res.pv?.length ? [{ from: res.pv[0].slice(0, 2), to: res.pv[0].slice(2, 4), color: "#5fcfc0" }] : [];
      boards.game.setArrows(g.arrows);
      $("#game-note").textContent = "Sugerencia: " + san;
      toast("Sugerencia: " + san, "info");
    }).catch(() => { closeModal(); toast("El motor está ocupado", "bad"); });
  }});
}

function copyGamePgn() {
  const g = state.game;
  if (!g) { toast("No hay partida", "info"); return; }
  const headers = `[Event "ChessTramp"]\n[Site "Local"]\n[Date "${new Date().toISOString().slice(0, 10)}"]\n[White "${g.humanColor === "w" ? state.profile.name : g.opponentName}"]\n[Black "${g.humanColor === "b" ? state.profile.name : g.opponentName}"]\n[Result "*"]\n\n`;
  copyText(headers + g.chess.pgn());
  toast("PGN copiado", "info");
}

/* ------------------------------------------------------------
   Online 1vs1 (Firestore)
   ------------------------------------------------------------ */
async function createOnlineRoom() {
  if (!Cloud.ready || !Cloud.user) { openFirebaseHelp(); return; }
  const timeControl = $("#room-time").value;
  const color = $("#room-color").value;
  const btn = $("#btn-create-room");
  btn.disabled = true;
  try {
    resetGamePanel();
    const room = await Cloud.createRoom(timeControl, color);
    state.online = { ...(state.online || {}), roomId: room.id, code: room.code, hostColor: room.hostColor, waiting: true };
    $("#room-code-box").classList.remove("hidden");
    $("#room-code").textContent = room.code;
    toast("Sala creada: " + room.code + " · comparte el código", "info");
    showBoardStatus("Sala " + room.code, "Esperando a que tu amigo se una…");
    navigate("play");
    boards.game.setGame(new Chess(), { interactive: false, flip: room.hostColor === "b" });
  } catch (e) {
    toast(e.message || "No se pudo crear la sala", "bad");
  } finally { btn.disabled = false; }
}

async function joinOnlineRoom() {
  if (!Cloud.ready || !Cloud.user) { openFirebaseHelp(); return; }
  const code = $("#join-room-code").value.trim().toUpperCase();
  if (code.length !== 6) { toast("El código debe tener 6 caracteres", "bad"); return; }
  const btn = $("#btn-join-room");
  btn.disabled = true;
  try {
    resetGamePanel();
    const room = await Cloud.joinRoom(code);
    state.online = { ...(state.online || {}), roomId: room.id, code: room.code, waiting: false };
    toast("Entraste a la sala " + code, "info");
  } catch (e) { toast(e.message || "No se pudo entrar", "bad"); }
  finally { btn.disabled = false; }
}

function handleRoomUpdate(room) {
  if (!room) return;
  state.online = { ...(state.online || {}), roomId: room.id, room, code: room.code };
  if (room.code) {
    $("#room-code-box").classList.remove("hidden");
    $("#room-code").textContent = room.code;
  }
  const isHost = room.hostUid === Cloud.user?.uid;
  const humanColor = isHost ? room.hostColor : (room.hostColor === "w" ? "b" : "w");
  const hasGuest = !!room.guestUid;

  if (room.status === "waiting" || !hasGuest) {
    showBoardStatus("Sala " + (room.code || "------"), "Esperando a tu amigo. Comparte el código.");
    $("#game-status-tag").textContent = "Esperando";
    return;
  }

  if (!state.game || state.game.roomId !== room.id) {
    const lastUci = room.moves?.[room.moves.length - 1]?.uci || "";
    const lastMove = lastUci ? { from: lastUci.slice(0, 2), to: lastUci.slice(2, 4) } : null;
    state.game = {
      type: "online",
      roomId: room.id,
      chess: new Chess(room.fen || START_FEN),
      humanColor,
      moves: (room.moves || []).map((m) => m.san),
      lastMove,
      status: "playing",
      thinking: false,
      hints: false,
      arrows: [],
      bot: null,
      opponentName: isHost ? (room.guestName || "Invitado") : (room.hostName || "Anfitrión"),
      modeLabel: `Online · ${room.timeControl}`,
      evalToken: 0,
      lastEval: null,
      clockValue: room.timeControl,
      prevCount: (room.moves || []).length,
      result: null
    };
    boards.game.setFlip(humanColor === "b");
    boards.game.setGame(state.game.chess, { interactive: true, flip: humanColor === "b" });
    showBoardStatus("", "");
    startClockLoop();
    toast("Partida online iniciada", "info");
  } else {
    const g = state.game;
    const newCount = (room.moves || []).length;
    g.chess = new Chess(room.fen || START_FEN);
    g.humanColor = humanColor;
    g.moves = (room.moves || []).map((m) => m.san);
    const lastUci = room.moves?.[room.moves.length - 1]?.uci || "";
    if (lastUci) g.lastMove = { from: lastUci.slice(0, 2), to: lastUci.slice(2, 4) };
    if (newCount > (g.prevCount || 0)) {
      const last = room.moves[newCount - 1];
      if (last && last.by !== Cloud.user?.uid) playSound("move");
      g.prevCount = newCount;
    }
    if (g.status !== "finished") g.status = "playing";
  }
  showBoardStatus("", "");
  renderGame();

  if (room.status === "playing" && state.game?.status === "playing" && state.game.chess.game_over()) {
    checkGameEndLocal();
  }

  if (room.status === "finished") {
    const g = state.game;
    if (!g) return;
    const alreadyShown = g.status === "finished";
    let outcome = "draw";
    if (room.result === "1-0") outcome = humanColor === "w" ? "win" : "loss";
    else if (room.result === "0-1") outcome = humanColor === "b" ? "win" : "loss";
    if (!alreadyShown) {
      g.status = "finished";
      g.result = outcome;
      g.reason = room.reason || "Partida online";
      g.eloBefore = state.profile.elo;
      g.eloAfter = state.profile.elo;
      renderGame();
      showResultModal(g, "online");
    }
    state.online = { ...(state.online || {}), finished: true, result: room.result };
    if (!state.online.eloRequested) {
      state.online.eloRequested = true;
      Cloud.applyElo(room).then((applied) => {
        if (applied) {
          g.eloAfter = state.profile.elo;
          toast("Elo actualizado en la nube", "info");
        }
      });
    }
  }
}

async function onOnlineMove(move) {
  const g = state.game;
  if (!g || g.type !== "online" || g.status !== "playing") return;
  if (g.chess.turn() !== g.humanColor) return;
  let mv;
  try { mv = g.chess.move({ from: move.from, to: move.to, promotion: move.promotion || "q" }); } catch { mv = null; }
  if (!mv) { toast("Jugada ilegal", "bad"); return; }
  g.moves.push(mv.san);
  g.lastMove = mv;
  moveSound(mv, g.chess);
  renderGame();
  try {
    await Cloud.submitMove(move);
  } catch (e) {
    toast("No se pudo enviar: " + (e.message || e), "bad");
    if (state.online?.room) handleRoomUpdate(state.online.room);
    return;
  }
  if (checkGameEndLocal()) return;
  setTimeout(() => updateLiveEval(), 250);
}

function renderOnlineFriends() {
  const root = $("#online-friends");
  if (!root) return;
  if (!state.friends.length) { root.innerHTML = `<div class="empty-note">Agrega amigos en la sección Amigos.</div>`; return; }
  root.innerHTML = state.friends.slice(0, 6).map((f) => `
    <div class="friend-mini"><span>${initials(f.name)}</span><span>${escapeHtml(f.name)}</span><span class="elo" style="font-size:10px;color:var(--green-2)">${f.elo || 1200}</span><span class="offline-dot"></span></div>`).join("");
}

async function challengeFriend(f) {
  if (!Cloud.ready || !Cloud.user) { openFirebaseHelp(); return; }
  try {
    const room = await Cloud.createRoom("600|0", "random");
    state.online = { roomId: room.id, code: room.code, hostColor: room.hostColor, waiting: true };
    openModal({
      title: "Desafiar a " + (f.name || "amigo"),
      body: `<p class="muted" style="font-size:12px">Comparte este código con <b>${escapeHtml(f.name || "tu amigo")}</b>. La sala es privada y el reloj es 10+0.</p>
        <div style="font-family:var(--mono);font-size:34px;letter-spacing:.16em;text-align:center;color:var(--green-2);padding:14px;border:1px dashed rgba(127,166,80,.4);border-radius:12px;background:rgba(127,166,80,.05)">${room.code}</div>`,
      footer: `<button class="btn btn-primary sm" id="challenge-copy">Copiar código</button><button class="btn btn-ghost sm" data-view-link="play" data-modal-close>Ir a la sala</button>`,
      onMount: (root) => {
        $("#challenge-copy", root).addEventListener("click", () => { copyText(room.code); toast("Código copiado", "info"); });
      }
    });
  } catch (e) { toast(e.message || "No se pudo crear la sala", "bad"); }
}

/* ------------------------------------------------------------
   Puzzles tácticos
   ------------------------------------------------------------ */
function puzzleBank() {
  return window.CHESSTRAMP_PUZZLES || [];
}

function filteredPuzzles() {
  const bank = puzzleBank();
  const theme = $("#puzzle-theme")?.value || "all";
  const level = $("#puzzle-level")?.value || "all";
  return bank.filter((p) => {
    if (theme !== "all" && !(p.themes || []).includes(theme)) return false;
    if (level === "easy" && p.rating >= 1100) return false;
    if (level === "mid" && (p.rating < 1100 || p.rating > 1500)) return false;
    if (level === "hard" && p.rating <= 1500) return false;
    return true;
  });
}

function pickPuzzle() {
  const pool = filteredPuzzles();
  const bank = pool.length ? pool : puzzleBank();
  if (!bank.length) return null;
  const rating = state.profile.puzzleElo || 1000;
  const sorted = bank.slice().sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
  const candidates = sorted.slice(0, Math.min(12, sorted.length)).filter((p) => p.id !== state.puzzle?.p?.id);
  return candidates[Math.floor(Math.random() * candidates.length)] || sorted[0];
}

function loadPuzzle(p) {
  if (!p) { toast("No hay puzzles disponibles", "bad"); return; }
  let c;
  try { c = new Chess(p.fen); } catch { toast("Puzzle inválido", "bad"); return; }
  let solution;
  if (p.kind === "daily") {
    solution = [...p.moves];
  } else {
    const setup = c.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0].slice(4) || "q" });
    if (!setup) { toast("Puzzle inválido: jugada inicial", "bad"); return; }
    solution = p.moves.slice(1);
  }
  if (!solution.length) { toast("Puzzle sin solución", "bad"); return; }
  const start = new Chess(c.fen());
  const sanList = [];
  const sim = new Chess(c.fen());
  for (const u of solution) {
    const m = applyUci(sim, u);
    sanList.push(m ? m.san : u);
  }
  state.puzzle = {
    p,
    chess: c,
    baseFen: start.fen(),
    playerColor: c.turn(),
    solution,
    sanList,
    idx: 0,
    active: true,
    failed: false,
    scored: false,
    hint: null,
    lastMove: null
  };
  boards.puzzle.setFlip(c.turn() === "b");
  boards.puzzle.setGame(c, { flip: c.turn() === "b", interactive: true, lastMove: null, arrows: [] });
  const status = $("#puzzle-board-status");
  status.classList.add("hidden");
  status.innerHTML = "";
  renderPuzzle();
  playSound("move");
}

function onPuzzleBoardMove(move) {
  const pz = state.puzzle;
  if (!pz || !pz.active) return;
  const expected = pz.solution[pz.idx];
  if (!expected) return;
  let uci = move.from + move.to + (move.promotion || "");
  if (uci.slice(0, 4) === expected.slice(0, 4) && expected.length > 4) uci = expected;
  if (uci !== expected) {
    failPuzzle();
    return;
  }
  const mv = applyUci(pz.chess, expected);
  if (!mv) { failPuzzle(); return; }
  pz.lastMove = mv;
  pz.idx++;
  moveSound(mv, pz.chess);
  if (pz.idx >= pz.solution.length || pz.chess.in_checkmate() || pz.chess.in_stalemate()) {
    solvePuzzle();
    return;
  }
  const replyUci = pz.solution[pz.idx];
  if (replyUci) {
    const reply = applyUci(pz.chess, replyUci);
    if (reply) {
      pz.lastMove = reply;
      pz.idx++;
      setTimeout(() => playSound("move"), 120);
    }
  }
  if (pz.idx >= pz.solution.length || pz.chess.in_checkmate()) {
    solvePuzzle();
    return;
  }
  renderPuzzle();
  boards.puzzle.setGame(pz.chess, {
    flip: pz.playerColor === "b",
    interactive: true,
    lastMove: pz.lastMove,
    checkSquare: pz.chess.in_check() ? findKingSquare(pz.chess) : null,
    arrows: pz.hint ? [pz.hint] : []
  });
}

function renderPuzzle() {
  const pz = state.puzzle;
  if (!pz) return;
  const p = pz.p;
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set("#pz-title", p.kind === "daily" ? "Puzzle diario" : `Puzzle ${p.id || ""}`);
  set("#pz-rating", (p.rating || 1200) + " Elo");
  set("#pz-turn-tag", pz.playerColor === "w" ? "Blancas juegan" : "Negras juegan");
  set("#pz-opp-avatar", pz.playerColor === "w" ? "♚" : "♔");
  set("#pz-opp-name", p.kind === "daily" ? "Lichess daily" : "Banco táctico");
  set("#pz-opp-sub", (p.themes || []).slice(0, 2).join(" · ") || "Táctica");
  const themeRoot = $("#pz-themes");
  if (themeRoot) {
    themeRoot.innerHTML = (p.themes || []).slice(0, 7).map((t) => `<span class="pz-theme ${t === p.primary ? "primary" : ""}">${escapeHtml(t)}</span>`).join("");
  }
  const progress = $("#pz-progress");
  if (progress) progress.style.width = Math.min(100, Math.round((pz.idx / pz.solution.length) * 100)) + "%";
  const movesRoot = $("#pz-moves");
  if (movesRoot) {
    let html = "";
    for (let i = 0; i < pz.solution.length; i += 2) {
      const isPlayer = i % 2 === 0;
      const san = pz.sanList[i] || "…";
      const played = i < pz.idx;
      html += `<div class="pz-move ${played ? "" : "pending"}">
        <span class="num">${Math.floor(i / 2) + 1}${isPlayer ? "." : "…"}</span>
        <span class="${played ? "ok" : ""}">${played ? escapeHtml(san) : "•••"}</span>
        <span style="margin-left:auto;font-size:9px;color:var(--muted-2)">${isPlayer ? "Tú" : "Rival"}</span>
      </div>`;
    }
    movesRoot.innerHTML = html;
  }
  const fb = $("#puzzle-feedback");
  if (pz.active) {
    fb.className = "puzzle-feedback";
    fb.textContent = pz.idx === 0 ? "Encuentra la mejor jugada." : "Bien. Sigue la secuencia…";
  } else if (pz.failed) {
    fb.className = "puzzle-feedback bad";
    fb.textContent = "Fallaste. Revisa la solución y prueba otro puzzle.";
  } else {
    fb.className = "puzzle-feedback ok";
    fb.textContent = "¡Puzzle resuelto! Elo táctico actualizado.";
  }
  const bar = $(".pz-progress-fill");
  if (bar) bar.style.width = Math.min(100, Math.round((pz.idx / pz.solution.length) * 100)) + "%";
}

function puzzleHint() {
  const pz = state.puzzle;
  if (!pz || !pz.active) { toast("El puzzle ya terminó", "info"); return; }
  const uci = pz.solution[pz.idx];
  if (!uci) return;
  const hint = { from: uci.slice(0, 2), to: uci.slice(2, 4), color: "#5fcfc0" };
  pz.hint = hint;
  boards.puzzle.setHint(hint);
  boards.puzzle.setArrows([hint]);
  toast("Pista: " + (pz.sanList[pz.idx] || uci), "info");
}

function showPuzzleSolution() {
  const pz = state.puzzle;
  if (!pz) return;
  if (!pz.scored) {
    pz.scored = true;
    pz.failed = true;
    pz.active = false;
    updatePuzzleElo(false);
  }
  while (pz.idx < pz.solution.length) {
    const mv = applyUci(pz.chess, pz.solution[pz.idx]);
    if (!mv) break;
    pz.lastMove = mv;
    pz.idx++;
  }
  pz.active = false;
  pz.failed = true;
  renderPuzzle();
  boards.puzzle.setGame(pz.chess, {
    flip: pz.playerColor === "b",
    interactive: false,
    lastMove: pz.lastMove,
    checkSquare: pz.chess.in_check() ? findKingSquare(pz.chess) : null,
    arrows: []
  });
  const status = $("#puzzle-board-status");
  status.innerHTML = `<div class="bs-card"><h3>Solución</h3><p>${escapeHtml(pz.sanList.join(" "))}</p><button class="btn btn-primary sm" data-modal-close onclick="document.getElementById('puzzle-board-status').classList.add('hidden')">Entendido</button></div>`;
  status.classList.remove("hidden");
}

function failPuzzle() {
  const pz = state.puzzle;
  if (!pz || pz.scored) return;
  pz.scored = true;
  pz.failed = true;
  pz.active = false;
  pz.hint = null;
  playSound("fail");
  updatePuzzleElo(false);
  renderPuzzle();
  boards.puzzle.setInteractive(false);
  const status = $("#puzzle-board-status");
  status.innerHTML = `<div class="bs-card"><h3>No era esa</h3><p>La jugada correcta era <b>${escapeHtml(pz.sanList[pz.idx] || "")}</b>. Pulsa “Ver solución” para recorrer la línea.</p></div>`;
  status.classList.remove("hidden");
  setTimeout(() => status.classList.add("hidden"), 3200);
}

function solvePuzzle() {
  const pz = state.puzzle;
  if (!pz || pz.scored) return;
  pz.scored = true;
  pz.active = false;
  playSound("success");
  updatePuzzleElo(true);
  renderPuzzle();
  boards.puzzle.setInteractive(false);
  boards.puzzle.setGame(pz.chess, {
    flip: pz.playerColor === "b",
    interactive: false,
    lastMove: pz.lastMove,
    checkSquare: pz.chess.in_check() ? findKingSquare(pz.chess) : null,
    arrows: []
  });
  const status = $("#puzzle-board-status");
  status.innerHTML = `<div class="bs-card"><h3>¡Resuelto!</h3><p>${escapeHtml(pz.sanList.join(" "))}</p></div>`;
  status.classList.remove("hidden");
  setTimeout(() => status.classList.add("hidden"), 2400);
  toast("¡Táctica resuelta! +Elo", "info");
}

function updatePuzzleElo(solved) {
  const pz = state.puzzle;
  if (!pz) return;
  const before = Number(state.profile.puzzleElo) || 1000;
  const rating = Number(pz.p.rating) || 1500;
  const expected = 1 / (1 + Math.pow(10, (rating - before) / 400));
  const score = solved ? 1 : 0;
  const after = Math.max(100, Math.round(before + 24 * (score - expected)));
  const streak = solved ? (state.profile.streak || 0) + 1 : 0;
  state.profile = {
    ...state.profile,
    puzzleElo: after,
    puzzleSolved: (state.profile.puzzleSolved || 0) + (solved ? 1 : 0),
    puzzleAttempts: (state.profile.puzzleAttempts || 0) + 1,
    streak,
    bestStreak: Math.max(state.profile.bestStreak || 0, streak)
  };
  persistProfile();
  if (Cloud.ready && Cloud.user) {
    Cloud.saveUser({
      puzzleElo: after,
      puzzleSolved: state.profile.puzzleSolved,
      puzzleAttempts: state.profile.puzzleAttempts,
      streak,
      bestStreak: state.profile.bestStreak
    });
  }
  renderPuzzleStats();
  renderHome();
  renderProfile();
  renderRanking();
}

/* ------------------------------------------------------------
   Constructor de variantes + entrenador
   ------------------------------------------------------------ */
function renderVariantEditor() {
  const ed = state.variantEditor;
  if (!ed) return;
  boards.variant.setGame(ed.chess, {
    flip: $("#variant-side")?.value === "b",
    interactive: true,
    lastMove: ed.lastMove || null,
    checkSquare: ed.chess.in_check() ? findKingSquare(ed.chess) : null
  });
  const list = $("#variant-record-list");
  if (list) {
    if (!ed.moves.length) list.innerHTML = `<div class="empty-note">Haz jugadas en el tablero o pega una línea SAN.</div>`;
    else {
      list.innerHTML = ed.moves.map((san, i) => `<span class="record-ply"><span>${i + 1}.</span>${escapeHtml(san)}</span>`).join("");
      list.scrollTop = list.scrollHeight;
    }
  }
  const tag = $("#variant-color-tag");
  if (tag) tag.textContent = ($("#variant-side")?.value === "b" ? "Negras" : "Blancas");
  $("#variant-editor-title").textContent = ed.editingId ? "Editar variante" : "Nueva variante";
}

function onVariantBoardMove(move) {
  const ed = state.variantEditor;
  if (!ed) return;
  if (move.needsPromotion) {
    openPromotionModal(ed.chess.turn(), (promo) => onVariantBoardMove({ ...move, needsPromotion: false, promotion: promo }));
    return;
  }
  const mv = ed.chess.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
  if (!mv) return;
  ed.moves.push(mv.san);
  ed.lastMove = mv;
  playSound("move");
  renderVariantEditor();
}

function resetVariantEditor(clearForm = false) {
  const ed = state.variantEditor;
  if (!ed) return;
  ed.chess = new Chess();
  ed.moves = [];
  ed.lastMove = null;
  ed.editingId = null;
  if (clearForm) {
    $("#variant-name").value = "";
    $("#variant-moves").value = "";
    $("#variant-notes").value = "";
  }
  renderVariantEditor();
}

function applyVariantTextInput() {
  const text = $("#variant-moves").value.trim();
  if (!text) { toast("Escribe una línea SAN", "info"); return; }
  const tokens = text
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ")
    .split(/\s+/)
    .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
  const c = new Chess();
  const moves = [];
  for (const token of tokens) {
    const clean = token.replace(/[?!]+$/g, "");
    let mv;
    try { mv = c.move(clean); } catch { mv = null; }
    if (!mv) { toast("No pude interpretar: " + token, "bad"); return; }
    moves.push(mv.san);
  }
  const ed = state.variantEditor;
  ed.chess = c;
  ed.moves = moves;
  ed.lastMove = moves.length ? { from: c.history({ verbose: true }).slice(-1)[0].from, to: c.history({ verbose: true }).slice(-1)[0].to } : null;
  ed.editingId = ed.editingId || null;
  renderVariantEditor();
  toast(`Línea cargada: ${moves.length} jugadas`, "info");
}

function saveVariant() {
  const ed = state.variantEditor;
  if (!ed || !ed.moves.length) { toast("Graba al menos una jugada", "bad"); return; }
  const name = $("#variant-name").value.trim();
  if (!name) { toast("Ponle un nombre a la variante", "bad"); return; }
  const data = {
    id: ed.editingId || makeId(),
    name,
    opening: $("#variant-opening").value,
    side: $("#variant-side").value,
    difficulty: $("#variant-diff").value,
    notes: $("#variant-notes").value.trim(),
    moves: ed.moves.slice(),
    updatedAt: nowMs()
  };
  if (ed.editingId) {
    const i = state.variants.findIndex((v) => v.id === ed.editingId);
    if (i >= 0) state.variants[i] = { ...state.variants[i], ...data };
  } else {
    data.createdAt = nowMs();
    state.variants.unshift(data);
  }
  persistVariants();
  resetVariantEditor(true);
  renderVariants();
  toast("Variante guardada", "info");
}

function renderVariants() {
  const root = $("#variant-list");
  const count = $("#variant-count");
  if (count) count.textContent = `${state.variants.length} ${state.variants.length === 1 ? "variante" : "variantes"}`;
  if (!root) return;
  if (!state.variants.length) {
    root.innerHTML = `<div class="empty-note">Aún no tienes líneas. Crea tu primera trampa y entrénala.</div>`;
    return;
  }
  root.innerHTML = state.variants.map((v) => `
    <div class="variant-item">
      <div class="variant-item-head">
        <div><b>${escapeHtml(v.name)}</b><small>${escapeHtml(v.opening)} · ${v.side === "b" ? "Negras" : "Blancas"} · ${escapeHtml(v.difficulty || "")}</small></div>
        <span class="tag">${v.moves.length} jugadas</span>
      </div>
      <div class="line">${v.moves.map((m, i) => `${i % 2 === 0 ? Math.floor(i / 2) + 1 + "." : ""}${escapeHtml(m)}`).join(" ")}</div>
      <div class="variant-actions">
        <button class="btn btn-primary xs" data-variant-action="train" data-id="${v.id}">Entrenar</button>
        <button class="btn btn-ghost xs" data-variant-action="edit" data-id="${v.id}">Editar</button>
        <button class="btn btn-ghost xs" data-variant-action="delete" data-id="${v.id}">Borrar</button>
      </div>
    </div>`).join("");
}

let openingsLoadPromise = null;

function ensureOpeningsBookLoaded() {
  if (Array.isArray(window.CHESSTRAMP_OPENINGS) && window.CHESSTRAMP_OPENINGS.length) {
    return Promise.resolve(window.CHESSTRAMP_OPENINGS);
  }
  if (openingsLoadPromise) return openingsLoadPromise;

  openingsLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "data/openings_book.js";
    script.async = true;
    script.onload = () => resolve(window.CHESSTRAMP_OPENINGS || []);
    script.onerror = () => {
      openingsLoadPromise = null;
      reject(new Error("No se pudo cargar el libro de aperturas."));
    };
    document.head.appendChild(script);
  });
  return openingsLoadPromise;
}

async function openOpeningsView() {
  const root = $("#openings-list");
  const countEl = $("#openings-count");
  if ($("#openings-search")) $("#openings-search").value = "";
  if ($("#openings-family-filter")) $("#openings-family-filter").value = "all";

  if (!Array.isArray(window.CHESSTRAMP_OPENINGS) || !window.CHESSTRAMP_OPENINGS.length) {
    if (countEl) countEl.textContent = "Cargando…";
    if (root) root.innerHTML = `<div class="empty-note">Cargando libro ECO (3,865 aperturas)…</div>`;
    try {
      await ensureOpeningsBookLoaded();
    } catch (err) {
      if (countEl) countEl.textContent = "Error";
      if (root) root.innerHTML = `<div class="empty-note">No se pudo cargar el libro de aperturas.</div>`;
      toast("Error al cargar data/openings_book.js", "bad");
      return;
    }
  }

  renderOpenings();
  const ops = window.CHESSTRAMP_OPENINGS || [];
  if (ops.length > 0) {
    selectOpeningPreview(ops[0], 0);
  }
}

function renderOpenings() {
  const openings = window.CHESSTRAMP_OPENINGS || [];
  const root = $("#openings-list");
  const countEl = $("#openings-count");
  const search = $("#openings-search");
  const familyFilter = $("#openings-family-filter");
  if (!root) return;

  const q = (search?.value || "").trim().toLowerCase();
  const fam = familyFilter?.value || "all";

  const filtered = [];
  for (let i = 0; i < openings.length; i++) {
    const o = openings[i];
    const matchesSearch = !q ||
      (o.name || "").toLowerCase().includes(q) ||
      (o.eco || "").toLowerCase().includes(q) ||
      (o.moves || "").toLowerCase().includes(q);
    const matchesFamily = fam === "all" || o.family === fam;
    if (matchesSearch && matchesFamily) {
      filtered.push({ opening: o, index: i });
    }
  }

  if (countEl) countEl.textContent = `${filtered.length.toLocaleString("en-US")} aperturas`;

  if (!filtered.length) {
    root.innerHTML = `<div class="empty-note">No hay aperturas con esos filtros. Intenta quitar algún filtro de búsqueda.</div>`;
    return;
  }

  // Limit DOM nodes for performance
  const displayItems = filtered.slice(0, 120);
  root.innerHTML = displayItems.map(({ opening: o, index }) => `
    <div class="variant-item${state.currentOpeningIndex === index ? " selected" : ""}" data-opening-idx="${index}" data-opening-eco="${escapeHtml(o.eco)}">
      <div class="variant-item-head">
        <div><b>${escapeHtml(o.name)}</b><small>ECO: ${escapeHtml(o.eco)} · ${escapeHtml(o.family || "")}</small></div>
        <span class="tag">${escapeHtml(o.eco)}</span>
      </div>
      <div class="line">${escapeHtml(o.moves)}</div>
      <div class="variant-actions">
        <button class="btn btn-primary xs" data-opening-play="${index}">Jugar</button>
        <button class="btn btn-ghost xs" data-opening-book="${index}">Libro</button>
      </div>
    </div>`).join("");
}

// Parse SAN moves from opening notation (handles "1. e4 e5 2. Nf3 Nc6")
function parseOpeningMoves(movesString) {
  return movesString
    .replace(/\d+\.\s*/g, "") // Remove move numbers
    .trim()
    .split(/\s+/)
    .filter((s) => s.length > 0);
}

// Update preview panel with opening info
function selectOpeningPreview(opening, index = null) {
  if (!opening) return;
  state.currentOpening = opening;
  if (index !== null) state.currentOpeningIndex = index;
  const nameEl = $("#opening-preview-name");
  const ecoEl = $("#opening-preview-eco");
  const familyEl = $("#opening-preview-family");
  const movesEl = $("#opening-moves-display");
  
  if (nameEl) nameEl.textContent = opening.name;
  if (ecoEl) ecoEl.textContent = `ECO ${opening.eco} · ${opening.family}`;
  if (familyEl) familyEl.textContent = opening.family;
  if (movesEl) movesEl.value = opening.moves;
  
  // Load position on preview board
  if (boards.openings) {
    const chess = new Chess();
    const moves = parseOpeningMoves(opening.moves);
    let lastMove = null;
    for (const san of moves) {
      const mv = chess.move(san);
      if (!mv) break;
      lastMove = mv;
    }
    boards.openings.setGame(chess, { interactive: false, lastMove });
  }
  
  // Highlight selected item
  $$("#openings-list .variant-item").forEach((item) => {
    const itemIdx = Number(item.dataset.openingIdx);
    const active = state.currentOpeningIndex != null
      ? itemIdx === state.currentOpeningIndex
      : item.dataset.openingEco === opening.eco;
    item.classList.toggle("selected", active);
  });
}

// Load opening to main game board and navigate to Play view
function loadOpeningToGame(opening) {
  const chess = new Chess();
  const moves = parseOpeningMoves(opening.moves);
  let lastMove = null;
  for (const san of moves) {
    const mv = chess.move(san);
    if (!mv) break;
    lastMove = mv;
  }
  state.gameChess = chess;
  boards.game.setGame(chess, { interactive: true, lastMove });
  navigate("play");
  toast(`Apertura ${opening.name} (${opening.eco}) cargada`, "info");
}

// Opening book animated playback
let openingsBookTimer = null;
let openingsBookMoves = [];
let openingsBookIndex = 0;

function playOpeningBook(opening) {
  // Stop any existing playback
  stopOpeningBook();
  
  const moves = parseOpeningMoves(opening.moves);
  if (!moves.length) return;
  
  openingsBookMoves = moves;
  openingsBookIndex = 0;
  
  // Reset board to starting position
  const chess = new Chess();
  boards.openings.setGame(chess, { interactive: false });
  
  // Update preview
  selectOpeningPreview(opening);
  $("#opening-moves-display").value = opening.moves;
  
  // Play moves sequentially
  playNextOpeningBookMove(opening);
  
  toast(`Reproduciendo ${opening.name}…`, "info");
}

function playNextOpeningBookMove(opening) {
  if (openingsBookIndex >= openingsBookMoves.length) {
    toast(`${opening.name} completada`, "ok");
    stopOpeningBook();
    return;
  }
  
  const san = openingsBookMoves[openingsBookIndex];
  const chess = boards.openings.game;
  if (!chess) return;
  
  const mv = chess.move(san);
  if (!mv) {
    stopOpeningBook();
    return;
  }
  
  openingsBookIndex++;
  
  // Animate the move
  animateMoveOnBoard(boards.openings, mv.from, mv.to, mv.captured ? "capture" : "move", () => {
    boards.openings.setGame(chess, { interactive: false, lastMove: mv });
    
    // Schedule next move
    openingsBookTimer = setTimeout(() => playNextOpeningBookMove(opening), 450);
  });
}

function stopOpeningBook() {
  if (openingsBookTimer) {
    clearTimeout(openingsBookTimer);
    openingsBookTimer = null;
  }
  openingsBookMoves = [];
  openingsBookIndex = 0;
}

// Animate a piece move using WAAPI (compositor-thread, 60fps)
function animateMoveOnBoard(board, fromSquare, toSquare, type, onComplete) {
  if (!board || !board.el) { onComplete?.(); return; }
  
  const fromCoords = board._xy(fromSquare);
  const toCoords = board._xy(toSquare);
  
  // Find the piece element at fromSquare
  const fromSquareEl = board.squares.find((s) => {
    const sq = board._displayToSquare(Number(s.dataset.col), Number(s.dataset.row));
    return sq === fromSquare;
  });
  if (!fromSquareEl) { onComplete?.(); return; }
  
  const pieceEl = fromSquareEl.querySelector(".ct-piece");
  if (!pieceEl) { onComplete?.(); return; }
  
  // Calculate translation in percentage of board size
  const dx = (toCoords.x - fromCoords.x) * 100; // percentage
  const dy = (toCoords.y - fromCoords.y) * 100; // percentage
  
  // If capture, fade out captured piece
  const toSquareEl = board.squares.find((s) => {
    const sq = board._displayToSquare(Number(s.dataset.col), Number(s.dataset.row));
    return sq === toSquare;
  });
  let capturedPieceEl = null;
  if (type === "capture" && toSquareEl) {
    capturedPieceEl = toSquareEl.querySelector(".ct-piece");
  }
  
  // Ease-out cubic-bezier for responsive feel
  const easing = "cubic-bezier(0.23, 1, 0.32, 1)";
  const duration = 280; // ms
  
  const keyframes = [
    { transform: "translate(0, 0)", opacity: 1, offset: 0 },
    { transform: `translate(${dx}%, ${dy}%)`, opacity: 1, offset: 1 }
  ];
  
  const anim = pieceEl.animate(keyframes, {
    duration,
    easing,
    fill: "forwards"
  });
  
  if (capturedPieceEl) {
    capturedPieceEl.animate(
      [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.85)" }],
      { duration, easing, fill: "forwards" }
    );
  }
  
  anim.onfinish = () => {
    // Animation done, update board state
    onComplete?.();
  };
  
  anim.oncancel = () => onComplete?.();
}

function editVariant(v) {
  const ed = state.variantEditor;
  ed.chess = new Chess();
  ed.moves = [];
  ed.lastMove = null;
  ed.editingId = v.id;
  for (const san of v.moves) {
    const mv = ed.chess.move(san);
    if (!mv) break;
    ed.moves.push(mv.san);
    ed.lastMove = mv;
  }
  $("#variant-name").value = v.name;
  $("#variant-opening").value = v.opening;
  $("#variant-side").value = v.side || "w";
  $("#variant-diff").value = v.difficulty || "Media";
  $("#variant-moves").value = v.moves.join(" ");
  $("#variant-notes").value = v.notes || "";
  renderVariantEditor();
  $("#variant-editor-title").textContent = "Editar variante";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteVariant(v) {
  if (!confirm(`¿Borrar "${v.name}"?`)) return;
  state.variants = state.variants.filter((x) => x.id !== v.id);
  persistVariants();
  renderVariants();
  toast("Variante eliminada", "info");
}

function exportVariants() {
  const blob = new Blob([JSON.stringify(state.variants, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "chesstramp-variantes.json";
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Variantes exportadas", "info");
}

function importVariantsFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || "[]"));
      if (!Array.isArray(data)) throw new Error("Formato inválido");
      let n = 0;
      for (const v of data) {
        if (!v || !v.name || !Array.isArray(v.moves) || !v.moves.length) continue;
        state.variants.unshift({
          id: makeId(),
          name: String(v.name),
          opening: String(v.opening || "Personalizada"),
          side: v.side === "b" ? "b" : "w",
          difficulty: String(v.difficulty || "Media"),
          notes: String(v.notes || ""),
          moves: v.moves.map(String),
          createdAt: nowMs()
        });
        n++;
      }
      persistVariants();
      renderVariants();
      toast(`${n} variantes importadas`, "info");
    } catch (err) { toast("JSON inválido: " + err.message, "bad"); }
  };
  reader.readAsText(file);
  e.target.value = "";
}

function startTrainer(v) {
  state.trainer = {
    variant: v,
    chess: new Chess(),
    idx: 0,
    moves: v.moves.slice(),
    color: v.side || "w",
    active: true,
    failed: false
  };
  $("#variant-trainer").classList.remove("hidden");
  $("#trainer-title").textContent = v.name;
  renderTrainer();
  $("#variant-trainer").scrollIntoView({ behavior: "smooth", block: "center" });
}

function renderTrainer() {
  const t = state.trainer;
  if (!t) return;
  while (t.idx < t.moves.length && t.chess.turn() !== t.color) {
    const mv = t.chess.move(t.moves[t.idx]);
    if (!mv) { t.active = false; break; }
    t.idx++;
  }
  const last = t.idx > 0 ? t.chess.history({ verbose: true }).slice(-1)[0] : null;
  boards.trainer.setGame(t.chess, {
    flip: t.color === "b",
    interactive: t.active && t.idx < t.moves.length,
    lastMove: last,
    checkSquare: t.chess.in_check() ? findKingSquare(t.chess) : null,
    arrows: []
  });
  $("#trainer-progress").textContent = `${Math.min(t.idx, t.moves.length)} / ${t.moves.length}`;
  const fb = $("#trainer-feedback");
  if (t.idx >= t.moves.length) {
    t.active = false;
    const ok = !t.failed;
    fb.className = "trainer-feedback " + (ok ? "ok" : "bad");
    fb.textContent = ok ? "¡Línea completada! La recuerdas perfectamente." : "Línea terminada con errores. Reinicia y repite.";
    if (ok) playSound("success");
  } else if (!t.active) {
    fb.className = "trainer-feedback bad";
    fb.textContent = "Línea inválida. Revisa la variante.";
  } else {
    fb.className = "trainer-feedback";
    fb.textContent = t.idx === 0 && t.chess.turn() === t.color
      ? "Tu turno: reproduce la primera jugada de memoria."
      : "Continúa la línea. El rival mueve automáticamente.";
  }
}

function onTrainerBoardMove(move) {
  const t = state.trainer;
  if (!t || !t.active) return;
  if (move.needsPromotion) {
    openPromotionModal(t.chess.turn(), (promo) => onTrainerBoardMove({ ...move, needsPromotion: false, promotion: promo }));
    return;
  }
  const expected = t.moves[t.idx];
  if (!expected) return;
  const before = t.chess.fen();
  const mv = t.chess.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
  if (!mv) return;
  if (normalizeSan(mv.san) !== normalizeSan(expected)) {
    t.chess.load(before);
    t.failed = true;
    playSound("fail");
    const fb = $("#trainer-feedback");
    fb.className = "trainer-feedback bad";
    fb.textContent = `Esa no es. La jugada de tu línea era ${expected}.`;
    boards.trainer.setGame(t.chess, { flip: t.color === "b", interactive: true });
    return;
  }
  t.idx++;
  playSound("move");
  renderTrainer();
}

function trainerHint() {
  const t = state.trainer;
  if (!t || t.idx >= t.moves.length) return;
  const uci = t.moves[t.idx];
  const exp = t.chess.moves({ verbose: true }).find((m) => normalizeSan(m.san) === normalizeSan(uci));
  if (exp) {
    boards.trainer.setHint({ from: exp.from, to: exp.to });
    toast("Pista: " + uci, "info");
  } else {
    toast("Pista: " + uci, "info");
  }
}

/* ------------------------------------------------------------
   Analizador de PGN
   ------------------------------------------------------------ */
const EXAMPLE_PGN = `[Event "Partida de la Ópera"]
[Site "París"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duque de Brunswick y Conde Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4
7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8
13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6
18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+
Ke8 23. Bd7+ Kf8 24. Bxe7# 1-0`;

function renderAnalysisEmpty() {
  const root = $("#analysis-moves");
  if (root) root.innerHTML = `<div class="empty-note">Carga un PGN para empezar.</div>`;
  const sum = $("#an-summary");
  if (sum) sum.innerHTML = "";
  const eng = $("#an-engine-line");
  if (eng) eng.textContent = "Carga una posición…";
}

function loadPgnFromInput(analyze = false) {
  const text = $("#pgn-input").value.trim();
  if (!text) { toast("Pega un PGN o sube un archivo", "info"); return; }
  const firstGame = text.split(/\n\s*\n(?=\[Event )/)[0];
  const c = new Chess();
  let ok = false;
  try { ok = c.load_pgn(firstGame, { sloppy: true }); } catch { ok = false; }
  if (!ok) { toast("No pude leer ese PGN. Revisa el formato.", "bad"); return; }
  const moves = c.history({ verbose: true });
  if (!moves.length) { toast("El PGN no contiene jugadas", "bad"); return; }
  const headers = c.header() || {};
  const title = `${headers.White || "Blancas"} vs ${headers.Black || "Negras"}`;
  state.analysis = {
    moves,
    index: 0,
    flip: false,
    evals: [],
    running: false,
    token: 0,
    currentEval: null,
    currentBest: null,
    title,
    headers
  };
  $("#analysis-title").textContent = title;
  $("#an-ply").textContent = `0 / ${moves.length}`;
  renderAnalysis();
  analyzeCurrent();
  if (analyze) toast("Partida cargada. Pulsa “Analizar todo” para clasificar.", "info");
}

function loadExamplePgn() {
  $("#pgn-input").value = EXAMPLE_PGN;
  loadPgnFromInput(false);
}

function buildAnalysisChess(index) {
  const a = state.analysis;
  const c = new Chess();
  if (!a) return c;
  for (let i = 0; i < index && i < a.moves.length; i++) {
    const m = a.moves[i];
    try { c.move({ from: m.from, to: m.to, promotion: m.promotion || "q" }); } catch { break; }
  }
  return c;
}

function renderAnalysis() {
  const a = state.analysis;
  if (!a) return;
  const c = buildAnalysisChess(a.index);
  const last = a.index > 0 ? a.moves[a.index - 1] : null;
  boards.analysis.setGame(c, {
    flip: a.flip,
    interactive: false,
    lastMove: last,
    checkSquare: c.in_check() ? findKingSquare(c) : null,
    arrows: a.currentBest?.pv?.length ? [{ from: a.currentBest.pv[0].slice(0, 2), to: a.currentBest.pv[0].slice(2, 4), color: "#7fa650" }] : []
  });
  $("#an-ply").textContent = `${a.index} / ${a.moves.length}`;
  const ev = a.evals[a.index] || (a.index === 0 ? a.currentEval : null);
  if (ev) setEvalUI(ev.cp, ev.mate, "#an-eval-white", "#an-eval-score");
  else setEvalUI(0, null, "#an-eval-white", "#an-eval-score");
  renderAnalysisMovesOnly();
  renderHanging();
  $("#analysis-depth").textContent = a.running ? "Analizando…" : "Stockfish · d14";
}

function renderAnalysisMovesOnly() {
  const a = state.analysis;
  const root = $("#analysis-moves");
  if (!a || !root) return;
  let html = "";
  for (let i = 0; i < a.moves.length; i += 2) {
    const n = i / 2 + 1;
    const m1 = a.moves[i];
    const m2 = a.moves[i + 1];
    const c1 = classifyAnalysisMove(i);
    const c2 = classifyAnalysisMove(i + 1);
    html += `<div class="move-line">
      <span class="move-num">${n}.</span>
      <button class="move-san ${a.index === i + 1 ? "current" : ""}" data-ply="${i + 1}">${escapeHtml(m1.san)}${glyphFor(c1)}</button>
      <button class="move-san ${a.index === i + 2 ? "current" : ""}" data-ply="${i + 2}">${m2 ? escapeHtml(m2.san) + glyphFor(c2) : ""}</button>
    </div>`;
  }
  root.innerHTML = html || `<div class="empty-note">Sin jugadas.</div>`;
  root.querySelector(".current")?.scrollIntoView({ block: "nearest" });
  renderAnalysisSummary();
}

function glyphFor(cls) {
  if (cls === "blunder") return `<span class="glyph blunder">??</span>`;
  if (cls === "mistake") return `<span class="glyph mistake">?</span>`;
  if (cls === "inaccuracy") return `<span class="glyph inaccuracy">?!</span>`;
  if (cls === "best") return `<span class="glyph best">★</span>`;
  return "";
}

function evalAsCp(e) {
  if (!e) return null;
  if (e.mate !== null && e.mate !== undefined) return e.mate > 0 ? 1000 : -1000;
  return e.cp ?? 0;
}

function classifyAnalysisMove(index) {
  const a = state.analysis;
  if (!a || index <= 0 || index > a.moves.length) return "";
  const before = a.evals[index - 1];
  const after = a.evals[index];
  if (!before || !after) return "";
  const move = a.moves[index - 1];
  const mover = move.color;
  const b = evalAsCp(before);
  const af = evalAsCp(after);
  const loss = (mover === "w" ? b : -b) - (mover === "w" ? af : -af);
  if (before.bestSan && normalizeSan(move.san) === normalizeSan(before.bestSan)) return "best";
  if (loss >= 300) return "blunder";
  if (loss >= 150) return "mistake";
  if (loss >= 70) return "inaccuracy";
  return "good";
}

function renderAnalysisSummary() {
  const a = state.analysis;
  const root = $("#an-summary");
  if (!a || !root) return;
  let blunders = 0, mistakes = 0, inaccuracies = 0, best = 0;
  for (let i = 1; i <= a.moves.length; i++) {
    const c = classifyAnalysisMove(i);
    if (c === "blunder") blunders++;
    else if (c === "mistake") mistakes++;
    else if (c === "inaccuracy") inaccuracies++;
    else if (c === "best") best++;
  }
  if (!a.evals.length) { root.innerHTML = ""; return; }
  root.innerHTML = `
    <span class="tag red"><b>${blunders}</b> blunders</span>
    <span class="tag" style="color:#e8a06a"><b>${mistakes}</b> errores</span>
    <span class="tag" style="color:var(--amber)"><b>${inaccuracies}</b> imprecisiones</span>
    <span class="tag green"><b>${best}</b> mejores</span>`;
}

function setAnalysisIndex(index) {
  const a = state.analysis;
  if (!a) return;
  a.index = clamp(index, 0, a.moves.length);
  a.currentBest = null;
  renderAnalysis();
  if (state.view === "analysis") analyzeCurrent();
}

async function analyzeCurrent() {
  const a = state.analysis;
  if (!a || !engine?.ready) return;
  const token = ++a.token;
  const fen = buildAnalysisChess(a.index).fen();
  try {
    const res = await engine.analyze(fen, { depth: 14, movetime: 900, multipv: 1 });
    if (!res || state.analysis !== a || token !== a.token) return;
    const before = buildAnalysisChess(a.index);
    const bestSan = res.pv?.length ? pvToSan(before, res.pv, 1) : "";
    const entry = { cp: res.cp, mate: res.mate, bestMove: res.bestMove, bestSan, pv: res.pv };
    a.evals[a.index] = entry;
    a.currentEval = entry;
    a.currentBest = entry;
    setEvalUI(res.cp, res.mate, "#an-eval-white", "#an-eval-score");
    $("#an-engine-line").textContent = pvToSan(before, res.pv, 8) || res.bestMove;
    if (res.pv?.length) boards.analysis.setArrows([{ from: res.pv[0].slice(0, 2), to: res.pv[0].slice(2, 4), color: "#7fa650" }]);
    renderAnalysisMovesOnly();
  } catch (e) { /* ocupado */ }
}

async function analyzeAll() {
  const a = state.analysis;
  if (!a) { toast("Carga un PGN primero", "info"); return; }
  if (!engine?.ready) { toast("Stockfish aún no está listo", "bad"); return; }
  if (a.running) return;
  a.running = true;
  a.evals = [];
  const btn = $("#btn-analyze-all");
  btn.disabled = true;
  btn.textContent = "Analizando…";
  engine.stop();
  const token = ++a.token;
  try {
    for (let i = 0; i <= a.moves.length; i++) {
      if (state.analysis !== a) break;
      const c = buildAnalysisChess(i);
      const fen = c.fen();
      const res = await engine.analyze(fen, { depth: 10, movetime: 0, multipv: 1 });
      const bestSan = res.pv?.length ? pvToSan(c, res.pv, 1) : "";
      a.evals[i] = { cp: res.cp, mate: res.mate, bestMove: res.bestMove, bestSan, pv: res.pv };
      $("#analysis-depth").textContent = `Analizando ${i}/${a.moves.length}`;
      renderAnalysisSummary();
      if (state.analysis !== a || token !== a.token) break;
    }
  } catch (e) {
    console.warn(e);
    toast("El análisis se interrumpió", "bad");
  } finally {
    a.running = false;
    btn.disabled = false;
    btn.textContent = "Analizar todo";
    renderAnalysis();
    if (state.analysis === a) toast("Análisis completo: blunders, errores e imprecisiones listos", "info");
  }
}

function showAnalysisHint() {
  const a = state.analysis;
  if (!a) { toast("Carga un PGN", "info"); return; }
  const c = buildAnalysisChess(a.index);
  engine.analyze(c.fen(), { depth: 15, movetime: 1000 }).then((res) => {
    if (!res) return;
    const san = pvToSan(c, res.pv, 5) || res.bestMove;
    boards.analysis.setArrows(res.pv?.length ? [{ from: res.pv[0].slice(0, 2), to: res.pv[0].slice(2, 4), color: "#5fcfc0" }] : []);
    $("#an-engine-line").textContent = san;
    toast("Mejor jugada: " + san, "info");
  }).catch(() => toast("El motor está ocupado", "bad"));
}

function findHangingPieces(chess) {
  const out = [];
  const fen = chess.fen();
  const parts = fen.split(" ");
  const turn = parts[1];
  const oppTurn = turn === "w" ? "b" : "w";
  parts[1] = oppTurn;
  let opp;
  try { opp = new Chess(parts.join(" ")); } catch { return out; }
  const captures = opp.moves({ verbose: true }).filter((m) => m.captured);
  const seen = new Set();
  for (const cap of captures) {
    const target = cap.to;
    if (seen.has(target)) continue;
    const piece = chess.get(target);
    if (!piece || piece.type === "k") continue;
    let clone;
    try {
      clone = new Chess(fen);
      const mv = clone.move({ from: cap.from, to: cap.to, promotion: cap.promotion || "q" });
      if (!mv) continue;
    } catch { continue; }
    const recaptures = clone.moves({ verbose: true }).filter((m) => m.to === target && m.captured);
    if (!recaptures.length) {
      seen.add(target);
      out.push({ square: target, piece: piece.type, attacker: cap.piece });
    }
  }
  return out;
}

function renderHanging() {
  const a = state.analysis;
  const root = $("#hanging-list");
  if (!a || !root) return;
  const c = buildAnalysisChess(a.index);
  const hanging = findHangingPieces(c);
  if (!hanging.length) { root.textContent = "Sin piezas colgadas evidentes."; return; }
  root.innerHTML = hanging.map((h) => `<span class="hanging-pill">${PIECE_NAME[h.piece] || h.piece} en ${h.square} (atacada por ${PIECE_NAME[h.attacker] || h.attacker})</span>`).join("");
}

/* ------------------------------------------------------------
   Amigos / ranking
   ------------------------------------------------------------ */
function renderFriends() {
  const root = $("#friend-list");
  if (root) {
    if (!state.friends.length) root.innerHTML = `<div class="empty-note">Aún no tienes amigos. Comparte tu código o agrega el suyo.</div>`;
    else root.innerHTML = state.friends.map((f) => `
      <div class="friend-row">
        <span class="avatar sm">${initials(f.name)}</span>
        <div class="meta"><b>${escapeHtml(f.name)}</b><small>${escapeHtml(f.code || "")} · ${f.elo || 1200} Elo</small></div>
        <div class="actions">
          <button class="btn btn-primary xs" data-friend-action="challenge" data-id="${f.id}">Desafiar</button>
          <button class="btn btn-ghost xs" data-friend-action="remove" data-id="${f.id}">×</button>
        </div>
      </div>`).join("");
  }
  renderOnlineFriends();
  renderRanking();
}

async function addFriend() {
  const input = $("#friend-code-input");
  const code = input.value.trim().toUpperCase();
  if (code.length !== 6) { toast("El código debe tener 6 caracteres", "bad"); return; }
  if (code === state.profile.code) { toast("Ese es tu propio código", "bad"); return; }
  if (Cloud.ready && Cloud.user) {
    try {
      const f = await Cloud.addFriend(code);
      toast(`Amigo agregado: ${f.name || code}`, "info");
      input.value = "";
      renderFriends();
      return;
    } catch (e) { toast(e.message || "No se pudo agregar", "bad"); return; }
  }
  if (state.friends.some((f) => f.code === code)) { toast("Ese amigo ya está en la lista", "info"); return; }
  state.friends.push({ id: "local-" + code, name: "Amigo " + code, code, elo: 1200, local: true });
  LS.set("chesstramp.friends", state.friends);
  input.value = "";
  renderFriends();
  toast("Amigo local agregado. Conecta Firebase para salas reales.", "info");
}

function removeFriend(f) {
  state.friends = state.friends.filter((x) => x.id !== f.id);
  LS.set("chesstramp.friends", state.friends);
  if (Cloud.ready && Cloud.user && !f.local) {
    Cloud.api.updateDoc(Cloud.api.doc(Cloud.db, "users", Cloud.user.uid), { friends: Cloud.api.arrayRemove(f.id) }).catch(() => {});
  }
  renderFriends();
  toast("Amigo eliminado", "info");
}

/* ------------------------------------------------------------
   Cambiador de tema (🌙 Torneo por defecto / ☀️ Editorial)
   ======================================================== */
function initThemeToggle() {
  const btn = $("#btn-theme");
  const body = document.body;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode) {
    const isEditorial = mode === "editorial";
    body.classList.toggle("light-mode", isEditorial);
    body.classList.toggle("tournament-mode", !isEditorial);
    if (themeMeta) {
      themeMeta.setAttribute("content", isEditorial ? "#FAF9F6" : "#0A0D0B");
    }
    if (btn) {
      btn.textContent = isEditorial ? "☀️ Editorial" : "🌙 Torneo";
      btn.setAttribute("title", isEditorial ? "Cambiar a modo Torneo (oscuro)" : "Cambiar a modo Editorial (claro)");
      btn.setAttribute("aria-pressed", String(!isEditorial));
    }
  }

  // Por defecto: 🌙 Torneo (Negro Obsidiana + Verde Esmeralda)
  const saved = LS.get("chesstramp.theme", "tournament");
  let currentMode = saved === "editorial" ? "editorial" : "tournament";
  applyTheme(currentMode);

  if (btn) {
    btn.addEventListener("click", () => {
      currentMode = currentMode === "tournament" ? "editorial" : "tournament";
      applyTheme(currentMode);
      LS.set("chesstramp.theme", currentMode);
    });
  }
}

/* ------------------------------------------------------------
   Arranque
   ------------------------------------------------------------ */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}



