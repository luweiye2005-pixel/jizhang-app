import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import AppLayout from './components/AppLayout'
import AddExpensePage from './pages/AddExpense'
import ExpenseListPage from './pages/ExpenseList'
import StatisticsPage from './pages/Statistics'
import SettingsPage from './pages/Settings'

export default function App(): React.ReactElement {
  return (
    <AppProvider>
      <HashRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/add" replace />} />
            <Route path="/add" element={<AddExpensePage />} />
            <Route path="/list" element={<ExpenseListPage />} />
            <Route path="/stats" element={<StatisticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AppLayout>
      </HashRouter>
    </AppProvider>
  )
}
