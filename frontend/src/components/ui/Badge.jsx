import React from 'react'
import { cn } from '../../lib/utils'

export const badgeVariants = ({ variant = 'default', className = '' } = {}) => {
  const base = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors"
  
  const variants = {
    default: "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30",
    secondary: "bg-zinc-800 text-zinc-300 border border-zinc-700/50",
    outline: "bg-transparent text-zinc-400 border border-zinc-800",
    cyan: "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30",
    success: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
    destructive: "bg-rose-500/15 text-rose-300 border border-rose-500/30",
    purple: "bg-purple-500/15 text-purple-300 border border-purple-500/30",
  }

  return cn(base, variants[variant] || variants.default, className)
}

export function Badge({ variant = 'default', className = '', children, ...props }) {
  return (
    <span className={badgeVariants({ variant, className })} {...props}>
      {children}
    </span>
  )
}
