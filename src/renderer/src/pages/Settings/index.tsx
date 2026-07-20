import { useState } from 'react'
import { useApp } from '../../store/AppContext'
import { categoryService, type Category } from '../../services/categoryService'
import { accountService, type Account } from '../../services/accountService'
import Toast from '../../components/Toast'

export default function SettingsPage(): React.ReactElement {
  const { categories, refreshCategories, accounts, currentAccount, refreshAccounts } = useApp()
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const [expandedPrimary, setExpandedPrimary] = useState<string | null>(null)

  // ===== Account state =====
  const [showAccountAdd, setShowAccountAdd] = useState(false)
  const [newAccountName, setNewAccountName] = useState('')
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [editAccountName, setEditAccountName] = useState('')

  // Add/Edit modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [addParentId, setAddParentId] = useState<string | null>(null)
  const [addName, setAddName] = useState('')
  const [addIcon, setAddIcon] = useState('')

  const [editingCat, setEditingCat] = useState<{ id: string; name: string; icon: string } | null>(null)
  const [editName, setEditName] = useState('')
  const [editIcon, setEditIcon] = useState('')

  // ===== Add Category =====
  const handleAdd = async () => {
    if (!addName.trim()) {
      setToast({ message: '请输入分类名称', type: 'error' })
      return
    }
    try {
      await categoryService.add({
        name: addName.trim(),
        parentId: addParentId,
        icon: addIcon.trim() || undefined
      })
      await refreshCategories()
      setShowAddModal(false)
      setAddName('')
      setAddIcon('')
      setAddParentId(null)
      setToast({ message: '添加成功', type: 'success' })
    } catch (err) {
      setToast({ message: '添加失败', type: 'error' })
    }
  }

  // ===== Edit Category =====
  const openEdit = (cat: { id: string; name: string; icon: string }) => {
    setEditingCat(cat)
    setEditName(cat.name)
    setEditIcon(cat.icon || '')
  }

  const handleEdit = async () => {
    if (!editingCat || !editName.trim()) return
    try {
      await categoryService.update({
        id: editingCat.id,
        name: editName.trim(),
        icon: editIcon.trim() || undefined
      })
      await refreshCategories()
      setEditingCat(null)
      setToast({ message: '修改成功', type: 'success' })
    } catch (err) {
      setToast({ message: '修改失败', type: 'error' })
    }
  }

  // ===== Hide Category =====
  const handleHide = async (id: string, name: string) => {
    if (!confirm(`确定要隐藏「${name}」吗？隐藏后可在需要时重新添加。`)) return
    try {
      await categoryService.hide(id)
      await refreshCategories()
      setToast({ message: '已隐藏', type: 'success' })
    } catch (err) {
      setToast({ message: '操作失败', type: 'error' })
    }
  }

  // ===== Delete Category =====
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定要删除「${name}」吗？此操作不可撤销。`)) return
    try {
      await categoryService.delete(id)
      await refreshCategories()
      setToast({ message: '已删除', type: 'success' })
    } catch (err: unknown) {
      setToast({ message: (err as Error).message || '删除失败', type: 'error' })
    }
  }

  // ===== Account Handlers =====
  const handleAddAccount = async () => {
    if (!newAccountName.trim()) {
      setToast({ message: '请输入账户名称', type: 'error' })
      return
    }
    try {
      await accountService.add(newAccountName.trim())
      await refreshAccounts()
      await refreshCategories()
      setShowAccountAdd(false)
      setNewAccountName('')
      setToast({ message: '账户创建成功', type: 'success' })
    } catch (err) {
      setToast({ message: (err as Error).message || '创建失败', type: 'error' })
    }
  }

  const openEditAccount = (account: Account) => {
    setEditingAccount(account)
    setEditAccountName(account.name)
  }

  const handleEditAccount = async () => {
    if (!editingAccount || !editAccountName.trim()) return
    try {
      await accountService.update(editingAccount.id, editAccountName.trim())
      await refreshAccounts()
      setEditingAccount(null)
      setToast({ message: '账户已重命名', type: 'success' })
    } catch (err) {
      setToast({ message: (err as Error).message || '重命名失败', type: 'error' })
    }
  }

  const handleDeleteAccount = async (account: Account) => {
    if (!confirm(`确定要删除账户「${account.name}」吗？\n\n此操作不可撤销，将同时删除该账户的所有记账数据。`)) return
    try {
      await accountService.delete(account.id)
      await refreshAccounts()
      setToast({ message: `账户「${account.name}」已删除`, type: 'success' })
    } catch (err) {
      setToast({ message: (err as Error).message || '删除失败', type: 'error' })
    }
  }

  // ===== Export =====
  const handleExportCSV = async () => {
    try {
      const data = await window.api.exportCSV()
      const filePath = await window.api.getExportPath(`记账_${getDateStr()}.csv`)
      if (!filePath) return
      await window.api.saveFile(filePath, data)
      setToast({ message: 'CSV 导出成功！', type: 'success' })
    } catch (err) {
      setToast({ message: '导出失败', type: 'error' })
    }
  }

  const handleExportJSON = async () => {
    try {
      const data = await window.api.exportJSON()
      const filePath = await window.api.getExportPath(`记账_备份_${getDateStr()}.json`)
      if (!filePath) return
      await window.api.saveFile(filePath, data)
      setToast({ message: '备份成功！', type: 'success' })
    } catch (err) {
      setToast({ message: '备份失败', type: 'error' })
    }
  }

  const handleImport = async () => {
    try {
      const result = await window.api.importJSON()
      if (!result) return
      await refreshCategories()
      setToast({
        message: `导入成功！${result.categoriesCount} 个分类，${result.expensesCount} 条记录`,
        type: 'success'
      })
    } catch (err) {
      setToast({ message: (err as Error).message || '导入失败', type: 'error' })
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Toast
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
        visible={toast !== null}
        onClose={() => setToast(null)}
      />

      <h2 className="text-2xl font-semibold mb-4">设置</h2>

      {/* Account Management */}
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-medium text-gray-700">账户管理</h3>
          <button
            onClick={() => setShowAccountAdd(true)}
            className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
          >
            + 添加账户
          </button>
        </div>

        {accounts.length === 0 ? (
          <p className="text-sm text-gray-400 py-2">暂无账户</p>
        ) : (
          <div className="space-y-2">
            {accounts.map(account => (
              <div
                key={account.id}
                className="flex items-center gap-3 px-3 py-2 border border-gray-100 rounded-lg"
              >
                <span className="text-lg">👤</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700">{account.name}</span>
                    {account.id === currentAccount?.id && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-600 rounded-full">
                        当前
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400">
                    创建于 {new Date(account.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
                <button
                  onClick={() => openEditAccount(account)}
                  className="text-xs text-gray-400 hover:text-blue-500 px-1"
                  title="重命名"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDeleteAccount(account)}
                  className="text-xs text-gray-400 hover:text-red-500 px-1"
                  title="删除"
                  disabled={account.id === currentAccount?.id}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-gray-400 mt-3">
          每个账户拥有独立的记账数据。适合区分个人消费、家庭开销、工作报销等不同场景。
        </p>
      </div>

      {/* Category Management */}
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-medium text-gray-700">分类管理</h3>
          <button
            onClick={() => { setAddParentId(null); setShowAddModal(true) }}
            className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
          >
            + 添加大类
          </button>
        </div>

        <div className="space-y-1">
          {categories.filter(c => !c.isHidden).map(primary => (
            <div key={primary.id} className="border border-gray-100 rounded-lg">
              {/* Primary category header */}
              <div className="flex items-center gap-2 px-3 py-2">
                <button
                  onClick={() => setExpandedPrimary(expandedPrimary === primary.id ? null : primary.id)}
                  className="text-sm text-gray-400 hover:text-gray-600"
                >
                  {expandedPrimary === primary.id ? '▼' : '▶'}
                </button>
                <span className="text-lg">{primary.icon}</span>
                <span className="text-sm font-medium text-gray-700">{primary.name}</span>
                {primary.isPreset && (
                  <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded">预设</span>
                )}
                <div className="flex-1" />
                <button
                  onClick={() => openEdit(primary)}
                  className="text-xs text-gray-400 hover:text-blue-500 px-1"
                  title="重命名"
                >
                  ✏️
                </button>
                <button
                  onClick={() => { setAddParentId(primary.id); setShowAddModal(true) }}
                  className="text-xs text-gray-400 hover:text-green-500 px-1"
                  title="添加子类"
                >
                  +子类
                </button>
                {primary.isPreset ? (
                  <button
                    onClick={() => handleHide(primary.id, primary.name)}
                    className="text-xs text-gray-400 hover:text-orange-500 px-1"
                    title="隐藏"
                  >
                    👁️‍🗨️
                  </button>
                ) : (
                  <button
                    onClick={() => handleDelete(primary.id, primary.name)}
                    className="text-xs text-gray-400 hover:text-red-500 px-1"
                    title="删除"
                  >
                    🗑️
                  </button>
                )}
              </div>

              {/* Secondary categories */}
              {expandedPrimary === primary.id && (
                <div className="border-t border-gray-50 bg-gray-50/50 px-3 py-2">
                  {primary.children.filter(c => !c.isHidden).length === 0 ? (
                    <p className="text-xs text-gray-400 py-1">暂无子分类</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {primary.children.filter(c => !c.isHidden).map(child => (
                        <div
                          key={child.id}
                          className="flex items-center gap-1 px-2 py-1 bg-white rounded-lg border border-gray-100 text-sm"
                        >
                          <span>{child.icon}</span>
                          <span className="text-gray-600">{child.name}</span>
                          <button
                            onClick={() => openEdit(child)}
                            className="text-gray-400 hover:text-blue-500 ml-1"
                            title="编辑"
                          >
                            ✏️
                          </button>
                          {child.isPreset ? (
                            <button
                              onClick={() => handleHide(child.id, child.name)}
                              className="text-gray-400 hover:text-orange-500"
                              title="隐藏"
                            >
                              👁️‍🗨️
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDelete(child.id, child.name)}
                              className="text-gray-400 hover:text-red-500"
                              title="删除"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <h3 className="text-base font-medium text-gray-700 mb-4">数据管理</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
          >
            📊 导出 CSV
          </button>
          <button
            onClick={handleExportJSON}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
          >
            💾 备份数据 (JSON)
          </button>
          <button
            onClick={handleImport}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm"
          >
            📥 导入备份
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          CSV 可用 Excel 打开查看。JSON 备份包含全部数据，可用于迁移或恢复。
        </p>
      </div>

      {/* About */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h3 className="text-base font-medium text-gray-700 mb-2">关于</h3>
        <p className="text-sm text-gray-500">记账 v1.1.0（分支演示）</p>
        <p className="text-sm text-gray-400 mt-1">数据存储在本地，不上传任何服务器。</p>
      </div>

      {/* Add Account Modal */}
      {showAccountAdd && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">添加账户</h3>
            <label className="block text-sm text-gray-500 mb-1">账户名称</label>
            <input
              type="text"
              value={newAccountName}
              onChange={e => setNewAccountName(e.target.value)}
              placeholder="例如：家庭账本、工作报销"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-4
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={e => { if (e.key === 'Enter') handleAddAccount() }}
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setShowAccountAdd(false); setNewAccountName('') }}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={handleAddAccount}
                className="flex-1 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {editingAccount && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">重命名账户</h3>
            <label className="block text-sm text-gray-500 mb-1">新的账户名称</label>
            <input
              type="text"
              value={editAccountName}
              onChange={e => setEditAccountName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-4
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={e => { if (e.key === 'Enter') handleEditAccount() }}
            />
            <div className="flex gap-2">
              <button
                onClick={() => setEditingAccount(null)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={handleEditAccount}
                className="flex-1 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">
              {addParentId ? '添加子分类' : '添加大类'}
            </h3>
            <label className="block text-sm text-gray-500 mb-1">名称</label>
            <input
              type="text"
              value={addName}
              onChange={e => setAddName(e.target.value)}
              placeholder="例如：宠物用品"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-3
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <label className="block text-sm text-gray-500 mb-1">图标 (emoji)</label>
            <input
              type="text"
              value={addIcon}
              onChange={e => setAddIcon(e.target.value)}
              placeholder="例如：🐱"
              maxLength={2}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-4
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={handleAdd}
                className="flex-1 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCat && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-lg font-semibold mb-4">编辑分类</h3>
            <label className="block text-sm text-gray-500 mb-1">名称</label>
            <input
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-3
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <label className="block text-sm text-gray-500 mb-1">图标 (emoji)</label>
            <input
              type="text"
              value={editIcon}
              onChange={e => setEditIcon(e.target.value)}
              maxLength={2}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 mb-4
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setEditingCat(null)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={handleEdit}
                className="flex-1 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function getDateStr(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
