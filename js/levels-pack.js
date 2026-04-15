/* global window */
/**
 * Импорт пакета уровней из JSON (оригинальный формат: data[] строк "цвет" или "цвет-c-порядок").
 * При неполных метках корон решение восстанавливается перебором (N ≤ 9).
 */
(function () {
  /**
   * @param {string[]} data
   * @returns {number[]}
   */
  function regionsFromData(data) {
    const first = new Map();
    let next = 0;
    const regions = [];
    for (const tok of data) {
      const region = tok.includes("-c-") ? tok.split("-c-")[0] : tok;
      if (!first.has(region)) first.set(region, next++);
      regions.push(first.get(region));
    }
    return regions;
  }

  /**
   * @param {number[]} regions
   * @param {number} n
   * @param {number[]} board column per row
   * @param {number} r
   * @param {number} c
   */
  function canPlace(board, regions, n, r, c) {
    const reg = regions[r * n + c];
    for (let pr = 0; pr < r; pr++) {
      const pc = board[pr];
      if (pc === c) return false;
      if (regions[pr * n + pc] === reg) return false;
      if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) return false;
    }
    return true;
  }

  /**
   * @param {number[]} regions
   * @param {number} n
   * @returns {number[] | null} board[r] = column
   */
  function solveBoard(regions, n) {
    const board = new Array(n).fill(-1);
    function dfs(r) {
      if (r === n) return true;
      for (let c = 0; c < n; c++) {
        if (!canPlace(board, regions, n, r, c)) continue;
        board[r] = c;
        if (dfs(r + 1)) return true;
        board[r] = -1;
      }
      return false;
    }
    return dfs(0) ? board : null;
  }

  /**
   * @param {Array<[number, number]>} solution
   * @param {number[]} regions
   * @param {number} n
   */
  function isValidSolution(solution, regions, n) {
    if (!solution || solution.length !== n) return false;
    const rows = new Set();
    const cols = new Set();
    const regs = new Set();
    for (const [r, c] of solution) {
      if (r < 0 || r >= n || c < 0 || c >= n) return false;
      if (rows.has(r) || cols.has(c)) return false;
      rows.add(r);
      cols.add(c);
      const reg = regions[r * n + c];
      if (regs.has(reg)) return false;
      regs.add(reg);
    }
    if (regs.size !== n) return false;
    for (let i = 0; i < solution.length; i++) {
      for (let j = i + 1; j < solution.length; j++) {
        const [a, b] = solution[i];
        const [c, d] = solution[j];
        if (Math.abs(a - c) <= 1 && Math.abs(b - d) <= 1) return false;
      }
    }
    return true;
  }

  /**
   * @param {string[]} data
   * @param {number} n
   * @param {number[]} regions
   * @returns {Array<[number, number]> | null}
   */
  function solutionFromAnnotations(data, n, regions) {
    const crowns = [];
    for (let i = 0; i < data.length; i++) {
      const tok = data[i];
      if (!tok.includes("-c-")) continue;
      const raw = tok.split("-c-")[1];
      if (raw == null || raw === "") continue;
      const r = (i / n) | 0;
      const c = i % n;
      crowns.push({ r, c, raw });
    }
    if (crowns.length !== n) return null;

    const used = new Set();
    const pending = [];
    for (const x of crowns) {
      const v = parseInt(x.raw, 10);
      if (Number.isFinite(v) && v >= 1 && v <= n) {
        x.order = v;
        used.add(v);
      } else {
        x.order = null;
        pending.push(x);
      }
    }
    const missing = [];
    for (let k = 1; k <= n; k++) if (!used.has(k)) missing.push(k);
    if (missing.length !== pending.length) return null;
    for (let i = 0; i < pending.length; i++) pending[i].order = missing[i];
    crowns.sort((a, b) => a.order - b.order);
    const sol = crowns.map((x) => [x.r, x.c]);
    return isValidSolution(sol, regions, n) ? sol : null;
  }

  /**
   * @param {{ data: string[]; level: number }} raw
   * @param {number} fileIndex порядок в файле (0-based)
   */
  function parseOne(raw, fileIndex) {
    const data = raw.data;
    if (!Array.isArray(data) || data.length === 0) return null;
    const n = Math.round(Math.sqrt(data.length));
    if (n * n !== data.length) return null;
    const regions = regionsFromData(data);
    let solution = solutionFromAnnotations(data, n, regions);
    if (!solution) {
      const board = solveBoard(regions, n);
      if (!board) return null;
      solution = board.map((col, row) => [row, col]);
    }
    if (!isValidSolution(solution, regions, n)) return null;
    return {
      id: raw.level,
      n,
      name: `Уровень ${fileIndex + 1} · ${n}×${n}`,
      regions,
      solution,
      footer:
        "По одной короне в строке, столбце и цветовом регионе, без касаний по сторонам и диагоналям.",
    };
  }

  /**
   * @param {{ levels?: unknown[] }} json
   * @returns {Array<{ id: number; n: number; name: string; regions: number[]; solution: number[][]; footer: string }>}
   */
  window.parseQueenzlePackJson = function (json) {
    const list = json && Array.isArray(json.levels) ? json.levels : [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const L = list[i];
      if (!L || typeof L !== "object") continue;
      const p = parseOne(/** @type {{ data: string[]; level: number }} */ (L), i);
      if (p) out.push(p);
    }
    return out;
  };
})();
