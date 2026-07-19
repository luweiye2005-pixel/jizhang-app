/**
 * Service layer for expense operations.
 * All communication with the main process goes through window.api (IPC).
 */

export interface Expense {
  id: string
  amount: number
  date: string
  note: string
  categoryId: string
  createdAt: string
  secondaryName: string
  secondaryIcon: string
  primaryId: string
  primaryName: string
  primaryIcon: string
}

export interface ExpenseInput {
  amount: number
  categoryId: string
  date: string
  note?: string
}

export interface ExpenseFilters {
  startDate?: string
  endDate?: string
  categoryId?: string
  searchText?: string
}

export const expenseService = {
  async add(data: ExpenseInput): Promise<{ id: string }> {
    return window.api.addExpense(data)
  },

  async update(data: { id: string; amount: number; categoryId: string; date: string; note?: string }): Promise<void> {
    await window.api.updateExpense(data)
  },

  async delete(id: string): Promise<void> {
    await window.api.deleteExpense(id)
  },

  async getById(id: string): Promise<Expense | undefined> {
    return window.api.getExpenseById(id)
  },

  async list(filters?: ExpenseFilters): Promise<Expense[]> {
    return window.api.getExpenses(filters)
  }
}
