// Editorial evidence ledger. Original summaries only. No remote requests on load.
export const sources = {
  board: [
    ["OpenStax · LibreTexts 9.6 Electrical Energy and Power（2026-12-30 参照）", "https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_%28OpenStax%29/University_Physics_II_-_Thermodynamics_Electricity_and_Magnetism_%28OpenStax%29/09%3A_Current_and_Resistance/9.06%3A_Electrical_Energy_and_Power", "抵抗の消費電力 P = IV。模型では抵抗全体の電圧降下7 Vと電流の積です。"],
    ["SparkFun · Anatomy of a Breadboard / Terminal Strips", "https://learn.sparkfun.com/tutorials/how-to-use-a-breadboard/anatomy-of-a-breadboard", "実物の一例では同じ金属片が5穴をまとめます。中央の溝の反対側は別の組です。この模型では電源レールを省略。実物の例では両脇の電源レールは互いに独立し、途中で分割された製品もあります。"],
    ["SparkFun · PCB Basics / What's a PCB?", "https://learn.sparkfun.com/tutorials/pcb-basics/whats-a-pcb", "PCBは導体パターンを持つプリント基板。穴の組とジャンパーで試行する白いブレッドボードと区別します。"],
    ["OpenStax · University Physics Vol. 2 §10.2, Resistors in Series", "https://openstax.org/books/university-physics-volume-2/pages/10-2-resistors-in-series-and-parallel", "直列で流れる電流は共通で、抵抗値と電圧降下は加算。理想電源9 V、LED降下2 Vなら I = (9 − 2) / ΣR。470 Ωで約14.9 mA、330 Ωで約21.2 mA。"],
    ["SparkFun · Light-Emitting Diodes / Polarity", "https://learn.sparkfun.com/tutorials/light-emitting-diodes-leds/how-to-use-them", "LEDの順方向は陽極Aから陰極K。配線上の金色の矢印は慣用電流の向きで、電子の移動方向とは逆です。LED記号の外向きの2本は発光です。"],
    ["Kingbright · WP3A8GD DSAH3027 Rev V.2 (2007-05-10) p.2 Electrical Characteristics / Absolute Maximum Ratings", "https://www.kingbrightusa.com/images/catalog/SPEC/WP3A8GD.pdf#page=2", "比較例では25°C、20 mAで順電圧の代表値2.2 V、直流順電流の絶対最大定格25 mA。逆電圧の絶対最大定格は5 V。最大定格は推奨値ではありません。図鑑の形状や教材の固定値とは別です。"],
    ["SparkFun · Schematic Symbols, Part 2 / Diodes", "https://learn.sparkfun.com/tutorials/how-to-read-a-schematic/schematic-symbols-part-2", "ダイオードとLEDの図記号を比較。記号から模型の脚の長短は判断しません。"],
    ["SparkFun · Schematic Symbols, Part 1", "https://learn.sparkfun.com/tutorials/how-to-read-a-schematic/schematic-symbols-part-1", "電池は電源、スイッチは開閉、抵抗は電流制限、可変抵抗は調整、コンデンサは電荷の蓄積、ダイオードは整流を説明する例です。記号には複数の流儀があります。ジャックは独自の模式図です。"]
  ],
  controller: [
    ["Microchip · AN3407 §2 Fig.2-2", "https://ww1.microchip.com/downloads/aemDocuments/documents/MCU08/ApplicationNotes/ApplicationNotes/00003407A.pdf#page=4", "行と列の接点を走査。原図の列出力・行入力に対し、模型は軸を交換し、1行ずつ0 Vとする独自の簡略化です。列をプルアップします。押下を1個に限定した論理表示で、実時間の走査や同時押しは再現しません。"],
    ["Arduino · Read Analog Voltage / Code", "https://docs.arduino.cc/built-in-examples/basics/ReadAnalogVoltage", "分圧とADCの関係を応用。原例（0〜1023、5 V）の分解能と異なり、模型は各軸を独立に0〜3.3 V、8ビットへ変換。値は round(255 × 電圧 / 3.3) で、中央1.65 Vは128です。"]
  ],
  cartridge: [
    ["RST-L · Nintendo GameBoy pp.16–17 Die Cartridge", "https://resources.german.lsa.umich.edu/wp-content/uploads/2018/09/gameboy.pdf#page=16", "大学サイト掲載の二次資料。ROMとバンク制御、任意のRAM、端子による通信の概念。4番地・2バンク・星の数は架空で型番別の構成は未確認です。"],
    ["Analog Devices · DS1245AB / Features", "https://www.analog.com/en/products/ds1245ab.html", "補助電源でRAMの内容を維持する設計例。特定のカセットにこの部品が入るという意味ではありません。ページの仮想RAMは再読込で消えます。"]
  ],
  handheld: [
    ["RST-L · Nintendo GameBoy p.6", "https://resources.german.lsa.umich.edu/wp-content/uploads/2018/09/gameboy.pdf#page=6", "大学サイト掲載の機能ブロック図を参照。キー、処理部、表示、音の関係を示します。処理部を一つにまとめ、信号の時系列と実装位置を省略しています。"],
    ["UC Berkeley · Speaker Laboratory / Introduction", "https://cse.ssl.berkeley.edu/lessons/indiv/regan/speakerlab.html", "スピーカーは電気信号を振動に変えて音を生みます。教材は経路の表示だけです。"]
  ],
  systems: [
    ["任天堂 · ゲームボーイアドバンスSP / 本体の特徴", "https://www.nintendo.co.jp/n08/hardware/gbasp/index.html", "折りたたみと充電池の採用が対象です。充電制御の配置、角度、配線は説明用の仮定です。"],
    ["任天堂 · ニンテンドーDS / 本体紹介", "https://www.nintendo.co.jp/ds/series/ds/index.html", "下画面のタッチ機能と二画面構成。0〜100の座標と上画面への反映は独自の例です。"],
    ["任天堂 · ニンテンドー3DS LL 取扱説明書 2014-05-13 p.26", "https://www.nintendo.co.jp/support/3ds/pdf/3dsllmanual_20140513.pdf#page=26", "上画面の両眼視差の考え方をLLの資料で比較。二つの点は原理図で立体映像ではありません。型番間の内部構成の一致は未確認です。"],
    ["Nintendo · Tabletop mode / Using the console", "https://www.nintendo.com/en-gb/Support/Nintendo-Switch/Usage/Play-Modes/Tabletop-mode/Tabletop-mode-1198187.html", "着脱式操作部の例。分離後の光る線は論理上の情報伝達です。無線方式・回路・全機種への適用は検証していません。"]
  ],
  catalog: [
    ["sin1’s studio · 電子部品3Dライブラリ 1.12.1 / 等級・ライセンス", "https://github.com/sin1n24/electronic-parts-3d/tree/40c7296051fd1ee626f991acef19d4bb45092a8c/", "CC BY 4.0。未実測・非公式。A/B/Cは寸法根拠の区別。電気特性や安全性の評価ではありません。原本と変換情報は各詳細を参照してください。"]
  ]
};

