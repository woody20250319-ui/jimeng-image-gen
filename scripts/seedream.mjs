#!/usr/bin/env node
/**
 * Seedream 5.0 Lite 图片生成脚本 v1.0
 * 基于火山方舟(ARK) doubao-seedream-5-0-260128 模型
 * 
 * 支持能力：
 *   - 文生图（高质量，支持中英文长prompt）
 *   - 多种分辨率：1K / 2K / 4K
 *   - 自定义宽高
 *   - 同步返回（无需轮询）
 * 
 * 用法:
 *   node seedream.mjs generate --prompt "描述"
 *   node seedream.mjs generate --prompt "描述" --size 4K
 *   node seedream.mjs generate --prompt "描述" --width 1920 --height 1080
 *   node seedream.mjs generate --prompt "描述" --size 2K --save ./output.jpg
 *   node seedream.mjs generate --prompt "描述" --watermark false --n 2
 * 
 * 环境变量: ARK_API_KEY
 */

import fs from "fs";
import https from "https";
import { URL } from "url";

const ARK_API_KEY = process.env.ARK_API_KEY;
const MODEL = "doubao-seedream-5-0-260128";

// ─── HTTP helper ────────────────────────────────────────────────────────────────

function httpsRequest(method, urlPath, headers, body = null) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: "ark.cn-beijing.volces.com",
      path: urlPath,
      method,
      headers: { ...headers },
    }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
    });
    req.on("error", reject);
    if (body) req.write(typeof body === "string" ? body : JSON.stringify(body));
    req.end();
  });
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const follow = (u) => {
      const mod = u.startsWith("https") ? https : require("http");
      mod.get(u, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return follow(res.headers.location);
        }
        res.pipe(file);
        file.on("finish", () => { file.close(); resolve(); });
      }).on("error", (err) => { fs.unlink(dest, () => {}); reject(err); });
    };
    follow(url);
  });
}

// ─── Generate image ────────────────────────────────────────────────────────────

async function generate(args) {
  if (!ARK_API_KEY) {
    console.error("❌ 错误: 未设置环境变量 ARK_API_KEY");
    console.error("   export ARK_API_KEY=your-api-key");
    process.exit(1);
  }

  const prompt    = args.prompt;
  const size      = args.size || "2K";
  const width     = args.width ? parseInt(args.width, 10) : undefined;
  const height    = args.height ? parseInt(args.height, 10) : undefined;
  const n         = parseInt(args.n || "1", 10);
  const watermark = args.watermark !== "false"; // default true
  const savePath  = args.save || null;
  const responseFormat = args["response-format"] || "url";

  if (!prompt) {
    console.error("❌ 错误: 需要提供 --prompt 参数");
    process.exit(1);
  }

  console.log("🎨 Seedream 5.0 Lite 图片生成");
  console.log(`   提示词: ${prompt.substring(0, 100)}${prompt.length > 100 ? "..." : ""}`);
  if (width && height) {
    console.log(`   分辨率: ${width}×${height}`);
  } else {
    console.log(`   分辨率: ${size}`);
  }
  console.log(`   生成数量: ${n}`);
  console.log(`   水印: ${watermark ? "是" : "否"}`);

  // Build request body
  const body = {
    model: MODEL,
    prompt,
    sequential_image_generation: "disabled",
    response_format: responseFormat,
    size: (width && height) ? `${width}x${height}` : size,
    n,
    stream: false,
    watermark,
  };

  // Submit (synchronous API, returns immediately)
  console.log("\n📤 生成中...");
  const res = await httpsRequest("POST", "/api/v3/images/generations", {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${ARK_API_KEY}`,
  }, body);

  const data = JSON.parse(res.body);

  if (data.error) {
    console.error(`❌ 生成失败: ${JSON.stringify(data.error)}`);
    process.exit(1);
  }

  if (!data.data || data.data.length === 0) {
    console.error(`❌ 未返回图片数据: ${res.body.substring(0, 500)}`);
    process.exit(1);
  }

  console.log(`\n✅ 生成成功！共 ${data.data.length} 张图片`);

  for (let i = 0; i < data.data.length; i++) {
    const item = data.data[i];
    const imgSize = item.size || "unknown";
    console.log(`   图片 ${i + 1}: ${imgSize}`);

    if (item.url) {
      console.log(`   URL: ${item.url.substring(0, 120)}...`);

      if (savePath) {
        const ext = n > 1 ? `-${i + 1}` : "";
        const dotIdx = savePath.lastIndexOf(".");
        const basePath = dotIdx > 0 ? savePath.substring(0, dotIdx) + ext + savePath.substring(dotIdx)
                                  : savePath + ext + ".jpg";
        console.log(`   ⬇️  下载 → ${basePath} ...`);
        await downloadFile(item.url, basePath);
        const stat = fs.statSync(basePath);
        console.log(`   ✅ 已保存: ${basePath} (${(stat.size / 1024).toFixed(0)}KB)`);
      }
    }

    if (item.b64_json) {
      const ext = n > 1 ? `-${i + 1}` : "";
      const basePath = savePath ? savePath.replace(/\.jpg$|\.png$/, `${ext}$&`) : `/tmp/seedream-output${ext}.jpg`;
      fs.writeFileSync(basePath, Buffer.from(item.b64_json, "base64"));
      const stat = fs.statSync(basePath);
      console.log(`   ✅ 已保存: ${basePath} (${(stat.size / 1024).toFixed(0)}KB)`);
    }
  }

  // Usage info
  if (data.usage) {
    console.log(`\n📊 Token消耗: ${data.usage.total_tokens}`);
  }
}

// ─── CLI ────────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Seedream 5.0 Lite 图片生成 - 用法:");
  console.log("  node seedream.mjs generate --prompt \"描述\" [options]");
  console.log("");
  console.log("选项:");
  console.log("  --size 1K|2K|4K           分辨率预设，默认 2K");
  console.log("  --width 1920 --height 1080 精确宽高");
  console.log("  --n 1|2|3                  生成数量，默认 1");
  console.log("  --watermark false          不加水印，默认有水印");
  console.log("  --response-format url|b64  返回格式，默认 url");
  console.log("  --save ./output.jpg        保存路径");
  process.exit(0);
}

const parsed = {};
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith("--")) {
    parsed[args[i].slice(2)] = args[i + 1];
    i++;
  }
}

const command = args[0];
if (command === "generate") {
  generate(parsed);
} else {
  console.error(`未知命令: ${command}`);
  process.exit(1);
}
