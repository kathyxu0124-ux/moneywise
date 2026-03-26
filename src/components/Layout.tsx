import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, PlusCircle, Wallet, BarChart3,
  List, Settings, TrendingUp, Menu, X
} from 'lucide-react'
import { useState } from 'react'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: '仪表板' },
  { to: '/add', icon: PlusCircle, label: '记一笔' },
  { to: '/budget', icon: Wallet, label: '预算' },
  { to: '/reports', icon: BarChart3, label: '报告' },
  { to: '/transactions', icon: List, label: '记录' },
  { to: '/settings', icon: Settings, label: '设置' },
]

export function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <>
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-card/80 backdrop-blur-xl border-b border-border/50 z-40 flex items-center px-4">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-fast"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <div className="flex items-center gap-2 ml-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
            <TrendingUp className="w-4 h-4 text-foreground" />
          </div>
          <span className="font-bold text-foreground text-lg">MoneyWise</span>
        </div>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-background/60 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-card/50 backdrop-blur-xl border-r border-border/50 z-50
        flex flex-col transition-smooth
        lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-border/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
              <TrendingUp className="w-5 h-5 text-foreground" />
            </div>
            <div>
              <span className="font-bold text-foreground text-lg tracking-tight">MoneyWise</span>
              <p className="text-[10px] text-muted-foreground -mt-0.5">智能支出追踪</p>
            </div>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-smooth
                ${isActive
                  ? 'bg-primary/10 text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                }
              `}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
              {item.to === '/add' && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/20 text-primary">
                  快捷
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-border/30">
          <div className="glass-card rounded-xl p-3">
            <p className="text-xs text-muted-foreground">所有数据安全存储在本地</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">支持AES加密保护</p>
          </div>
        </div>
      </aside>
    </>
  )
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="lg:pl-64 pt-16 lg:pt-0">
        <div className="p-4 lg:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
