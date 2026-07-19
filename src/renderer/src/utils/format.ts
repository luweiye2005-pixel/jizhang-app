/**
 * Format a number as RMB currency string.
 * e.g., 12.5 → "¥12.50", 1234.5 → "¥1,234.50"
 */
export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

/**
 * Format a date string (YYYY-MM-DD) to Chinese format.
 * e.g., "2026-07-15" → "7月15日"
 */
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

/**
 * Format a date string to include weekday.
 * e.g., "2026-07-15" → "7月15日 周三"
 */
export function formatDateWithWeekday(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`
}

/**
 * Get today's date as YYYY-MM-DD.
 */
export function getToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * Get the current month as YYYY-MM.
 */
export function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Parse a YYYY-MM string to a display label.
 * e.g., "2026-07" → "2026年7月"
 */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-')
  return `${year}年${parseInt(month)}月`
}
