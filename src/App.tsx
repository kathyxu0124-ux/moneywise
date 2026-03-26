import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider, ToastProvider } from '@/lib/context'
import { Layout } from '@/components/Layout'
import { ToastContainer } from '@/components/Toast'
import { Dashboard } from '@/pages/Dashboard'
import { AddTransaction } from '@/pages/AddTransaction'
import { BudgetPage } from '@/pages/BudgetPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { SettingsPage } from '@/pages/SettingsPage'

function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <BrowserRouter basename="/moneywise">
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/add" element={<AddTransaction />} />
              <Route path="/budget" element={<BudgetPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </Layout>
          <ToastContainer />
        </BrowserRouter>
      </ToastProvider>
    </AppProvider>
  )
}

export default App
