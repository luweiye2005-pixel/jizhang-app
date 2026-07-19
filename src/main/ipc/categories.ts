import { ipcMain } from 'electron'
import { getDatabase, saveDatabase } from '../database'

function generateId(): string {
  return crypto.randomUUID()
}

export function registerCategoryHandlers(): void {
  // Get all categories (primary + secondary, organized as tree)
  ipcMain.handle('categories:list', () => {
    const dw = getDatabase()

    const allCategories = dw.all(
      `SELECT id, name, parent_id AS parentId, icon, sort_order AS sortOrder,
              is_preset AS isPreset, is_hidden AS isHidden
       FROM categories
       WHERE is_hidden = 0
       ORDER BY sort_order, name`
    ) as Array<{
      id: string
      name: string
      parentId: string | null
      icon: string
      sortOrder: number
      isPreset: number
      isHidden: number
    }>

    // Separate into primary and secondary
    const primary = allCategories.filter(c => c.parentId === null)
    const secondary = allCategories.filter(c => c.parentId !== null)

    // Nest secondary under primary
    return primary.map(p => ({
      ...p,
      isPreset: !!p.isPreset,
      children: secondary
        .filter(s => s.parentId === p.id)
        .map(s => ({ ...s, isPreset: !!s.isPreset }))
    }))
  })

  // Add a new category (primary or secondary)
  ipcMain.handle('categories:add', (_event, data: {
    name: string
    parentId: string | null
    icon?: string
  }) => {
    const dw = getDatabase()
    const id = generateId()

    // Get max sort_order for the level
    const maxSort = dw.get(
      `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next
       FROM categories WHERE parent_id IS ?`,
      data.parentId || null
    ) as { next: number }

    dw.run(
      'INSERT INTO categories (id, name, parent_id, icon, sort_order, is_preset, is_hidden) VALUES (?, ?, ?, ?, ?, 0, 0)',
      id, data.name, data.parentId || null, data.icon || '', maxSort.next
    )
    saveDatabase()

    return { id }
  })

  // Update a category (rename, change icon)
  ipcMain.handle('categories:update', (_event, data: {
    id: string
    name: string
    icon?: string
  }) => {
    const dw = getDatabase()
    dw.run('UPDATE categories SET name = ?, icon = ? WHERE id = ?', data.name, data.icon || '', data.id)
    saveDatabase()
    return { success: true }
  })

  // Hide a category (soft delete)
  ipcMain.handle('categories:hide', (_event, id: string) => {
    const dw = getDatabase()

    // Hide children if primary
    const children = dw.get(
      'SELECT COUNT(*) AS count FROM categories WHERE parent_id = ?', id
    ) as { count: number }

    if (children.count > 0) {
      dw.run('UPDATE categories SET is_hidden = 1 WHERE parent_id = ?', id)
    }

    dw.run('UPDATE categories SET is_hidden = 1 WHERE id = ?', id)
    saveDatabase()
    return { success: true }
  })

  // Delete a user-created category
  ipcMain.handle('categories:delete', (_event, id: string) => {
    const dw = getDatabase()

    const cat = dw.get(
      'SELECT is_preset AS isPreset FROM categories WHERE id = ?', id
    ) as { isPreset: number } | undefined

    if (!cat) {
      throw new Error('Category not found')
    }
    if (cat.isPreset === 1) {
      throw new Error('Cannot delete preset categories. Use hide instead.')
    }

    const refCount = dw.get(
      'SELECT COUNT(*) AS count FROM expenses WHERE category_id = ?', id
    ) as { count: number }

    if (refCount.count > 0) {
      throw new Error(
        `Cannot delete category with ${refCount.count} expense record(s).`
      )
    }

    dw.run('DELETE FROM categories WHERE id = ?', id)
    saveDatabase()
    return { success: true }
  })
}
