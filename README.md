# 抖音小站实验室

2026-12-23 · 独立观察，非官方项目

## 给阿姨一杯卡布奇诺

<img src="previews/grind.png" width="31%" alt="手摇磨豆"> <img src="previews/extract.png" width="31%" alt="观察双股萃取液，控制停泵时机"> <img src="previews/cat.png" width="31%" alt="小猫可可粉图案">

下载并解压[仓库 ZIP](https://github.com/wangqingyi98/douyin-xiaozhan-lab/archive/refs/heads/main.zip)，打开 [games/cappuccino/index.html](games/cappuccino/index.html)。从磨豆开始做一整杯，或点顶部「拉花」直接练习。右上角可以开关音效。

### 亲手做一杯

| 步骤 | 操作 | 观察什么 |
|---|---|---|
| 磨豆 | 顺时针转动手柄，也可以按住下方按钮代转 | 磨到 18 g 后进入压粉 |
| 压粉 | 按住粉锤，看压力进入目标区间后松手 | 试着停在 15 kg 附近，压得越紧，下一步流速越慢 |
| 萃取 | 点一下开泵，再点一下停泵 | 目标是 36 g，停泵后还会滴下约 1 g |
| 打奶泡 | 按住奶面浅打进气，进气接近 90% 时往下拖动，形成旋涡 | 尝试在 60–65 °C 松开，奶泡状态会影响铺展 |
| 拉花 | 在杯内按住注奶，拖动改变落点。用高度滑杆控制奶缸，触屏上可用另一根手指调整，电脑可直接用鼠标滚轮 | 高位绕圈混匀，降到杯面附近慢推铺白，再提壶快速穿过图案收线 |

### 换个图案

- **经典演示**　点「图案 / 上传」，选爱心、郁金香或麦穗。点杯面开始、暂停或继续。
- **可可粉模板**　选小猫、小狗、玫瑰等图案，沿着杯面的浅色轮廓来回扫动，撒上可可粉。
- **自选图片**　点「从本机选图」，选择 PNG、JPG 或 WebP。拖动取景，放大到只留下头像，调整深浅，按需勾选「只提取轮廓」或「反色」。点「用这张图」后在杯面撒粉。图片仅在本机处理。
- **保存**　完成后点「出杯」，再点「保存杯面」下载 PNG。直接从文件夹打开时，导出的杯面使用简洁的瓷盘背景。单文件版或 HTTP 服务下保留完整木桌场景。

<img src="previews/pour.png" width="31%" alt="高位注奶时杯内出现回流"> <img src="previews/bloom.png" width="31%" alt="低位推开奶泡"> <img src="previews/heart.png" width="31%" alt="提壶收线后的爱心">

器具和咖啡台使用 AI 生成的写实素材。杯面用 Canvas 2D 的 300 × 300 网格近似表现奶流扩散和油脂回流。重量、温度、压力和时间是游戏参数。以下命令在仓库根目录执行，打包时请指定全新的输出路径。浏览器测试依赖 Python Playwright 和 Chrome。

~~~sh
python tools/bundle_coffee.py cappuccino.html
python skills/douyin-xiaozhan/scripts/preflight.py games/cappuccino --zip dist/cappuccino.zip
python tests/coffee.py
python tests/patterns.py
python tests/coffee_motion.py
~~~

## 洗毯日记 · 加料版

<img src="previews/recipe.png" width="31%" alt="五种加料在虎头毯上的纹理"> <img src="previews/rinse.png" width="31%" alt="冲泥玩法初版画面"> <img src="previews/dry.png" width="31%" alt="吸干玩法初版画面">

点上方道具，再点或拖过地毯来加料。松手后自动切回清洁工具。扫过配料会触发不同的粒子和清洁范围，试试在同一张毯子上用四种以上的材料。

| 虚构道具 | 游戏反馈 |
|---|---|
| 小苏打 | 撒一层细颗粒，冲洗时扬起白色碎屑 |
| 牙膏 | 挤出双色膏体，刷开薄荷色泡沫 |
| 洗洁精 | 铺出琥珀色液滴，激起大泡泡 |
| 跳跳糖 | 彩色颗粒弹跳，扫过时扩大清洁范围 |
| 珍珠奶茶 | 倒下奶茶和珍珠，扫出滚动的深色小球 |

这些互动是游戏特效，不能作为实际清洁或混用材料的依据。

[下载仓库 ZIP](https://github.com/wangqingyi98/douyin-xiaozhan-lab/archive/refs/heads/main.zip)，解压后双击 [games/carpet-wash/index.html](games/carpet-wash/index.html)。无需安装依赖或连接网络。

- 拖动水枪冲开泥层，转动刷盘铺满泡沫，再用刮板吸干。每一步清理到约 95% 时自动切换工具。
- 轻点地毯可横扫所在行。点下方亮起的工具或按空格，自动清扫遗漏较多的一行。
- 右上角可开启合成音效。双箭头会重置当前进度并切换虎头毯和几何花毯。

用 Canvas 2D 叠加程序生成的绒面、污泥与泡沫纹理，按拖动方向改变绒毛明暗，在网格上模拟泥水向下流动。洗毯与咖啡均为浏览器版本，尚未接入抖音 SDK 或完成抖音真机验证。

### 开发与测试

以下命令从仓库根目录执行。打包使用 Python 3.10+ 标准库，需选择新的输出路径。浏览器测试需要 Python Playwright 和 Chrome。Windows 可用 py 代替 python。

~~~sh
python tools/bundle_carpet.py carpet-wash.html
python skills/douyin-xiaozhan/scripts/preflight.py games/carpet-wash --zip dist/carpet-wash.zip
python tests/carpet.py
~~~

纹理已经随游戏提供。如需修改花样，可安装 NumPy、Pillow 和 OpenCV 后运行 [tools/render_rugs.py](tools/render_rugs.py)，该脚本会重绘并覆盖四张 WebP 纹理。

## 选题库

[查看 61 个游戏选题与 15 个 Steam 机制参考](research/game-ideas.md)。按首次操作、反馈和复玩动机整理，含首轮选题顺序及验证方法。

## 水杯极限挑战

<img src="water-cup.png" width="260" alt="水杯极限挑战竖屏截图，水流正在注入杯子">

[下载仓库 ZIP](https://github.com/wangqingyi98/douyin-xiaozhan-lab/archive/refs/heads/main.zip)，解压后用浏览器打开 [games/water-cup/index.html](games/water-cup/index.html)。无需联网或编译。点击画面或按空格停水，越接近红线越好。溢出不计分，再点一次换杯。右上角可开关提示音。

八种杯型轮换，也可从底部菜单选杯并重新注水。首局慢速，后续随机流速。沿杯身逐层累加截面积来估算水位，杯身越窄水位升得越快。成绩以虚拟杯高 120 mm 计算，取一位小数。波纹只用于显示。浏览器允许本地存储时会记住最佳成绩。

![五种异形杯与直筒杯在相同容量比例下的水位](cups.png)

当前是独立 H5 试玩版。抖音 SDK、推荐流与详情切换、官方校验和真机预览仍待授权后验证。

## Codex Skill

将 [skills/douyin-xiaozhan](skills/douyin-xiaozhan/SKILL.md) 整个目录复制到个人 Codex 技能目录或项目的 .agents/skills/ 下，在新会话中尝试以下请求。

> 用 $douyin-xiaozhan 检查 games/water-cup 的离线资源和单击玩法，打一个本地试玩包，列出还需要在抖音真机验证的部分。

从仓库根目录运行，使用 Python 3.10 或更新版本。输出路径需未被占用。Windows 可将 python 换为 py。

~~~sh
python skills/douyin-xiaozhan/scripts/preflight.py games/water-cup --zip dist/water-cup.zip
python tests/preflight.py
~~~

浏览器回归测试需要 Python Playwright 和 Chrome，运行 python tests/game.py。覆盖四种视口、静音切换、触屏停水、防误触、空格重玩、八种杯型的水位与选杯操作、接近满杯、模拟后台恢复、溢出和纪录持久化。

本技能提供开发与自测流程。平台操作依赖[抖音官方工具](https://creator.douyin.com/doubridge/interact_bridge_cli/install.md)，本地预检不代表官方通过。

## 早期观察

**值得用一个周末测试互动内容的吸引力。靠它稳定赚钱，还缺付费和复访数据。**

## 一次点击能说明什么？

下载仓库并用浏览器打开 [index.html](index.html)，无需安装依赖。等暗月遮住太阳时点一下，看看两者中心差多少。可以用空格键操作。页面离线运行，不采集数据。它是浏览器原型，未接入抖音 SDK，也未在平台提审。

## 对原帖的判断

[睿奇 Re7 的长文](https://x.com/Re7_AI/status/2135545420210466955)把制作、分发、关注和收入串在了一起。四步的证据强度差别很大。

| 环节 | 目前的证据 | 仍需验证 |
| --- | --- | --- |
| 制作 | [官方 CLI 指南](https://creator.douyin.com/doubridge/interact_bridge_cli/install.md)确认有创作工具和授权流程 | 从原型到适配、测试、过审的总工时。文中的 20 分钟缺少过程记录 |
| 分发 | [活动报道](https://www.aixq.cc/93114.html)提到推荐页、搜索和主页等入口，以及 12 月 15 至 30 日的流量扶持 | 参加活动能获得多少曝光、多少来自自然推荐。具体额度与资格请核对[活动问卷](https://wj.toutiao.com/q/v2/7718242494895423514/E4D2M689/1d90/#) |
| 关注 | [12 月 20 日的观察记录](https://www.sina.cn/news/detail/5378261519434233.html)称约 25 小时内账号有 8.7 万粉丝，同时发过两款游戏和三条宣传视频 | 缺初始粉丝数、单条归因、投放记录和同批作品的中位数。不能据此推算单款游戏净增十万粉的概率 |
| 收入 | [同期报道](https://www.itsdw.cn/news/63924.html)称收益评估机制尚未公布。原帖也说明 DOU+ 用于加热 | 兴趣卡和小站是不同产品。接口线索无法证明小站何时开放分成、谁能拿到钱 |

### 最容易误读的信号

一次点击可能来自好奇。能把一局玩完说明操作和反馈有效。隔天还来找同类作品，才更接近持续需求。如果最终想卖工具，最好把工具本身最有价值的一步做成互动，观察用户是否提出具体的重复使用场景。解压游戏的关注量很难回答这个问题。

## 第一轮实验

1. 约 5 位没见过作品的人静音试玩，不介绍玩法，记录谁能在 3 秒内主动点击。这个小样本只用于发现理解障碍。
2. 对比两个版本。保持速度和难度相同，A 版显示瞄准提示，B 版只用光环引导。先在本地分组测试，避免重复投稿。若首击少，先改提示。若首击多但很少再玩，先改结果反馈。
3. 获得资格后，对照[创作手册](https://bytedance.larkoffice.com/wiki/P0Xpw9opjiWSTGkRJAwcQGHhneo)核实手势、安全区、生命周期和更新限制，再到[创作门户](https://creator.douyin.com/doubridge)预览。用[记录表](experiment.csv)分别记录自然流量与加热流量，后台无法区分的标为未知。缺失数据留空。
4. 比较同一时间窗口内的首击率（首击人数 / 曝光人数）、重玩率（至少玩两局人数 / 完成首局人数）和每千曝光新增关注。只有能归因到该作品的关注才计入。若只有曝光次数，单列次数口径，避免与人数混算。

继续投入的条件是后续同题材作品也能吸引用户主动再玩或回来。若目标是商业化，再单独记录实际回款、制作工时和投放费用。平台赠送的流量额度不计入现金收入。
