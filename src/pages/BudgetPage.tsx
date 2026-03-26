import { useState } from 'react'
import { useApp, useToast } from '@/lib/context'
import {
  EXPENSE_CATEGORIES, CATEGORY_ICONS, CATEGORY_COLORS,
  getCurrentMonthKey, getMonthLabel, calcCategorySpending,
  formatCurrency, type Category
} from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, AlertTriangle, CheckCircle } from 'lucide-react'

export function BudgetPage() {
  const { data, dispatch } = useApp()
  const { addToast } = useToast()
  const currentMonth = getCurrentMonthKey()
  const categorySpending = calcCategorySpending(data.transactions, currentMonth)

  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editAmount, setEditAmount] = useState('')

  function handleSetBudget(category: Category) {
    const amount = parseFloat(editAmount)
    if (!amount || amount <= 0) {
      addToast('请输入有效的预算金额', 'error')
      return
    }
    dispatch({
      type: 'SET_BUDGET',
      payload: { category, limit: amount, month: currentMonth },
    })
    addToast(`${category}预算已设为 ¥${amount.toFixed(2)}`, 'success')
    setEditingCategory(null)
    setEditAmount('')
  }

  function handleDeleteBudget(category: string) {
    dispatch({
      type: 'DELETE_BUDGET',
      payload: { category, month: currentMonth },
    })
    addToast(`已删除${category}预算`, 'info')
  }

  // Calculate total budget and spending
  const monthBudgets = data.budgets.filter(b => b.month === currentMonth)
  const totalBudget = monthBudgets.reduce((s, b) => s + b.limit, 0)
  const totalSpent = Object.values(categorySpending).reduce((s, v) => s + v, 0)
  const totalPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">预算管理</h1>
        <p className="text-muted-foreground text-sm mt-1">{getMonthLabel(currentMonth)} · 按类别设置月度预算</p>
      </div>

      {/* Overall Summary */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{ background: 'var(--gradient-primary)' }} />
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">本月总支出 / 总预算</p>
              <p className="text-3xl font-bold text-foreground">
                {formatCurrency(totalSpent, data.settings.currency)}
                <span className="text-lg text-muted-foreground font-normal"> / {formatCurrency(totalBudget, data.settings.currency)}</span>
              </p>
            </div>
            <div className={`text-2xl font-bold ${totalPct >= 100 ? 'text-expense' : totalPct >= 80 ? 'text-warning' : 'text-income'}`}>
              {totalBudget > 0 ? `${Math.round(totalPct)}%` : '未设置'}
            </div>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-smooth ${
                totalPct >= 100 ? 'bg-expense' : totalPct >= 80 ? 'bg-warning' : 'bg-income'
              }`}
              style={{ width: `${Math.min(totalPct, 100)}%` }}
            />
          </div>
          {totalBudget > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              {totalPct < 80
                ? `还可以花 ${formatCurrency(totalBudget - totalSpent, data.settings.currency)}`
                : totalPct < 100
                  ? '预算即将用完，注意控制支出'
                  : `已超支 ${formatCurrency(totalSpent - totalBudget, data.settings.currency)}`
              }
            </p>
          )}
        </CardContent>
      </Card>

      {/* Category Budgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {EXPENSE_CATEGORIES.map(cat => {
          const budget = monthBudgets.find(b => b.category === cat)
          const spent = categorySpending[cat] || 0
          const limit = budget?.limit || 0
          const pct = limit > 0 ? (spent / limit) * 100 : 0
          const isOver = limit > 0 && spent > limit
          const isWarning = limit > 0 && pct >= 80 && !isOver
          const isEditing = editingCategory === cat

          return (
            <Card key={cat} className={`${isOver ? 'border-expense/30' : isWarning ? 'border-warning/30' : ''}`}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] + '18' }}
                    >
                      {CATEGORY_ICONS[cat]}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{cat}</p>
                      <p className="text-xs text-muted-foreground">
                        已花 {formatCurrency(spent, data.settings.currency)}
                      </p>
                    </div>
                  </div>
                  {isOver && <AlertTriangle className="w-5 h-5 text-expense" />}
                  {!isOver && limit > 0 && pct < 80 && <CheckCircle className="w-4 h-4 text-income/60" />}
                </div>

                {/* Progress bar */}
                {limit > 0 && (
                  <div className="mb-3">
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-smooth ${
                          isOver ? 'bg-expense' : isWarning ? 'bg-warning' : 'bg-primary'
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1.5">
                      <span className={`text-xs font-medium ${isOver ? 'text-expense' : isWarning ? 'text-warning' : 'text-muted-foreground'}`}>
                        {Math.round(pct)}%
                      </span>
                      <span className="text-xs text-muted-foreground">
                        限额 {formatCurrency(limit, data.settings.currency)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Edit mode */}
                {isEditing ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      placeholder="输入预算金额"
                      autoFocus
                      className="flex-1 h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast"
                      onKeyDown={(e) => { if (e.key === 'Enter') handleSetBudget(cat); if (e.key === 'Escape') setEditingCategory(null) }}
                    />
                    <Button size="sm" onClick={() => handleSetBudget(cat)}>保存</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingCategory(null)}>取消</Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => {
                        setEditingCategory(cat)
                        setEditAmount(limit > 0 ? limit.toString() : '')
                      }}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      {limit > 0 ? '修改预算' : '设置预算'}
                    </Button>
                    {limit > 0 && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleDeleteBudget(cat)}
                        className="text-muted-foreground hover:text-expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
