import { useState, useEffect, useMemo } from 'react'
import { useApp } from '../../store/AppContext'
import { expenseService, type Expense, type ExpenseFilters } from '../../services/expenseService'
import { formatDateWithWeekday, formatCurrency, getCurrentMonth } from '../../utils/format'
import EmptyState from '../../components/EmptyState'
import Toast from '../../components/Toast'

export default function ExpenseListPage(): React.ReactElement {
  const { categories, flatCategories, currentAccount } = useApp()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Filters
  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterDateRange, setFilterDateRange] = useState('month') // 'month' | 'week' | 'all'
  const [searchText, setSearchText] = useState('')

  // Edit modal
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editAmount, setEditAmount] = useState('')
  const [editNote, setEditNote] = useState('')

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // ===== Load expenses =====
  const loadExpenses = async () => {
    setLoading(true)
    try {
      const filters: ExpenseFilters = {}

      if (filterDateRange === 'month') {
        const now = getCurrentMonth()
        filters.startDate = `${now}-01`
        // Get last day of current month
        const [year, month] = now.split('-').map(Number)
        const lastDay = new Date(year, month, 0).getDate()
        filters.endDate = `${now}-${String(lastDay).padStart(2, '0')}`
      } else if (filterDateRange === 'week') {
        const now = new Date()
        const dayOfWeek = now.getDay()
        const monday = new Date(now)
        monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
        const sunday = new Date(monday)
        sunday.setDate(monday.getDate() + 6)
        filters.startDate = toDateStr(monday)
        filters.endDate = toDateStr(sunday)
      }

      if (filterCategoryId) {
        filters.categoryId = filterCategoryId
      }
      if (searchText.trim()) {
        filters.searchText = searchText.trim()
      }

      const data = await expenseService.list(filters)
      setExpenses(data)
    } catch (err) {
      console.error('Failed to load expenses:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadExpenses()
  }, [filterCategoryId, filterDateRange, searchText, currentAccount?.id])

  // ===== Delete =====
  const handleDelete = async (id: string) => {
    try {
      await expenseService.delete(id)
      setExpenses(prev => prev.filter(e => e.id !== id))
      setToast({ message: '已删除', type: 'success' })
      setDeletingId(null)
    } catch (err) {
      setToast({ message: '删除失败', type: 'error' })
    }
  }

  // ===== Edit =====
  const openEdit = (exp: Expense) => {
    setEditingExpense(exp)
    setEditAmount(exp.amount.toString())
    setEditNote(exp.note)
  }

  const handleEditSave = async () => {
    if (!editingExpense) return
    const amount = parseFloat(editAmount)
    if (isNaN(amount) || amount <= 0) {
      setToast({ message: '请输入有效的金额', type: 'error' })
      return
    }
    try {
      await expenseService.update({
        id: editingExpense.id,
        amount,
        categoryId: editingExpense.categoryId,
        date: editingExpense.date,
        note: editNote.trim()
      })
      setExpenses(prev => prev.map(e =>
        e.id === editingExpense.id
          ? { ...e, amount, note: editNote.trim() }
          : e
      ))
      setToast({ message: '修改成功', type: 'success' })
      setEditingExpense(null)
    } catch (err) {
      setToast({ message: '修改失败', type: 'error' })
    }
  }

  // ===== Group expenses by date =====
  const groupedExpenses = useMemo(() => {
    const groups = new Map<string, { total: number; items: Expense[] }>()
    for (const exp of expenses) {
      const g = groups.get(exp.date) ?? { total: 0, items: [] }
      g.total += exp.amount
      g.items.push(exp)
      groups.set(exp.date, g)
    }
    return Array.from(groups.entries())
  }, [expenses])

  // ===== Primary categories for filter =====
  const primaryCategories = useMemo(() => categories.filter(c => !c.isHidden), [categories])

  return (
    <div className="max-w-3xl mx-auto">
      <Toast
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
        visible={toast !== null}
        onClose={() => setToast(null)}
      />

      <h2 className="text-2xl font-semibold mb-4">账单列表</h2>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-4 flex flex-wrap items-center gap-3">
        {/* Date range */}
        <div className="flex gap-1">
          {[
            { value: 'month', label: '本月' },
            { value: 'week', label: '本周' },
            { value: 'all', label: '全部' }
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilterDateRange(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                filterDateRange === opt.value
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Category filter */}
        <select
          value={filterCategoryId}
          onChange={e => setFilterCategoryId(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">全部分类</option>
          {primaryCategories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
          ))}
        </select>

        {/* Search */}
        <div className="flex-1 min-w-[150px]">
          <input
            type="text"
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            placeholder="🔍 搜索备注..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Expense list */}
      {loading ? (
        <div className="text-center text-gray-400 py-16">加载中...</div>
      ) : groupedExpenses.length === 0 ? (
        <EmptyState
          icon="📝"
          title="还没有记录"
          description="去「记一笔」添加第一笔支出吧"
        />
      ) : (
        <div className="space-y-4">
          {groupedExpenses.map(([dateStr, group]) => (
            <div key={dateStr} className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Date header */}
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">
                  {formatDateWithWeekday(dateStr)}
                </span>
                <span className="text-sm text-gray-500">
                  支出 {formatCurrency(group.total)}
                </span>
              </div>

              {/* Items */}
              <div className="divide-y divide-gray-50">
                {group.items.map(exp => (
                  <div
                    key={exp.id}
                    className="px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors group"
                  >
                    {/* Category icon */}
                    <span className="text-2xl" title={`${exp.primaryName} > ${exp.secondaryName}`}>
                      {exp.secondaryIcon || exp.primaryIcon || '📌'}
                    </span>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-gray-500">
                        {exp.secondaryName}
                      </div>
                      {exp.note && (
                        <div className="text-xs text-gray-400 truncate">{exp.note}</div>
                      )}
                    </div>

                    {/* Amount */}
                    <span className="text-lg font-semibold text-gray-800 font-mono">
                      {formatCurrency(exp.amount)}
                    </span>

                    {/* Actions */}
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(exp)}
                        className="p-1 text-gray-400 hover:text-blue-500 transition-colors"
                        title="编辑"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => setDeletingId(exp.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingExpense && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">修改记录</h3>

            <label className="block text-sm text-gray-500 mb-1">金额</label>
            <input
              type="number"
              value={editAmount}
              onChange={e => setEditAmount(e.target.value)}
              step="0.01"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-3
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <label className="block text-sm text-gray-500 mb-1">备注</label>
            <input
              type="text"
              value={editNote}
              onChange={e => setEditNote(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-4
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="flex gap-2">
              <button
                onClick={() => setEditingExpense(null)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={handleEditSave}
                className="flex-1 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-72">
            <h3 className="text-lg font-semibold mb-2">确认删除</h3>
            <p className="text-sm text-gray-500 mb-4">删除后无法恢复，确定要删除这条记录吗？</p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeletingId(null)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={() => handleDelete(deletingId)}
                className="flex-1 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
