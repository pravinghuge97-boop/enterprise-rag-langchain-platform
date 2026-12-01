import React from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

export const buttonVariants = ({
  variant = 'primary',
  size = 'md',
  className = ''
} = {}) => {
  const base = "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]"
  
  const variants = {
    primary: "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:opacity-95 border border-indigo-400/20",
    secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700/80 border border-zinc-700/60 shadow-sm",
    outline: "border border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800/80 hover:text-white hover:border-zinc-700",
    ghost: "bg-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100",
    destructive: "bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 hover:border-rose-500/40",
  }

  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5 h-8",
    md: "px-4 py-2 text-sm gap-2 h-9",
    lg: "px-6 py-2.5 text-base gap-2.5 h-11",
    icon: "h-9 w-9 p-0 flex items-center justify-center shrink-0",
  }

  return cn(base, variants[variant] || variants.primary, sizes[size] || sizes.md, className)
}

export const Button = React.forwardRef(({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  disabled = false,
  className = '',
  children,
  ...rest
}, ref) => {
  return (
    <button
      ref={ref}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Loader2 className="animate-spin text-current" size={size === 'sm' ? 14 : 18} />}
      {!loading && Icon && <Icon size={size === 'sm' ? 14 : 18} className="shrink-0" />}
      {children && <span>{children}</span>}
      {!loading && IconRight && <IconRight size={size === 'sm' ? 14 : 18} className="shrink-0" />}
    </button>
  )
})

Button.displayName = 'Button'
