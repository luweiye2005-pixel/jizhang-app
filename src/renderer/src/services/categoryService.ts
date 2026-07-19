/**
 * Service layer for category operations.
 */

export interface Category {
  id: string
  name: string
  parentId: string | null
  icon: string
  sortOrder: number
  isPreset: boolean
  isHidden: number
  children: Category[]
}

export interface FlatCategory {
  id: string
  name: string
  parentId: string | null
  icon: string
  sortOrder: number
  isPreset: boolean
}

export const categoryService = {
  async getAll(): Promise<Category[]> {
    return window.api.getCategories()
  },

  async add(data: { name: string; parentId: string | null; icon?: string }): Promise<{ id: string }> {
    return window.api.addCategory(data)
  },

  async update(data: { id: string; name: string; icon?: string }): Promise<void> {
    await window.api.updateCategory(data)
  },

  async hide(id: string): Promise<void> {
    await window.api.hideCategory(id)
  },

  async delete(id: string): Promise<void> {
    await window.api.deleteCategory(id)
  }
}
