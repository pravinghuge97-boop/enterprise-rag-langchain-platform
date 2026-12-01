import React, { createContext, useContext } from 'react'
import { cn } from '../../lib/utils'

const TabsContext = createContext(null)

export function Tabs({ value, onValueChange, children, className = '' }) {
  return (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div className={cn("w-full", className)}>{children}</div>
    </TabsContext.Provider>
  )
}

export function TabsList({ children, className = '' }) {
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-lg bg-zinc-900/80 p-1 border border-zinc-800/80", className)}>
      {children}
    </div>
  )
}

export function TabsTrigger({ value, children, className = '' }) {
  const ctx = useContext(TabsContext)
  const active = ctx?.value === value

  return (
    <button
      type="button"
      onClick={() => ctx?.onValueChange?.(value)}
      className={cn(
        "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none",
        active
          ? "bg-zinc-800 text-indigo-300 shadow-sm border border-zinc-700/60"
          : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40",
        className
      )}
    >
      {children}
    </button>
  )
}

export function TabsContent({ value, children, className = '' }) {
  const ctx = useContext(TabsContext)
  if (ctx?.value !== value) return null

  return <div className={cn("mt-4 animate-in fade-in-50 duration-200", className)}>{children}</div>
}
