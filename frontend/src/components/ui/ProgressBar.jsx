import React from 'react'
import { cn } from '../../lib/utils'

export function ProgressBar({ value = 0, max = 100, variant = 'primary', className = '' }) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

  const variants = {
    primary: "bg-gradient-to-r from-indigo-500 to-cyan-500",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
  }

  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-zinc-800/80 h-2", className)}>
      <div
        className={cn("h-full transition-all duration-300 ease-out rounded-full", variants[variant] || variants.primary)}
        style={{ width: `${percentage}%` }}
      />
    </div>
  )
}
