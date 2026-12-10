# AddMultiply

ブラウザで遊ぶ、放置・インフレ系のオリジナルゲーム。A から H までの因子をそれぞれ育て、すべてを掛け合わせた数が毎秒の生産になる。「足し算」で育つ因子から始まり、転生のたびに「掛け算」「累乗」と増え方が強くなっていく。既存ゲームの名前・見た目・数値の作りは写さず、同じジャンルのものとして独自に作っている。

遊ぶ: https://arata-a3.github.io/AddMultiply/

## しくみ

- 因子は毎秒「足し算」（+a/秒）と「掛け算」（×(1+k)/秒）で育つ。生産 = 乗数 × (A×B×…×H)^指数 × 時の加速。
- 転生は 4 段。数を元にポイントを手に入れ、それぞれの強化を買う。
  1. 掛け算 → 乗数: 足す量・育ち方・因子 E と F・因子の自動購入
  2. 累乗 → 冪数: 指数・因子 G と H・掛け算の自動転生
  3. 超越 → 超数: 指数・時の加速・累乗の自動転生
  4. 無量 → 無量数: 指数・すべての段の獲得 ×2・超越の自動転生
- 上の段の合計は、下の段の獲得を増やす。
- 目標は数 1e1000000。試算では、よくばりに遊ぶと掛け算まで約 1 分、累乗まで約 11 分、超越まで約 1 時間、無量まで約 3 時間、目標まで約 5.5 時間。
- 閉じている間も最大 24 時間分、タブが裏にある間も進む。

## ファイル

- `index.html` / `css/style.css` / `js/app.js`: 画面
- `js/game.js`: ゲームの計算（ブラウザでも Node でも動く）。数値の調整はここの `FACTOR_BASE`・`FACTOR_GROW`・`LAYERS`・`UPGRADES` で行う
- `js/save-store.js`: セーブ（localStorage と IndexedDB、予備、書き出しと読み込み）
- `js/version-history.js`, `version.json`: 版の表示と変更の記録
- `sw.js`, `manifest.webmanifest`: ホーム画面に追加とオフライン
- `tests/sim.mjs`: バランスの試算（`node tests/sim.mjs 12`）
- `tests/run.mjs`: ヘッドレス Chrome での動作確認（`node tests/run.mjs`、画面写真は `tests/out/`）

## ライブラリ

- [break_infinity.js](https://github.com/Patashu/break_infinity.js) 2.2.0（MIT）: `lib/break_infinity.min.js`、ライセンスは `lib/break_infinity.LICENSE`

## 版

画面の右下に出る版（例: v1.0）を押すと、変更の記録が開く。記録は `version.json`。
