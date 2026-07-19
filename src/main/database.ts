import initSqlJs, { type Database as SqlJsDatabase, type SqlJsStatic } from 'sql.js'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { presetCategories } from '../preset-data/categories'
import { initAccounts, getCurrentDbPath, switchActiveAccount } from './accountManager'

let db: SqlJsDatabase | null = null
let SQL: SqlJsStatic | null = null

/**
 * sql.js wrapper that provides a better-sqlite3-like API
 * so the IPC handlers don't need major changes.
 */
class DatabaseWrapper {
  constructor(private db: SqlJsDatabase) {}

  /**
   * Execute a write statement (INSERT, UPDATE, DELETE).
   * Returns { changes: number, lastInsertRowid: number }
   */
  run(sql: string, ...params: (string | number | null)[]): { changes: number; lastInsertRowid: number } {
    // For parameterized queries, we prepare + bind + step
    const stmt = this.db.prepare(sql)
    if (params.length > 0) {
      stmt.bind(params as unknown[])
    }
    stmt.step()
    const changes = this.db.getRowsModified()
    stmt.free()
    // Get last inserted rowid
    const lastId = this.db.exec('SELECT last_insert_rowid() AS id')
    const lastInsertRowid = lastId.length > 0 ? lastId[0].values[0][0] as number : 0
    return { changes, lastInsertRowid }
  }

  /**
   * Execute a query that returns a single row, or undefined.
   */
  get<T = Record<string, unknown>>(sql: string, ...params: (string | number | null)[]): T | undefined {
    const rows = this.all<T>(sql, ...params)
    return rows.length > 0 ? rows[0] : undefined
  }

  /**
   * Execute a query that returns all matching rows.
   */
  all<T = Record<string, unknown>>(sql: string, ...params: (string | number | null)[]): T[] {
    const stmt = this.db.prepare(sql)
    if (params.length > 0) {
      stmt.bind(params as unknown[])
    }
    const results: T[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject() as unknown as T)
    }
    stmt.free()
    return results
  }

  /**
   * Execute raw SQL (for multi-statement operations like CREATE TABLE).
   */
  exec(sql: string): void {
    this.db.exec(sql)
  }

  /**
   * Create a prepared statement and run it with params.
   * Returns the statement so the caller can iterate.
   */
  prepare(sql: string): {
    all: (...params: (string | number | null)[]) => Record<string, unknown>[]
    get: (...params: (string | number | null)[]) => Record<string, unknown> | undefined
    run: (...params: (string | number | null)[]) => { changes: number; lastInsertRowid: number }
  } {
    return {
      all: (...params: (string | number | null)[]) => {
        const stmt = this.db.prepare(sql)
        if (params.length > 0) {
          stmt.bind(params as unknown[])
        }
        const results: Record<string, unknown>[] = []
        while (stmt.step()) {
          results.push(stmt.getAsObject())
        }
        stmt.free()
        return results
      },
      get: (...params: (string | number | null)[]) => {
        const stmt = this.db.prepare(sql)
        if (params.length > 0) {
          stmt.bind(params as unknown[])
        }
        let result: Record<string, unknown> | undefined
        if (stmt.step()) {
          result = stmt.getAsObject()
        }
        stmt.free()
        return result
      },
      run: (...params: (string | number | null)[]) => {
        const stmt = this.db.prepare(sql)
        if (params.length > 0) {
          stmt.bind(params as unknown[])
        }
        stmt.step()
        const changes = this.db.getRowsModified()
        stmt.free()
        const lastId = this.db.exec('SELECT last_insert_rowid() AS id')
        const lastInsertRowid = lastId.length > 0 ? lastId[0].values[0][0] as number : 0
        return { changes, lastInsertRowid }
      }
    }
  }

  /**
   * Transaction helper
   */
  transaction<T extends unknown[]>(fn: (...args: T) => void): (...args: T) => void {
    return (...args: T) => {
      this.run('BEGIN TRANSACTION')
      try {
        fn(...args)
        this.run('COMMIT')
      } catch (e) {
        this.run('ROLLBACK')
        throw e
      }
    }
  }
}

/**
 * Save the in-memory database to the file system.
 */
