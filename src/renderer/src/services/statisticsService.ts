/**
 * Service layer for statistics queries.
 */

export interface MonthlyStats {
  yearMonth: string
  total: number
  byCategory: Array<{
    id: string
    name: string
    icon: string
    total: number
    count: number
  }>
}

export interface DailyStats {
  date: string
  total: number
  count: number
}

export const statisticsService = {
  async getMonthlyStats(yearMonth: string): Promise<MonthlyStats> {
    return window.api.getMonthlyStats(yearMonth)
  },

  async getDailyStats(startDate: string, endDate: string): Promise<DailyStats[]> {
    return window.api.getDailyStats(startDate, endDate)
  }
}
