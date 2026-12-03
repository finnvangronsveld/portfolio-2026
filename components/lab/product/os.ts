/**
 * The little operating system on the laptop's screen: desktop icons, one window at a time, a start menu,
 * and a few apps (Photos, Snake, Minesweeper, a text file). It only draws onto a 2D canvas and reacts to
 * clicks and keys given in the screen's own coordinates; the 3D scene decides where those come from.
 */

type Ctx = CanvasRenderingContext2D;
type App = "photos" | "snake" | "mines" | "notes";
type Hit = { x: number; y: number; w: number; h: number; act: (right: boolean) => void };

const INK = "#f3ece0";
const DIM = "rgba(243,236,224,0.55)";
const SERIF = "Georgia, serif";
const TASKBAR = 64;
const APPS: { id: App; label: string }[] = [
  { id: "photos", label: "Photos" },
  { id: "snake", label: "Snake" },
  { id: "mines", label: "Mines" },
  { id: "notes", label: "secret.txt" },
];

const fillRound = (x: Ctx, px: number, py: number, w: number, h: number, r: number) => {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
  x.fill();
};

function drawIcon(x: Ctx, id: App, ix: number, iy: number, size: number) {
  const k = size / 68;
  x.save();
  x.translate(ix, iy);
  x.scale(k, k);
  x.beginPath();
  x.roundRect(0, 0, 68, 68, 16);
  x.clip();
  if (id === "photos") {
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
  } else {
    x.fillStyle = "#ece4d2";
    x.fillRect(0, 0, 68, 68);
    x.fillStyle = "rgba(32,40,85,0.55)";
    for (let i = 0; i < 5; i++) x.fillRect(14, 16 + i * 9, i === 4 ? 22 : 40, 3);
  }
  x.restore();
}

const COLS = 22;
const ROWS = 20;
const M_COLS = 12;
const M_ROWS = 11;
const M_MINES = 20;
type Cell = { mine: boolean; open: boolean; flag: boolean; n: number };

