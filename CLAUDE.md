# 记账 App (Personal Bookkeeping Application)

## Project Overview
A cross-platform desktop application for personal expense tracking, designed for
Chinese users. Records expenses in RMB (人民币) with a two-level category system
(一级大类 + 二级小类). Built as a desktop-first application with a focus on
simplicity, data safety, and local-first operation.

- **Target platforms**: Windows 10+ and macOS 11+
- **Currency**: Chinese Yuan (¥ / RMB)
- **Language**: Chinese (Simplified) UI
- **Data philosophy**: Local-first. All data stored on device. No cloud dependency.

---

## CRITICAL RULE: Beginner-Friendly Technical Guidance

**The user is a beginner programmer. For EVERY technical decision in this project,
you MUST:**

1. Present at least 2-3 options with clear explanations
2. For each option, explain:
   - What it is (in simple terms)
   - Pros (why you would choose it)
   - Cons (what problems it might cause)
   - How difficult it is for a beginner (1-5 scale)
3. Provide a clear recommendation with reasoning
4. Never assume prior knowledge of tools, frameworks, or concepts
5. When introducing a new concept (e.g., "IPC", "service worker", "ORM"),
   include a one-sentence definition

**Example:**
> We need a way to store data. Three options:
> 1. **better-sqlite3** [Recommended] - A library that lets Node.js talk to an
>    SQLite database file. Pros: simple API, no setup, fast. Cons: requires
>    native compilation on install. Difficulty: 2/5.
> 2. **sql.js** - SQLite compiled to run in the browser memory. Pros: no native
>    compilation. Cons: data must be manually saved to a file. Difficulty: 2/5.
> 3. **lowdb** - A JSON file-based database. Pros: simplest possible, human-readable
>    file. Cons: slow with many records, no querying. Difficulty: 1/5.

---

## Tech Stack (FINAL)

| 项目 | 选择 |
|------|------|
| 桌面框架 | Electron 32（主进程 + 渲染进程） |
| 前端框架 | React 18 + TypeScript (strict mode) |
| 构建工具 | electron-vite (基于 Vite 5) |
| 数据库 | sql.js（SQLite 编译为 WebAssembly，纯 JS 无需编译） |
| 打包工具 | electron-builder |
| CSS 方案 | Tailwind CSS 3 |
| 图表库 | 纯 CSS 实现（MVP 阶段，后续可升级为 Recharts/ECharts） |
| 状态管理 | React Context + useReducer |

> ✅ `ELECTRON_RUN_AS_NODE` 问题已在 `~/.bashrc` 中通过 `unset` 永久修复。

---

## Category System

### Rule: Two-level hierarchy
- **一级大类 (Primary)**: Broad spending categories (e.g., 餐饮饮食, 交通出行)
- **二级小类 (Secondary)**: Specific subcategories under a primary (e.g.,
  三餐正餐, 外卖外送)
- Expenses are ALWAYS tagged with a secondary category (which implies the primary)
- Preset categories ship with the app and CANNOT be deleted (only hidden)
- Users can create custom primary and secondary categories

### Preset Categories (12 Primary, ~60 Secondary)

1. **餐饮饮食** (Food & Dining) — 三餐正餐, 零食小吃, 水果饮料, 外卖外送, 聚餐请客, 食材调料
2. **交通出行** (Transportation) — 公交地铁, 打车网约, 加油充电, 停车过路, 维修保养, 共享单车
3. **购物消费** (Shopping) — 日用百货, 数码电器, 家居装饰, 图书文具, 宠物用品, 烟酒茶叶
4. **住房物业** (Housing & Utilities) — 房租房贷, 水电燃气, 物业取暖, 维修装修, 家居家清
5. **医疗健康** (Healthcare) — 门诊住院, 药品器械, 体检检查, 健身运动, 营养保健
6. **教育学习** (Education) — 培训课程, 书籍资料, 考试报名, 文具耗材, 会员订阅
7. **休闲娱乐** (Entertainment) — 影视音乐, 游戏竞技, 旅游度假, 运动健身, 兴趣爱好
8. **通讯网络** (Communication) — 手机话费, 宽带网费, 软件订阅, 设备耗材
9. **服饰美容** (Clothing & Beauty) — 服装鞋帽, 护肤彩妆, 美发造型, 首饰配饰, 个护清洁
10. **人情社交** (Social & Relationships) — 红包礼物, 孝敬长辈, 慈善捐款, 聚会社交, 婚丧嫁娶
11. **金融保险** (Finance & Insurance) — 保险保费, 贷款利息, 投资亏损, 手续费
12. **其他支出** (Miscellaneous) — 快递物流, 证件办理, 罚款缴费, 意外损失, 其他杂项

The complete preset category data is stored in `src/preset-data/categories.json`.

---

## Core Features

### MVP (v1.0)
1. **记一笔 (Expense Recording)**: Amount + two-level category + date + optional note
2. **账单列表 (Expense List)**: Chronological view with filters and search
3. **月度统计 (Monthly Statistics)**: Total, category breakdown (pie chart), daily trend (bar chart)
4. **类别管理 (Category Management)**: View, add, edit, hide, reorder categories
5. **数据导出 (Data Export)**: CSV (for Excel) and JSON (for backup)
6. **备份恢复 (Backup/Restore)**: Manual backup to file, restore from file

