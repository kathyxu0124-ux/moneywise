import CryptoJS from 'crypto-js'

// ==================== Types ====================

export type TransactionType = 'income' | 'expense'

export type Category =
  | '餐饮' | '交通' | '购物' | '住房' | '娱乐'
  | '医疗' | '教育' | '工资' | '投资' | '兼职'
  | '礼金' | '其他'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  category: Category
  description: string
  date: string // ISO date string
  createdAt: number
}

export interface Budget {
  category: Category
  limit: number
  month: string // YYYY-MM
}

export interface AppSettings {
  currency: string
  currencyId: string
  encryptionEnabled: boolean
  encryptionKey: string
}

export const CURRENCY_MAP: Record<string, string> = {
  CNY: '¥', USD: '$', EUR: '€', GBP: '£', JPY: '¥',
}

export interface AppData {
  transactions: Transaction[]
  budgets: Budget[]
  settings: AppSettings
}

// ==================== Category Definitions ====================

export const EXPENSE_CATEGORIES: Category[] = [
  '餐饮', '交通', '购物', '住房', '娱乐', '医疗', '教育', '其他'
]

export const INCOME_CATEGORIES: Category[] = [
  '工资', '投资', '兼职', '礼金', '其他'
]

export const ALL_CATEGORIES: Category[] = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])]

export const CATEGORY_ICONS: Record<Category, string> = {
  '餐饮': '🍜',
  '交通': '🚗',
  '购物': '🛍️',
  '住房': '🏠',
  '娱乐': '🎮',
  '医疗': '💊',
  '教育': '📚',
  '工资': '💰',
  '投资': '📈',
  '兼职': '💼',
  '礼金': '🎁',
  '其他': '📎',
}

export const CATEGORY_COLORS: Record<Category, string> = {
  '餐饮': 'hsl(24, 95%, 53%)',
  '交通': 'hsl(199, 89%, 48%)',
  '购物': 'hsl(280, 68%, 60%)',
  '住房': 'hsl(152, 69%, 45%)',
  '娱乐': 'hsl(340, 75%, 55%)',
  '医疗': 'hsl(168, 76%, 42%)',
  '教育': 'hsl(217, 91%, 60%)',
  '工资': 'hsl(45, 93%, 47%)',
  '投资': 'hsl(262, 83%, 58%)',
  '兼职': 'hsl(14, 90%, 55%)',
  '礼金': 'hsl(330, 80%, 60%)',
  '其他': 'hsl(222, 20%, 55%)',
}

// ==================== Smart Categorization ====================

const KEYWORD_MAP: Record<string, Category> = {
  // 餐饮
  '早餐': '餐饮', '午餐': '餐饮', '晚餐': '餐饮', '外卖': '餐饮',
  '咖啡': '餐饮', '奶茶': '餐饮', '零食': '餐饮', '水果': '餐饮',
  '超市': '餐饮', '菜': '餐饮', '饭': '餐饮', '餐': '餐饮',
  '美团': '餐饮', '饿了么': '餐饮', '麦当劳': '餐饮', '星巴克': '餐饮',
  // 交通
  '打车': '交通', '滴滴': '交通', '地铁': '交通', '公交': '交通',
  '加油': '交通', '停车': '交通', '高铁': '交通', '火车': '交通',
  '机票': '交通', '飞机': '交通', '出租车': '交通', '共享单车': '交通',
  // 购物
  '淘宝': '购物', '京东': '购物', '拼多多': '购物', '衣服': '购物',
  '鞋': '购物', '数码': '购物', '手机': '购物', '电脑': '购物',
  // 住房
  '房租': '住房', '水电': '住房', '物业': '住房', '装修': '住房',
  '家具': '住房', '房贷': '住房', '电费': '住房', '水费': '住房',
  // 娱乐
  '电影': '娱乐', '游戏': '娱乐', '旅游': '娱乐', '唱歌': '娱乐',
  'KTV': '娱乐', '演出': '娱乐', '门票': '娱乐',
  // 医疗
  '医院': '医疗', '药': '医疗', '看病': '医疗', '体检': '医疗',
  // 教育
  '书': '教育', '课程': '教育', '培训': '教育', '学费': '教育',
  // 收入
  '工资': '工资', '薪资': '工资', '奖金': '工资', '年终': '工资',
  '股票': '投资', '基金': '投资', '理财': '投资', '分红': '投资',
  '兼职': '兼职', '外快': '兼职', '接单': '兼职',
  '红包': '礼金', '礼金': '礼金', '转账': '礼金',
}

export function smartCategorize(description: string, type: TransactionType): Category {
  const text = description.toLowerCase()
  for (const [keyword, category] of Object.entries(KEYWORD_MAP)) {
    if (text.includes(keyword)) {
      if (type === 'income' && INCOME_CATEGORIES.includes(category)) return category
      if (type === 'expense' && EXPENSE_CATEGORIES.includes(category)) return category
    }
  }
  return '其他'
}

