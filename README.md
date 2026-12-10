# AddMultiply

ブラウザで遊ぶ、放置・インフレ系のオリジナルゲーム。A から H までの因子をそれぞれ育て、すべてを掛け合わせた数が毎秒の生産になる。数をかけら・結晶・星・銀河に変えるたびに、育ち方が強くなっていく。既存ゲームの名前・見た目・数値の作りは写さず、同じジャンルのものとして独自に作っている。

遊ぶ: https://arata-a3.github.io/AddMultiply/

## しくみ

- 因子は毎秒、足し算（+a/秒）と掛け算（×(1+k)/秒）で育つ。生産 = かけらの力 × (A×B×…×H)^べき × 速さ。画面の上の式に実際の数が出る。
- 数を上の段に変える（リセットする）のは 4 段。それぞれの段で強化を買う。
  1. かけら: 足す量・掛けて増やす・因子 E と F・自動で育てる・かけらの力
  2. 結晶: べき乗・因子 G と H・自動でかけらに・かけらの強化を残す
  3. 星: べき乗・時間を速める・自動で結晶に・結晶の強化を残す
  4. 銀河: べき乗・すべての段の獲得を増やす・自動で星に・星の強化を残す
- 上の段の合計は、下の段の獲得を増やす。
- 目標は数 1e1000000。試算では、よくばりに遊ぶとかけらまで約 1 分、結晶まで約 11 分、星まで約 1 時間、銀河まで約 3 時間、目標まで約 5.5 時間。
- 画面の上の案内に、次にすること・そこまでのおよその時間が出る。段が初めて開いたときは、何が戻って何が手に入るかを説明する。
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
