import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { Category, FlatCategory } from '../services/categoryService'
import { categoryService } from '../services/categoryService'

interface AppState {
  categories: Category[]
  /** Flattened list of all secondary categories for easy lookup */
  flatCategories: FlatCategory[]
  loading: boolean
  refreshCategories: () => Promise<void>
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  const refreshCategories = useCallback(async () => {
    try {
      const data = await categoryService.getAll()
      setCategories(data)
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }, [])

  useEffect(() => {
    refreshCategories().finally(() => setLoading(false))
  }, [refreshCategories])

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
    <AppContext.Provider value={{ categories, flatCategories, loading, refreshCategories }}>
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
