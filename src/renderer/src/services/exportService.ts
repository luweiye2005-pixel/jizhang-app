/**
 * Service layer for data export and import operations.
 */

export const exportService = {
  async exportCSV(): Promise<void> {
    const data = await window.api.exportCSV()
    if (!data) return

    const filePath = await window.api.getExportPath(`记账_${getDateString()}.csv`)
    if (!filePath) return

    await window.api.saveFile(filePath, data)
  },

  async exportJSON(): Promise<void> {
    const data = await window.api.exportJSON()
    if (!data) return

    const filePath = await window.api.getExportPath(`记账_备份_${getDateString()}.json`)
    if (!filePath) return

    await window.api.saveFile(filePath, data)
  },

  async importJSON(): Promise<{
    success: boolean
    categoriesCount: number
    expensesCount: number
  } | null> {
    const result = await window.api.readImportFile()
    if (!result) return null

    // The read file result is handled by the main process import:json handler
    // We need to actually call import:json
    // The file reading is done inside the IPC handler
    return null
  }
}

function getDateString(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
