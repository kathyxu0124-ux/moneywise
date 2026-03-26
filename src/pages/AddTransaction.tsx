import { useState, useEffect } from 'react'
import { useApp, useToast } from '@/lib/context'
import {
  smartCategorize, EXPENSE_CATEGORIES, INCOME_CATEGORIES,
  CATEGORY_ICONS, type TransactionType, type Category
} from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowDownCircle, ArrowUpCircle, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export function AddTransaction() {
  const { dispatch } = useApp()
  const { addToast } = useToast()
  const navigate = useNavigate()

  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Category>('其他')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [autoDetected, setAutoDetected] = useState(false)

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  // Smart categorization
  useEffect(() => {
    if (description.length >= 2) {
      const detected = smartCategorize(description, type)
      if (detected !== '其他') {
        setCategory(detected)
        setAutoDetected(true)
      } else {
        setAutoDetected(false)
      }
    } else {
      setAutoDetected(false)
    }
  }, [description, type])

  // Reset category when type changes
  useEffect(() => {
    if (!categories.includes(category)) {
      setCategory('其他')
    }
  }, [type])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      addToast('请输入有效金额', 'error')
      return
    }
    if (!description.trim()) {
      addToast('请输入描述', 'error')
      return
    }

    dispatch({
      type: 'ADD_TRANSACTION',
      payload: {
        type,
        amount: numAmount,
        category,
        description: description.trim(),
        date,
      },
    })

    addToast(
      `已记录${type === 'income' ? '收入' : '支出'} ¥${numAmount.toFixed(2)}`,
      'success'
    )

    // Reset form
    setAmount('')
    setDescription('')
    setCategory('其他')
    setAutoDetected(false)
  }

  function handleQuickAdd(desc: string, amt: number, cat: Category) {
    dispatch({
      type: 'ADD_TRANSACTION',
      payload: {
        type: 'expense',
        amount: amt,
        category: cat,
        description: desc,
        date: new Date().toISOString().split('T')[0],
      },
    })
    addToast(`已快速记录: ${desc} ¥${amt.toFixed(2)}`, 'success')
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">记一笔</h1>
        <p className="text-muted-foreground text-sm mt-1">快速记录收支，智能识别分类</p>
      </div>

      {/* Type Toggle */}
      <div className="flex gap-3">
        <button
          onClick={() => setType('expense')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl border-2 text-base font-semibold transition-smooth ${
            type === 'expense'
              ? 'border-expense bg-expense/10 text-expense expense-glow'
              : 'border-border bg-card text-muted-foreground hover:border-expense/30'
          }`}
        >
          <ArrowDownCircle className="w-5 h-5" />
          支出
        </button>
        <button
          onClick={() => setType('income')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl border-2 text-base font-semibold transition-smooth ${
            type === 'income'
              ? 'border-income bg-income/10 text-income income-glow'
              : 'border-border bg-card text-muted-foreground hover:border-income/30'
          }`}
        >
          <ArrowUpCircle className="w-5 h-5" />
          收入
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-5">
            {/* Amount */}
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">金额</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">¥</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className="w-full h-16 pl-12 pr-4 rounded-2xl bg-muted/50 border border-border text-3xl font-bold text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-smooth"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">描述</label>
              <div className="relative">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="输入描述，自动识别分类..."
                  className="w-full h-12 px-4 rounded-xl bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-smooth"
                />
                {autoDetected && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-primary">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="text-xs font-medium">智能识别</span>
                  </div>
                )}
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">分类</label>
              <div className="grid grid-cols-4 gap-2">
                {categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => { setCategory(cat); setAutoDetected(false) }}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-xl text-xs font-medium transition-smooth ${
                      category === cat
                        ? type === 'income'
                          ? 'bg-income/10 text-income border border-income/30'
                          : 'bg-primary/10 text-primary border border-primary/30'
                        : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 border border-transparent'
                    }`}
                  >
                    <span className="text-lg">{CATEGORY_ICONS[cat]}</span>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">日期</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-12 px-4 rounded-xl bg-muted/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-smooth"
              />
            </div>

            {/* Submit */}
            <Button
              type="submit"
              size="lg"
              className={`w-full text-base font-semibold rounded-2xl h-14 ${
                type === 'income'
                  ? 'bg-income text-income-foreground hover:bg-income/90 income-glow'
                  : ''
              }`}
              variant={type === 'expense' ? 'default' : undefined}
            >
              {type === 'income' ? '记录收入' : '记录支出'}
            </Button>
          </CardContent>
        </Card>
      </form>

      {/* Quick Add */}
      <Card>
        <CardContent className="p-5">
          <p className="text-sm font-medium text-muted-foreground mb-3">快捷记录</p>
          <div className="flex flex-wrap gap-2">
            {[
              { desc: '午餐', amt: 30, cat: '餐饮' as Category },
              { desc: '咖啡', amt: 25, cat: '餐饮' as Category },
              { desc: '地铁', amt: 6, cat: '交通' as Category },
              { desc: '打车', amt: 30, cat: '交通' as Category },
              { desc: '奶茶', amt: 18, cat: '餐饮' as Category },
            ].map(item => (
              <button
                key={item.desc}
                onClick={() => handleQuickAdd(item.desc, item.amt, item.cat)}
                className="px-4 py-2 rounded-xl bg-muted/50 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-smooth border border-border/50"
              >
                {CATEGORY_ICONS[item.cat]} {item.desc} ¥{item.amt}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
