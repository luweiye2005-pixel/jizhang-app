import { useState, useEffect, useMemo } from 'react'
import { statisticsService, type MonthlyStats, type DailyStats } from '../../services/statisticsService'
import { formatCurrency, formatMonth, getCurrentMonth } from '../../utils/format'
import { useApp } from '../../store/AppContext'

export default function StatisticsPage(): React.ReactElement {
  const { categories, currentAccount } = useApp()
  const [yearMonth, setYearMonth] = useState(getCurrentMonth())
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats | null>(null)
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [year, month] = yearMonth.split('-').map(Number)
        const lastDay = new Date(year, month, 0).getDate()
        const startDate = `${yearMonth}-01`
        const endDate = `${yearMonth}-${String(lastDay).padStart(2, '0')}`

        const [monthly, daily] = await Promise.all([
          statisticsService.getMonthlyStats(yearMonth),
          statisticsService.getDailyStats(startDate, endDate)
        ])
        setMonthlyStats(monthly)
        setDailyStats(daily)
      } catch (err) {
        console.error('Failed to load stats:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [yearMonth, currentAccount?.id])

  // Previous month for comparison
  const prevMonth = useMemo(() => {
    const [year, month] = yearMonth.split('-').map(Number)
    const d = new Date(year, month - 2, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }, [yearMonth])

  // Daily average
  const dailyAverage = useMemo(() => {
    if (!monthlyStats) return 0
    const [year, month] = yearMonth.split('-').map(Number)
    const daysInMonth = new Date(year, month, 0).getDate()
    return monthlyStats.total / daysInMonth
  }, [monthlyStats, yearMonth])

  // Max daily total for chart scaling
  const maxDailyTotal = useMemo(
    () => Math.max(1, ...dailyStats.map(d => d.total)),
    [dailyStats]
  )

  // Max category total for bar chart
  const maxCatTotal = useMemo(
    () => monthlyStats ? Math.max(1, ...monthlyStats.byCategory.map(c => c.total)) : 1,
    [monthlyStats]
  )

  // Navigation
  const goToPrevMonth = () => {
    const [year, month] = yearMonth.split('-').map(Number)
    const d = new Date(year, month - 2, 1)
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const goToNextMonth = () => {
    const [year, month] = yearMonth.split('-').map(Number)
    const d = new Date(year, month, 1)
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-semibold mb-4">月度统计</h2>
        <div className="text-center text-gray-400 py-16">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">月度统计</h2>

      {/* Month picker */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <button onClick={goToPrevMonth} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
          ◀
        </button>
        <span className="text-lg font-medium min-w-[120px] text-center">
          {formatMonth(yearMonth)}
        </span>
        <button
          onClick={goToNextMonth}
          className={`p-2 transition-colors rounded-lg ${
            yearMonth >= getCurrentMonth()
              ? 'text-gray-300 cursor-not-allowed'
              : 'hover:bg-gray-200'
          }`}
          disabled={yearMonth >= getCurrentMonth()}
        >
          ▶
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="text-sm text-gray-400 mb-1">本月支出</div>
          <div className="text-2xl font-bold text-gray-900 font-mono">
            {formatCurrency(monthlyStats?.total ?? 0)}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="text-sm text-gray-400 mb-1">日均支出</div>
          <div className="text-2xl font-bold text-gray-900 font-mono">
            {formatCurrency(dailyAverage)}
          </div>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <h3 className="text-base font-medium text-gray-700 mb-4">分类支出</h3>
        {!monthlyStats || monthlyStats.byCategory.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">暂无数据</p>
        ) : (
          <div className="space-y-3">
            {monthlyStats.byCategory.map(cat => (
              <div key={cat.id} className="flex items-center gap-3">
                <span className="text-lg w-8 text-center">{cat.icon}</span>
                <span className="text-sm text-gray-600 w-16">{cat.name}</span>
                <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    style={{ width: `${(cat.total / maxCatTotal) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-gray-800 font-mono w-20 text-right">
                  {formatCurrency(cat.total)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daily trend */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h3 className="text-base font-medium text-gray-700 mb-4">每日趋势</h3>
        {dailyStats.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">暂无数据</p>
        ) : (
          <div className="flex items-end gap-1 h-32">
            {dailyStats.map(d => {
              const height = d.total > 0 ? (d.total / maxDailyTotal) * 100 : 2
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-gray-400">
                    {d.total > 0 ? d.total.toFixed(0) : ''}
                  </span>
                  <div
                    className="w-full bg-blue-400 rounded-t-sm hover:bg-blue-500 transition-colors cursor-pointer"
                    style={{ height: `${Math.max(height, 2)}%` }}
                    title={`${d.date}: ${formatCurrency(d.total)} (${d.count}笔)`}
                  />
                </div>
              )
            })}
          </div>
        )}
        {/* X-axis labels */}
        {dailyStats.length > 0 && (
          <div className="flex gap-1 mt-2">
            {dailyStats.filter((_, i) => i % 5 === 0 || i === dailyStats.length - 1).map(d => (
              <div key={d.date} className="flex-1 text-[10px] text-gray-400 text-center">
                {parseInt(d.date.split('-')[2])}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
