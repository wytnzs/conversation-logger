# 客户交流记录 (Conversation Logger)

> AI 帮你记录每一次客户沟通，飞书多维表格实时共享 —— 你和 Hermes 看同一份数据。

## 一条命令安装

```powershell
powershell -c "irm https://raw.githubusercontent.com/wytnzs/conversation-logger/main/install.ps1 | iex"
```

运行后按提示输入飞书应用凭证，自动创建表格并完成配置。

> 需要 Node.js ≥ 18

---

## 提供 3 个 MCP 工具

### `log_conversation` — 记录交流

每次与客户沟通后，AI 自动将内容结构化存入飞书表格。

**记录的字段：**

| 字段 | 说明 |
|------|------|
| 客户姓名 | 必填，用于关联历史 |
| 电话 / 公司 / 职位 / 来源 / 备注 | 客户基本信息 |
| 交流日期 | 沟通日期 |
| 交流方式 | 电话 / 微信 / 面谈 / 信息 / 其他 |
| 时长 | 分钟数 |
| 话题 | 讨论的话题标签 |
| 摘要 | 客户说了什么，你承诺了什么 |
| 关键要点 | 重点信息列表 |
| 待办事项 | 需要跟进的事项 |
| 下次跟进日期 | 提醒自己别忘 |
| 客户情绪 | 积极 / 中性 / 消极 / 紧急 |
| 标签 | 自定义分类 |

### `search_history` — 搜索历史

按客户名、日期范围、关键词、方式、情绪、标签搜索历史记录。

### `get_customer_summary` — 客户概况

汇总某个客户的所有交流：总次数、首次/最近联系、热门话题 Top 5、情绪分布、待跟进事项。

---

## 分享给 Hermes

你们两个用同一套飞书应用凭证，配到各自的 `.mcp.json` 里，操作的就是同一张表格。

```
你的 AI 记一条 → 飞书表格实时更新 → Hermes 打开链接就能看到
Hermes 记一条       → 飞书表格实时更新 → 你打开链接就能看到
```

---

## 手动配置

### 1. 创建飞书应用

去 [飞书开放平台](https://open.feishu.cn/app) 创建企业自建应用：
- 开通「多维表格」权限
- 获取 App ID、App Secret
- 创建多维表格，记下 App Token 和 Table ID

### 2. 配置 .mcp.json

```json
{
  "mcpServers": {
    "conversation-logger": {
      "command": "node",
      "args": ["D:/path/to/conversation-logger/dist/index.js"],
      "env": {
        "FEISHU_APP_ID": "cli_xxx",
        "FEISHU_APP_SECRET": "xxx",
        "FEISHU_APP_TOKEN": "xxx",
        "FEISHU_TABLE_ID": "tblxxx"
      }
    }
  }
}
```

### 3. 启用 settings.json

```json
{
  "enableAllProjectMcpServers": true,
  "enabledMcpjsonServers": ["conversation-logger"]
}
```

### 4. 重启 Claude Code

---

## 与 insurance-bot 的关系

两个独立项目，互不依赖：

| | conversation-logger | insurance-bot |
|------|-------------------|---------------|
| 定位 | 通用交流记录 | 保险销售工具 |
| 存储 | 飞书多维表格 | 本地 SQLite |
| 工具数 | 3 个 | 9 个 |
| 协作 | 多人共享表格 | 单人使用 |

可以只装一个，也可以两个都装。

---

## 技术栈

TypeScript + Node.js · @modelcontextprotocol/sdk · @larksuiteoapi/node-sdk
