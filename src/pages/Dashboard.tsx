import { useApp } from '@/lib/context'
import {
  formatCurrency, getCurrentMonthKey, calcMonthlyStats,
  calcCategorySpending, getMonthLabel, formatDate,
  CATEGORY_ICONS, CATEGORY_COLORS, EXPENSE_CATEGORIES,
  type Category
} from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useNavigate } from 'react-router-dom'

export function Dashboard() {
  const { data } = useApp()
  const navigate = useNavigate()
  const currentMonth = getCurrentMonthKey()
  const stats = calcMonthlyStats(data.transactions, currentMonth)
  const categorySpending = calcCategorySpending(data.transactions, currentMonth)
  const totalBalance = data.transactions.reduce(
    (acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0
  )

  // Pie chart data
  const pieData = Object.entries(categorySpending)
    .filter(([, v]) => v > 0)
    .map(([cat, amount]) => ({
      name: cat,
      value: amount,
      color: CATEGORY_COLORS[cat as Category],
    }))
    .sort((a, b) => b.value - a.value)

  // Recent transactions
  const recentTx = [...data.transactions]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 6)

  // Budget alerts
  const budgetAlerts = data.budgets
    .filter(b => b.month === currentMonth)
    .map(b => {
      const spent = categorySpending[b.category as Category] || 0
      const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0
      return { ...b, spent, pct }
    })
    .filter(b => b.pct >= 80)
    .sort((a, b) => b.pct - a.pct)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">仪表板</h1>
        <p className="text-muted-foreground text-sm mt-1">{getMonthLabel(currentMonth)} · 财务概览</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Balance */}
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ background: 'var(--gradient-primary)' }} />
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">总余额</span>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-primary/10">
                <Wallet className="w-4 h-4 text-primary" />
              </div>
            </div>
            <p className={`text-2xl font-bold ${totalBalance >= 0 ? 'text-income' : 'text-expense'}`}>
              {formatCurrency(Math.abs(totalBalance), data.settings.currency)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {totalBalance >= 0 ? '财务状况良好' : '支出超出收入'}
            </p>
          </CardContent>
        </Card>

        {/* Monthly Income */}
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ background: 'var(--gradient-income)' }} />
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">本月收入</span>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-income/10">
                <TrendingUp className="w-4 h-4 text-income" />
              </div>
            </div>
            <p className="text-2xl font-bold text-income">
              {formatCurrency(stats.income, data.settings.currency)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{stats.count} 笔交易</p>
          </CardContent>
        </Card>

        {/* Monthly Expense */}
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ background: 'var(--gradient-expense)' }} />
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">本月支出</span>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-expense/10">
                <TrendingDown className="w-4 h-4 text-expense" />
              </div>
            </div>
            <p className="text-2xl font-bold text-expense">
              {formatCurrency(stats.expense, data.settings.currency)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              占收入 {stats.income > 0 ? Math.round((stats.expense / stats.income) * 100) : 0}%
            </p>
          </CardContent>
        </Card>

        {/* Monthly Balance */}
        <Card className="relative overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">本月结余</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${stats.balance >= 0 ? 'bg-income/10' : 'bg-expense/10'}`}>
                {stats.balance >= 0 ? (
                  <ArrowUpRight className="w-4 h-4 text-income" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-expense" />
                )}
              </div>
            </div>
            <p className={`text-2xl font-bold ${stats.balance >= 0 ? 'text-income' : 'text-expense'}`}>
              {stats.balance >= 0 ? '+' : ''}{formatCurrency(stats.balance, data.settings.currency)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.balance >= 0 ? '本月有盈余 👍' : '注意控制支出'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Budget Alerts */}
      {budgetAlerts.length > 0 && (
        <div className="space-y-2">
          {budgetAlerts.map(alert => (
            <div
              key={alert.category}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
                alert.pct >= 100
                  ? 'border-expense/30 bg-expense-muted'
                  : 'border-warning/30 bg-warning/10'
              } animate-fade-in cursor-pointer`}
              onClick={() => navigate('/budget')}
            >
              <span className="text-lg">{CATEGORY_ICONS[alert.category as Category]}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {alert.category}预算{alert.pct >= 100 ? '已超支！' : '即将用完'}
                </p>
                <p className="text-xs text-muted-foreground">
                  已用 {formatCurrency(alert.spent, data.settings.currency)} / {formatCurrency(alert.limit, data.settings.currency)}
                  （{Math.round(alert.pct)}%）
                </p>
              </div>
              <div className={`text-sm font-bold ${alert.pct >= 100 ? 'text-expense' : 'text-warning'}`}>
                {Math.round(alert.pct)}%
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Spending Breakdown Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">支出分布</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="flex flex-col items-center">
                <div className="w-full h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null
                          const d = payload[0]
                          return (
                            <div className="chart-tooltip px-3 py-2">
                              <p className="text-sm font-medium text-foreground">{d.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(d.value as number, data.settings.currency)}
                              </p>
                            </div>
                          )
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-2 w-full">
                  {pieData.slice(0, 6).map(item => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-xs text-muted-foreground truncate">{item.name}</span>
                      <span className="text-xs font-medium text-foreground ml-auto">
                        {formatCurrency(item.value, data.settings.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-[220px] flex items-center justify-center">
                <p className="text-sm text-muted-foreground">本月暂无支出记录</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Budget Progress + Recent Transactions */}
        <div className="lg:col-span-3 space-y-6">
          {/* Budget Progress */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">预算进度</CardTitle>
                <button
                  onClick={() => navigate('/budget')}
                  className="text-xs text-primary hover:text-primary/80 transition-fast"
                >
                  管理预算 →
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {EXPENSE_CATEGORIES.slice(0, 5).map(cat => {
                  const budget = data.budgets.find(b => b.category === cat && b.month === currentMonth)
                  const spent = categorySpending[cat] || 0
                  const limit = budget?.limit || 0
                  const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0
                  const isOver = limit > 0 && spent > limit
                  const isWarning = limit > 0 && pct >= 80 && !isOver

                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span>{CATEGORY_ICONS[cat]}</span>
                          {cat}
                        </span>
                        <span className={`font-medium ${isOver ? 'text-expense' : isWarning ? 'text-warning' : 'text-foreground'}`}>
                          {formatCurrency(spent, data.settings.currency)}
                          {limit > 0 && ` / ${formatCurrency(limit, data.settings.currency)}`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-smooth ${
                            isOver ? 'bg-expense' : isWarning ? 'bg-warning' : 'bg-primary'
                          }`}
                          style={{ width: `${limit > 0 ? pct : 0}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">最近交易</CardTitle>
                <button
                  onClick={() => navigate('/transactions')}
                  className="text-xs text-primary hover:text-primary/80 transition-fast"
                >
                  查看全部 →
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {recentTx.length > 0 ? recentTx.map(tx => (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent/30 transition-fast -mx-1"
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-muted text-base">
                      {CATEGORY_ICONS[tx.category]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {tx.category} · {formatDate(tx.date)}
                      </p>
                    </div>
                    <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, data.settings.currency)}
                    </span>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-8">暂无交易记录，点击「记一笔」开始</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
