// conversation-logger/src/bitable.ts
// Feishu Bitable client for conversation logging

import { Client } from "@larksuiteoapi/node-sdk";

// ---- Types ----

export interface CustomerInfo {
  name: string;
  phone?: string;
  company?: string;
  role?: string;
  source?: string;
  notes?: string;
}

export interface ConversationRecord {
  customer: CustomerInfo;
  date: string;
  method: "phone" | "wechat" | "meeting" | "message" | "other";
  duration_minutes?: number;
  topics: string[];
  summary: string;
  key_points: string[];
  action_items: string[];
  next_followup_date?: string;
  mood: "positive" | "neutral" | "negative" | "urgent";
  tags: string[];
}

export interface ConversationQuery {
  keyword?: string;
  customer_name?: string;
  date_from?: string;
  date_to?: string;
  method?: string;
  mood?: string;
  tags?: string[];
  limit?: number;
}

export interface CustomerSummary {
  name: string;
  total_conversations: number;
  first_contact: string;
  last_contact: string;
  top_topics: string[];
  mood_distribution: Record<string, number>;
  upcoming_followups: { date: string; action: string }[];
}

// ---- Feishu client ----

let client: any = null;

function getClient(): any {
  if (client) return client;

  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error("飞书配置缺失：请设置 FEISHU_APP_ID 和 FEISHU_APP_SECRET 环境变量");
  }

  client = new Client({
    appId,
    appSecret,
  });

  return client;
}

function getTableId(): string {
  const tableId = process.env.FEISHU_TABLE_ID;
  if (!tableId) throw new Error("飞书配置缺失：请设置 FEISHU_TABLE_ID 环境变量");
  return tableId;
}

function getAppToken(): string {
  const token = process.env.FEISHU_APP_TOKEN;
  if (!token) throw new Error("飞书配置缺失：请设置 FEISHU_APP_TOKEN 环境变量");
  return token;
}

// ---- CRUD ----

export async function logConversation(record: ConversationRecord): Promise<string> {
  const c = getClient();
  const tableId = getTableId();
  const appToken = getAppToken();

  const fields = {
    "客户姓名": record.customer.name,
    "电话": record.customer.phone || "",
    "公司": record.customer.company || "",
    "职位": record.customer.role || "",
    "来源": record.customer.source || "",
    "备注": record.customer.notes || "",
    "交流日期": Math.floor(new Date(record.date).getTime() / 1000),
    "交流方式": record.method,
    "时长分钟": record.duration_minutes || 0,
    "话题": record.topics.join("、"),
    "摘要": record.summary,
    "关键要点": record.key_points.join("\n"),
    "待办事项": record.action_items.join("\n"),
    "下次跟进日期": record.next_followup_date
      ? Math.floor(new Date(record.next_followup_date).getTime() / 1000)
      : undefined,
    "客户情绪": record.mood,
    "标签": record.tags.join("、"),
  };

  const result = await c.bitable.appTableRecord.create({
    path: { app_token: appToken, table_id: tableId },
    data: { fields },
  });

  if (result.code !== 0) {
    throw new Error(`飞书创建记录失败: ${result.msg}`);
  }

  return result.data?.record?.record_id || "";
}

export async function searchConversations(query: ConversationQuery): Promise<any[]> {
  const c = getClient();
  const tableId = getTableId();
  const appToken = getAppToken();

  const filters: string[] = [];

  if (query.customer_name) {
    filters.push(`CurrentValue.[客户姓名]="${query.customer_name}"`);
  }
  if (query.method) {
    filters.push(`CurrentValue.[交流方式]="${query.method}"`);
  }
  if (query.mood) {
    filters.push(`CurrentValue.[客户情绪]="${query.mood}"`);
  }

  const params: any = {
    path: { app_token: appToken, table_id: tableId },
    params: {
      page_size: query.limit || 50,
    },
  };

  if (filters.length > 0) {
    params.params.filter = filters.join(" AND ");
  }

  const result = await c.bitable.appTableRecord.search(params);

  if (result.code !== 0) {
    throw new Error(`飞书查询失败: ${result.msg}`);
  }

  let items = result.data?.items || [];

  // Client-side filtering for keyword and date range
  if (query.keyword) {
    const kw = query.keyword.toLowerCase();
    items = items.filter((item: any) => {
      const fields = item.fields || {};
      const searchable = [
        fields["摘要"] || "",
        fields["关键要点"] || "",
        fields["话题"] || "",
        fields["客户姓名"] || "",
      ].join(" ");
      return searchable.toLowerCase().includes(kw);
    });
  }

  if (query.date_from || query.date_to) {
    items = items.filter((item: any) => {
      const ts = item.fields?.["交流日期"];
      if (!ts) return false;
      if (query.date_from && ts < Math.floor(new Date(query.date_from).getTime() / 1000)) return false;
      if (query.date_to && ts > Math.floor(new Date(query.date_to).getTime() / 1000)) return false;
      return true;
    });
  }

  if (query.tags && query.tags.length > 0) {
    items = items.filter((item: any) => {
      const tagStr = (item.fields?.["标签"] || "").toLowerCase();
      return query.tags!.some((t) => tagStr.includes(t.toLowerCase()));
    });
  }

  return items.map(formatRecord);
}