export function createOS(opts: { photos: string[]; onChange: () => void }) {
  let app: App | null = null;
  let menu = false;
  let off = 0;
  const hits: Hit[] = [];
  const hit = (x: number, y: number, w: number, h: number, act: (right: boolean) => void) => hits.push({ x, y, w, h, act });

  // photos
  let photo = 0;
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

  // snake
  const snake = { body: [] as { x: number; y: number }[], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 0, y: 0 }, alive: true, run: false, score: 0, best: 0, last: 0 };
  const feed = () => {
    do snake.food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    while (snake.body.some((b) => b.x === snake.food.x && b.y === snake.food.y));
  };
  const resetSnake = () => {
    snake.body = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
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

  // minesweeper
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
    if (mines.cells.every((c) => c.open || c.mine)) mines.state = "won";
  };

  const open = (id: App | null) => {
    app = id;
    menu = false;
    if (id === "snake") resetSnake();
  };

  function button(x: Ctx, px: number, py: number, w: number, h: number, label: string, on: boolean, act: () => void) {
    x.fillStyle = on ? "rgba(243,236,224,0.9)" : "rgba(255,255,255,0.1)";
    fillRound(x, px, py, w, h, 10);
    x.fillStyle = on ? "#15171d" : INK;
    x.textAlign = "center";
    x.font = `400 15px ${SERIF}`;
    x.fillText(label, px + w / 2, py + h / 2 + 5);
    hit(px, py, w, h, act);
  }

  function drawWindow(x: Ctx, W: number, H: number) {
    const ww = 880;
    const wh = H - TASKBAR - 60;
    const wx = (W - ww) / 2;
    const wy = 32;
    const bar = 44;
    // anything on the window that is not a button does nothing (and does not fall through to the desktop)
    hit(wx, wy, ww, wh, () => {});
    x.shadowColor = "rgba(0,0,0,0.55)";
    x.shadowBlur = 50;
    x.shadowOffsetY = 18;
    x.fillStyle = "#15171d";
    fillRound(x, wx, wy, ww, wh, 14);
    x.shadowBlur = 0;
    x.shadowOffsetY = 0;
    x.save();
    x.beginPath();
    x.roundRect(wx, wy, ww, wh, 14);
    x.clip();
    const cx = wx;
    const cy = wy + bar;
    const ch = wh - bar;
    let title = "";
    let note = "";

    if (app === "photos") {
      title = "Photos";
      note = `${photo + 1} / ${opts.photos.length}`;
      const img = imageAt(photo);
      if (img) {
        const k = Math.max(ww / img.width, ch / img.height);
        x.drawImage(img, cx + (ww - img.width * k) / 2, cy + (ch - img.height * k) / 2, img.width * k, img.height * k);
      } else {
        x.fillStyle = "#1d2029";
        x.fillRect(cx, cy, ww, ch);
      }
      // warm up the neighbours so paging feels instant
      imageAt((photo + 1) % opts.photos.length);
      x.strokeStyle = INK;
      x.lineWidth = 2;
      x.lineCap = "round";
      for (const dir of [-1, 1]) {
        const ax = dir < 0 ? cx + 34 : cx + ww - 34;
        const ay = cy + ch / 2;
        x.fillStyle = "rgba(15,17,22,0.6)";
        x.beginPath();
        x.arc(ax, ay, 22, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.moveTo(ax - dir * 4, ay - 8);
        x.lineTo(ax + dir * 4, ay);
        x.lineTo(ax - dir * 4, ay + 8);
        x.stroke();
        hit(ax - 28, ay - 28, 56, 56, () => (photo = (photo + dir + opts.photos.length) % opts.photos.length));
      }
    } else if (app === "snake") {
      title = "Snake";
      const cell = 30;
      const bx = cx + 24;
      const by = cy + (ch - ROWS * cell) / 2;
      x.fillStyle = "#101a14";
      fillRound(x, bx, by, COLS * cell, ROWS * cell, 8);
      x.fillStyle = "#e9654a";
      fillRound(x, bx + snake.food.x * cell + 6, by + snake.food.y * cell + 6, cell - 12, cell - 12, 9);
      snake.body.forEach((b, i) => {
        x.fillStyle = i === 0 ? "#a5d9a2" : "#70ae6e";
        fillRound(x, bx + b.x * cell + 2, by + b.y * cell + 2, cell - 4, cell - 4, 7);
      });
      x.textAlign = "center";
      if (!snake.alive || !snake.run) {
        x.fillStyle = "rgba(10,14,12,0.6)";
        fillRound(x, bx, by, COLS * cell, ROWS * cell, 8);
        x.fillStyle = INK;
        x.font = `italic 400 40px ${SERIF}`;
        x.fillText(snake.alive ? "Ready?" : "Game over", bx + (COLS * cell) / 2, by + (ROWS * cell) / 2 - 6);
        x.font = `400 16px ${SERIF}`;
        x.fillStyle = DIM;
        x.fillText(snake.alive ? "Press an arrow to start" : "Press an arrow to try again", bx + (COLS * cell) / 2, by + (ROWS * cell) / 2 + 26);
      }
      const sx = bx + COLS * cell + 22;
      const sw = wx + ww - 22 - sx;
      x.textAlign = "left";
      x.fillStyle = DIM;
      x.font = `400 13px ${SERIF}`;
      x.fillText("SCORE", sx, by + 18);
      x.fillText("BEST", sx, by + 92);
      x.fillStyle = INK;
      x.font = `400 38px ${SERIF}`;
      x.fillText(String(snake.score), sx, by + 58);
      x.fillText(String(snake.best), sx, by + 132);
      // a pad for the mouse or a finger
      const pad = Math.min(48, (sw - 8) / 3);
      const px = sx + (sw - pad * 3 - 8) / 2;
      const py = by + ROWS * cell - pad * 3 - 8;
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
      title = "Minesweeper";
      const cell = 50;
      const bx = cx + 24;
      const by = cy + (ch - M_ROWS * cell) / 2;
      const colours = ["", "#8fb4ff", "#7fd08a", "#ff8f7a", "#c9a2ff", "#ffb35c", "#6fd6d6", "#f3ece0", "#b8b8b8"];
      x.textAlign = "center";
      mines.cells.forEach((c, i) => {
        const px = bx + (i % M_COLS) * cell;
        const py = by + Math.floor(i / M_COLS) * cell;
        x.fillStyle = c.open ? (c.mine ? "#6b2a24" : "#1d2029") : "#39415a";
        fillRound(x, px + 2, py + 2, cell - 4, cell - 4, 7);
        if (c.open && c.mine) {
          x.fillStyle = "#15171d";
          x.beginPath();
          x.arc(px + cell / 2, py + cell / 2, 10, 0, Math.PI * 2);
          x.fill();
        } else if (c.open && c.n) {
          x.fillStyle = colours[c.n];
          x.font = `700 24px ${SERIF}`;
          x.fillText(String(c.n), px + cell / 2, py + cell / 2 + 8);
        } else if (c.flag) {
          x.fillStyle = "#e9654a";
          x.beginPath();
          x.moveTo(px + 21, py + 13);
          x.lineTo(px + 36, py + 20);
          x.lineTo(px + 21, py + 27);
          x.fill();
          x.fillStyle = INK;
          x.fillRect(px + 19, py + 13, 2.5, 25);
        }
        hit(px, py, cell, cell, (right) => {
          if (mines.state !== "play") return;
          if (right || mines.flagging) {
            if (!c.open) c.flag = !c.flag;
          } else reveal(i);
        });
      });
      const sx = bx + M_COLS * cell + 22;
      const sw = wx + ww - 22 - sx;
      x.textAlign = "left";
      x.fillStyle = DIM;
      x.font = `400 13px ${SERIF}`;
      x.fillText("MINES LEFT", sx, by + 18);
      x.fillStyle = INK;
      x.font = `400 38px ${SERIF}`;
      x.fillText(String(M_MINES - mines.cells.filter((c) => c.flag).length), sx, by + 58);
      x.font = `italic 400 22px ${SERIF}`;
      if (mines.state !== "play") x.fillText(mines.state === "won" ? "Cleared." : "Boom.", sx, by + 104);
      button(x, sx, by + M_ROWS * cell - 104, sw, 44, mines.flagging ? "Flagging" : "Flag", mines.flagging, () => (mines.flagging = !mines.flagging));
      button(x, sx, by + M_ROWS * cell - 48, sw, 44, "New game", false, resetMines);
    } else if (app === "notes") {
      title = "secret.txt";
      x.fillStyle = "#ece4d2";
      x.fillRect(cx, cy, ww, ch);
      x.fillStyle = "#202855";
      x.textAlign = "left";
      x.font = `italic 400 44px ${SERIF}`;
      x.fillText("You found it.", cx + 56, cy + 96);
      x.font = `400 22px ${SERIF}`;
      const lines = [
        "This laptop is real enough to waste time on.",
        "",
        "· Snake listens to the arrow keys once the laptop is opened",
        "  on the last page. Click the closed laptop there.",
        "· Right-click plants a flag in Minesweeper.",
        "· The start button has a menu. One option is a bad idea.",
        "",
        `Snake high score this visit: ${snake.best}`,
      ];
      lines.forEach((line, i) => x.fillText(line, cx + 56, cy + 158 + i * 36));
    }

    x.fillStyle = "#1f222b";
    x.fillRect(wx, wy, ww, bar);
    x.restore();
    x.fillStyle = "rgba(243,236,224,0.9)";
    x.textAlign = "left";
    x.font = `400 16px ${SERIF}`;
    x.fillText(title, wx + 18, wy + 28);
    x.textAlign = "center";
    x.fillStyle = DIM;
    x.fillText(note, wx + ww / 2, wy + 28);
    x.strokeStyle = "rgba(243,236,224,0.9)";
    x.lineWidth = 2;
    x.lineCap = "round";
    const kx = wx + ww - 26;
    const ky = wy + bar / 2;
    x.beginPath();
    x.moveTo(kx - 6, ky - 6);
    x.lineTo(kx + 6, ky + 6);
    x.moveTo(kx + 6, ky - 6);
    x.lineTo(kx - 6, ky + 6);
    x.stroke();
    hit(kx - 22, wy, 44, bar, () => open(null));
  }

  return {
    /** Paints everything above the wallpaper and below the taskbar. W and H are the screen in its own units. */
    draw(x: Ctx, W: number, H: number) {
      hits.length = 0;
      APPS.forEach((a, i) => {
        const ix = 44;
        const iy = 40 + i * 116;
        drawIcon(x, a.id, ix, iy, 68);
        x.fillStyle = INK;
        x.textAlign = "center";
        x.font = `400 15px ${SERIF}`;
        x.shadowColor = "rgba(0,0,0,0.6)";
        x.shadowBlur = 6;
        x.fillText(a.label, ix + 34, iy + 90);
        x.shadowBlur = 0;
        hit(ix - 10, iy - 8, 88, 108, () => open(a.id));
      });
      if (app) drawWindow(x, W, H);
      if (menu) {
        const mw = 250;
        const rows = [...APPS.map((a) => ({ label: a.label, act: () => open(a.id) })), { label: "Shut down", act: () => { off = performance.now() + 2600; menu = false; app = null; } }];
        const mh = rows.length * 46 + 16;
        const mx = W / 2 - 134 - mw / 2 + 22;
        const my = H - TASKBAR - mh - 12;
        hit(mx, my, mw, mh, () => {});
        x.shadowColor = "rgba(0,0,0,0.5)";
        x.shadowBlur = 40;
        x.fillStyle = "rgba(24,27,36,0.97)";
        fillRound(x, mx, my, mw, mh, 14);
        x.shadowBlur = 0;
        rows.forEach((row, i) => {
          const ry = my + 8 + i * 46;
          if (i === rows.length - 1) {
            x.fillStyle = "rgba(255,255,255,0.12)";
            x.fillRect(mx + 14, ry, mw - 28, 1);
          }
          if (i < APPS.length) drawIcon(x, APPS[i].id, mx + 14, ry + 8, 30);
          x.fillStyle = i < APPS.length ? INK : "#e9654a";
          x.textAlign = "left";
          x.font = `400 17px ${SERIF}`;
          x.fillText(row.label, mx + (i < APPS.length ? 58 : 16), ry + 29);
          hit(mx, ry, mw, 46, row.act);
        });
      }
      if (off) {
        hits.length = 0;
        x.fillStyle = "#050506";
        x.fillRect(0, 0, W, H);
        if (off - performance.now() < 1500) {
          x.fillStyle = INK;
          x.textAlign = "center";
          x.font = `italic 400 34px ${SERIF}`;
          x.fillText("Just kidding.", W / 2, H / 2);
        }
      }
    },
    /** A click at (px, py) in screen units. Returns true when something changed and the screen needs a repaint. */
    click(px: number, py: number, right = false) {
      for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i];
        if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) {
          h.act(right);
          return true;
        }
      }
      if (menu) {
        menu = false;
        return true;
      }
      return false;
    },
    /** Whether (px, py) is over something clickable. */
    over(px: number, py: number) {
      return hits.some((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h);
    },
    toggleMenu() {
      menu = !menu;
    },
    /** Keys for whatever is open. Returns true when the key was used. */
    key(k: string) {
      if (k === "Escape" && (app || menu)) {
        open(null);
        return true;
      }
      if (app === "snake") {
        const dir = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] } as Record<string, number[]>)[k];
        if (dir) {
          steer(dir[0], dir[1]);
          return true;
        }
      }
      if (app === "photos" && (k === "ArrowLeft" || k === "ArrowRight")) {
        photo = (photo + (k === "ArrowRight" ? 1 : -1) + opts.photos.length) % opts.photos.length;
        return true;
      }
      return false;
    },
    /** Moves time forward. Returns true when the screen needs a repaint. */
    tick(now: number) {
      let dirty = false;
      if (off) {
        const wasQuiet = off - now >= 1500;
        if (now > off) off = 0;
        // repaint when the text appears and when the screen comes back
        dirty = !off || (wasQuiet !== off - now >= 1500) || Math.abs(off - now - 1500) < 40;
      }
      if (app === "snake" && snake.run && snake.alive && now - snake.last > 105) {
        snake.last = now;
        snake.dir = snake.next;
        const head = { x: snake.body[0].x + snake.dir.x, y: snake.body[0].y + snake.dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS || snake.body.some((b) => b.x === head.x && b.y === head.y)) {
          snake.alive = false;
          snake.best = Math.max(snake.best, snake.score);
        } else {
          snake.body.unshift(head);
          if (head.x === snake.food.x && head.y === snake.food.y) {
            snake.score++;
            feed();
          } else snake.body.pop();
        }
        dirty = true;
      }
      return dirty;
    },
    /** True while the screen is "shut down": nothing else is drawn, not even the taskbar. */
    get dark() {
      return off > 0;
    },
    /** True while a game wants the arrow keys. */
    get busy() {
      return app !== null;
    },
  };
}

export type OS = ReturnType<typeof createOS>;