// ==================== Data Persistence ====================

const STORAGE_KEY = 'moneywise_data'
const SECRET_SALT = 'moneywise_v1'

function getDefaultData(): AppData {
  return {
    transactions: [],
    budgets: [],
    settings: {
      currency: '¥',
      currencyId: 'CNY',
      encryptionEnabled: false,
      encryptionKey: '',
    },
  }
}

function encrypt(data: string, key: string): string {
  return CryptoJS.AES.encrypt(data, key + SECRET_SALT).toString()
}

function decrypt(data: string, key: string): string {
  const bytes = CryptoJS.AES.decrypt(data, key + SECRET_SALT)
  return bytes.toString(CryptoJS.enc.Utf8)
}

function migrateData(data: AppData): AppData {
  // Add currencyId if missing (backward compat)
  if (!data.settings.currencyId) {
    const symbolToId: Record<string, string> = { '¥': 'CNY', '$': 'USD', '€': 'EUR', '£': 'GBP' }
    data.settings.currencyId = symbolToId[data.settings.currency] || 'CNY'
  }
  return data
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return generateSampleData()

    // Try parsing directly first
    try {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.transactions) return migrateData(parsed)
    } catch {
      // Might be encrypted
    }

    // Try loading with stored encryption key
    const settingsRaw = localStorage.getItem(STORAGE_KEY + '_settings')
    if (settingsRaw) {
      const settings = JSON.parse(settingsRaw)
      if (settings.encryptionEnabled && settings.encryptionKey) {
        const decrypted = decrypt(raw, settings.encryptionKey)
        return migrateData(JSON.parse(decrypted))
      }
    }

    return generateSampleData()
  } catch {
    return generateSampleData()
  }
}

export function saveData(data: AppData): void {
  try {
    const json = JSON.stringify(data)
    if (data.settings.encryptionEnabled && data.settings.encryptionKey) {
      const encrypted = encrypt(json, data.settings.encryptionKey)
      localStorage.setItem(STORAGE_KEY, encrypted)
      localStorage.setItem(STORAGE_KEY + '_settings', JSON.stringify({
        encryptionEnabled: true,
        encryptionKey: data.settings.encryptionKey,
      }))
    } else {
      localStorage.setItem(STORAGE_KEY, json)
      localStorage.removeItem(STORAGE_KEY + '_settings')
    }
  } catch (e) {
    console.error('Failed to save data:', e)
  }
}

export function exportToCSV(transactions: Transaction[], currency: string): string {
  const header = '日期,类型,分类,描述,金额(' + currency + ')\n'
  const rows = transactions
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map(t =>
      `${t.date},${t.type === 'income' ? '收入' : '支出'},${t.category},${t.description},${t.amount}`
    )
    .join('\n')
  return header + rows
}