export function installSources(topic) {
  const dialog = document.createElement("dialog");
  dialog.style.cssText = "background:#11263b;color:white;border:1px solid #43748a;border-radius:18px;width:min(680px,94vw);max-height:85dvh;overflow:auto;line-height:1.65";
  dialog.setAttribute("aria-label", "教材の根拠と制約");
  function add(tag,text) {
    const element=document.createElement(tag);
    element.textContent=text;
    dialog.append(element);
    return element;
  }
  add("button","閉じる").onclick=()=>dialog.close();
  add("h2","出典と模型の限界");
  add("p","仮想低電圧教材限定。家庭用AC・商用電源・実配線は対象外。実機の安全性は判断できません。");
  if(document.querySelector("#spread")) {
    add("strong","分解は画面上の模型のみ。実機や電池を分解しないでください。");
  }
  if(topic==="board"){
    add("strong","逆向きのLEDが消えても安全とは限りません");
    add("p","逆電流がほぼゼロなら抵抗の電圧降下もほぼゼロ。LEDに約9 Vがかかり得ます。比較例 WP3A8GD の逆電圧の絶対最大定格は5 Vです。SparkFunの「逆向きでも壊れない」という説明は一般化できません。降伏後の挙動は計算しません。");
    add("strong","20 mAは模型の警告境界");
    add("p","順方向は抵抗全体で P = 7 V × 電流(A)。100 Ωで70 mA、0.49 Wです。仮に定格0.25 Wの抵抗1本なら超過します。330 Ωで約0.15 W、470 Ωで約0.10 W。各抵抗の消費電力 I²R を丸める前に、1本ごとの仮定0.25 Wと比べます。実際の許容電力や温度は判定しません。");
    add("strong","白い盤の読み方");
    add("pre","仮想の1枠   ●─●   ●─●\n実物の一例 ●─●─●─●─●  ║  ●─●─●─●─●").style.cssText="font-size:clamp(10px,3vw,15px);white-space:pre-wrap";
    add("p","上図は向きをそろえた接続群の比較です。盤面は12枠で左右に縦2穴ずつ。金属片を短くして接続を追いやすくしました。内部接続の同じ番号は同じネットです。線や閉じたスイッチでつなぐと番号は変わります。交差だけでは接続されません。");
    add("p","電池9 V、LED順電圧2 V、警告境界20 mAは仮定です。逆方向の漏れ、発熱、故障、電源内部抵抗は計算しません。点灯はこの模型の表示です。実際の脚と仮想端子の対応は未確認です。");
  }
  add("p","2026-12-29 初版 dd29996。Codexが作成し別のCodexが要旨を照合。Claudeが同版の一部を独立照合。Claudeが #29 d0604bc の6点の修正を確認。AN3407、大学のGameBoy資料、Arduino本文と実機は未確認。専門家確認なし。図面全体・型番別実装は未確認。外部資料には通信が必要です。");
  for (const [name,url,summary] of sources[topic]) {
    const a=add("a",name);
    a.href=url;a.rel="noopener noreferrer";a.target="_blank";
    add("p",summary);
  }
  document.body.append(dialog);
  const open=document.createElement("button");
  open.textContent="根拠";
  open.setAttribute("aria-label","教材の根拠と制約");
  open.onclick=()=>dialog.showModal();
  document.querySelector("header").append(open);
}
