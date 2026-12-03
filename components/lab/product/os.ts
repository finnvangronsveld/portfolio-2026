/**
 * The operating system on the laptop's screen. It is a small window manager drawn on a 2D canvas:
 * desktop icons, windows you can drag, stack and close, a start menu, a file explorer with folders,
 * settings (wallpaper, accent colour, hidden files), a photo viewer, a text viewer and four games
 * (Snake, Minesweeper, Solitaire, Memory). A few things are hidden on purpose and documented nowhere
 * on the screen itself.
 *
 * It only draws and reacts to pointer and key input given in the screen's own units; the 3D scene decides
 * where those come from.
 */

type Ctx = CanvasRenderingContext2D;
type AppId = "files" | "photos" | "notes" | "settings" | "snake" | "mines" | "solitaire" | "memory";
type Win = { app: AppId; x: number; y: number; w: number; h: number; title: string };
type Hit = { x: number; y: number; w: number; h: number; win: Win | null; drag?: boolean; keep?: boolean; act: (right: boolean) => void };
type Rect = { x: number; y: number; w: number; h: number };

const INK = "#f3ece0";
const DIM = "rgba(243,236,224,0.55)";
const SERIF = "Georgia, serif";
const TASKBAR = 64;
const BAR = 40;
const ACCENTS = ["#6a89a7", "#70ae6e", "#e9654a", "#b79cff"];

const APPS: { id: AppId; label: string; w: number; h: number; desktop: boolean }[] = [
  { id: "files", label: "Files", w: 760, h: 520, desktop: true },
  { id: "photos", label: "Photos", w: 820, h: 600, desktop: true },
  { id: "settings", label: "Settings", w: 640, h: 560, desktop: true },
  { id: "snake", label: "Snake", w: 770, h: 540, desktop: true },
  { id: "mines", label: "Mines", w: 720, h: 520, desktop: true },
  { id: "solitaire", label: "Solitaire", w: 640, h: 640, desktop: true },
  { id: "memory", label: "Memory", w: 480, h: 560, desktop: true },
  { id: "notes", label: "Notes", w: 580, h: 440, desktop: false },
];
const appOf = (id: AppId) => APPS.find((a) => a.id === id)!;

type Entry =
  | { kind: "dir"; name: string; hidden?: boolean; items: Entry[] }
  | { kind: "text"; name: string; lines: string[] }
  | { kind: "photo"; name: string; index: number }
  | { kind: "link"; name: string; url: string }
  | { kind: "app"; name: string; app: AppId };

const fillRound = (x: Ctx, px: number, py: number, w: number, h: number, r: number) => {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
  x.fill();
};

