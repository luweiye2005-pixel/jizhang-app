import { contextBridge, ipcRenderer } from 'electron'

// Type-safe API exposed to the renderer process
// This is the ONLY way the renderer can communicate with the main process
const api = {
  // ===== Expenses =====
  addExpense: (data: {
    amount: number
    categoryId: string
    date: string
    note?: string
  }) => ipcRenderer.invoke('expenses:add', data),

  updateExpense: (data: {
    id: string
    amount: number
    categoryId: string
    date: string
    note?: string
  }) => ipcRenderer.invoke('expenses:update', data),

  deleteExpense: (id: string) => ipcRenderer.invoke('expenses:delete', id),

  getExpenses: (filters?: {
    startDate?: string
    endDate?: string
    categoryId?: string
    searchText?: string
  }) => ipcRenderer.invoke('expenses:list', filters),

  getExpenseById: (id: string) => ipcRenderer.invoke('expenses:get', id),

  // ===== Categories =====
  getCategories: () => ipcRenderer.invoke('categories:list'),

  addCategory: (data: {
    name: string
    parentId: string | null
    icon?: string
  }) => ipcRenderer.invoke('categories:add', data),

  updateCategory: (data: {
    id: string
    name: string
    icon?: string
  }) => ipcRenderer.invoke('categories:update', data),

  hideCategory: (id: string) => ipcRenderer.invoke('categories:hide', id),

  deleteCategory: (id: string) => ipcRenderer.invoke('categories:delete', id),

  // ===== Statistics =====
  getMonthlyStats: (yearMonth: string) =>
    ipcRenderer.invoke('expenses:monthly-stats', yearMonth),

  getDailyStats: (startDate: string, endDate: string) =>
    ipcRenderer.invoke('expenses:daily-stats', startDate, endDate),

  // ===== Export =====
  exportCSV: () => ipcRenderer.invoke('export:csv'),
  exportJSON: () => ipcRenderer.invoke('export:json'),
  importJSON: () => ipcRenderer.invoke('import:json'),
  getExportPath: (defaultName: string) =>
    ipcRenderer.invoke('export:get-path', defaultName),
  saveFile: (filePath: string, data: string) =>
    ipcRenderer.invoke('export:save-file', filePath, data),
  readFile: () => ipcRenderer.invoke('import:read-file'),

  // ===== Accounts =====
  getAccounts: () => ipcRenderer.invoke('accounts:list'),
  getCurrentAccount: () => ipcRenderer.invoke('accounts:current'),
  addAccount: (name: string) => ipcRenderer.invoke('accounts:add', name),
  updateAccount: (id: string, name: string) =>
    ipcRenderer.invoke('accounts:update', { id, name }),
  deleteAccount: (id: string) => ipcRenderer.invoke('accounts:delete', id),
  switchAccount: (id: string) => ipcRenderer.invoke('accounts:switch', id)
}

contextBridge.exposeInMainWorld('api', api)

// Type declaration for the renderer
export type ElectronAPI = typeof api
