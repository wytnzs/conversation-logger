#!/usr/bin/env node
// conversation-logger/src/index.ts
// MCP Server — 客户交流记录工具

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getToolDefinitions } from "./tools.js";
import { logConversation, searchConversations, getCustomerSummary } from "./bitable.js";

const server = new McpServer({
  name: "conversation-logger",
  version: "1.0.0",
});

// Check Feishu config
const required = ["FEISHU_APP_ID", "FEISHU_APP_SECRET", "FEISHU_APP_TOKEN", "FEISHU_TABLE_ID"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length > 0) {
  console.error("[Conversation Logger] 缺少飞书配置:", missing.join(", "));
  console.error("[Conversation Logger] 请在 MCP 配置中添加 env 字段，或设置环境变量");
  console.error("[Conversation Logger] 运行 npx conversation-logger-setup 自动配置");
}

const tools = getToolDefinitions();

for (const def of tools) {
  (server as any).registerTool(
    def.name,
    {
      description: def.description,
      inputSchema: def.inputSchema,
    },
    async (params: any) => {
      try {
        let result;
        switch (def.name) {
          case "log_conversation": {
            result = await logConversation({
              customer: {
                name: params.customer_name,
                phone: params.customer_phone,
                company: params.customer_company,
                role: params.customer_role,
                source: params.customer_source,
                notes: params.customer_notes,
              },
              date: params.date,
              method: params.method,
              duration_minutes: params.duration_minutes,
              topics: params.topics || [],
              summary: params.summary,
              key_points: params.key_points || [],
              action_items: params.action_items || [],
              next_followup_date: params.next_followup_date,
              mood: params.mood || "neutral",
              tags: params.tags || [],
            });
            break;
          }
          case "search_history": {
            result = await searchConversations({
              keyword: params.keyword,
              customer_name: params.customer_name,
              date_from: params.date_from,
              date_to: params.date_to,
              method: params.method,
              mood: params.mood,
              tags: params.tags,
              limit: params.limit,
            });
            break;
          }
          case "get_customer_summary": {
            result = await getCustomerSummary(params.customer_name);
            break;
          }
          default:
            throw new Error(`未知工具: ${def.name}`);
        }

        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      } catch (err: any) {
        return {
          content: [{ type: "text", text: JSON.stringify({ error: err.message }) }],
          isError: true,
        };
      }
    }
  );

  console.error(`[Conversation Logger] 已注册: ${def.name}`);
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[Conversation Logger] 服务已启动 — 3 个工具就绪");
}

main().catch((err) => {
  console.error("[Conversation Logger] 启动失败:", err.message);
  process.exit(1);
});
