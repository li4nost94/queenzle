/* global window, document */
(function () {
  /** Встроенные данные — игра работает и по file://, и если внешний levels.js не подгрузился */
  const BUILTIN_PALETTE = [
    "#c9b6ff",
    "#ffb3d9",
    "#8ec5ff",
    "#ffe08a",
    "#9de3b0",
    "#ff9f9f",
    "#b39ddb",
    "#80cbc4",
    "#ffcc80",
    "#a5d6a7",
  ];
  /** От простого к сложному: меньше клеток и ровнее регионы в начале */
  const BUILTIN_LEVELS = [
    {
      id: 1,
      n: 4,
      name: "Уровень 1 · 4×4 старт",
      regions: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3],
      solution: [
        [0, 1],
        [1, 3],
        [2, 0],
        [3, 2],
      ],
      footer:
        "Пустой: один тап → ✕ (через мгновение); два тапа подряд по той же пустой → 👑. По ✕ — убрать. По 👑 — снять. Авто-✕ только вокруг короны. В строке, столбце и цвете — по одной короне, без касаний.",
    },
    {
      id: 2,
      n: 4,
      name: "Уровень 2 · 4×4",
      regions: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
      solution: [
        [0, 1],
        [1, 3],
        [2, 0],
        [3, 2],
      ],
      footer: "Правила те же; крестики сами ставятся только рядом с короной — остальное отмечайте сами.",
    },
    {
      id: 3,
      n: 5,
      name: "Уровень 3 · 5×5 лёгкий",
      regions: [
        0, 0, 1, 2, 2, 0, 0, 1, 2, 2, 0, 3, 1, 2, 4, 3, 3, 3, 2, 4, 3, 4, 4, 4, 4,
      ],
      solution: [
        [0, 1],
        [1, 4],
        [2, 2],
        [3, 0],
        [4, 3],
      ],
      footer: "Расставляйте короны",
    },
    {
      id: 4,
      n: 5,
      name: "Уровень 4 · 5×5",
      regions: [
        0, 0, 1, 1, 2, 0, 1, 1, 2, 2, 0, 1, 3, 2, 4, 0, 3, 3, 4, 4, 3, 3, 4, 4, 4,
      ],
      solution: [
        [0, 2],
        [1, 0],
        [2, 3],
        [3, 1],
        [4, 4],
      ],
      footer: "Регионы сложнее — смотрите на цвет целиком.",
    },
    {
      id: 5,
      n: 6,
      name: "Уровень 5 · 6×6",
      regions: [
        0, 0, 1, 1, 2, 2, 0, 0, 1, 3, 2, 2, 4, 0, 1, 3, 2, 5, 4, 4, 3, 3, 5, 5, 4, 4, 3, 5, 5, 5, 4, 4, 4, 5, 5, 5,
      ],
      solution: [
        [0, 2],
        [1, 4],
        [2, 1],
        [3, 3],
        [4, 0],
        [5, 5],
      ],
      footer: "Логическая головоломка",
      footerClass: "alt",
    },
    {
      id: 6,
      n: 6,
      name: "Уровень 6 · 6×6 сложнее",
      difficulty: "hard",
      regions: [
        0, 1, 2, 2, 3, 3, 0, 1, 1, 2, 3, 4, 5, 1, 1, 2, 3, 4, 5, 5, 1, 4, 4, 4, 5, 5, 5, 4, 4, 4, 5, 5, 5, 5, 5, 4,
      ],
      solution: [
        [0, 3],
        [1, 0],
        [2, 4],
        [3, 2],
        [4, 5],
        [5, 1],
      ],
      footer: "Спокойные пазлы для отдыха",
    },
    {
      id: 7,
      n: 7,
      name: "Уровень 7 · 7×7",
      difficulty: "hard",
      regions: [
        0, 1, 2, 2, 3, 3, 4, 0, 1, 1, 2, 3, 4, 4, 5, 1, 1, 2, 3, 4, 6, 5, 5, 1, 2, 4, 4, 6, 5, 5, 5, 2, 4, 6, 6, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 5, 5, 6, 6,
      ],
      solution: [
        [0, 0],
        [1, 4],
        [2, 1],
        [3, 5],
        [4, 3],
        [5, 6],
        [6, 2],
      ],
      footer: "Без таймера — только логика",
    },
  ];

  /** Пак из data/levels.json подменяет этот массив после fetch в boot() */
  let LEVELS = BUILTIN_LEVELS;
  const PALETTE =
    Array.isArray(window.QUEENZLE_PALETTE) && window.QUEENZLE_PALETTE.length > 0
      ? window.QUEENZLE_PALETTE
      : BUILTIN_PALETTE;

  const EMPTY = 0;
  const MARK = 1;
  const CROWN = 2;

  const LS_COINS = "queenzle_coins";
  const LS_DONE = "queenzle_done";
  const LS_LEVEL = "queenzle_level";
  const LS_UNLOCK = "queenzle_unlock_idx";
  const LS_AUTO = "queenzle_auto_x";
  const LS_NOTES = "queenzle_notes";

  /** Максимальный индекс уровня, доступный в линейной прогрессии (0 = только первый). */
  let unlockedMax = 0;
  let levelIndex = 0;
  let n = 5;
  /** @type {number[]} */
  let regions = [];
  /** @type {Uint8Array} */
  let cells;
  /** @type {Uint8Array} */
  let autoMark;
  /** @type {Set<string>} */
  let noteCells = new Set();

  const history = [];
  const redoStack = [];

  /** По спецификации One Star / OSP: 3 жизни на уровень */
  const MAX_LIVES = 3;
  let lives = MAX_LIVES;

  /** Задержка перед постановкой ✕ на пустой (мс), чтобы второй тап успел дать корону (PDF: двойной тап) */
  const MARK_DELAY_MS = 280;
  /** @type {{ timer: ReturnType<typeof setTimeout>; r: number; c: number } | null} */
  let pendingMark = null;

  function cancelPendingMark() {
    if (pendingMark) {
      window.clearTimeout(pendingMark.timer);
      pendingMark = null;
    }
  }
  let coins = 25;
  let won = false;
  let selected = -1;
  let longPressTimer = null;
  let notesMode = false;
  let autoAssist = true;
  /** @type {boolean} */
  let suppressTapOnce = false;

  const el = {
    screenHome: document.getElementById("screen-home"),
    screenGame: document.getElementById("screen-game"),
    heartFxHost: document.getElementById("heart-fx-host"),
    grid: document.getElementById("grid"),
    coins: document.getElementById("coins"),
    hearts: document.getElementById("hearts"),
    levelTitle: document.getElementById("level-title"),
    progressFill: document.getElementById("progress-fill"),
    progressText: document.getElementById("progress-text"),
    toast: document.getElementById("toast"),
    footer: document.getElementById("footer-text"),
    btnUndo: document.getElementById("btn-undo"),
    btnRedo: document.getElementById("btn-redo"),
    btnCheck: document.getElementById("btn-check"),
    btnHint: document.getElementById("btn-hint"),
    btnNext: document.getElementById("btn-next"),
    btnPrevLevel: document.getElementById("btn-prev-level"),
    btnNextLevel: document.getElementById("btn-next-level"),
    levelNavSlot: document.getElementById("level-nav-slot"),
    confetti: document.getElementById("confetti"),
    btnPlay: document.getElementById("btn-play"),
  };

  function showHeartBreakFx() {
    const host = el.heartFxHost;
    if (!host) return;
    host.replaceChildren();
    const span = document.createElement("span");
    span.className = "heart-fx-burst";
    span.textContent = "💔";
    span.setAttribute("aria-hidden", "true");
    host.appendChild(span);
    el.hearts?.classList.add("hearts--hurt");
    window.setTimeout(() => {
      span.remove();
      el.hearts?.classList.remove("hearts--hurt");
    }, 920);
  }

  function applyLifePenalty(message) {
    lives = Math.max(0, lives - 1);
    showHeartBreakFx();
    if (lives === 0) {
      cancelPendingMark();
      el.heartFxHost?.replaceChildren();
      el.screenGame?.setAttribute("hidden", "");
      el.screenHome?.removeAttribute("hidden");
      toast(
        `${message} Жизни закончились. Нажмите «Играть», чтобы снова открыть этот уровень.`,
      );
      syncChrome();
      window.requestAnimationFrame(() => {
        el.btnPlay?.focus({ preventScroll: true });
      });
      return;
    }
    toast(message);
    syncChrome();
  }

  function startPlayFromHome() {
    el.screenHome?.setAttribute("hidden", "");
    el.screenGame?.removeAttribute("hidden");
    loadLevel(levelIndex);
    window.requestAnimationFrame(() => {
      el.btnCheck?.focus({ preventScroll: true });
    });
  }

  function loadPrefs() {
    const c = localStorage.getItem(LS_COINS);
    if (c != null) coins = Math.max(0, Number(c) || 0);
    const li = localStorage.getItem(LS_LEVEL);
    if (li != null && LEVELS.length > 0) {
      levelIndex = Math.min(LEVELS.length - 1, Math.max(0, Number(li) || 0));
    }
    const u = localStorage.getItem(LS_UNLOCK);
    if (u != null && LEVELS.length > 0) {
      unlockedMax = Math.min(LEVELS.length - 1, Math.max(0, Number(u) || 0));
    } else {
      unlockedMax = LEVELS.length > 0 ? 0 : 0;
    }
    levelIndex = Math.min(levelIndex, unlockedMax, Math.max(0, LEVELS.length - 1));
    if (localStorage.getItem(LS_AUTO) === "0") autoAssist = false;
    if (localStorage.getItem(LS_NOTES) === "1") notesMode = true;
  }

  function savePrefs() {
    localStorage.setItem(LS_COINS, String(coins));
    localStorage.setItem(LS_LEVEL, String(levelIndex));
    localStorage.setItem(LS_UNLOCK, String(unlockedMax));
    localStorage.setItem(LS_AUTO, autoAssist ? "1" : "0");
    localStorage.setItem(LS_NOTES, notesMode ? "1" : "0");
  }

  function doneSet() {
    try {
      return new Set(JSON.parse(localStorage.getItem(LS_DONE) || "[]"));
    } catch {
      return new Set();
    }
  }

  function markDone(id) {
    const s = doneSet();
    s.add(String(id));
    localStorage.setItem(LS_DONE, JSON.stringify([...s]));
  }

  function idx(r, c) {
    return r * n + c;
  }

  function key(r, c) {
    return r + "," + c;
  }

  function cloneState() {
    return {
      cells: new Uint8Array(cells),
      auto: new Uint8Array(autoMark),
      notes: new Set(noteCells),
      lives,
      coins,
      won,
    };
  }

  function applyState(s) {
    cells = new Uint8Array(s.cells);
    autoMark = new Uint8Array(s.auto);
    noteCells = new Set(s.notes);
    lives = s.lives;
    coins = s.coins;
    won = s.won;
  }

  function pushHistory() {
    history.push(cloneState());
    if (history.length > 120) history.shift();
    redoStack.length = 0;
  }

  function undo() {
    if (history.length === 0) return;
    cancelPendingMark();
    redoStack.push(cloneState());
    applyState(history.pop());
    syncChrome();
    renderAll();
  }

  function redo() {
    if (redoStack.length === 0) return;
    cancelPendingMark();
    history.push(cloneState());
    applyState(redoStack.pop());
    syncChrome();
    renderAll();
  }

  function crownCount() {
    let k = 0;
    for (let i = 0; i < cells.length; i++) if (cells[i] === CROWN) k++;
    return k;
  }

  function forEachCrown(fn) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (cells[idx(r, c)] === CROWN) fn(r, c);
      }
    }
  }

  function canPlaceCrownAt(r, c) {
    const myR = regions[idx(r, c)];
    for (let r2 = 0; r2 < n; r2++) {
      for (let c2 = 0; c2 < n; c2++) {
        if (cells[idx(r2, c2)] !== CROWN) continue;
        if (r2 === r && c2 === c) continue;
        if (r2 === r || c2 === c) return false;
        if (regions[idx(r2, c2)] === myR) return false;
        if (Math.abs(r2 - r) <= 1 && Math.abs(c2 - c) <= 1) return false;
      }
    }
    return true;
  }

  function recomputeAutoMarks() {
    if (!autoAssist) {
      for (let i = 0; i < autoMark.length; i++) {
        if (autoMark[i] && cells[i] === MARK) {
          cells[i] = EMPTY;
          autoMark[i] = 0;
        }
      }
      return;
    }
    for (let i = 0; i < autoMark.length; i++) {
      if (autoMark[i] && cells[i] === MARK) {
        cells[i] = EMPTY;
        autoMark[i] = 0;
      }
    }
    /**
     * Авто-крестики по OSP / One Star: при короне запрещены только 8 соседних клеток
     * (не вся строка/столбец/регион — иначе при ошибочной короне поле «замораживается»).
     */
    forEachCrown((br, bc) => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = br + dr;
          const c = bc + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const i = idx(r, c);
          if (cells[i] === CROWN) continue;
          if (cells[i] === EMPTY) {
            cells[i] = MARK;
            autoMark[i] = 1;
          }
        }
      }
    });
  }

  function validateCrowns() {
    const crowns = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (cells[idx(r, c)] === CROWN) crowns.push([r, c]);
      }
    }
    if (crowns.length !== n) return { ok: false, reason: "count" };
    const rows = new Set();
    const cols = new Set();
    const regs = new Set();
    for (const [r, c] of crowns) {
      if (rows.has(r) || cols.has(c) || regs.has(regions[idx(r, c)])) return { ok: false, reason: "line" };
      rows.add(r);
      cols.add(c);
      regs.add(regions[idx(r, c)]);
    }
    if (regs.size !== n) return { ok: false, reason: "region" };
    for (let i = 0; i < crowns.length; i++) {
      for (let j = i + 1; j < crowns.length; j++) {
        const [a, b] = crowns[i];
        const [c, d] = crowns[j];
        if (Math.abs(a - c) <= 1 && Math.abs(b - d) <= 1) return { ok: false, reason: "touch" };
      }
    }
    return { ok: true, crowns };
  }

  function conflictMask() {
    const bad = new Uint8Array(n * n);
    const crowns = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (cells[idx(r, c)] === CROWN) crowns.push([r, c]);
      }
    }
    for (let i = 0; i < crowns.length; i++) {
      for (let j = i + 1; j < crowns.length; j++) {
        const [r1, c1] = crowns[i];
        const [r2, c2] = crowns[j];
        let clash = false;
        if (r1 === r2 || c1 === c2) clash = true;
        else if (regions[idx(r1, c1)] === regions[idx(r2, c2)]) clash = true;
        else if (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) clash = true;
        if (clash) {
          bad[idx(r1, c1)] = 1;
          bad[idx(r2, c2)] = 1;
        }
      }
    }
    return bad;
  }

  function toast(msg) {
    el.toast.textContent = msg;
    if (msg) window.clearTimeout(toast._t);
    if (msg) toast._t = window.setTimeout(() => (el.toast.textContent = ""), 2400);
  }

  function syncChrome() {
    el.coins.textContent = String(coins);
    const hearts =
      "❤️".repeat(Math.max(0, lives)) + "🤍".repeat(Math.max(0, MAX_LIVES - lives));
    el.hearts.textContent = hearts || "🤍".repeat(MAX_LIVES);
    const k = crownCount();
    el.progressText.textContent = `${k}/${n}`;
    el.progressFill.style.width = `${(k / n) * 100}%`;
    const locked = won;
    el.btnUndo.disabled = locked || history.length === 0;
    el.btnRedo.disabled = locked || redoStack.length === 0;
    el.btnHint.disabled = locked || coins < 1;
    el.btnCheck.disabled = locked;
    el.btnNext.hidden = !won;
    el.btnPrevLevel.disabled = locked || levelIndex <= 0;
    el.btnNextLevel.disabled =
      locked || levelIndex >= LEVELS.length - 1 || levelIndex >= unlockedMax;
    if (el.levelNavSlot) {
      if (LEVELS.length === 0) el.levelNavSlot.textContent = "—";
      else el.levelNavSlot.textContent = `${levelIndex + 1} / ${LEVELS.length}`;
    }
    savePrefs();
  }

  function loadLevel(i) {
    cancelPendingMark();
    if (LEVELS.length === 0) {
      el.levelTitle.textContent = "Нет уровней";
      el.toast.textContent = "Нет данных уровней.";
      if (el.grid) el.grid.innerHTML = "";
      syncChrome();
      return;
    }
    levelIndex = Math.max(0, Math.min(LEVELS.length - 1, i, unlockedMax));
    const L = LEVELS[levelIndex];
    n = L.n;
    regions = L.regions;
    cells = new Uint8Array(n * n);
    autoMark = new Uint8Array(n * n);
    noteCells.clear();
    history.length = 0;
    redoStack.length = 0;
    won = false;
    lives = MAX_LIVES;
    selected = -1;
    el.levelTitle.textContent = L.name;
    el.levelTitle.classList.toggle("hard", L.difficulty === "hard");
    el.footer.textContent = L.footer || "Расставляйте короны";
    el.footer.classList.toggle("alt", L.footerClass === "alt");
    buildGridDom();
    renderAll();
    syncChrome();
  }

  function buildGridDom() {
    el.grid.innerHTML = "";
    el.grid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    el.grid.style.width = `min(96vw, ${Math.min(520, 44 * n + 56)}px)`;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cell";
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        const rid = regions[idx(r, c)];
        b.style.background =
          PALETTE.length > 0 ? PALETTE[rid % PALETTE.length] : "#cfe6ff";
        b.addEventListener("click", onCellClick);
        b.addEventListener("dblclick", onCellDblClick);
        b.addEventListener("pointerdown", onCellPointerDown);
        b.addEventListener("pointerup", onCellPointerUp);
        b.addEventListener("pointerleave", onCellPointerUp);
        el.grid.appendChild(b);
      }
    }
  }

  function cellButton(r, c) {
    return el.grid.children[idx(r, c)];
  }

  function renderAll() {
    if (!cells || cells.length !== n * n || !el.grid || el.grid.children.length !== n * n) {
      syncChrome();
      return;
    }
    const bad = conflictMask();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const b = cellButton(r, c);
        if (!b) continue;
        const i = idx(r, c);
        b.classList.toggle("selected", selected === i);
        b.classList.toggle("conflict", Boolean(bad[i]));
        b.replaceChildren();
        const v = cells[i];
        if (v === CROWN) {
          const s = document.createElement("span");
          s.className = "crown";
          s.textContent = "👑";
          s.setAttribute("aria-label", "Корона");
          b.appendChild(s);
        } else if (v === MARK) {
          const s = document.createElement("span");
          s.className = "mark-x";
          s.textContent = "✕";
          b.appendChild(s);
        } else if (noteCells.has(key(r, c)) && notesMode) {
          const d = document.createElement("span");
          d.className = "note-dot";
          d.title = "Заметка";
          b.appendChild(d);
        }
      }
    }
    syncChrome();
  }

  function onCellPointerDown(ev) {
    if (won) return;
    if (!notesMode) return;
    const t = ev.currentTarget;
    longPressTimer = window.setTimeout(() => {
      longPressTimer = null;
      const r = Number(t.dataset.r);
      const c = Number(t.dataset.c);
      const k = key(r, c);
      if (cells[idx(r, c)] !== EMPTY) return;
      suppressTapOnce = true;
      pushHistory();
      if (noteCells.has(k)) noteCells.delete(k);
      else noteCells.add(k);
      renderAll();
      toast(noteCells.has(k) ? "Заметка" : "Заметка снята");
    }, 520);
  }

  function onCellPointerUp() {
    if (longPressTimer) {
      window.clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  }

  function tryPlaceCrown(r, c, t) {
    const i = idx(r, c);
    if (!canPlaceCrownAt(r, c)) {
      history.pop();
      selected = i;
      applyLifePenalty("Сюда нельзя — строка, столбец, регион или соседи.");
      renderAll();
      if (t) {
        t.classList.add("conflict");
        window.setTimeout(() => t.classList.remove("conflict"), 450);
      }
      return;
    }
    cells[i] = CROWN;
    autoMark[i] = 0;
    recomputeAutoMarks();
    if (validateCrowns().ok) win();
  }

  /** Двойной клик мышью — сразу корона на пустой (как в PDF) */
  function onCellDblClick(ev) {
    if (won || notesMode) return;
    ev.preventDefault();
    const t = /** @type {HTMLButtonElement} */ (ev.currentTarget);
    const r = Number(t.dataset.r);
    const c = Number(t.dataset.c);
    const i = idx(r, c);
    if (cells[i] !== EMPTY) return;
    cancelPendingMark();
    selected = i;
    pushHistory();
    tryPlaceCrown(r, c, t);
    renderAll();
    checkSoftWin();
  }

  function onCellClick(ev) {
    if (won) return;
    if (suppressTapOnce) {
      suppressTapOnce = false;
      return;
    }
    const t = /** @type {HTMLButtonElement} */ (ev.currentTarget);
    const r = Number(t.dataset.r);
    const c = Number(t.dataset.c);
    const i = idx(r, c);
    selected = i;
    const v = cells[i];

    if (notesMode) {
      pushHistory();
      if (v === EMPTY) {
        cells[i] = MARK;
      } else if (v === MARK) {
        tryPlaceCrown(r, c, t);
      } else if (v === CROWN) {
        cells[i] = EMPTY;
        recomputeAutoMarks();
      }
      renderAll();
      checkSoftWin();
      return;
    }

    if (v === EMPTY && pendingMark && pendingMark.r === r && pendingMark.c === c) {
      window.clearTimeout(pendingMark.timer);
      pendingMark = null;
      pushHistory();
      tryPlaceCrown(r, c, t);
      renderAll();
      checkSoftWin();
      return;
    }

    cancelPendingMark();

    if (v === EMPTY) {
      pendingMark = {
        r,
        c,
        timer: window.setTimeout(() => {
          pendingMark = null;
          pushHistory();
          if (cells[idx(r, c)] === EMPTY) {
            cells[idx(r, c)] = MARK;
            renderAll();
          }
        }, MARK_DELAY_MS),
      };
      return;
    }

    pushHistory();
    if (v === MARK) {
      cells[i] = EMPTY;
    } else if (v === CROWN) {
      cells[i] = EMPTY;
      recomputeAutoMarks();
    }

    renderAll();
    checkSoftWin();
  }

  function checkSoftWin() {
    const v = validateCrowns();
    if (v.ok) win();
  }

  function win() {
    if (won) return;
    won = true;
    unlockedMax = Math.min(
      LEVELS.length - 1,
      Math.max(unlockedMax, levelIndex + 1),
    );
    const L = LEVELS[levelIndex];
    markDone(L.id);
    coins += 5;
    toast("Отлично! Уровень пройден.");
    burstConfetti();
    renderAll();
    syncChrome();
  }

  function burstConfetti() {
    el.confetti.replaceChildren();
    const colors = ["#ffd54f", "#ff8a80", "#80cbc4", "#b39ddb", "#fff176", "#90caf9"];
    for (let k = 0; k < 48; k++) {
      const s = document.createElement("span");
      s.style.left = `${Math.random() * 100}%`;
      s.style.background = colors[k % colors.length];
      s.style.animationDelay = `${Math.random() * 0.35}s`;
      el.confetti.appendChild(s);
    }
    window.setTimeout(() => el.confetti.replaceChildren(), 2400);
  }

  function checkBoard() {
    const v = validateCrowns();
    if (v.ok) {
      win();
      return;
    }
    if (crownCount() === n) {
      applyLifePenalty("Есть конфликт — проверьте короны.");
    } else {
      toast(`Расставьте ровно ${n} корон.`);
    }
    renderAll();
    syncChrome();
  }

  function hint() {
    if (won || coins < 1) return;
    for (const [r, c] of LEVELS[levelIndex].solution) {
      if (cells[idx(r, c)] !== CROWN) {
        coins -= 1;
        selected = idx(r, c);
        const b = cellButton(r, c);
        b.classList.add("selected");
        window.setTimeout(() => b.classList.remove("selected"), 900);
        toast("Подсказка: попробуйте эту клетку.");
        syncChrome();
        return;
      }
    }
    toast("Все короны уже на месте.");
  }

  function bind(id, type, fn) {
    const node = document.getElementById(id);
    if (node) node.addEventListener(type, fn);
  }

  bind("btn-undo", "click", undo);
  bind("btn-redo", "click", redo);
  bind("btn-check", "click", checkBoard);
  bind("btn-hint", "click", hint);
  bind("btn-next", "click", () => {
    if (levelIndex < LEVELS.length - 1 && levelIndex < unlockedMax) loadLevel(levelIndex + 1);
  });
  bind("btn-prev-level", "click", () => {
    loadLevel(levelIndex - 1);
  });
  bind("btn-next-level", "click", () => {
    if (levelIndex < unlockedMax) loadLevel(levelIndex + 1);
  });
  bind("btn-play", "click", startPlayFromHome);

  const btnPlayEl = document.getElementById("btn-play");
  if (btnPlayEl) btnPlayEl.disabled = true;

  async function boot() {
    let list = BUILTIN_LEVELS;
    if (Array.isArray(window.QUEENZLE_LEVELS) && window.QUEENZLE_LEVELS.length > 0) {
      list = window.QUEENZLE_LEVELS;
    } else {
      try {
        const url = new URL("data/levels.json", window.location.href);
        const res = await fetch(url.href);
        if (res.ok) {
          const json = await res.json();
          const parsed =
            typeof window.parseQueenzlePackJson === "function"
              ? window.parseQueenzlePackJson(json)
              : [];
          if (parsed.length > 0) list = parsed;
        }
      } catch (_) {
        /* file:// или нет файла — остаются встроенные уровни */
      }
    }
    LEVELS = list;
    loadPrefs();
    if (btnPlayEl) btnPlayEl.disabled = false;
    el.screenHome?.removeAttribute("hidden");
    el.screenGame?.setAttribute("hidden", "");
    window.requestAnimationFrame(() => {
      document.getElementById("btn-play")?.focus({ preventScroll: true });
    });
  }

  boot();
})();