function saveToFile(): void {
  if (!db) return
  const dbPath = getCurrentDbPath()
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(dbPath, buffer)
}

export function getDatabase(): DatabaseWrapper {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return new DatabaseWrapper(db)
}

export async function initDatabase(): Promise<void> {
  // Initialize sql.js WASM
  SQL = await initSqlJs()

  // Initialize account system (handles migration from legacy single-file setup)
  initAccounts()

  // Ensure the account's database directory exists
  const dbPath = getCurrentDbPath()

  // Load existing database or create new one
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON')

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      parent_id   TEXT,
      icon        TEXT DEFAULT '',
      sort_order  INTEGER DEFAULT 0,
      is_preset   INTEGER DEFAULT 0,
      is_hidden   INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now','localtime'))
    )
  `)

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_categories_parent
      ON categories(parent_id)
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id            TEXT PRIMARY KEY,
      amount        REAL NOT NULL,
      category_id   TEXT NOT NULL,
      date          TEXT NOT NULL,
      note          TEXT DEFAULT '',
      created_at    TEXT DEFAULT (datetime('now','localtime')),
      updated_at    TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `)

  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date_category ON expenses(date, category_id)')

  db.run(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key   TEXT PRIMARY KEY,
      value TEXT
    )
  `)

  // Save initial database
  saveToFile()

  // Seed preset categories if not already done
  const wrapper = new DatabaseWrapper(db)
  const seeded = wrapper.prepare(
    "SELECT value FROM app_meta WHERE key = 'categories_seeded'"
  ).get() as { value: string } | undefined

  if (!seeded || seeded.value !== '1') {
    seedCategories(wrapper)
    wrapper.run(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('categories_seeded', '1')"
    )
    saveToFile()
  }
}

function seedCategories(dw: DatabaseWrapper): void {
  // Use embedded data (imported as TypeScript module, bundled by electron-vite)
  const insert = dw.prepare(`
    INSERT OR IGNORE INTO categories (id, name, parent_id, icon, sort_order, is_preset, is_hidden)
    VALUES (?, ?, ?, ?, ?, 1, 0)
  `)

  const insertMany = dw.transaction(
    (categories: Array<{
      id: string
      name: string
      parent_id: string | null
      icon: string
      sort_order: number
    }>) => {
      for (const cat of categories) {
        insert.run(cat.id, cat.name, cat.parent_id, cat.icon, cat.sort_order)
      }
    }
  )

  insertMany(presetCategories)
}

/**
 * Save the database to disk. Call this after every write operation.
 */
export function saveDatabase(): void {
  saveToFile()
}

/**
 * Switch to a different account's database.
 * Saves the current database, then loads the target account's database.
 * Seeds categories if the target database is new (empty).
 */
export function switchDatabase(accountId: string): void {
  if (!SQL) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }

  // Save current database
  saveToFile()

  // Update which account is active
  switchActiveAccount(accountId)

  // Close current database (free memory)
  if (db) {
    db.close()
  }

  // Load the target account's database
  const dbPath = getCurrentDbPath()
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON')

  // Create tables if not exist
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      parent_id   TEXT,
      icon        TEXT DEFAULT '',
      sort_order  INTEGER DEFAULT 0,
      is_preset   INTEGER DEFAULT 0,
      is_hidden   INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now','localtime'))
    )
  `)
  db.run('CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id)')

  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id            TEXT PRIMARY KEY,
      amount        REAL NOT NULL,
      category_id   TEXT NOT NULL,
      date          TEXT NOT NULL,
      note          TEXT DEFAULT '',
      created_at    TEXT DEFAULT (datetime('now','localtime')),
      updated_at    TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `)
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date_category ON expenses(date, category_id)')

  db.run(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key   TEXT PRIMARY KEY,
      value TEXT
    )
  `)

  // Seed categories if this is a new database
  const wrapper = new DatabaseWrapper(db)
  const seeded = wrapper.prepare(
    "SELECT value FROM app_meta WHERE key = 'categories_seeded'"
  ).get() as { value: string } | undefined

  if (!seeded || seeded.value !== '1') {
    seedCategories(wrapper)
    wrapper.run(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('categories_seeded', '1')"
    )
  }

  // Save the new database (in case we just created it)
  saveToFile()
}