### Phase 2 (v1.1+)
- Monthly budget tracking with visual progress
- Recurring expense reminders
- Year-over-year comparison
- Receipt photo attachment

---

## Architecture

### Key Design Principles
1. **Local-first**: No server, no cloud sync. All data on device.
2. **Service layer isolation**: Components never talk to the database directly.
   They call service functions, which call the database adapter.
3. **Platform-agnostic core**: The business logic (services, utils, store) should
   work on any platform. Only the database adapter and shell (Electron) are platform-specific.
4. **Type safety**: TypeScript everywhere. No `any` types without justification.

### Directory Structure
```
记账app/
├── CLAUDE.md                  # Project documentation (this file)
├── package.json
├── tsconfig.json
├── vite.config.ts
├── electron-builder.yml       # Electron packaging config
├── src/
│   ├── main/                  # Electron main process
│   │   ├── index.ts           # App entry, window creation, IPC handlers
│   │   ├── database.ts        # SQLite connection (better-sqlite3)
│   │   └── ipc/               # IPC handler modules
│   │       ├── expenses.ts    # Expense CRUD handlers
│   │       ├── categories.ts  # Category operation handlers
│   │       └── export.ts      # CSV/JSON export + file dialog handlers
│   │
│   ├── renderer/              # React frontend
│   │   ├── index.html         # HTML entry point
│   │   ├── index.tsx          # React entry point
│   │   ├── App.tsx            # Root component with router
│   │   ├── components/        # Reusable UI components
│   │   │   ├── Button/
│   │   │   ├── Modal/
│   │   │   ├── Toast/
│   │   │   └── EmptyState/
│   │   ├── pages/
│   │   │   ├── AddExpense/    # 记一笔 page
│   │   │   ├── ExpenseList/   # 账单列表 page
│   │   │   ├── Statistics/    # 月度统计 page
│   │   │   └── Settings/      # 设置 page
│   │   ├── services/          # Business logic (database-agnostic)
│   │   │   ├── expenseService.ts
│   │   │   ├── categoryService.ts
│   │   │   ├── statisticsService.ts
│   │   │   └── exportService.ts
│   │   ├── store/             # State management
│   │   │   ├── AppContext.tsx
│   │   │   ├── useCategories.ts
│   │   │   └── usePreferences.ts
│   │   ├── utils/             # Utility functions
│   │   │   ├── format.ts      # Currency (¥), date formatting
│   │   │   ├── id.ts          # UUID generation
│   │   │   └── csv.ts         # CSV generation/parsing
│   │   └── styles/            # Global styles
│   │       ├── global.css
│   │       └── variables.css
│   │
│   └── preset-data/           # Seed data
│       └── categories.json    # All preset categories
```

### Data Schema (SQLite)
```sql
CREATE TABLE categories (
    id          TEXT PRIMARY KEY,     -- UUID
    name        TEXT NOT NULL,        -- e.g., "餐饮饮食", "三餐正餐"
    parent_id   TEXT,                 -- NULL=primary, FK to categories.id=secondary
    icon        TEXT DEFAULT '',      -- Emoji character
    sort_order  INTEGER DEFAULT 0,
    is_preset   INTEGER DEFAULT 0,   -- 1=shipped with app, cannot delete
    is_hidden   INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE expenses (
    id            TEXT PRIMARY KEY,   -- UUID
    amount        REAL NOT NULL,      -- In RMB, e.g., 12.50
    category_id   TEXT NOT NULL,      -- FK to categories.id (always secondary)
    date          TEXT NOT NULL,      -- ISO 8601: "2026-07-15"
    note          TEXT DEFAULT '',
    created_at    TEXT DEFAULT (datetime('now','localtime')),
    updated_at    TEXT DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

---

## Development Conventions

### Code Style
- **Language**: TypeScript (strict mode)
- **Formatting**: Prettier with default config
- **Linting**: ESLint with recommended rules
- **File naming**: PascalCase for components (`ExpenseItem.tsx`), camelCase for
  everything else (`expenseService.ts`)
- **CSS**: TO BE DECIDED (CSS Modules or Tailwind CSS)

### Git Commits
- Convention: `<type>: <description>` (e.g., `feat: add expense recording page`)
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
- Commit messages in Chinese

### Component Guidelines
- Each component file exports exactly ONE React component
- Components under 50 lines can stay in the page file
- Components over 50 lines get their own file in a subfolder
- Use TypeScript interfaces for all props
- No inline styles — use CSS Modules or Tailwind classes

### FAQ for AI Assistants
- **Q: What framework should I recommend for X?**
  A: Refer to the CRITICAL RULE at the top. Always present options.
- **Q: Can I add a library without asking?**
  A: Minor utilities (e.g., `clsx`) — yes. Major decisions (state management,
  charting, database) — present options first.
- **Q: Should I use Chinese or English in code?**
  A: Identifiers in English. Comments can be in Chinese. UI strings in Chinese.
  Commit messages in Chinese.
