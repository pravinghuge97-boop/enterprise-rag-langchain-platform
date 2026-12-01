import React from 'react'
import { cn } from '../../lib/utils'

export const Input = React.forwardRef(({
  className = '',
  type = 'text',
  icon: Icon,
  error,
  ...props
}, ref) => {
  return (
    <div className="relative w-full">
      {Icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">
          <Icon size={16} />
        </div>
      )}
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-sm text-zinc-100 placeholder:text-zinc-500 shadow-sm transition-all focus-visible:outline-none focus-visible:border-indigo-500 focus-visible:ring-1 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50",
          Icon ? "pl-9" : "",
          error ? "border-rose-500 focus-visible:ring-rose-500" : "",
          className
        )}
        ref={ref}
        {...props}
      />
      {error && <span className="text-xs text-rose-400 mt-1 block">{error}</span>}
    </div>
  )
})
Input.displayName = 'Input'

export const Label = React.forwardRef(({ className = '', ...props }, ref) => (
  <label
    ref={ref}
    className={cn("text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 block", className)}
    {...props}
  />
))
Label.displayName = 'Label'
