import { ipcMain } from 'electron'
import { getDatabase, saveDatabase } from '../database'

function generateId(): string {
  return crypto.randomUUID()
}

export function registerExpenseHandlers(): void {
  // Add a new expense
  ipcMain.handle('expenses:add', (_event, data: {
    amount: number
    categoryId: string
    date: string
    note?: string
  }) => {
    const dw = getDatabase()
    const id = generateId()

    dw.run(
      'INSERT INTO expenses (id, amount, category_id, date, note) VALUES (?, ?, ?, ?, ?)',
      id, data.amount, data.categoryId, data.date, data.note || ''
    )
    saveDatabase()

    return { id }
  })

  // Update an existing expense
  ipcMain.handle('expenses:update', (_event, data: {
    id: string
    amount: number
    categoryId: string
    date: string
    note?: string
  }) => {
    const dw = getDatabase()

    dw.run(
      `UPDATE expenses
       SET amount = ?, category_id = ?, date = ?, note = ?,
           updated_at = datetime('now','localtime')
       WHERE id = ?`,
      data.amount, data.categoryId, data.date, data.note || '', data.id
    )
    saveDatabase()

    return { success: true }
  })

  // Delete an expense
  ipcMain.handle('expenses:delete', (_event, id: string) => {
    const dw = getDatabase()
    dw.run('DELETE FROM expenses WHERE id = ?', id)
    saveDatabase()
    return { success: true }
  })

  // Get a single expense by ID
  ipcMain.handle('expenses:get', (_event, id: string) => {
    const dw = getDatabase()
    return dw.get(`
      SELECT
        e.id, e.amount, e.date, e.note,
        e.category_id AS categoryId,
        e.created_at AS createdAt,
        e.updated_at AS updatedAt,
        sc.name AS secondaryName,
        sc.icon AS secondaryIcon,
        pc.id AS primaryId,
        pc.name AS primaryName,
        pc.icon AS primaryIcon
      FROM expenses e
      JOIN categories sc ON e.category_id = sc.id
      JOIN categories pc ON sc.parent_id = pc.id
      WHERE e.id = ?
    `, id)
  })

  // List expenses with optional filters
  ipcMain.handle('expenses:list', (_event, filters?: {
    startDate?: string
    endDate?: string
    categoryId?: string
    searchText?: string
  }) => {
    const dw = getDatabase()

    let query = `
      SELECT
        e.id, e.amount, e.date, e.note,
        e.category_id AS categoryId,
        e.created_at AS createdAt,
        sc.name AS secondaryName,
        sc.icon AS secondaryIcon,
        pc.id AS primaryId,
        pc.name AS primaryName,
        pc.icon AS primaryIcon
      FROM expenses e
      JOIN categories sc ON e.category_id = sc.id
      JOIN categories pc ON sc.parent_id = pc.id
      WHERE 1=1
    `
    const params: (string | number)[] = []

    if (filters?.startDate) {
      query += ' AND e.date >= ?'
      params.push(filters.startDate)
    }
    if (filters?.endDate) {
      query += ' AND e.date <= ?'
      params.push(filters.endDate)
    }
    if (filters?.categoryId) {
      query += ' AND (pc.id = ? OR sc.id = ?)'
      params.push(filters.categoryId, filters.categoryId)
    }
    if (filters?.searchText) {
      query += ' AND e.note LIKE ?'
      params.push(`%${filters.searchText}%`)
    }

    query += ' ORDER BY e.date DESC, e.created_at DESC'

    return dw.all(query, ...params)
  })

  // Monthly statistics: totals by primary category
  ipcMain.handle('expenses:monthly-stats', (_event, yearMonth: string) => {
    const dw = getDatabase()

    const total = dw.get(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE date LIKE ?',
      `${yearMonth}%`
    ) as { total: number }

    const byCategory = dw.all(`
      SELECT
        pc.id,
        pc.name,
        pc.icon,
        SUM(e.amount) AS total,
        COUNT(e.id) AS count
      FROM expenses e
      JOIN categories sc ON e.category_id = sc.id
      JOIN categories pc ON sc.parent_id = pc.id
      WHERE e.date LIKE ?
      GROUP BY pc.id
      ORDER BY total DESC
    `, `${yearMonth}%`)

    return {
      yearMonth,
      total: total.total,
      byCategory
    }
  })

  // Daily statistics for a date range
  ipcMain.handle('expenses:daily-stats', (_event, startDate: string, endDate: string) => {
    const dw = getDatabase()
    return dw.all(`
      SELECT
        date,
        SUM(amount) AS total,
        COUNT(id) AS count
      FROM expenses
      WHERE date >= ? AND date <= ?
      GROUP BY date
      ORDER BY date
    `, startDate, endDate)
  })
}
