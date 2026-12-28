# 初回3D電子部品素材

2026-12-28 初回8種。公式ライブラリのSTEP原本と変換済GLBをセットで収録する。追加費用なし。全量ライブラリは取得していない。

| ID | 部品 | 出典 | 素材ライセンス |
|---|---|---|---|
| battery | 9V電池 | Adafruit CAD Parts | MIT |
| switch | タクタイルON/OFFスイッチ | Adafruit CAD Parts | MIT |
| led | 3mm 緑LED | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |
| resistor | アキシャル抵抗 | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |
| capacitor | 0805 SMDコンデンサ | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |
| diode | DO-35ダイオード | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |
| potentiometer | 3296Wトリマー（ギター用のポットそのものではない） | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |
| jack | 3.5mmジャック（6.35mmギター端子ではない） | KiCad 8.0.9 | CC BY-SA 4.0 + KiCad例外 |

## 利用と出典

- [manifest.json](manifest.json)：個別出典URL、ライセンス、STEPとGLBのSHA256、メッシュ寸法、ポリゴン数、端子検証状態。
- `source/` は未改変STEP原本。 `glb/` は原本を色付きメッシュへ変換したWeb表示用素材。変更内容はSTEP→GLB、三角形メッシュ化、メートル単位・Y-upへの軸変換のみ。元ファイルの原点を保ったため、配置基準点をアプリ側のデータで指定する。
- Adafruit Industriesのモデルは [MIT原文](licenses/Adafruit-MIT.txt) を保持。
- KiCadの提供モデルは [KiCadライセンス原文](licenses/KiCad-license.md)、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode) および [KiCadライブラリ利用条件](https://www.kicad.org/libraries/license/) に従う。元著作者の表示（kicad StepUp等、STEPヘッダー内を保持）と出典・改変情報を残す。部品集の再配布は例外の対象外なので、原本及び変換物を同条件で提供する。アプリ本体の著作物とは別に管理する。
- ライセンス表記が矛盾していたTHTコンデンサは不採用とし、明示CC BY-SAの0805を選択。

## 検証・制約

- 全8件のSTEPをOpen CASCADEで読み込み、色付きglTF 2.0（GLB）へ変換。GLBヘッダ、メッシュ・材料・SHA256を検証。
- Blenderのヘッドレス環境で全8件インポート成功、モデル寸法を元のメッシュ寸法と比較し各軸0.1mm未満の差で一致。Webビューアでの描画・端子接続は次の実装工程。
- 形状は電気的なモデルではない。端子位置・極性・定格・SPICE特性は未登録、未検証。回路計算や実物の安全性は保証しない。
- ブレッドボード・ジャンパー線、ギター用6.35mm端子・実寸ポット、ブレーカー内部の模式図は後続で取得候補を探す。
