// conversation-logger/src/tools.ts
// MCP tool definitions with Zod schemas and Skill descriptions

import { z } from "zod";

export function getToolDefinitions() {
  return [
    // ---- Tool 1: log_conversation ----
    {
      name: "log_conversation",
      description: `记录一次客户交流到飞书多维表格。

【使用时机】
- 每次与客户沟通后，立即记录
- 电话结束后、微信聊完、面谈回来后
- 客户表达了重要信息（需求、预算、时间线、顾虑）

【做什么】
将交流内容结构化存储到飞书表格，包含客户信息、交流方式、话题、摘要、关键要点、待办事项、情绪、标签。记录后自动同步到云端，所有共享者实时可见。

【关键规则】
- 客户姓名为必填，用于关联历史记录
- 摘要要写清楚"客户说了什么"和"你承诺了什么"
- 有下次跟进计划一定要填 next_followup_date
- 情绪标注要客观：positive=积极, neutral=中性, negative=消极, urgent=紧急
- 标签用简短关键词，如"询价、对比、预算、签约、售后"`,
      inputSchema: {
        customer_name: z.string().describe("客户姓名（必填）"),
        customer_phone: z.string().optional().describe("客户电话"),
        customer_company: z.string().optional().describe("客户公司"),
        customer_role: z.string().optional().describe("客户职位"),
        customer_source: z.string().optional().describe("客户来源（如：转介绍、展会、网站）"),
        customer_notes: z.string().optional().describe("客户备注（如：偏好、特殊需求）"),
        date: z.string().describe("交流日期，格式 YYYY-MM-DD"),
        method: z.enum(["phone", "wechat", "meeting", "message", "other"]).describe("交流方式"),
        duration_minutes: z.number().optional().describe("交流时长（分钟）"),
        topics: z.array(z.string()).describe("讨论的话题列表，如 ['产品咨询', '报价', '异议处理']"),
        summary: z.string().describe("交流摘要——客户说了什么，你承诺了什么"),
        key_points: z.array(z.string()).describe("关键要点列表，每条一行"),
        action_items: z.array(z.string()).describe("待办事项列表，每条一行"),
        next_followup_date: z.string().optional().describe("下次跟进日期，格式 YYYY-MM-DD"),
        mood: z.enum(["positive", "neutral", "negative", "urgent"]).describe("客户情绪"),
        tags: z.array(z.string()).describe("标签，如 ['询价', '高意向', '需跟进']"),
      },
    },

    // ---- Tool 2: search_history ----
    {
      name: "search_history",
      description: `搜索历史交流记录。

【使用时机】
- 客户来电时，先查查之前聊过什么
- 回顾某个时间段的工作情况
- 按话题或标签查找相关记录
- 准备见客户前复习历史

【参数说明】
- keyword: 在摘要、要点、话题中搜索关键词
- customer_name: 精确匹配客户姓名
- date_from / date_to: 日期范围
- method: 按交流方式筛选
- mood: 按情绪筛选
- tags: 按标签筛选（匹配任一标签）
- limit: 返回条数上限，默认 50

【后续动作】
- 找到相关记录后，可以总结给用户
- 发现长时间未联系的客户，提醒用户跟进`,
      inputSchema: {
        keyword: z.string().optional().describe("关键词搜索（在摘要、要点、话题中搜索）"),
        customer_name: z.string().optional().describe("客户姓名精确匹配"),
        date_from: z.string().optional().describe("开始日期 YYYY-MM-DD"),
        date_to: z.string().optional().describe("结束日期 YYYY-MM-DD"),
        method: z.enum(["phone", "wechat", "meeting", "message", "other"]).optional().describe("交流方式"),
        mood: z.enum(["positive", "neutral", "negative", "urgent"]).optional().describe("客户情绪"),
        tags: z.array(z.string()).optional().describe("标签筛选"),
        limit: z.number().optional().describe("返回条数上限，默认 50"),
      },
    },

    // ---- Tool 3: get_customer_summary ----
    {
      name: "get_customer_summary",
      description: `获取某个客户的交流概况汇总。

【使用时机】
- 见客户前，快速了解这个客户的整体情况
- 团队交接时，让接手的人全面了解客户
- 定期检视客户关系健康度

【返回内容】
- 总交流次数、首次联系日期、最近联系日期
- 最常讨论的话题 Top 5
- 情绪分布（积极/中性/消极/紧急各多少次）
- 待跟进的 followup 列表

【关键规则】
- 如果客户不存在于记录中，返回 null
- 如果客户超 30 天未联系，提醒用户`,
      inputSchema: {
        customer_name: z.string().describe("客户姓名（必填）"),
      },
    },
  ];
}
