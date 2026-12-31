# FloatStagger

[Open FloatStagger · 在线体验](https://loaff123.github.io/floatstagger/)

Four stitches in yarn A at the end of one round and four more at the start of the next leave an eight-stitch float in yarn B. Checking the rounds separately misses it.

FloatStagger plans where to catch the unused yarn on a **two-colour circular chart**. It finds the fewest catches that respect your float limit, pins and blocks. Then it tries to keep catches apart on successive turns. On the included 72-stitch cuff, all three methods use 82 catches. The alignment score falls from 66 for late catches and 59 for even spacing to 0. This measures geometry only. Swatch to check tension and show-through.

## Try a chart

With Node.js 22.18+ run `node cli.mjs` for the original Winter stars chart. No install is needed. For the editor run `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/). Use a current browser with ES modules, BigInt and JSON parse source support. All computation stays in the tab.

1. Choose **Across the marker**, then **Blocked join**. Clear the block at the first stitch of round 2 to repair the impossible span.
2. Choose **Four-star cuff**. Change the maximum free stitches, pin a catch, block a site, or flip a colour. Arrow keys move the cursor. Enter or Space edits. Select a round for per-yarn instructions. Zoom or scroll a wide chart.
3. Print the SVG at a comfortable scale. Save JSON before leaving. Paste that report to recover the input and recompute the plan. Pasting plain A/B rows clears locks. Reload starts over.

## Reproduce

```sh
echo '{"rows":["AABBAAAA","AAAABBAA"],"limit":4,"on":[],"off":[]}' | node cli.mjs -
node cli.mjs --example > stars.json
node cli.mjs stars.json > report.json
node cli.mjs --verify report.json
node cli.mjs --svg stars.json > chart.svg
echo '{"input":{"rows":["AABBAAAA","AAAABBAA"],"limit":4,"on":[],"off":[]},"catches":[9]}' | node cli.mjs --audit
```

The first example gives `status="exact"`, `plan.catches=[8]`, longest float 4, score 0 and two optimal masks. The last tests the other solution. Audit checks feasibility and calculates metrics. Verify compares every report field with deterministic replay. Invalid input or a failed check exits nonzero. A valid but impossible problem returns a JSON witness. Chart input is UTF-8 up to 2 MiB, report verification up to 16 MiB. Use plain integer literals and unique keys.

- Supply every stitch of each round, including repeats. Enter 1–100 equal rows of 6–200 A/B letters as viewed, top first, left to right. Knit from the bottom right, right to left, moving up after each round.
- `on` requires and `off` forbids catches. ID 1 is the first stitch worked. IDs continue across the marker. At a catch the active yarn is knit and the other is trapped. Carry both throughout and secure both immediately before and after this chart.
- `limit` is 1–12 consecutive unsecured stitches. No universal value suits every yarn or gauge. Flat knitting, shaping, colour drops, and cyclic repeats between the final and first rounds are outside this model.
- For width W, catch pairs separated by W cost 2, those separated by W ± 1 cost 1. Lower is better. `exact` proves both objectives and gives a decimal string count of optimal masks. `limited` proves only the minimum catch count and returns the better baseline with unknown tie count. `impossible` identifies a continuous blocked run. See [method and evidence](REPORT.md).

Run `sh tests/run.sh` with Node and Python 3.10+ (standard library). To include benchmarks and Chromium checks run the commands below on Linux. Set CHROMIUM if the executable is elsewhere. Results go to dist/. See [recorded results](evidence/). Original code and patterns are [MIT licensed](LICENSE).

```sh
npm ci --ignore-scripts --no-audit --no-fund
CHROMIUM=/usr/bin/chromium BENCH=1 BROWSER=1 sh tests/run.sh
```

## 简体中文

上一圈末尾和下一圈开头如果各连续织 4 针 A 线，背面的 B 线就会跨过 8 针。逐行检查会漏掉这段浮线。FloatStagger 沿实际圈织顺序安排带线点，先保证使用最少次数，再尽量错开相邻圈的位置。示例四星袖口每圈 72 针，三种方法都需带线 82 次。推迟带线、均分带线和本方案的对齐分数分别为 66、59、0。分数只描述位置，实际松紧、勾挂和透色要织小样确认。

使用 Node.js 22.18 以上版本，执行 `node cli.mjs` 即可离线计算冬日星纹。用上方 Python 命令启动静态页面，在现代浏览器中切换至简体中文。试选“跨圈冲突”，用禁用工具再点一次第 2 圈第 1 针解除限制。选择“四星袖口”后可换色、指定或禁用带线、缩放及逐圈跟织。方向键移动，回车或空格编辑。离开前保存 JSON，粘贴回来即可按原有标记重新计算。纯文本粘贴会清除标记，刷新会重置。SVG 可供打印。

图解从上到下输入 1–100 行，每行从左到右 6–200 个 A/B，需展开整圈。实际从右下角开始，每圈从右往左、逐圈向上，针号从 1 跨圈连续递增。on 强制带线，off 禁止带线，limit 限制连续未固定的针数，范围 1–12。两根线全程随织，图解前后固定两线。暂不覆盖片织、加减针、断线或末圈回接首圈。

每圈 W 针时，两个带线点间隔 W 计 2 分，间隔 W ± 1 计 1 分。分数越低越好。exact 给出双目标最优解及并列方案数。limited 仅保证带线次数最少。impossible 给出导致无解的连续禁用区间。上方首个命令的结果为第 8 针带线，最长浮线 4 针，另一个最优点在第 9 针。用 --audit 检查自选点，用 --verify 复验完整报告。执行 `sh tests/run.sh` 复现核心测试，性能和浏览器验证见上方命令。[技术报告](REPORT.md) · [实测记录](evidence/) · [MIT 许可](LICENSE)