export function exportToJSON(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

// ==================== Helpers ====================

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

export function formatCurrency(amount: number, currency: string = '¥'): string {
  return `${currency}${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function formatMonthKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function getMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-')
  return `${y}年${parseInt(m)}月`
}

export function getCurrentMonthKey(): string {
  return formatMonthKey(new Date())
}

export function getMonthTransactions(transactions: Transaction[], monthKey: string): Transaction[] {
  return transactions.filter(t => formatMonthKey(t.date) === monthKey)
}

export function calcMonthlyStats(transactions: Transaction[], monthKey: string) {
  const monthTx = getMonthTransactions(transactions, monthKey)
  const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, balance: income - expense, count: monthTx.length }
}

export function calcCategorySpending(transactions: Transaction[], monthKey: string): Record<Category, number> {
  const monthTx = getMonthTransactions(transactions, monthKey).filter(t => t.type === 'expense')
  const result: Partial<Record<Category, number>> = {}
  for (const t of monthTx) {
    result[t.category] = (result[t.category] || 0) + t.amount
  }
  return result as Record<Category, number>
}

// ==================== Sample Data ====================

function generateSampleData(): AppData {
  const now = new Date()
  const currentMonth = formatMonthKey(now)
  const lastMonth = formatMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))
  const twoMonthsAgo = formatMonthKey(new Date(now.getFullYear(), now.getMonth() - 2, 1))

  const sampleTransactions: Transaction[] = [
    // Current month
    { id: generateId(), type: 'income', amount: 18000, category: '工资', description: '3月工资', date: `${currentMonth}-05`, createdAt: Date.now() - 86400000 * 20 },
    { id: generateId(), type: 'expense', amount: 3500, category: '住房', description: '3月房租', date: `${currentMonth}-01`, createdAt: Date.now() - 86400000 * 24 },
    { id: generateId(), type: 'expense', amount: 856, category: '餐饮', description: '本周外卖和餐厅', date: `${currentMonth}-18`, createdAt: Date.now() - 86400000 * 7 },
    { id: generateId(), type: 'expense', amount: 299, category: '交通', description: '滴滴打车', date: `${currentMonth}-15`, createdAt: Date.now() - 86400000 * 10 },
    { id: generateId(), type: 'expense', amount: 1280, category: '购物', description: '京东买了双鞋', date: `${currentMonth}-12`, createdAt: Date.now() - 86400000 * 13 },
    { id: generateId(), type: 'expense', amount: 680, category: '娱乐', description: '周末看电影+密室逃脱', date: `${currentMonth}-20`, createdAt: Date.now() - 86400000 * 5 },
    { id: generateId(), type: 'expense', amount: 450, category: '餐饮', description: '朋友聚餐', date: `${currentMonth}-22`, createdAt: Date.now() - 86400000 * 3 },
    { id: generateId(), type: 'expense', amount: 200, category: '医疗', description: '买了常备药', date: `${currentMonth}-10`, createdAt: Date.now() - 86400000 * 15 },
    { id: generateId(), type: 'income', amount: 2000, category: '兼职', description: '周末兼职收入', date: `${currentMonth}-16`, createdAt: Date.now() - 86400000 * 9 },
    { id: generateId(), type: 'expense', amount: 159, category: '教育', description: '买了两本技术书', date: `${currentMonth}-08`, createdAt: Date.now() - 86400000 * 17 },
    // Last month
    { id: generateId(), type: 'income', amount: 18000, category: '工资', description: '2月工资', date: `${lastMonth}-05`, createdAt: Date.now() - 86400000 * 50 },
    { id: generateId(), type: 'expense', amount: 3500, category: '住房', description: '2月房租', date: `${lastMonth}-01`, createdAt: Date.now() - 86400000 * 55 },
    { id: generateId(), type: 'expense', amount: 1200, category: '餐饮', description: '春节聚餐多', date: `${lastMonth}-15`, createdAt: Date.now() - 86400000 * 38 },
    { id: generateId(), type: 'expense', amount: 520, category: '交通', description: '春节回家高铁', date: `${lastMonth}-08`, createdAt: Date.now() - 86400000 * 45 },
    { id: generateId(), type: 'expense', amount: 2800, category: '购物', description: '过年买新衣服', date: `${lastMonth}-03`, createdAt: Date.now() - 86400000 * 52 },
    { id: generateId(), type: 'expense', amount: 1500, category: '礼金', description: '春节红包', date: `${lastMonth}-10`, createdAt: Date.now() - 86400000 * 43 },
    { id: generateId(), type: 'income', amount: 5000, category: '礼金', description: '收到的红包', date: `${lastMonth}-12`, createdAt: Date.now() - 86400000 * 42 },
    { id: generateId(), type: 'expense', amount: 380, category: '娱乐', description: '看了场演出', date: `${lastMonth}-20`, createdAt: Date.now() - 86400000 * 33 },
    // Two months ago
    { id: generateId(), type: 'income', amount: 18000, category: '工资', description: '1月工资', date: `${twoMonthsAgo}-05`, createdAt: Date.now() - 86400000 * 80 },
    { id: generateId(), type: 'expense', amount: 3500, category: '住房', description: '1月房租', date: `${twoMonthsAgo}-01`, createdAt: Date.now() - 86400000 * 85 },
    { id: generateId(), type: 'expense', amount: 950, category: '餐饮', description: '日常餐饮', date: `${twoMonthsAgo}-15`, createdAt: Date.now() - 86400000 * 70 },
    { id: generateId(), type: 'expense', amount: 350, category: '交通', description: '日常通勤', date: `${twoMonthsAgo}-10`, createdAt: Date.now() - 86400000 * 75 },
    { id: generateId(), type: 'expense', amount: 600, category: '购物', description: '买了些日用品', date: `${twoMonthsAgo}-20`, createdAt: Date.now() - 86400000 * 65 },
    { id: generateId(), type: 'income', amount: 3000, category: '投资', description: '基金分红', date: `${twoMonthsAgo}-18`, createdAt: Date.now() - 86400000 * 67 },
  ]

  const sampleBudgets: Budget[] = [
    { category: '餐饮', limit: 2000, month: currentMonth },
    { category: '交通', limit: 500, month: currentMonth },
    { category: '购物', limit: 1500, month: currentMonth },
    { category: '住房', limit: 4000, month: currentMonth },
    { category: '娱乐', limit: 800, month: currentMonth },
    { category: '医疗', limit: 500, month: currentMonth },
    { category: '教育', limit: 300, month: currentMonth },
  ]

  return {
    transactions: sampleTransactions,
    budgets: sampleBudgets,
    settings: {
      currency: '¥',
      currencyId: 'CNY',
      encryptionEnabled: false,
      encryptionKey: '',
    },
  }
}
