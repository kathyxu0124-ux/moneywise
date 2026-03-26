import { useState } from 'react'
import { useApp, useToast } from '@/lib/context'
import { exportToCSV, exportToJSON } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, Shield, ShieldCheck, Trash2, FileJson, FileSpreadsheet, Lock, Unlock, Globe } from 'lucide-react'

const CURRENCIES = [
  { id: 'CNY', symbol: '¥', label: '人民币 (CNY)' },
  { id: 'USD', symbol: '$', label: '美元 (USD)' },
  { id: 'EUR', symbol: '€', label: '欧元 (EUR)' },
  { id: 'GBP', symbol: '£', label: '英镑 (GBP)' },
  { id: 'JPY', symbol: '¥', label: '日元 (JPY)' },
]

export function SettingsPage() {
  const { data, dispatch } = useApp()
  const { addToast } = useToast()
  const [encryptionKey, setEncryptionKey] = useState(data.settings.encryptionKey)
  const [showConfirmClear, setShowConfirmClear] = useState(false)

  function handleExportCSV() {
    const csv = exportToCSV(data.transactions, data.settings.currency)
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MoneyWise_全部记录_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    addToast(`已导出 ${data.transactions.length} 条记录为CSV`, 'success')
  }

  function handleExportJSON() {
    const json = exportToJSON(data)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MoneyWise_备份_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    addToast('数据已导出为JSON备份', 'success')
  }

  function handleImportJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result as string)
        if (imported.transactions && imported.settings) {
          dispatch({ type: 'IMPORT_DATA', payload: imported })
          addToast('数据导入成功！', 'success')
        } else {
          addToast('文件格式不正确', 'error')
        }
      } catch {
        addToast('文件解析失败', 'error')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleToggleEncryption() {
    if (!data.settings.encryptionEnabled) {
      if (!encryptionKey || encryptionKey.length < 6) {
        addToast('加密密钥至少需要6个字符', 'error')
        return
      }
      dispatch({
        type: 'UPDATE_SETTINGS',
        payload: { encryptionEnabled: true, encryptionKey }
      })
      addToast('数据加密已启用', 'success')
    } else {
      dispatch({
        type: 'UPDATE_SETTINGS',
        payload: { encryptionEnabled: false, encryptionKey: '' }
      })
      setEncryptionKey('')
      addToast('数据加密已关闭', 'info')
    }
  }

  function handleClearAll() {
    dispatch({ type: 'CLEAR_ALL' })
    setShowConfirmClear(false)
    addToast('所有数据已清除', 'warning')
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">设置</h1>
        <p className="text-muted-foreground text-sm mt-1">管理数据、隐私和偏好</p>
      </div>

      {/* Currency */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            <CardTitle className="text-base">货币设置</CardTitle>
          </div>
          <CardDescription>选择显示的货币符号</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CURRENCIES.map(c => (
              <button
                key={c.id}
                onClick={() => dispatch({ type: 'UPDATE_SETTINGS', payload: { currency: c.symbol, currencyId: c.id } })}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-smooth border ${
                  data.settings.currencyId === c.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-muted/30 text-muted-foreground hover:bg-accent'
                }`}
              >
                <span className="text-lg mr-2">{c.symbol}</span>
                <span className="text-xs">{c.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-primary" />
            <CardTitle className="text-base">数据导出</CardTitle>
          </div>
          <CardDescription>导出你的财务数据做备份或分析</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button variant="outline" onClick={handleExportCSV} className="justify-start h-auto py-3">
              <FileSpreadsheet className="w-5 h-5 mr-3 text-income" />
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">导出CSV</p>
                <p className="text-xs text-muted-foreground">Excel兼容格式</p>
              </div>
            </Button>
            <Button variant="outline" onClick={handleExportJSON} className="justify-start h-auto py-3">
              <FileJson className="w-5 h-5 mr-3 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">导出JSON</p>
                <p className="text-xs text-muted-foreground">完整备份含设置</p>
              </div>
            </Button>
          </div>
          <div className="pt-2 border-t border-border/50">
            <label className="cursor-pointer">
              <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
              <div className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-fast">
                <Download className="w-4 h-4 rotate-180" />
                从JSON文件导入数据
              </div>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Encryption */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {data.settings.encryptionEnabled ? (
              <ShieldCheck className="w-5 h-5 text-income" />
            ) : (
              <Shield className="w-5 h-5 text-muted-foreground" />
            )}
            <CardTitle className="text-base">数据加密</CardTitle>
          </div>
          <CardDescription>
            {data.settings.encryptionEnabled
              ? '数据已使用AES-256加密保护'
              : '启用加密以保护你的财务数据'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${
            data.settings.encryptionEnabled
              ? 'bg-income/10 border border-income/20'
              : 'bg-muted/30 border border-border'
          }`}>
            {data.settings.encryptionEnabled ? (
              <Lock className="w-5 h-5 text-income" />
            ) : (
              <Unlock className="w-5 h-5 text-muted-foreground" />
            )}
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                {data.settings.encryptionEnabled ? '加密已启用' : '加密已关闭'}
              </p>
              <p className="text-xs text-muted-foreground">
                {data.settings.encryptionEnabled
                  ? '你的数据在本地存储中已被加密'
                  : '数据以明文形式存储在本地'
                }
              </p>
            </div>
            <button
              onClick={handleToggleEncryption}
              className={`relative w-12 h-7 rounded-full transition-smooth ${
                data.settings.encryptionEnabled ? 'bg-income' : 'bg-muted'
              }`}
            >
              <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-foreground transition-smooth ${
                data.settings.encryptionEnabled ? 'left-[22px]' : 'left-0.5'
              }`} />
            </button>
          </div>

          {!data.settings.encryptionEnabled && (
            <div>
              <label className="text-xs text-muted-foreground block mb-1.5">加密密钥（至少6个字符）</label>
              <input
                type="password"
                value={encryptionKey}
                onChange={(e) => setEncryptionKey(e.target.value)}
                placeholder="设置你的加密密钥..."
                className="w-full h-10 px-4 rounded-xl bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-fast"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-expense/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-expense" />
            <CardTitle className="text-base text-expense">危险操作</CardTitle>
          </div>
          <CardDescription>清除后数据无法恢复，请先导出备份</CardDescription>
        </CardHeader>
        <CardContent>
          {showConfirmClear ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-expense/10 border border-expense/20">
              <p className="text-sm text-foreground flex-1">确定要清除所有数据吗？此操作不可撤销！</p>
              <Button variant="destructive" size="sm" onClick={handleClearAll}>确认清除</Button>
              <Button variant="ghost" size="sm" onClick={() => setShowConfirmClear(false)}>取消</Button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setShowConfirmClear(true)} className="text-expense border-expense/30 hover:bg-expense/10">
              <Trash2 className="w-4 h-4 mr-2" />
              清除所有数据
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
