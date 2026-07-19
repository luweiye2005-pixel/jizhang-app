/**
 * Service layer for account operations.
 */

export interface Account {
  id: string
  name: string
  createdAt: string
}

export const accountService = {
  async getAll(): Promise<Account[]> {
    return window.api.getAccounts()
  },

  async getCurrent(): Promise<Account | null> {
    return window.api.getCurrentAccount()
  },

  async add(name: string): Promise<Account> {
    return window.api.addAccount(name)
  },

  async update(id: string, name: string): Promise<void> {
    await window.api.updateAccount(id, name)
  },

  async delete(id: string): Promise<void> {
    await window.api.deleteAccount(id)
  },

  async switch(id: string): Promise<Account | null> {
    return window.api.switchAccount(id)
  }
}