export async function getCustomerSummary(customerName: string): Promise<CustomerSummary | null> {
  const records = await searchConversations({ customer_name: customerName, limit: 500 });

  if (records.length === 0) return null;

  const dates = records.map((r: any) => r.date).sort();
  const topics = records.flatMap((r: any) => r.topics || []);
  const topicCounts: Record<string, number> = {};
  topics.forEach((t: string) => {
    topicCounts[t] = (topicCounts[t] || 0) + 1;
  });

  const moodDist: Record<string, number> = {};
  records.forEach((r: any) => {
    moodDist[r.mood] = (moodDist[r.mood] || 0) + 1;
  });

  const followups = records
    .filter((r: any) => r.next_followup_date)
    .map((r: any) => ({
      date: r.next_followup_date,
      action: (r.action_items || [])[0] || "跟进",
    }))
    .sort((a: any, b: any) => a.date.localeCompare(b.date));

  return {
    name: customerName,
    total_conversations: records.length,
    first_contact: dates[0] || "",
    last_contact: dates[dates.length - 1] || "",
    top_topics: Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k]) => k),
    mood_distribution: moodDist,
    upcoming_followups: followups,
  };
}

// ---- Setup: Auto-create table ----

export async function setupConversationTable(): Promise<string> {
  const c = getClient();
  const appToken = getAppToken();

  const fields = [
    { field_name: "客户姓名", type: 1 },     // text
    { field_name: "电话", type: 1 },
    { field_name: "公司", type: 1 },
    { field_name: "职位", type: 1 },
    { field_name: "来源", type: 1 },
    { field_name: "备注", type: 1 },
    { field_name: "交流日期", type: 5 },       // date
    { field_name: "交流方式", type: 3 },       // select
    { field_name: "时长分钟", type: 2 },       // number
    { field_name: "话题", type: 1 },
    { field_name: "摘要", type: 1 },
    { field_name: "关键要点", type: 1 },
    { field_name: "待办事项", type: 1 },
    { field_name: "下次跟进日期", type: 5 },
    { field_name: "客户情绪", type: 3 },
    { field_name: "标签", type: 1 },
  ];

  const result = await c.bitable.appTable.create({
    path: { app_token: appToken },
    data: {
      table: {
        name: "客户交流记录",
        default_view_name: "全部记录",
        fields,
      },
    },
  });

  if (result.code !== 0) {
    throw new Error(`创建表格失败: ${result.msg}`);
  }

  return result.data?.table_id || "";
}

// ---- Format helpers ----

function formatRecord(item: any): any {
  const f = item.fields || {};
  return {
    record_id: item.record_id,
    customer: {
      name: f["客户姓名"] || "",
      phone: f["电话"] || "",
      company: f["公司"] || "",
      role: f["职位"] || "",
      source: f["来源"] || "",
      notes: f["备注"] || "",
    },
    date: formatDate(f["交流日期"]),
    method: f["交流方式"] || "",
    duration_minutes: f["时长分钟"] || 0,
    topics: parseList(f["话题"]),
    summary: f["摘要"] || "",
    key_points: parseList(f["关键要点"]),
    action_items: parseList(f["待办事项"]),
    next_followup_date: formatDate(f["下次跟进日期"]),
    mood: f["客户情绪"] || "neutral",
    tags: parseList(f["标签"]),
  };
}

function formatDate(ts: number | undefined): string {
  if (!ts) return "";
  return new Date(ts * 1000).toISOString().split("T")[0];
}

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(/[、,\n]/).map((s) => s.trim()).filter(Boolean);
}
