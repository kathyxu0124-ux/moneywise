import { useState, useMemo } from 'react'
import { useApp, useToast } from '@/lib/context'
import {
  formatCurrency, formatDate, CATEGORY_ICONS, ALL_CATEGORIES,
  exportToCSV, type Category, type TransactionType
} from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Search, Filter, Download, Trash2, X, ChevronDown } from 'lucide-react'

export function TransactionsPage() {
  const { data, dispatch } = useApp()
  const { addToast } = useToast()

  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState<Category | ''>('')
  const [filterType, setFilterType] = useState<TransactionType | ''>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Filter transactions
  const filtered = useMemo(() => {
    return data.transactions
      .filter(t => {
        if (search && !t.description.toLowerCase().includes(search.toLowerCase()) && !t.category.includes(search)) return false
        if (filterCategory && t.category !== filterCategory) return false
        if (filterType && t.type !== filterType) return false
        if (dateFrom && t.date < dateFrom) return false
        if (dateTo && t.date > dateTo) return false
        return true
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [data.transactions, search, filterCategory, filterType, dateFrom, dateTo])

  function handleExport() {
    const csv = exportToCSV(filtered, data.settings.currency)
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `支出记录_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    addToast(`已导出 ${filtered.length} 条记录`, 'success')
  }

  function handleDelete(id: string) {
    dispatch({ type: 'DELETE_TRANSACTION', payload: id })
    addToast('已删除交易记录', 'info')
  }

  function clearFilters() {
    setSearch('')
    setFilterCategory('')
    setFilterType('')
    setDateFrom('')
    setDateTo('')
  }

  const hasFilters = search || filterCategory || filterType || dateFrom || dateTo

  // Group by date
  const grouped = useMemo(() => {
    const groups: Record<string, typeof filtered> = {}
    for (const tx of filtered) {
      if (!groups[tx.date]) groups[tx.date] = []
      groups[tx.date].push(tx)
    }
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">交易记录</h1>
          <p className="text-muted-foreground text-sm mt-1">共 {data.transactions.length} 条 · 当前显示 {filtered.length} 条</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="w-4 h-4 mr-1.5" />
          导出CSV
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索描述或分类..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast"
              />
            </div>
            <Button
              variant={showFilters ? 'default' : 'outline'}
              size="default"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="w-4 h-4 mr-1.5" />
              筛选
              {hasFilters && (
                <span className="ml-1.5 w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] flex items-center justify-center font-bold">
                  !
                </span>
              )}
            </Button>
          </div>

          {/* Expanded filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-in">
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">类型</label>
                <div className="relative">
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as TransactionType | '')}
                    className="w-full h-9 px-3 pr-8 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast appearance-none"
                  >
                    <option value="">全部</option>
                    <option value="income">收入</option>
                    <option value="expense">支出</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">分类</label>
                <div className="relative">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value as Category | '')}
                    className="w-full h-9 px-3 pr-8 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast appearance-none"
                  >
                    <option value="">全部分类</option>
                    {ALL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">开始日期</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">结束日期</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast"
                />
              </div>
              {hasFilters && (
                <div className="sm:col-span-2 lg:col-span-4">
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                    <X className="w-3.5 h-3.5 mr-1" />
                    清除所有筛选
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction List */}
      <div className="space-y-4">
        {grouped.length > 0 ? grouped.map(([date, txs]) => (
          <div key={date}>
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="text-xs font-medium text-muted-foreground">{formatDate(date)}</p>
              <p className="text-xs text-muted-foreground">
                {txs.length} 笔 · 支出 {formatCurrency(
                  txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
                  data.settings.currency
                )}
              </p>
            </div>
            <Card>
              <CardContent className="p-2">
                {txs.map((tx, i) => (
                  <div
                    key={tx.id}
                    className={`flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-accent/30 transition-fast group ${
                      i < txs.length - 1 ? 'border-b border-border/30' : ''
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-muted text-lg flex-shrink-0">
                      {CATEGORY_ICONS[tx.category]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">{tx.category}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, data.settings.currency)}
                      </span>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-expense hover:bg-expense/10 transition-fast"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-sm">
              {hasFilters ? '没有符合条件的记录' : '暂无交易记录'}
            </p>
            {hasFilters && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={clearFilters}>
                清除筛选条件
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
