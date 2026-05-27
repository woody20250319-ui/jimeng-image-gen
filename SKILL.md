---
name: jimeng-ai
description: >
  即梦 AI 图片生成技能。支持两个模型：
  
  1. Seedream 5.0 Lite（doubao-seedream-5-0-260128）—— 高质量文生图，同步返回
  2. 即梦图片4.6（jimeng_seedream46_cvtob）—— 文生图/图生图
  
  触发场景：
  - "帮我生成一张图片：..."
  - "用即梦画一张 16:9 的科技感壁纸"
  - "画一张城市更新概念效果图"
  - "生成一组表情包"
  - "4K 高清图片生成"
  - "把这张图的背景换成星空"
  
  环境变量：
  - Seedream 5.0: ARK_API_KEY
  - 即梦4.6: JIMENG_ACCESS_KEY + JIMENG_SECRET_KEY
  API 详情见 references/api.md。
metadata:
  openclaw:
    emoji: "🎨"
    requires:
      bins:
        - node
      env:
        - JIMENG_ACCESS_KEY
        - JIMENG_SECRET_KEY
    primaryEnv: JIMENG_ACCESS_KEY
---

# 即梦 AI 图片生成

支持两个图片生成模型：

## 模型一：Seedream 5.0 Lite（推荐）

> model: `doubao-seedream-5-0-260128`
> 脚本: `scripts/seedream.mjs`
> 环境变量: `ARK_API_KEY`
> 同步API，无需轮询

### 快速使用

```bash
# 文生图（2K，默认）
node {baseDir}/scripts/seedream.mjs generate --prompt "赛博朋克城市夜景，霓虹灯，雨天"

# 4K 高清
node {baseDir}/scripts/seedream.mjs generate --prompt "星空下的雪山" --size 4K --save ./output.jpg

# 自定义宽高
node {baseDir}/scripts/seedream.mjs generate --prompt "建筑效果图" --width 2560 --height 1440 --save ./output.jpg

# 生成多张
node {baseDir}/scripts/seedream.mjs generate --prompt "可爱猫咪" --n 3 --save ./cats.jpg

# 无水印
node {baseDir}/scripts/seedream.mjs generate --prompt "风景画" --watermark false --save ./output.jpg
```

### 参数

| 参数 | 说明 |
|------|------|
| `--prompt` | 提示词（必选），中英文均可，支持详细描述 |
| `--size` | 分辨率预设：1K / 2K / 4K，默认 2K |
| `--width` + `--height` | 精确宽高（优先于--size） |
| `--n` | 生成数量，默认 1 |
| `--watermark` | 水印：true/false，默认 true |
| `--response-format` | 返回格式：url / b64，默认 url |
| `--save` | 保存路径 |

### 特点
- 质量高，效果好
- 同步返回，无需等待轮询（5-30秒）
- 支持非常详细的prompt
- 支持自定义宽高
- 适合最终成品图片

---

## 模型二：即梦图片 4.6

> req_key: `jimeng_seedream46_cvtob`
> 脚本: `scripts/jimeng.mjs`
> 环境变量: `JIMENG_ACCESS_KEY` + `JIMENG_SECRET_KEY`
> 异步API，需轮询

### 快速使用

```bash
# 文生图（2K 自动比例）
node {baseDir}/scripts/jimeng.mjs generate --prompt "赛博朋克城市夜景" --ratio 16:9

# 图生图（换背景）
node {baseDir}/scripts/jimeng.mjs generate --prompt "把背景换成星空" --image-url "https://..." --scale 0.7

# 字体设计模式
node {baseDir}/scripts/jimeng.mjs generate --text "618大促" --color 橙色 --illustration "购物车,礼盒" --ratio 4:3

# 强制单图（省钱）
node {baseDir}/scripts/jimeng.mjs generate --prompt "一只猫" --force-single --save ./cat.png
```

### 参数

| 参数 | 说明 |
|------|------|
| `--prompt` | 提示词，最长 800 字符 |
| `--text` | 字体设计模式：图片上显示的文字 |
| `--ratio` | 比例预设：16:9、4:3、1:1、16:9-4k 等 |
| `--width` + `--height` | 精确宽高 |
| `--image-url` | 参考图 URL（图生图） |
| `--scale` | 文本影响强度 0~1 |
| `--force-single` | 强制只生成 1 张 |
| `--save` | 保存路径 |

### 特点
- 支持图生图（参考图+prompt）
- 支持字体设计模式
- 异步接口，需1-2分钟

---

## 选型建议

| 场景 | 推荐模型 | 原因 |
|------|---------|------|
| 高质量效果图 | Seedream 5.0 | 质量更好，同步返回快 |
| 建筑渲染/规划图 | Seedream 5.0 | 支持详细prompt |
| 图生图（换背景） | 即梦4.6 | 支持参考图+scale控制 |
| 字体设计 | 即梦4.6 | 专用字体设计模式 |
| 快速出图 | Seedream 5.0 | 同步返回（5-30秒） |

## 注意事项

- **计费**：两个模型分别计费
- **图片URL有效期**：即梦4.6为24小时，Seedream 5.0为24小时
- **水印**：Seedream 5.0默认有水印，加 `--watermark false` 去除
- **内容审核**：敏感内容会被拦截，修改prompt后重试
- **并发**：即梦4.6同时只能1个任务；Seedance 5.0支持并发

## API 详情

见 [references/api.md](references/api.md)
