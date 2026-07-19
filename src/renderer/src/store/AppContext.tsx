import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { Category, FlatCategory } from '../services/categoryService'
import { categoryService } from '../services/categoryService'
import { accountService, type Account } from '../services/accountService'

interface AppState {
  categories: Category[]
  /** Flattened list of all secondary categories for easy lookup */
  flatCategories: FlatCategory[]
  loading: boolean
  refreshCategories: () => Promise<void>
  /** Account-related state */
  accounts: Account[]
  currentAccount: Account | null
  refreshAccounts: () => Promise<void>
  switchAccount: (id: string) => Promise<void>
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [categories, setCategories] = useState<Category[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [currentAccount, setCurrentAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshCategories = useCallback(async () => {
    try {
      const data = await categoryService.getAll()
      setCategories(data)
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }, [])

  const refreshAccounts = useCallback(async () => {
    try {
      const [list, current] = await Promise.all([
        accountService.getAll(),
        accountService.getCurrent()
      ])
      setAccounts(list)
      setCurrentAccount(current)
    } catch (err) {
      console.error('Failed to load accounts:', err)
    }
  }, [])

  const switchAccount = useCallback(async (id: string) => {
    try {
      const account = await accountService.switch(id)
      if (account) {
        setCurrentAccount(account)
        // Reload all data for the new account
        await refreshCategories()
      }
    } catch (err) {
      console.error('Failed to switch account:', err)
      throw err
    }
  }, [refreshCategories])

  useEffect(() => {
    Promise.all([refreshCategories(), refreshAccounts()]).finally(() => setLoading(false))
  }, [refreshCategories, refreshAccounts])

  // Build flat list of secondary categories for easy lookup
  const flatCategories: FlatCategory[] = categories.flatMap(primary =>
    primary.children.map(child => ({
      id: child.id,
      name: child.name,
      parentId: primary.id,
      icon: child.icon || primary.icon,
      sortOrder: child.sortOrder,
      isPreset: child.isPreset
    }))
  )

  return (
    <AppContext.Provider value={{
      categories,
      flatCategories,
      loading,
      refreshCategories,
      accounts,
      currentAccount,
      refreshAccounts,
      switchAccount
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used within <AppProvider>')
  }
  return ctx
}
