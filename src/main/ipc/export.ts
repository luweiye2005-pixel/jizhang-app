import { ipcMain, dialog } from 'electron'
import { getDatabase, saveDatabase } from '../database'
import { writeFileSync, readFileSync } from 'fs'

export function registerExportHandlers(): void {
  // Show save dialog and return file path
  ipcMain.handle('export:get-path', async (_event, defaultName: string) => {
    const result = await dialog.showSaveDialog({
      title: '导出文件',
      defaultPath: defaultName,
      filters: [
        { name: 'CSV 文件', extensions: ['csv'] },
        { name: 'JSON 文件', extensions: ['json'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    })
    return result.canceled ? null : result.filePath
  })

  // Save content to a file
  ipcMain.handle('export:save-file', (_event, filePath: string, data: string) => {
    writeFileSync(filePath, data, 'utf-8')
    return { success: true }
  })

  // Show open dialog for import
  ipcMain.handle('import:read-file', async () => {
    const result = await dialog.showOpenDialog({
      title: '导入备份文件',
      filters: [
        { name: 'JSON 文件', extensions: ['json'] },
        { name: '所有文件', extensions: ['*'] }
      ],
      properties: ['openFile']
    })
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    const content = readFileSync(result.filePaths[0], 'utf-8')
    return { filePath: result.filePaths[0], content }
  })

  // Generate CSV data
  ipcMain.handle('export:csv', () => {
    const dw = getDatabase()

    const expenses = dw.all(`
      SELECT
        e.date,
        pc.name AS primaryCategory,
        sc.name AS secondaryCategory,
        e.amount,
        e.note,
        e.created_at
      FROM expenses e
      JOIN categories sc ON e.category_id = sc.id
      JOIN categories pc ON sc.parent_id = pc.id
      ORDER BY e.date DESC, e.created_at DESC
    `) as Array<{
      date: string
      primaryCategory: string
      secondaryCategory: string
      amount: number
      note: string
      created_at: string
    }>

    // Build CSV with UTF-8 BOM (for Excel compatibility with Chinese characters)
    const BOM = '﻿'
    const header = '日期,一级分类,二级分类,金额(元),备注,记录时间\n'
    const rows = expenses.map(e => {
      const note = (e.note || '').replace(/"/g, '""')
      return [
        e.date,
        e.primaryCategory,
        e.secondaryCategory,
        e.amount.toFixed(2),
        `"${note}"`,
        e.created_at
      ].join(',')
    }).join('\n')

    return BOM + header + rows
  })

  // Generate JSON backup data
  ipcMain.handle('export:json', () => {
    const dw = getDatabase()

    const categories = dw.all(`
      SELECT id, name, parent_id, icon, sort_order, is_preset, is_hidden
      FROM categories
    `)

    const expenses = dw.all(`
      SELECT id, amount, category_id, date, note, created_at, updated_at
      FROM expenses
      ORDER BY date DESC, created_at DESC
    `)

    const backup = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      appName: '记账',
      data: {
        categories,
        expenses
      }
    }

    return JSON.stringify(backup, null, 2)
  })

  // Import from JSON backup
  ipcMain.handle('import:json', async () => {
    const fileResult = await dialog.showOpenDialog({
      title: '导入备份文件',
      filters: [
        { name: 'JSON 文件', extensions: ['json'] },
        { name: '所有文件', extensions: ['*'] }
      ],
      properties: ['openFile']
    })

    if (fileResult.canceled || fileResult.filePaths.length === 0) {
      return null
    }

    const content = readFileSync(fileResult.filePaths[0], 'utf-8')
    let backup: {
      version: string
      exportedAt: string
      appName: string
      data: {
        categories: Array<{
          id: string
          name: string
          parent_id: string | null
          icon: string
          sort_order: number
          is_preset: number
          is_hidden: number
        }>
        expenses: Array<{
          id: string
          amount: number
          category_id: string
          date: string
          note: string
          created_at: string
          updated_at: string
        }>
      }
    }

    try {
      backup = JSON.parse(content)
    } catch {
      throw new Error('文件格式错误，无法解析备份文件。')
    }

    if (!backup.data || !backup.data.categories || !backup.data.expenses) {
      throw new Error('备份文件格式不完整，缺少必要数据。')
    }

    const dw = getDatabase()

    // Import categories
    for (const cat of backup.data.categories) {
      dw.run(
        'INSERT OR REPLACE INTO categories (id, name, parent_id, icon, sort_order, is_preset, is_hidden) VALUES (?, ?, ?, ?, ?, ?, ?)',
        cat.id, cat.name, cat.parent_id, cat.icon, cat.sort_order, cat.is_preset, cat.is_hidden
      )
    }

    // Import expenses
    for (const exp of backup.data.expenses) {
      dw.run(
        'INSERT OR REPLACE INTO expenses (id, amount, category_id, date, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        exp.id, exp.amount, exp.category_id, exp.date, exp.note, exp.created_at, exp.updated_at
      )
    }

    saveDatabase()

    return {
      success: true,
      categoriesCount: backup.data.categories.length,
      expensesCount: backup.data.expenses.length
    }
  })
}
