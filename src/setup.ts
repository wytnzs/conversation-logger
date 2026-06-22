#!/usr/bin/env node
// conversation-logger/src/setup.ts
// 自动创建飞书多维表格并输出配置

import "dotenv/config";
import { setupConversationTable } from "./bitable.js";

async function main() {
  console.log("============================================");
  console.log(" 客户交流记录 — 飞书表格自动配置");
  console.log("============================================\n");

  // Check env
  const required = ["FEISHU_APP_ID", "FEISHU_APP_SECRET", "FEISHU_APP_TOKEN"];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length > 0) {
    console.error("❌ 缺少环境变量:", missing.join(", "));
    console.error("\n请先创建 .env 文件，内容如下：");
    console.error("  FEISHU_APP_ID=cli_xxxxxxxx");
    console.error("  FEISHU_APP_SECRET=xxxxxxxx");
    console.error("  FEISHU_APP_TOKEN=xxxxxxxx");
    process.exit(1);
  }

  try {
    const tableId = await setupConversationTable();
    console.log(`✅ 表格创建成功！`);
    console.log(`   Table ID: ${tableId}`);
    console.log(`   访问链接: https://{your-domain}.feishu.cn/base/${process.env.FEISHU_APP_TOKEN}/table/${tableId}\n`);

    console.log("============================================");
    console.log(" 请将以下配置添加到 .mcp.json：");
    console.log("============================================\n");

    const config = {
      mcpServers: {
        "conversation-logger": {
          command: "node",
          args: [process.cwd().replace(/\\/g, "/") + "/dist/index.js"],
          env: {
            FEISHU_APP_ID: process.env.FEISHU_APP_ID,
            FEISHU_APP_SECRET: process.env.FEISHU_APP_SECRET,
            FEISHU_APP_TOKEN: process.env.FEISHU_APP_TOKEN,
            FEISHU_TABLE_ID: tableId,
          },
        },
      },
    };

    console.log(JSON.stringify(config, null, 2));
    console.log("\n============================================");
    console.log(" 将表格分享给 Hermes：");
    console.log(" 1. 打开飞书 → 进入多维表格");
    console.log(" 2. 右上角「分享」→ 添加 Hermes 为协作者");
    console.log(" 3. Hermes 安装本工具后，配置相同的 env");
    console.log(" 4. 双方共用同一表格，实时同步");
    console.log("============================================");
  } catch (err: any) {
    console.error("❌ 创建表格失败:", err.message);
    process.exit(1);
  }
}

main();
