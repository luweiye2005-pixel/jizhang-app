import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, unlinkSync } from 'fs'

/**
 * 账户元数据（存储在 accounts.json 中，不在数据库里）
 */
export interface Account {
  id: string
  name: string
  createdAt: string
}

interface AccountsData {
  accounts: Account[]
  lastActiveId: string
  dbVersion: number
}

/** 内存中的账户元数据缓存 */
let accountsData: AccountsData | null = null

/** Accounts 目录路径 */
function getAccountsDir(): string {
  return join(app.getPath('userData'), 'accounts')
}

/** accounts.json 文件路径 */
function getAccountsFilePath(): string {
  return join(app.getPath('userData'), 'accounts.json')
}

/** 旧版数据库文件路径（迁移前） */
function getLegacyDbPath(): string {
  return join(app.getPath('userData'), 'jizhang.db')
}

/** 确保 accounts 目录存在 */
function ensureAccountsDir(): void {
  const dir = getAccountsDir()
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}

/** 读取 accounts.json 到内存 */
function loadAccountsFile(): AccountsData {
  const filePath = getAccountsFilePath()
  if (existsSync(filePath)) {
    const raw = readFileSync(filePath, 'utf-8')
    return JSON.parse(raw) as AccountsData
  }
  // 文件不存在，返回空结构
  return { accounts: [], lastActiveId: '', dbVersion: 1 }
}

/** 将内存中的账户数据写入 accounts.json */
function saveAccountsFile(): void {
  if (!accountsData) return
  const filePath = getAccountsFilePath()
  writeFileSync(filePath, JSON.stringify(accountsData, null, 2), 'utf-8')
}

// ============================================================
// 公开 API
// ============================================================

/** 获取指定账户的数据库文件路径 */
export function getAccountDbPath(accountId: string): string {
  ensureAccountsDir()
  return join(getAccountsDir(), `${accountId}.db`)
}

/** 获取当前活跃账户的数据库文件路径 */
export function getCurrentDbPath(): string {
  if (!accountsData || !accountsData.lastActiveId) {
    throw new Error('Accounts not initialized. Call initAccounts() first.')
  }
  return getAccountDbPath(accountsData.lastActiveId)
}

/** 获取所有账户列表 */
export function getAllAccounts(): Account[] {
  if (!accountsData) return []
  return [...accountsData.accounts]
}

/** 获取当前活跃账户 */
export function getCurrentAccount(): Account | null {
  if (!accountsData) return null
  return accountsData.accounts.find(a => a.id === accountsData.lastActiveId) || null
}

/** 创建新账户 */
export function createAccount(name: string): Account {
  if (!accountsData) throw new Error('Accounts not initialized')

  const account: Account = {
    id: crypto.randomUUID(),
    name: name.trim(),
    createdAt: new Date().toISOString()
  }

  accountsData.accounts.push(account)
  accountsData.lastActiveId = account.id
  saveAccountsFile()

  // 确保该账户的数据库目录存在（数据库文件由 database.ts 在首次写入时创建）
  ensureAccountsDir()

  return account
}

/** 更新账户名称 */
export function updateAccount(id: string, name: string): void {
  if (!accountsData) throw new Error('Accounts not initialized')

  const account = accountsData.accounts.find(a => a.id === id)
  if (!account) throw new Error('Account not found')

  account.name = name.trim()
  saveAccountsFile()
}

/** 删除账户及其数据库文件 */
export function deleteAccount(id: string): void {
  if (!accountsData) throw new Error('Accounts not initialized')

  // 不允许删除当前活跃账户
  if (id === accountsData.lastActiveId) {
    throw new Error('不能删除正在使用的账户，请先切换到其他账户')
  }

  // 至少保留一个账户
  if (accountsData.accounts.length <= 1) {
    throw new Error('至少需要保留一个账户')
  }

  const index = accountsData.accounts.findIndex(a => a.id === id)
  if (index === -1) throw new Error('Account not found')

  accountsData.accounts.splice(index, 1)
  saveAccountsFile()

  // 删除数据库文件
  const dbPath = getAccountDbPath(id)
  if (existsSync(dbPath)) {
    unlinkSync(dbPath)
  }
}

/** 切换活跃账户（只更新元数据，不操作数据库） */
export function switchActiveAccount(id: string): void {
  if (!accountsData) throw new Error('Accounts not initialized')

  const account = accountsData.accounts.find(a => a.id === id)
  if (!account) throw new Error('Account not found')

  accountsData.lastActiveId = id
  saveAccountsFile()
}

/** 检查是否需要从旧版单文件迁移 */
export function needsMigration(): boolean {
  return !existsSync(getAccountsFilePath()) && existsSync(getLegacyDbPath())
}

/** 执行迁移：将旧版 jizhang.db 迁移到多账户结构 */
export function migrateFromLegacy(): Account {
  // Initialize accountsData first so createAccount() can work
  accountsData = { accounts: [], lastActiveId: '', dbVersion: 1 }

  const account = createAccount('默认账户')
  ensureAccountsDir()

  const legacyPath = getLegacyDbPath()
  const newPath = getAccountDbPath(account.id)

  // 将旧数据库文件移动到新位置
  if (existsSync(legacyPath)) {
    renameSync(legacyPath, newPath)
  }

  return account
}

/**
 * 初始化账户系统
 * - 如果 accounts.json 不存在 → 创建默认账户
 * - 如果存在旧版 jizhang.db → 迁移
 * - 返回当前活跃账户
 */
export function initAccounts(): Account {
  // 检查是否需要迁移
  if (needsMigration()) {
    return migrateFromLegacy()
  }

  // 加载或创建 accounts.json
  accountsData = loadAccountsFile()

  // 如果没有任何账户，创建默认账户
  if (accountsData.accounts.length === 0) {
    const account: Account = {
      id: crypto.randomUUID(),
      name: '默认账户',
      createdAt: new Date().toISOString()
    }
    accountsData.accounts.push(account)
    accountsData.lastActiveId = account.id
    saveAccountsFile()
    ensureAccountsDir()
    return account
  }

  // 如果 lastActiveId 无效，回退到第一个账户
  const active = accountsData.accounts.find(a => a.id === accountsData.lastActiveId)
  if (!active) {
    accountsData.lastActiveId = accountsData.accounts[0].id
    saveAccountsFile()
  }

  const currentAccount = accountsData.accounts.find(a => a.id === accountsData.lastActiveId)!
  ensureAccountsDir()
  return currentAccount
}
