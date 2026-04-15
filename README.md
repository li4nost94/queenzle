# Queenzle

Веб-игра «королевское судоку»: короны в строке, столбце и цветовом регионе без касаний.

## Запуск локально

```bash
node server.mjs
```

Откройте в браузере: [http://127.0.0.1:3456/](http://127.0.0.1:3456/) (порт можно задать: `PORT=8080 node server.mjs`).

Уровни подгружаются из `data/levels.json` (нужен HTTP-сервер; при открытии `index.html` с диска `fetch` к JSON может не сработать).

## Структура

- `index.html`, `css/styles.css`, `js/game.js`, `js/levels-pack.js`
- `data/levels.json` — пак уровней
- `server.mjs` — статический сервер на встроенных модулях Node
