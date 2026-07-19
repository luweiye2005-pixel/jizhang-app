import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useApp } from '../store/AppContext'
import { useState } from 'react'
import Toast from './Toast'

const navItems = [
  { to: '/add', label: '记一笔', icon: '✏️' },
  { to: '/list', label: '账单', icon: '📋' },
  { to: '/stats', label: '统计', icon: '📊' },
  { to: '/settings', label: '设置', icon: '⚙️' }
]

interface AppLayoutProps {
  children: ReactNode
}

export default function AppLayout({ children }: AppLayoutProps): React.ReactElement {
  const { accounts, currentAccount, switchAccount, refreshAccounts } = useApp()
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const handleSwitch = async (accountId: string) => {
    if (accountId === currentAccount?.id) return
    try {
      await switchAccount(accountId)
      // Refresh the account list to reflect any state changes
      setToast({ message: `已切换到「${accounts.find(a => a.id === accountId)?.name}」`, type: 'success' })
    } catch (err) {
      setToast({ message: '切换账户失败', type: 'error' })
    }
  }

  return (
    <div className="app-layout">
      <Toast
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
        visible={toast !== null}
        onClose={() => setToast(null)}
      />

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="text-xl font-semibold text-gray-800">💰 记账</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item--active' : ''}`
              }
            >
              <span className="w-6 text-center text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          {/* Account Switcher */}
          <div className="mb-2">
            <label className="block text-[10px] text-gray-400 mb-1 uppercase tracking-wider">
              当前账户
            </label>
            <div className="relative">
              <select
                value={currentAccount?.id ?? ''}
                onChange={e => handleSwitch(e.target.value)}
                className="w-full px-2 py-1.5 text-sm text-gray-700 bg-gray-50 border border-gray-200
                           rounded-lg appearance-none cursor-pointer
                           focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                           hover:bg-gray-100 transition-colors"
              >
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
              {/* Custom dropdown arrow */}
              <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-gray-400">
                ▼
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-400 text-center">数据存储在本地</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
