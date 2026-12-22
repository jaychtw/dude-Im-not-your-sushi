# Dude, I'm NOT Your Sushi!

> Take your furry paws off me!

The third Jolly Chubby Studio **Dude** racer. Seven rivals. A 1,200-metre run from the river mouth to Crystal Shallows. You have 110 seconds of daylight.

### Play

Choose Sockeye, Chinook, Silver Coho, Pink Salmon or White Sturgeon. Click a swimmer or use the arrows. Drag the main swimmer to inspect it. Select **Swim Upstream!** to race. Switch between English and Traditional Chinese with 繁 / EN.

| Action | Keyboard | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Choose a fish | Left / Right or 1–5 | Tap a fish or swipe | LB / RB |
| Start / confirm | Enter | Tap | A |
| Swim upstream | Hold Up or W | Hold Swim | Hold RT |
| Steer | Left / Right or A / D | Direction buttons | Left stick or D-pad |
| Tail-whip leap | Space | Leap | A |
| Dive | Down or S | Dive | B |
| Auto swim | R | Auto Swim | Y |
| Pause / resume | Esc or P | Pause | Start |
| How to play | H | ? | X |
| Sound / fullscreen | M / F | Speaker / expand | — |

Auto swim starts on touch devices by default. With auto swim on, hold the swim input to rest. Tap leap for a quick hop. For height, start charging about 20 m before a waterfall. Release to leap or keep holding until the charge launches you. If a bear grabs you, tap repeatedly to break free.

- Follow another fish to conserve stamina. Swim into turquoise pools for a refill and a short burst.
- Dive under lures, nets, floating logs and eagles. Go round boulders or jump over them.
- At Bear Falls a close call earns an extra 250 points. A missed jump gets a short recovery assist if you keep swimming.
- At the dam, stay left for a slower stamina refill or leap over the spillway to the right.
- Reach the shallows before sunset. First across wins. Your fastest time and preferences stay in this browser when local storage is available.

### 離線遊玩

選好泳將後按 Enter 出發。按住 ↑ 逆流而上，← → 轉向，↓ 下潛，空白鍵蓄力跳躍。按 R 切換自動游泳。觸控裝置預設自動前進，按住「休息」可回復體力。跟在對手身後能省力，游入發光的回流區可加速。遇到熊掌連按跳躍掙脫。大壩左側的魚道能回復體力，右側則能跳過溢洪道加速。日落前第一個抵達水晶淺灘就贏了。

### Local build and verification

Open the self-contained HTML file in a WebGL browser, or serve this directory as a static website. Node.js 22 or newer builds the offline edition without installing packages.

~~~sh
node tools/pack.cjs
node --test tests/*.test.cjs
~~~

The browser check in this branch uses Chrome and playwright-core. It exercises the packed file on desktop and a portrait touch viewport. For a local run with Chrome installed, install playwright-core 1.56.1 as a development dependency and run `node tests/browser.cjs`.

The renderer uses Three.js r128, a reflected scene pass, a wave and foam shader, articulated fish, batched banks, animated wildlife and particle spray. A fixed-step simulation drives controls, AI and collisions. The score **Against the Water** and all effects are synthesized using Web Audio. The game runs locally with no analytics or network dependencies.

### Credits

Jolly Chubby Studio. Three.js (MIT), Barlow Condensed and Space Grotesk (SIL OFL), with licenses in `vendor/` and in the offline build. The menu pool, carved title and sky were produced with built-in image generation. See [art direction](art/README.md). All swimmers, hazards, rapids, banks, gauges and effects are drawn at runtime.
