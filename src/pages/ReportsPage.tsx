import { useState, useMemo } from 'react'
import { useApp } from '@/lib/context'
import {
  formatCurrency, formatMonthKey, getMonthLabel,
  calcMonthlyStats, calcCategorySpending,
  CATEGORY_COLORS, EXPENSE_CATEGORIES, CATEGORY_ICONS,
  type Category
} from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'

export function ReportsPage() {
  const { data } = useApp()
  const [selectedMonth, setSelectedMonth] = useState(formatMonthKey(new Date()))

  // Get last 6 months
  const months = useMemo(() => {
    const result: string[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      result.push(formatMonthKey(d))
    }
    return result
  }, [])

  // Trend data for area chart
  const trendData = useMemo(() => {
    return months.map(month => {
      const stats = calcMonthlyStats(data.transactions, month)
      const [, m] = month.split('-')
      return {
        month: `${parseInt(m)}月`,
        monthKey: month,
        收入: stats.income,
        支出: stats.expense,
        结余: stats.balance,
      }
    })
  }, [data.transactions, months])

  // Category comparison bar chart data
  const categoryData = useMemo(() => {
    return EXPENSE_CATEGORIES.filter(cat => cat !== '其他').map(cat => {
      const row: Record<string, string | number> = { category: cat }
      months.slice(-3).forEach(month => {
        const spending = calcCategorySpending(data.transactions, month)
        const [, m] = month.split('-')
        row[`${parseInt(m)}月`] = spending[cat] || 0
      })
      return row
    })
  }, [data.transactions, months])

  // Current month stats
  const currentStats = calcMonthlyStats(data.transactions, selectedMonth)
  const prevMonth = formatMonthKey(new Date(
    parseInt(selectedMonth.split('-')[0]),
    parseInt(selectedMonth.split('-')[1]) - 2, 1
  ))
  const prevStats = calcMonthlyStats(data.transactions, prevMonth)

  const expenseChange = prevStats.expense > 0
    ? ((currentStats.expense - prevStats.expense) / prevStats.expense * 100).toFixed(1)
    : '0'
  const incomeChange = prevStats.income > 0
    ? ((currentStats.income - prevStats.income) / prevStats.income * 100).toFixed(1)
    : '0'

  // Category spending for selected month
  const selectedCategorySpending = calcCategorySpending(data.transactions, selectedMonth)
  const topCategories = Object.entries(selectedCategorySpending)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])

  // Navigation
  function navigateMonth(dir: number) {
    const [y, m] = selectedMonth.split('-').map(Number)
    const d = new Date(y, m - 1 + dir, 1)
    setSelectedMonth(formatMonthKey(d))
  }

  const barColors = ['hsl(217, 91%, 60%)', 'hsl(152, 69%, 45%)', 'hsl(280, 68%, 60%)']

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with month selector */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">月度报告</h1>
          <p className="text-muted-foreground text-sm mt-1">分析支出趋势，优化理财习惯</p>
        </div>
        <div className="flex items-center gap-2 bg-card rounded-xl border border-border/50 p-1">
          <button
            onClick={() => navigateMonth(-1)}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-fast"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-foreground px-2 min-w-[80px] text-center">
            {getMonthLabel(selectedMonth)}
          </span>
          <button
            onClick={() => navigateMonth(1)}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-fast"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-income" />
              <span className="text-sm text-muted-foreground">收入</span>
            </div>
            <p className="text-2xl font-bold text-income">{formatCurrency(currentStats.income, data.settings.currency)}</p>
            <p className={`text-xs mt-1 ${parseFloat(incomeChange) >= 0 ? 'text-income' : 'text-expense'}`}>
              {parseFloat(incomeChange) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(incomeChange))}% 较上月
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-expense" />
              <span className="text-sm text-muted-foreground">支出</span>
            </div>
            <p className="text-2xl font-bold text-expense">{formatCurrency(currentStats.expense, data.settings.currency)}</p>
            <p className={`text-xs mt-1 ${parseFloat(expenseChange) <= 0 ? 'text-income' : 'text-expense'}`}>
              {parseFloat(expenseChange) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(expenseChange))}% 较上月
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">储蓄率</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              {currentStats.income > 0
                ? `${Math.round(((currentStats.income - currentStats.expense) / currentStats.income) * 100)}%`
                : '0%'
              }
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              结余 {formatCurrency(currentStats.balance, data.settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">收支趋势（近6个月）</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(152, 69%, 45%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(152, 69%, 45%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(0, 72%, 58%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(0, 72%, 58%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 18%)" />
                <XAxis dataKey="month" stroke="hsl(215, 20%, 55%)" fontSize={12} />
                <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} tickFormatter={(v) => `¥${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload) return null
                    return (
                      <div className="chart-tooltip px-4 py-3">
                        <p className="text-sm font-medium text-foreground mb-2">{label}</p>
                        {payload.map((p, i) => (
                          <p key={i} className="text-xs text-muted-foreground">
                            <span style={{ color: p.color }}>●</span> {p.name}: {formatCurrency(p.value as number)}
                          </p>
                        ))}
                      </div>
                    )
                  }}
                />
                <Legend
                  formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
                />
                <Area type="monotone" dataKey="收入" stroke="hsl(152, 69%, 45%)" fill="url(#incomeGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="支出" stroke="hsl(0, 72%, 58%)" fill="url(#expenseGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">分类对比（近3个月）</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 20%, 18%)" />
                  <XAxis type="number" stroke="hsl(215, 20%, 55%)" fontSize={11} tickFormatter={(v) => `¥${v}`} />
                  <YAxis dataKey="category" type="category" stroke="hsl(215, 20%, 55%)" fontSize={11} width={40} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload) return null
                      return (
                        <div className="chart-tooltip px-4 py-3">
                          <p className="text-sm font-medium text-foreground mb-2">{label}</p>
                          {payload.map((p, i) => (
                            <p key={i} className="text-xs text-muted-foreground">
                              <span style={{ color: p.color }}>●</span> {p.name}: {formatCurrency(p.value as number)}
                            </p>
                          ))}
                        </div>
                      )
                    }}
                  />
                  <Legend formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>} />
                  {months.slice(-3).map((month, i) => {
                    const [, m] = month.split('-')
                    return (
                      <Bar
                        key={month}
                        dataKey={`${parseInt(m)}月`}
                        fill={barColors[i]}
                        radius={[0, 4, 4, 0]}
                        barSize={8}
                      />
                    )
                  })}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Spending Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{getMonthLabel(selectedMonth)} 支出排行</CardTitle>
          </CardHeader>
          <CardContent>
            {topCategories.length > 0 ? (
              <div className="space-y-3">
                {topCategories.map(([cat, amount], index) => {
                  const totalExpense = topCategories.reduce((s, [, v]) => s + v, 0)
                  const pct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0
                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm w-5 text-center font-medium text-muted-foreground">
                            {index + 1}
                          </span>
                          <span>{CATEGORY_ICONS[cat as Category]}</span>
                          <span className="text-sm font-medium text-foreground">{cat}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-foreground">
                            {formatCurrency(amount, data.settings.currency)}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden ml-7">
                        <div
                          className="h-full rounded-full transition-smooth"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: CATEGORY_COLORS[cat as Category],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center">
                <p className="text-sm text-muted-foreground">本月暂无支出</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
