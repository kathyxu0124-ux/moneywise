import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import {
  AppData, Transaction, Budget, AppSettings,
  loadData, saveData, generateId
} from './store'

// ==================== Actions ====================

type Action =
  | { type: 'ADD_TRANSACTION'; payload: Omit<Transaction, 'id' | 'createdAt'> }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'SET_BUDGET'; payload: Budget }
  | { type: 'DELETE_BUDGET'; payload: { category: string; month: string } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'IMPORT_DATA'; payload: AppData }
  | { type: 'CLEAR_ALL' }

// ==================== Reducer ====================

function appReducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'ADD_TRANSACTION': {
      const newTx: Transaction = {
        ...action.payload,
        id: generateId(),
        createdAt: Date.now(),
      }
      return { ...state, transactions: [newTx, ...state.transactions] }
    }
    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter(t => t.id !== action.payload),
      }
    case 'SET_BUDGET': {
      const existing = state.budgets.findIndex(
        b => b.category === action.payload.category && b.month === action.payload.month
      )
      const budgets = [...state.budgets]
      if (existing >= 0) {
        budgets[existing] = action.payload
      } else {
        budgets.push(action.payload)
      }
      return { ...state, budgets }
    }
    case 'DELETE_BUDGET':
      return {
        ...state,
        budgets: state.budgets.filter(
          b => !(b.category === action.payload.category && b.month === action.payload.month)
        ),
      }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } }
    case 'IMPORT_DATA':
      return action.payload
    case 'CLEAR_ALL':
      return {
        transactions: [],
        budgets: [],
        settings: state.settings,
      }
    default:
      return state
  }
}

// ==================== Context ====================

interface AppContextType {
  data: AppData
  dispatch: React.Dispatch<Action>
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, dispatch] = useReducer(appReducer, null, loadData)

  useEffect(() => {
    saveData(data)
  }, [data])

  return (
    <AppContext.Provider value={{ data, dispatch }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

// ==================== Toast ====================

interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
}

interface ToastContextType {
  toasts: Toast[]
  addToast: (message: string, type?: Toast['type']) => void
  removeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([])

  const addToast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = generateId()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