/** An icon in a 68-unit box, scaled to `size`. `id` is an app, or a file kind. */
function drawIcon(x: Ctx, id: string, ix: number, iy: number, size: number) {
  const k = size / 68;
  x.save();
  x.translate(ix, iy);
  x.scale(k, k);
  x.beginPath();
  x.roundRect(0, 0, 68, 68, 16);
  x.clip();
  if (id === "photos" || id === "photo") {
    const sky = x.createLinearGradient(0, 0, 0, 68);
    sky.addColorStop(0, "#f0b77c");
    sky.addColorStop(1, "#6a89a7");
    x.fillStyle = sky;
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "#fbf1dc";
    x.beginPath();
    x.arc(48, 22, 8, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#202855";
    x.beginPath();
    x.moveTo(-4, 68);
    x.lineTo(24, 32);
    x.lineTo(42, 52);
    x.lineTo(54, 40);
    x.lineTo(74, 68);
    x.fill();
  } else if (id === "snake") {
    x.fillStyle = "#1f3a2a";
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "#70ae6e";
    for (const [cx, cy] of [[14, 40], [26, 40], [26, 28], [38, 28], [38, 40], [50, 40]]) fillRound(x, cx - 5, cy - 5, 11, 11, 3);
    x.fillStyle = "#e9654a";
    fillRound(x, 45, 15, 10, 10, 5);
  } else if (id === "mines") {
    x.fillStyle = "#2b3550";
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "rgba(255,255,255,0.16)";
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if ((r + c) % 2 === 0) fillRound(x, 10 + c * 17, 10 + r * 17, 14, 14, 3);
    x.fillStyle = "#e9654a";
    x.beginPath();
    x.moveTo(30, 22);
    x.lineTo(44, 28);
    x.lineTo(30, 34);
    x.fill();
    x.fillStyle = INK;
    x.fillRect(28, 22, 2.5, 26);
  } else if (id === "files" || id === "dir") {
    x.fillStyle = "#3a3324";
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "#d9a441";
    fillRound(x, 12, 18, 22, 12, 4);
    x.fillStyle = "#f0c05a";
    fillRound(x, 12, 24, 44, 28, 5);
  } else if (id === "settings") {
    x.fillStyle = "#2c3038";
    x.fillRect(0, 0, 68, 68);
    x.strokeStyle = INK;
    x.lineWidth = 5;
    x.setLineDash([6.2, 5.2]);
    x.beginPath();
    x.arc(34, 34, 17, 0, Math.PI * 2);
    x.stroke();
    x.setLineDash([]);
    x.lineWidth = 4;
    x.beginPath();
    x.arc(34, 34, 11, 0, Math.PI * 2);
    x.stroke();
  } else if (id === "solitaire" || id === "memory") {
    x.fillStyle = id === "solitaire" ? "#1f4a3a" : "#3a2f52";
    x.fillRect(0, 0, 68, 68);
    x.save();
    x.translate(34, 34);
    for (const turn of id === "solitaire" ? [-0.22, 0.16] : [-0.3, 0.3]) {
      x.save();
      x.rotate(turn);
      x.fillStyle = turn < 0 && id === "memory" ? "#b79cff" : "#f6efe2";
      fillRound(x, -13 + turn * 26, -18, 26, 36, 4);
      x.restore();
    }
    x.fillStyle = id === "solitaire" ? "#15171d" : "#3a2f52";
    x.font = `700 20px ${SERIF}`;
    x.textAlign = "center";
    x.fillText(id === "solitaire" ? "♠" : "?", 5, 8);
    x.restore();
  } else if (id === "link") {
    x.fillStyle = "#22324a";
    x.fillRect(0, 0, 68, 68);
    x.strokeStyle = INK;
    x.lineWidth = 3;
    x.beginPath();
    x.arc(34, 34, 17, 0, Math.PI * 2);
    x.moveTo(17, 34);
    x.lineTo(51, 34);
    x.ellipse(34, 34, 8, 17, 0, 0, Math.PI * 2);
    x.stroke();
  } else {
    x.fillStyle = "#ece4d2";
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "rgba(32,40,85,0.55)";
    for (let i = 0; i < 5; i++) x.fillRect(14, 16 + i * 9, i === 4 ? 22 : 40, 3);
  }
  x.restore();
}

const S_COLS = 20;
const S_ROWS = 16;
const M_COLS = 12;
const M_ROWS = 10;
const M_MINES = 18;
type Cell = { mine: boolean; open: boolean; flag: boolean; n: number };
type Card = { r: number; s: number; up: boolean };
const SUITS = ["♠", "♥", "♣", "♦"];
const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const red = (c: Card) => c.s % 2 === 1;
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export function createOS(opts: { photos: string[]; projects: { name: string; url: string }[]; onChange: () => void }) {
  const wins: Win[] = [];
  let menu = false;
  let off = 0;
  let dirty = false;
  let drag: { win: Win; dx: number; dy: number; under?: HTMLCanvasElement; sprite?: HTMLCanvasElement } | null = null;
  let toast: { text: string; until: number } | null = null;
  let party = 0;
  let typed = "";
  let keys: string[] = [];
  let pokes = 0;
  let zaps = 0;
  const settings = { wallpaper: -1, accent: 0, hidden: false };
  const hits: Hit[] = [];
  let cur: Win | null = null;
  const hit = (x: number, y: number, w: number, h: number, act: (right: boolean) => void, dragBar = false) => hits.push({ x, y, w, h, win: cur, drag: dragBar, act });
  const say = (text: string) => {
    toast = { text, until: performance.now() + 3200 };
  };
  const accent = () => ACCENTS[settings.accent];

  // ---- pictures -------------------------------------------------------------------------------------
  const images: (HTMLImageElement | undefined)[] = [];
  const imageAt = (i: number) => {
    if (!images[i]) {
      const img = new Image();
      img.onload = () => opts.onChange();
      img.src = `/lab/product/photos/${opts.photos[i]}.jpg`;
      images[i] = img;
    }
    return images[i]!.complete && images[i]!.naturalWidth ? images[i]! : null;
  };
  const cover = (x: Ctx, img: HTMLImageElement, r: Rect) => {
    const k = Math.max(r.w / img.width, r.h / img.height);
    x.save();
    x.beginPath();
    x.rect(r.x, r.y, r.w, r.h);
    x.clip();
    x.drawImage(img, r.x + (r.w - img.width * k) / 2, r.y + (r.h - img.height * k) / 2, img.width * k, img.height * k);
    x.restore();
  };
  /** Which photos can be picked as wallpaper in Settings. */
  const WALLS = [0, 1, 2, 3, 4].filter((i) => i < opts.photos.length);
  let photo = 0;

  // ---- files ----------------------------------------------------------------------------------------
  const root: Entry = {
    kind: "dir",
    name: "This laptop",
    items: [
      { kind: "dir", name: "Photos", items: opts.photos.map((name, index) => ({ kind: "photo" as const, name: `${name}.jpg`, index })) },
      { kind: "dir", name: "Projects", items: opts.projects.map((p) => ({ kind: "link" as const, name: `${p.name}.url`, url: p.url })) },
      {
        kind: "dir",
        name: "Documents",
        items: [
          { kind: "text", name: "readme.txt", lines: ["Welcome.", "", "Drag windows by their title bar.", "Double-check the start menu before you click anything rash.", "Games live in the Games folder and on the desktop."] },
          { kind: "text", name: "cv.txt", lines: ["The real one is on its way.", "", "Until then: scroll back up, it is all there."] },
        ],
      },
      { kind: "dir", name: "Games", items: (["snake", "mines", "solitaire", "memory"] as AppId[]).map((app) => ({ kind: "app" as const, name: `${appOf(app).label}.exe`, app })) },
      { kind: "dir", name: "Trash", items: [{ kind: "text", name: "definitely_not_important.txt", lines: ["You went through the trash.", "", "Respect."] }] },
      { kind: "dir", name: ".secrets", hidden: true, items: [{ kind: "text", name: "note_to_self.txt", lines: ["up up down down", "left right left right", "b a", "", "(with the laptop open, on the last page)"] }] },
    ],
  };
  let path: string[] = [];
  let page = 0;
  const folder = () => path.reduce<Entry>((dir, name) => (dir.kind === "dir" ? dir.items.find((e) => e.name === name) ?? dir : dir), root);
  let note: { title: string; lines: string[] } = { title: "", lines: [] };

  // ---- snake ----------------------------------------------------------------------------------------
  const snake = { body: [] as { x: number; y: number }[], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 0, y: 0 }, alive: true, run: false, score: 0, best: 0, last: 0 };
  const feed = () => {
    do snake.food = { x: Math.floor(Math.random() * S_COLS), y: Math.floor(Math.random() * S_ROWS) };
    while (snake.body.some((b) => b.x === snake.food.x && b.y === snake.food.y));
  };
  const resetSnake = () => {
    snake.body = [{ x: 7, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 8 }];
    snake.dir = { x: 1, y: 0 };
    snake.next = { x: 1, y: 0 };
    snake.alive = true;
    snake.run = false;
    snake.score = 0;
    feed();
  };
  resetSnake();
  const steer = (dx: number, dy: number) => {
    if (!snake.alive) resetSnake();
    if (dx !== -snake.dir.x || dy !== -snake.dir.y) snake.next = { x: dx, y: dy };
    snake.run = true;
  };

  // ---- minesweeper ----------------------------------------------------------------------------------
  const mines = { cells: [] as Cell[], placed: false, state: "play" as "play" | "won" | "lost", flagging: false };
  const resetMines = () => {
    mines.cells = Array.from({ length: M_COLS * M_ROWS }, () => ({ mine: false, open: false, flag: false, n: 0 }));
    mines.placed = false;
    mines.state = "play";
  };
  resetMines();
  const around = (i: number) => {
    const cx = i % M_COLS;
    const cy = Math.floor(i / M_COLS);
    const out: number[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < M_COLS && ny < M_ROWS) out.push(ny * M_COLS + nx);
      }
    return out;
  };
  const reveal = (i: number) => {
    const cell = mines.cells[i];
    if (mines.state !== "play" || cell.open || cell.flag) return;
    if (!mines.placed) {
      // the first click is always safe, and so is everything around it
      const safe = new Set([i, ...around(i)]);
      let left = M_MINES;
      while (left > 0) {
        const at = Math.floor(Math.random() * mines.cells.length);
        if (safe.has(at) || mines.cells[at].mine) continue;
        mines.cells[at].mine = true;
        left--;
      }
      mines.cells.forEach((c, n) => (c.n = around(n).filter((a) => mines.cells[a].mine).length));
      mines.placed = true;
    }
    if (cell.mine) {
      mines.state = "lost";
      mines.cells.forEach((c) => c.mine && (c.open = true));
      return;
    }
    const queue = [i];
    while (queue.length) {
      const at = queue.pop()!;
      const c = mines.cells[at];
      if (c.open || c.flag) continue;
      c.open = true;
      if (c.n === 0) queue.push(...around(at));
    }
    if (mines.cells.every((c) => c.open || c.mine)) {
      mines.state = "won";
      say("Minefield cleared.");
    }
  };

  // ---- solitaire (Klondike, one card at a time; a click sends a card to the best place it may go) ----
  const sol = { stock: [] as Card[], waste: [] as Card[], found: [[], [], [], []] as Card[][], cols: [] as Card[][], moves: 0, won: false };
  const deal = () => {
    const deck: Card[] = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ r, s, up: false });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    sol.cols = Array.from({ length: 7 }, (_, c) => {
      const col = deck.splice(0, c + 1);
      col[col.length - 1].up = true;
      return col;
    });
    sol.stock = deck;
    sol.waste = [];
    sol.found = [[], [], [], []];
    sol.moves = 0;
    sol.won = false;
  };
  deal();
  const toFound = (c: Card) => {
    const pile = sol.found[c.s];
    if ((pile.length ? pile[pile.length - 1].r : 0) !== c.r - 1) return false;
    pile.push(c);
    return true;
  };
  const fits = (c: Card, col: Card[]) => (col.length ? col[col.length - 1].up && red(col[col.length - 1]) !== red(c) && col[col.length - 1].r === c.r + 1 : c.r === 13);
  const settle = () => {
    sol.cols.forEach((col) => col.length && (col[col.length - 1].up = true));
    sol.moves++;
    if (sol.found.every((p) => p.length === 13) && !sol.won) {
      sol.won = true;
      say("Solved. Well played.");
    }
  };
  const playWaste = () => {
    const c = sol.waste[sol.waste.length - 1];
    if (!c) return;
    const col = toFound(c) ? null : sol.cols.find((to) => fits(c, to) && to.length) ?? sol.cols.find((to) => fits(c, to));
    if (col === undefined) return;
    sol.waste.pop();
    col?.push(c);
    settle();
  };
  const playColumn = (ci: number, k: number) => {
    const from = sol.cols[ci];
    const c = from[k];
    if (!c?.up) return;
    if (k === from.length - 1 && toFound(c)) {
      from.pop();
      return settle();
    }
    const to = sol.cols.find((col, i) => i !== ci && col.length && fits(c, col)) ?? sol.cols.find((col, i) => i !== ci && !col.length && c.r === 13 && k > 0);
    if (!to) return;
    to.push(...from.splice(k));
    settle();
  };

  // ---- memory ---------------------------------------------------------------------------------------
  const mem = { cards: [] as { v: number; up: boolean; done: boolean }[], open: [] as number[], back: 0, moves: 0 };
  const resetMemory = () => {
    const values = [...Array(8).keys(), ...Array(8).keys()];
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    mem.cards = values.map((v) => ({ v, up: false, done: false }));
    mem.open = [];
    mem.back = 0;
    mem.moves = 0;
  };
  resetMemory();
  const flip = (i: number) => {
    const c = mem.cards[i];
    if (c.up || c.done || mem.back) return;
    c.up = true;
    mem.open.push(i);
    if (mem.open.length < 2) return;
    mem.moves++;
    const [a, b] = mem.open.map((n) => mem.cards[n]);
    if (a.v === b.v) {
      a.done = b.done = true;
      mem.open = [];
      if (mem.cards.every((card) => card.done)) say(`All pairs in ${mem.moves} turns.`);
    } else mem.back = performance.now() + 750;
  };

  // ---- windows --------------------------------------------------------------------------------------
  const launch = (id: AppId, W = 1280, H = 843) => {
    menu = false;
    const open = wins.find((w) => w.app === id);
    if (open) {
      wins.splice(wins.indexOf(open), 1);
      wins.push(open);
      return open;
    }
    const a = appOf(id);
    const n = wins.length;
    const win: Win = { app: id, w: a.w, h: Math.min(a.h, H - TASKBAR - 24), x: Math.max(130, (W - a.w) / 2 + 30) + (n % 4) * 26 - 40, y: 14 + (n % 4) * 22, title: a.label };
    win.x = Math.min(win.x, W - win.w - 8);
    wins.push(win);
    if (id === "snake") resetSnake();
    return win;
  };
  const close = (win: Win) => wins.splice(wins.indexOf(win), 1);
  const openEntry = (e: Entry) => {
    if (e.kind === "dir") {
      path = [...path, e.name];
      page = 0;
    } else if (e.kind === "photo") {
      photo = e.index;
      launch("photos");
    } else if (e.kind === "text") {
      note = { title: e.name, lines: e.lines };
      launch("notes").title = e.name;
    } else if (e.kind === "app") launch(e.app);
    else window.open(e.url, "_blank", "noopener,noreferrer");
  };

  function button(x: Ctx, px: number, py: number, w: number, h: number, label: string, on: boolean, act: () => void) {
    x.fillStyle = on ? accent() : "rgba(255,255,255,0.1)";
    fillRound(x, px, py, w, h, 9);
    x.fillStyle = on ? "#15171d" : INK;
    x.textAlign = "center";
    x.font = `400 14px ${SERIF}`;
    x.fillText(label, px + w / 2, py + h / 2 + 5);
    hit(px, py, w, h, act);
  }

  function drawCard(x: Ctx, px: number, py: number, w: number, h: number, c: Card | null, faceUp: boolean) {
    x.fillStyle = faceUp ? "#f6efe2" : "#2b4a6a";
    fillRound(x, px, py, w, h, 6);
    x.strokeStyle = "rgba(0,0,0,0.35)";
    x.lineWidth = 1;
    x.beginPath();
    x.roundRect(px + 0.5, py + 0.5, w - 1, h - 1, 6);
    x.stroke();
    if (!faceUp) {
      x.strokeStyle = "rgba(255,255,255,0.22)";
      x.beginPath();
      x.roundRect(px + 5, py + 5, w - 10, h - 10, 4);
      x.stroke();
      return;
    }
    if (!c) return;
    x.fillStyle = red(c) ? "#c8402f" : "#15171d";
    x.textAlign = "left";
    x.font = `700 15px ${SERIF}`;
    x.fillText(RANKS[c.r], px + 5, py + 17);
    x.font = `400 14px ${SERIF}`;
    x.fillText(SUITS[c.s], px + 5 + x.measureText(RANKS[c.r]).width * 1.15, py + 17);
    x.textAlign = "center";
    x.font = `400 ${Math.round(h * 0.36)}px ${SERIF}`;
    x.fillText(SUITS[c.s], px + w / 2, py + h * 0.72);
  }

  function content(x: Ctx, win: Win, r: Rect) {
    const app = win.app;
    if (app === "photos") {
      const img = imageAt(photo);
      x.fillStyle = "#101216";
      x.fillRect(r.x, r.y, r.w, r.h);
      if (img) cover(x, img, r);
      imageAt((photo + 1) % opts.photos.length);
      x.strokeStyle = INK;
      x.lineWidth = 2;
      x.lineCap = "round";
      for (const dir of [-1, 1]) {
        const ax = dir < 0 ? r.x + 32 : r.x + r.w - 32;
        const ay = r.y + r.h / 2;
        x.fillStyle = "rgba(15,17,22,0.6)";
        x.beginPath();
        x.arc(ax, ay, 21, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.moveTo(ax - dir * 4, ay - 8);
        x.lineTo(ax + dir * 4, ay);
        x.lineTo(ax - dir * 4, ay + 8);
        x.stroke();
        hit(ax - 27, ay - 27, 54, 54, () => (photo = (photo + dir + opts.photos.length) % opts.photos.length));
      }
      button(x, r.x + r.w - 190, r.y + r.h - 44, 174, 32, "Set as wallpaper", false, () => {
        if (!WALLS.includes(photo)) WALLS.push(photo);
        settings.wallpaper = photo;
      });
      win.title = `Photos · ${photo + 1} / ${opts.photos.length}`;
    } else if (app === "notes") {
      x.fillStyle = "#ece4d2";
      x.fillRect(r.x, r.y, r.w, r.h);
      x.fillStyle = "#202855";
      x.textAlign = "left";
      x.font = `400 19px ${SERIF}`;
      note.lines.forEach((line, i) => x.fillText(line, r.x + 34, r.y + 52 + i * 32));
    } else if (app === "files") {
      const side = 178;
      x.fillStyle = "#1a1c23";
      x.fillRect(r.x, r.y, side, r.h);
      const tops = (root as Extract<Entry, { kind: "dir" }>).items.filter((e) => !("hidden" in e && e.hidden) || settings.hidden);
      tops.forEach((e, i) => {
        const on = path[0] === e.name;
        if (on) {
          x.fillStyle = "rgba(255,255,255,0.08)";
          fillRound(x, r.x + 8, r.y + 10 + i * 40, side - 16, 36, 8);
        }
        drawIcon(x, "dir", r.x + 18, r.y + 17 + i * 40, 22);
        x.fillStyle = on ? INK : DIM;
        x.textAlign = "left";
        x.font = `400 15px ${SERIF}`;
        x.fillText(e.name, r.x + 50, r.y + 34 + i * 40);
        hit(r.x + 8, r.y + 10 + i * 40, side - 16, 36, () => {
          path = [e.name];
          page = 0;
        });
      });
      const here = folder();
      const items = here.kind === "dir" ? here.items.filter((e) => !("hidden" in e && e.hidden) || settings.hidden) : [];
      // breadcrumb with a way back
      x.fillStyle = DIM;
      x.textAlign = "left";
      x.font = `400 14px ${SERIF}`;
      x.fillText(["This laptop", ...path].join("  ›  "), r.x + side + 60, r.y + 31);
      if (path.length) {
        x.strokeStyle = INK;
        x.lineWidth = 2;
        x.lineCap = "round";
        x.beginPath();
        x.moveTo(r.x + side + 34, r.y + 19);
        x.lineTo(r.x + side + 26, r.y + 26);
        x.lineTo(r.x + side + 34, r.y + 33);
        x.stroke();
        hit(r.x + side + 14, r.y + 10, 34, 32, () => {
          path = path.slice(0, -1);
          page = 0;
        });
      }
      const cols = 5;
      const per = cols * 3;
      const cw = (r.w - side - 32) / cols;
      items.slice(page * per, page * per + per).forEach((e, i) => {
        const px = r.x + side + 16 + (i % cols) * cw;
        const py = r.y + 58 + Math.floor(i / cols) * 126;
        drawIcon(x, e.kind === "app" ? e.app : e.kind, px + (cw - 56) / 2, py + 6, 56);
        x.fillStyle = INK;
        x.textAlign = "center";
        x.font = `400 13px ${SERIF}`;
        const label = e.name.length > 15 ? `${e.name.slice(0, 13)}…` : e.name;
        x.fillText(label, px + cw / 2, py + 84);
        hit(px, py, cw, 100, () => openEntry(e));
      });
      if (!items.length) {
        x.fillStyle = DIM;
        x.textAlign = "center";
        x.font = `italic 400 17px ${SERIF}`;
        x.fillText("Nothing here.", r.x + side + (r.w - side) / 2, r.y + r.h / 2);
      }
      const pages = Math.ceil(items.length / per);
      if (pages > 1) {
        x.fillStyle = DIM;
        x.textAlign = "center";
        x.font = `400 13px ${SERIF}`;
        x.fillText(`${page + 1} / ${pages}`, r.x + side + (r.w - side) / 2, r.y + r.h - 20);
        button(x, r.x + side + 16, r.y + r.h - 40, 70, 28, "Back", false, () => (page = (page + pages - 1) % pages));
        button(x, r.x + r.w - 86, r.y + r.h - 40, 70, 28, "Next", false, () => (page = (page + 1) % pages));
      }
    } else if (app === "settings") {
      x.textAlign = "left";
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("WALLPAPER", r.x + 30, r.y + 38);
      const tw = 104;
      const th = 68;
      [-1, ...WALLS].forEach((w, i) => {
        const px = r.x + 30 + (i % 5) * (tw + 12);
        const py = r.y + 52 + Math.floor(i / 5) * (th + 12);
        if (w < 0) {
          const g = x.createLinearGradient(px, py, px + tw, py + th);
          g.addColorStop(0, "#2e3a55");
          g.addColorStop(1, "#0b0c12");
          x.fillStyle = g;
          x.fillRect(px, py, tw, th);
        } else {
          const img = imageAt(w);
          x.fillStyle = "#23262e";
          x.fillRect(px, py, tw, th);
          if (img) cover(x, img, { x: px, y: py, w: tw, h: th });
        }
        if (settings.wallpaper === w) {
          x.strokeStyle = accent();
          x.lineWidth = 3;
          x.strokeRect(px - 3, py - 3, tw + 6, th + 6);
        }
        hit(px, py, tw, th, () => (settings.wallpaper = w));
      });
      const y2 = r.y + 52 + Math.ceil((WALLS.length + 1) / 5) * (th + 12) + 26;
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("ACCENT", r.x + 30, y2);
      ACCENTS.forEach((colour, i) => {
        x.fillStyle = colour;
        x.beginPath();
        x.arc(r.x + 46 + i * 46, y2 + 30, 15, 0, Math.PI * 2);
        x.fill();
        if (settings.accent === i) {
          x.strokeStyle = INK;
          x.lineWidth = 2;
          x.beginPath();
          x.arc(r.x + 46 + i * 46, y2 + 30, 20, 0, Math.PI * 2);
          x.stroke();
        }
        hit(r.x + 26 + i * 46, y2 + 10, 40, 40, () => (settings.accent = i));
      });
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("FILES", r.x + 30, y2 + 88);
      x.fillStyle = INK;
      x.font = `400 16px ${SERIF}`;
      x.fillText("Show hidden files", r.x + 30, y2 + 118);
      x.fillStyle = settings.hidden ? accent() : "rgba(255,255,255,0.16)";
      fillRound(x, r.x + r.w - 86, y2 + 100, 52, 28, 14);
      x.fillStyle = "#f6efe2";
      x.beginPath();
      x.arc(r.x + r.w - 86 + (settings.hidden ? 38 : 14), y2 + 114, 10, 0, Math.PI * 2);
      x.fill();
      hit(r.x + r.w - 96, y2 + 94, 72, 40, () => (settings.hidden = !settings.hidden));
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("ABOUT", r.x + 30, y2 + 172);
      x.fillStyle = INK;
      x.font = `400 16px ${SERIF}`;
      x.fillText("FinnOS. Runs on a 3D laptop, in your browser.", r.x + 30, y2 + 200);
    } else if (app === "snake") {
      const cell = 28;
      const bx = r.x + 20;
      const by = r.y + (r.h - S_ROWS * cell) / 2;
      x.fillStyle = "#101a14";
      fillRound(x, bx, by, S_COLS * cell, S_ROWS * cell, 8);
      x.fillStyle = "#e9654a";
      fillRound(x, bx + snake.food.x * cell + 6, by + snake.food.y * cell + 6, cell - 12, cell - 12, 8);
      snake.body.forEach((b, i) => {
        // ten or more and the snake starts showing off
        x.fillStyle = snake.score >= 10 ? `hsl(${(i * 28 + performance.now() / 12) % 360} 70% 62%)` : i === 0 ? "#a5d9a2" : "#70ae6e";
        fillRound(x, bx + b.x * cell + 2, by + b.y * cell + 2, cell - 4, cell - 4, 7);
      });
      x.textAlign = "center";
      if (!snake.alive || !snake.run) {
        x.fillStyle = "rgba(10,14,12,0.6)";
        fillRound(x, bx, by, S_COLS * cell, S_ROWS * cell, 8);
        x.fillStyle = INK;
        x.font = `italic 400 36px ${SERIF}`;
        x.fillText(snake.alive ? "Ready?" : "Game over", bx + (S_COLS * cell) / 2, by + (S_ROWS * cell) / 2 - 6);
        x.font = `400 15px ${SERIF}`;
        x.fillStyle = DIM;
        x.fillText(snake.alive ? "Press an arrow to start" : "Press an arrow to try again", bx + (S_COLS * cell) / 2, by + (S_ROWS * cell) / 2 + 24);
      }
      const sx = bx + S_COLS * cell + 20;
      const sw = r.x + r.w - 20 - sx;
      x.textAlign = "left";
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("SCORE", sx, by + 16);
      x.fillText("BEST", sx, by + 86);
      x.fillStyle = INK;
      x.font = `400 34px ${SERIF}`;
      x.fillText(String(snake.score), sx, by + 54);
      x.fillText(String(snake.best), sx, by + 124);
      const pad = Math.min(46, (sw - 8) / 3);
      const px = sx + (sw - pad * 3 - 8) / 2;
      const py = by + S_ROWS * cell - pad * 3 - 8;
      const arrow = (col: number, row: number, dx: number, dy: number) => {
        const ax = px + col * (pad + 4);
        const ay = py + row * (pad + 4);
        x.fillStyle = "rgba(255,255,255,0.1)";
        fillRound(x, ax, ay, pad, pad, 10);
        x.strokeStyle = INK;
        x.lineWidth = 2;
        x.lineCap = "round";
        x.beginPath();
        const mx = ax + pad / 2;
        const my = ay + pad / 2;
        x.moveTo(mx - dy * 7 - dx * 4, my - dx * 7 - dy * 4);
        x.lineTo(mx + dx * 5, my + dy * 5);
        x.lineTo(mx + dy * 7 - dx * 4, my + dx * 7 - dy * 4);
        x.stroke();
        hit(ax, ay, pad, pad, () => steer(dx, dy));
      };
      arrow(1, 0, 0, -1);
      arrow(0, 1, -1, 0);
      arrow(2, 1, 1, 0);
      arrow(1, 2, 0, 1);
    } else if (app === "mines") {
      const cell = 44;
      const bx = r.x + 20;
      const by = r.y + (r.h - M_ROWS * cell) / 2;
      const colours = ["", "#8fb4ff", "#7fd08a", "#ff8f7a", "#c9a2ff", "#ffb35c", "#6fd6d6", "#f3ece0", "#b8b8b8"];
      x.textAlign = "center";
      mines.cells.forEach((c, i) => {
        const px = bx + (i % M_COLS) * cell;
        const py = by + Math.floor(i / M_COLS) * cell;
        x.fillStyle = c.open ? (c.mine ? "#6b2a24" : "#1d2029") : "#39415a";
        fillRound(x, px + 2, py + 2, cell - 4, cell - 4, 6);
        if (c.open && c.mine) {
          x.fillStyle = "#15171d";
          x.beginPath();
          x.arc(px + cell / 2, py + cell / 2, 9, 0, Math.PI * 2);
          x.fill();
        } else if (c.open && c.n) {
          x.fillStyle = colours[c.n];
          x.font = `700 22px ${SERIF}`;
          x.fillText(String(c.n), px + cell / 2, py + cell / 2 + 8);
        } else if (c.flag) {
          x.fillStyle = "#e9654a";
          x.beginPath();
          x.moveTo(px + 19, py + 11);
          x.lineTo(px + 32, py + 17);
          x.lineTo(px + 19, py + 23);
          x.fill();
          x.fillStyle = INK;
          x.fillRect(px + 17, py + 11, 2.5, 22);
        }
        hit(px, py, cell, cell, (right) => {
          if (mines.state !== "play") return;
          if (right || mines.flagging) {
            if (!c.open) c.flag = !c.flag;
          } else reveal(i);
        });
      });
      const sx = bx + M_COLS * cell + 20;
      const sw = r.x + r.w - 20 - sx;
      x.textAlign = "left";
      x.fillStyle = DIM;
      x.font = `400 12px ${SERIF}`;
      x.fillText("MINES LEFT", sx, by + 16);
      x.fillStyle = INK;
      x.font = `400 34px ${SERIF}`;
      x.fillText(String(M_MINES - mines.cells.filter((c) => c.flag).length), sx, by + 54);
      x.font = `italic 400 20px ${SERIF}`;
      if (mines.state !== "play") x.fillText(mines.state === "won" ? "Cleared." : "Boom.", sx, by + 96);
      button(x, sx, by + M_ROWS * cell - 92, sw, 40, mines.flagging ? "Flagging" : "Flag", mines.flagging, () => (mines.flagging = !mines.flagging));
      button(x, sx, by + M_ROWS * cell - 44, sw, 40, "New game", false, resetMines);
    } else if (app === "solitaire") {
      x.fillStyle = "#17382d";
      x.fillRect(r.x, r.y, r.w, r.h);
      const cw = 62;
      const chh = 86;
      const gap = (r.w - 40 - cw * 7) / 6;
      const at = (i: number) => r.x + 20 + i * (cw + gap);
      const top = r.y + 18;
      const slot = (px: number) => {
        x.fillStyle = "rgba(255,255,255,0.07)";
        fillRound(x, px, top, cw, chh, 6);
      };
      slot(at(0));
      if (sol.stock.length) drawCard(x, at(0), top, cw, chh, null, false);
      hit(at(0), top, cw, chh, () => {
        if (sol.stock.length) sol.waste.push({ ...sol.stock.pop()!, up: true });
        else {
          sol.stock = sol.waste.reverse().map((c) => ({ ...c, up: false }));
          sol.waste = [];
        }
      });
      slot(at(1));
      const w = sol.waste[sol.waste.length - 1];
      if (w) drawCard(x, at(1), top, cw, chh, w, true);
      hit(at(1), top, cw, chh, playWaste);
      sol.found.forEach((pile, s) => {
        slot(at(3 + s));
        const c = pile[pile.length - 1];
        if (c) drawCard(x, at(3 + s), top, cw, chh, c, true);
        else {
          x.fillStyle = "rgba(255,255,255,0.2)";
          x.textAlign = "center";
          x.font = `400 30px ${SERIF}`;
          x.fillText(SUITS[s], at(3 + s) + cw / 2, top + chh / 2 + 10);
        }
      });
      const base = top + chh + 20;
      sol.cols.forEach((col, ci) => {
        let y = base;
        if (!col.length) {
          x.fillStyle = "rgba(255,255,255,0.05)";
          fillRound(x, at(ci), base, cw, chh, 6);
        }
        col.forEach((c, k) => {
          drawCard(x, at(ci), y, cw, chh, c, c.up);
          const last = k === col.length - 1;
          const step = c.up ? 24 : 10;
          if (c.up) hit(at(ci), y, cw, last ? chh : step, () => playColumn(ci, k));
          y += step;
        });
      });
      x.fillStyle = DIM;
      x.textAlign = "left";
      x.font = `400 13px ${SERIF}`;
      x.fillText(sol.won ? "Solved." : `Moves: ${sol.moves}`, r.x + 20, r.y + r.h - 16);
      button(x, r.x + r.w - 116, r.y + r.h - 40, 96, 28, "New deal", false, deal);
    } else if (app === "memory") {
      x.fillStyle = "#241d36";
      x.fillRect(r.x, r.y, r.w, r.h);
      const size = (r.w - 40 - 3 * 12) / 4;
      const shapes = ["♠", "♥", "♣", "♦", "★", "●", "▲", "■"];
      mem.cards.forEach((c, i) => {
        const px = r.x + 20 + (i % 4) * (size + 12);
        const py = r.y + 20 + Math.floor(i / 4) * (size + 12);
        const shown = c.up || c.done;
        x.fillStyle = shown ? "#f6efe2" : "#4a3d70";
        x.globalAlpha = c.done ? 0.45 : 1;
        fillRound(x, px, py, size, size, 10);
        if (shown) {
          x.fillStyle = c.v % 2 ? "#c8402f" : "#202855";
          x.textAlign = "center";
          x.font = `400 ${Math.round(size * 0.5)}px ${SERIF}`;
          x.fillText(shapes[c.v], px + size / 2, py + size * 0.68);
        }
        x.globalAlpha = 1;
        hit(px, py, size, size, () => flip(i));
      });
      x.fillStyle = DIM;
      x.textAlign = "left";
      x.font = `400 13px ${SERIF}`;
      x.fillText(`Turns: ${mem.moves}`, r.x + 20, r.y + r.h - 16);
      button(x, r.x + r.w - 116, r.y + r.h - 40, 96, 28, "Shuffle", false, resetMemory);
    }
  }

  function drawWindow(x: Ctx, win: Win, top: boolean) {
    cur = win;
    // the whole window blocks what is under it and comes to the front when touched
    hit(win.x, win.y, win.w, win.h, () => {});
    x.shadowColor = "rgba(0,0,0,0.5)";
    x.shadowBlur = top ? 46 : 22;
    x.shadowOffsetY = 14;
    x.fillStyle = "#15171d";
    fillRound(x, win.x, win.y, win.w, win.h, 12);
    x.shadowBlur = 0;
    x.shadowOffsetY = 0;
    x.save();
    x.beginPath();
    x.roundRect(win.x, win.y, win.w, win.h, 12);
    x.clip();
    content(x, win, { x: win.x, y: win.y + BAR, w: win.w, h: win.h - BAR });
    x.fillStyle = top ? "#22252e" : "#1b1d24";
    x.fillRect(win.x, win.y, win.w, BAR);
    x.fillStyle = top ? accent() : "rgba(255,255,255,0.12)";
    x.fillRect(win.x, win.y, win.w, 2);
    x.restore();
    x.fillStyle = top ? "rgba(243,236,224,0.92)" : DIM;
    x.textAlign = "left";
    x.font = `400 15px ${SERIF}`;
    x.fillText(win.title, win.x + 16, win.y + 26);
    hit(win.x, win.y, win.w - 44, BAR, () => {}, true);
    x.strokeStyle = "rgba(243,236,224,0.9)";
    x.lineWidth = 2;
    x.lineCap = "round";
    const kx = win.x + win.w - 24;
    const ky = win.y + BAR / 2;
    x.beginPath();
    x.moveTo(kx - 6, ky - 6);
    x.lineTo(kx + 6, ky + 6);
    x.moveTo(kx + 6, ky - 6);
    x.lineTo(kx - 6, ky + 6);
    x.stroke();
    hit(kx - 20, win.y, 44, BAR, () => close(win));
    cur = null;
  }

  /** Paints the desktop and everything on it. `skip` leaves one window out (the one being dragged). */
  function paint(x: Ctx, W: number, H: number, plain: (c: Ctx) => void, skip: Win | null) {
      hits.length = 0;
      const now = performance.now();
      const img = settings.wallpaper >= 0 ? imageAt(settings.wallpaper) : null;
      if (party > now) x.filter = `hue-rotate(${Math.round(now / 6) % 360}deg) saturate(1.8)`;
      if (img) {
        cover(x, img, { x: 0, y: 0, w: W, h: H });
        x.fillStyle = "rgba(8,10,16,0.22)";
        x.fillRect(0, 0, W, H);
      } else plain(x);
      x.filter = "none";
      // the mark in the middle of the built-in wallpaper does not like being poked
      if (!img)
        hit(W / 2 - 80, H / 2 - 110, 160, 160, () => {
          if (++pokes === 5) say("Stop poking the logo.");
          if (pokes === 12) say("Fine. You win. There is nothing behind it.");
        });
      // the battery in the tray
      hit(W - 122, H - TASKBAR, 44, TASKBAR, () => {
        if (++zaps === 3) say("Battery at 1%. Kidding: it runs on your browser.");
      });
      APPS.filter((a) => a.desktop).forEach((a, i) => {
        const ix = 44 + Math.floor(i / 4) * 112;
        const iy = 36 + (i % 4) * 112;
        drawIcon(x, a.id, ix, iy, 64);
        x.fillStyle = INK;
        x.textAlign = "center";
        x.font = `400 14px ${SERIF}`;
        x.shadowColor = "rgba(0,0,0,0.7)";
        x.shadowBlur = 6;
        x.fillText(a.label, ix + 32, iy + 84);
        x.shadowBlur = 0;
        hit(ix - 10, iy - 6, 84, 100, () => launch(a.id, W, H));
      });
      wins.forEach((win, i) => win !== skip && drawWindow(x, win, i === wins.length - 1));
      if (menu) {
        const rows = [...APPS.filter((a) => a.desktop).map((a) => ({ label: a.label, id: a.id as AppId | null, act: () => void launch(a.id, W, H) })), { label: "Shut down", id: null, act: () => { off = performance.now() + 2600; menu = false; wins.length = 0; } }];
        const mw = 240;
        const mh = rows.length * 42 + 16;
        const mx = W / 2 - 134 - mw / 2 + 22;
        const my = H - TASKBAR - mh - 12;
        hit(mx, my, mw, mh, () => {});
        hits[hits.length - 1].keep = true;
        x.shadowColor = "rgba(0,0,0,0.5)";
        x.shadowBlur = 40;
        x.fillStyle = "rgba(24,27,36,0.97)";
        fillRound(x, mx, my, mw, mh, 14);
        x.shadowBlur = 0;
        rows.forEach((row, i) => {
          const ry = my + 8 + i * 42;
          if (!row.id) {
            x.fillStyle = "rgba(255,255,255,0.12)";
            x.fillRect(mx + 14, ry, mw - 28, 1);
          } else drawIcon(x, row.id, mx + 14, ry + 7, 28);
          x.fillStyle = row.id ? INK : "#e9654a";
          x.textAlign = "left";
          x.font = `400 16px ${SERIF}`;
          x.fillText(row.label, mx + (row.id ? 54 : 16), ry + 27);
          hit(mx, ry, mw, 42, row.act);
        });
      }
      if (toast && toast.until > now) {
        x.font = `400 16px ${SERIF}`;
        const tw = x.measureText(toast.text).width + 44;
        x.fillStyle = "rgba(20,22,30,0.94)";
        fillRound(x, W - tw - 20, H - TASKBAR - 62, tw, 44, 12);
        x.fillStyle = accent();
        fillRound(x, W - tw - 20, H - TASKBAR - 62, 4, 44, 2);
        x.fillStyle = INK;
        x.textAlign = "left";
        x.fillText(toast.text, W - tw + 2, H - TASKBAR - 34);
      }
      if (off) {
        hits.length = 0;
        x.fillStyle = "#050506";
        x.fillRect(0, 0, W, H);
        if (off - now < 1500) {
          x.fillStyle = INK;
          x.textAlign = "center";
          x.font = `italic 400 34px ${SERIF}`;
          x.fillText("Just kidding.", W / 2, H / 2);
        }
      }
    }

  return {
    /** Paints everything except the taskbar. `plain` paints the built-in wallpaper. W and H are the screen in its own units. */
    draw(x: Ctx, W: number, H: number, plain: (c: Ctx) => void) {
      // Dragging: everything except the moving window is painted once into a picture, the window into another,
      // and each frame only stacks those two. That keeps a drag light however much is on the screen.
      if (drag) {
        const k = x.getTransform().a;
        const pad = 70;
        if (!drag.under) {
          const sheet = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.ceil(w * k), height: Math.ceil(h * k) });
          drag.under = sheet(W, H);
          const ux = drag.under.getContext("2d")!;
          ux.scale(k, k);
          paint(ux, W, H, plain, drag.win);
          drag.sprite = sheet(drag.win.w + pad * 2, drag.win.h + pad * 2);
          const sx = drag.sprite.getContext("2d")!;
          sx.scale(k, k);
          sx.translate(pad - drag.win.x, pad - drag.win.y);
          drawWindow(sx, drag.win, true);
        }
        x.drawImage(drag.under, 0, 0, W, H);
        x.drawImage(drag.sprite!, drag.win.x - pad, drag.win.y - pad, drag.win.w + pad * 2, drag.win.h + pad * 2);
        return;
      }
      paint(x, W, H, plain, null);
    },
    /** The pointer goes down at (px, py) in screen units. Returns true when the screen needs a repaint. */
    down(px: number, py: number, right = false) {
      for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i];
        if (px < h.x || px > h.x + h.w || py < h.y || py > h.y + h.h) continue;
        if (h.win && wins.includes(h.win)) {
          wins.splice(wins.indexOf(h.win), 1);
          wins.push(h.win);
        }
        const wasMenu = menu;
        if (h.drag && h.win) drag = { win: h.win, dx: px - h.win.x, dy: py - h.win.y };
        else h.act(right);
        if (!wasMenu) return true;
        // a click anywhere but on the menu's own panel puts the menu away
        if (!h.keep) menu = false;
        return true;
      }
      if (menu) {
        menu = false;
        return true;
      }
      return false;
    },
    /** The pointer moves. Returns true while a window is being dragged along. */
    move(px: number, py: number, W: number, H: number) {
      if (!drag) return false;
      drag.win.x = Math.min(W - 80, Math.max(80 - drag.win.w, px - drag.dx));
      drag.win.y = Math.min(H - TASKBAR - BAR, Math.max(0, py - drag.dy));
      dirty = true;
      return true;
    },
    up() {
      if (drag) dirty = true;
      drag = null;
    },
    /** Whether (px, py) is over something clickable. */
    over(px: number, py: number) {
      for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i];
        if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h.drag || !(h.win && h.w === h.win.w && h.h === h.win.h);
      }
      return false;
    },
    toggleMenu() {
      menu = !menu;
    },
    /** Keys for whatever is in front. Returns true when the key was used. */
    key(k: string) {
      const now = performance.now();
      keys = [...keys, k.length === 1 ? k.toLowerCase() : k].slice(-KONAMI.length);
      if (keys.join() === KONAMI.join()) {
        party = now + 12000;
        say("Party mode.");
        keys = [];
      }
      if (k.length === 1) {
        typed = (typed + k.toLowerCase()).slice(-4);
        if (typed === "finn") {
          say("That is me. Hi.");
          typed = "";
        }
      }
      const front = wins[wins.length - 1];
      if (k === "Escape") {
        if (menu) menu = false;
        else if (front) close(front);
        else return false;
        return true;
      }
      if (front?.app === "snake") {
        const dir = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] } as Record<string, number[]>)[k];
        if (dir) steer(dir[0], dir[1]);
      }
      if (front?.app === "photos" && (k === "ArrowLeft" || k === "ArrowRight")) photo = (photo + (k === "ArrowRight" ? 1 : -1) + opts.photos.length) % opts.photos.length;
      return true;
    },
    /** Moves time forward. Returns true when the screen needs a repaint. */
    tick(now: number) {
      let again = dirty;
      dirty = false;
      if (off) {
        const before = off - now;
        if (now > off) off = 0;
        if (!off || Math.abs(before - 1500) < 40) again = true;
      }
      if (toast && toast.until <= now) {
        toast = null;
        again = true;
      }
      if (party) {
        if (party <= now) party = 0;
        again = true;
      }
      if (mem.back && now > mem.back) {
        mem.open.forEach((i) => (mem.cards[i].up = false));
        mem.open = [];
        mem.back = 0;
        again = true;
      }
      const front = wins[wins.length - 1];
      if (front?.app === "snake" && snake.run && snake.alive && now - snake.last > 110) {
        snake.last = now;
        snake.dir = snake.next;
        const head = { x: snake.body[0].x + snake.dir.x, y: snake.body[0].y + snake.dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= S_COLS || head.y >= S_ROWS || snake.body.some((b) => b.x === head.x && b.y === head.y)) {
          snake.alive = false;
          snake.best = Math.max(snake.best, snake.score);
        } else {
          snake.body.unshift(head);
          if (head.x === snake.food.x && head.y === snake.food.y) {
            snake.score++;
            feed();
          } else snake.body.pop();
        }
        again = true;
      }
      return again;
    },
    /** True while the screen is "shut down": nothing else is drawn, not even the taskbar. */
    get dark() {
      return off > 0;
    },
    /** True while a window is being dragged. */
    get dragging() {
      return drag !== null;
    },
  };
}

export type OS = ReturnType<typeof createOS>;
