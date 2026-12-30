# Circuit Builder Android 試用版

Android 15 のエミュレーターで実際に起動した画面です。左から教材選択、見本の2段階目、JSON読込後の作業台です。

<img src="home.webp" width="30%" alt="電子工作クエスト"> <img src="edit.webp" width="30%" alt="スイッチの配置"> <img src="restored.webp" width="30%" alt="復元後のLED回路">

PC 幅の Chromium で同じ APK の assets/index.html を直接開き、全7段階を進めた画面です。21.2 mA は教材の計算値です。実配線の安全判定には使えません。

![330Ωで模型の警告境界を超えた画面](desktop.webp)

## 作成と導入

- Linux、JDK 17、Node 22、Python 3、OpenSSL、zip、Android SDK 35 と Build Tools 35.0.0 を用意し、ANDROID_HOME を設定します。リポジトリ直下で次を実行します。

```sh
npm ci --ignore-scripts
npm run test:ci
bash android-trial/build-trial.sh
adb install CircuitBuilder-0.1.0-trial.apk
```

- ビルド対象はコミット済み HEAD です。端末で直接開く場合は信頼できるビルドの SHA-256 と署名を確認し、標準インストーラーで承認してください。Android 8 以上で最新の WebView、WebGL 2 と import maps が必要です。実機と旧端末は未検証です。
- io.github.tkwebse.circuitbuilder.trial / 0.1.0-trial (1)。稲妻は仮アイコンです。毎回別のデバッグ鍵で署名します。別ビルドを上書きできません。削除で進捗と保存内容が消えるため、必要な回路は先に「保存・読込」からJSONを書き出し、ファイルを確認してください。進捗はJSONに含まれません。
- 架空の教材専用です。「このブラウザ」はアプリ内のローカル保存です。JSONは端末のファイル選択画面から最大2 MiBまで扱えます。信頼できる教材だけを選択してください。要求権限なし、外部リンク・通信・同期・バックアップなし。
- [初回検証](https://github.com/TKWebSE/circuit-builder/actions/runs/52853672196) で既存14テスト、署名v2/v3、DeployDock の固定契約、見本の進捗再開とJSONの往復を確認しました。正式版の比較値は試験用の仮値です。正式署名や配布承認を証明しません。通常のCIは画面記録のみを1日保持します。
