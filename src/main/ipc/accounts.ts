import { ipcMain } from 'electron'
import { switchDatabase } from '../database'
import {
  getAllAccounts,
  getCurrentAccount,
  createAccount,
  updateAccount,
  deleteAccount
} from '../accountManager'

export function registerAccountHandlers(): void {
  // 获取所有账户列表
  ipcMain.handle('accounts:list', () => {
    return getAllAccounts()
  })

  // 获取当前活跃账户
  ipcMain.handle('accounts:current', () => {
    return getCurrentAccount()
  })

  // 创建新账户
  ipcMain.handle('accounts:add', (_event, name: string) => {
    if (!name || !name.trim()) {
      throw new Error('账户名称不能为空')
    }

    const account = createAccount(name.trim())

    // 切换到新创建的账户（会创建数据库文件 + 播种分类）
    switchDatabase(account.id)

    return account
  })

  // 重命名账户
  ipcMain.handle('accounts:update', (_event, data: { id: string; name: string }) => {
    if (!data.name || !data.name.trim()) {
      throw new Error('账户名称不能为空')
    }

    updateAccount(data.id, data.name.trim())
    return { success: true }
  })

  // 删除账户
  ipcMain.handle('accounts:delete', (_event, id: string) => {
    // 业务规则校验在 accountManager 中处理
    deleteAccount(id)
    return { success: true }
  })

  // 切换活跃账户
  ipcMain.handle('accounts:switch', (_event, id: string) => {
    switchDatabase(id)
    return getCurrentAccount()
  })
}
