import React from 'react'
import { cn } from '../../lib/utils'

export const Card = React.forwardRef(({
  variant = 'default',
  hover = false,
  className = '',
  children,
  onClick,
  ...rest
}, ref) => {
  const base = "rounded-xl border transition-all duration-200"
  
  const variants = {
    default: "bg-zinc-900/60 border-zinc-800/80 backdrop-blur-md shadow-lg shadow-black/20",
    glass: "bg-zinc-900/40 border-zinc-800/60 backdrop-blur-xl shadow-xl shadow-black/40",
    outline: "bg-transparent border-zinc-800",
    gradient: "bg-gradient-to-br from-zinc-900/90 via-zinc-900/50 to-zinc-950/80 border-indigo-500/20 shadow-indigo-500/5",
  }

  const hoverEffect = (hover || onClick) ? "hover:border-zinc-700 hover:shadow-indigo-500/10 hover:-translate-y-0.5 cursor-pointer" : ""

  return (
    <div
      ref={ref}
      className={cn(base, variants[variant] || variants.default, hoverEffect, className)}
      onClick={onClick}
      {...rest}
    >
      {children}
    </div>
  )
})
Card.displayName = 'Card'

export const CardHeader = React.forwardRef(({ className = '', ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col space-y-1.5 p-5 pb-3", className)} {...props} />
))
CardHeader.displayName = 'CardHeader'

export const CardTitle = React.forwardRef(({ className = '', ...props }, ref) => (
  <h3 ref={ref} className={cn("text-base font-semibold leading-none tracking-tight text-zinc-100 flex items-center gap-2", className)} {...props} />
))
CardTitle.displayName = 'CardTitle'

export const CardDescription = React.forwardRef(({ className = '', ...props }, ref) => (
  <p ref={ref} className={cn("text-xs text-zinc-400 leading-relaxed", className)} {...props} />
))
CardDescription.displayName = 'CardDescription'

export const CardContent = React.forwardRef(({ className = '', ...props }, ref) => (
  <div ref={ref} className={cn("p-5 pt-0", className)} {...props} />
))
CardContent.displayName = 'CardContent'

export const CardFooter = React.forwardRef(({ className = '', ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center p-5 pt-0 border-t border-zinc-800/50 mt-4", className)} {...props} />
))
CardFooter.displayName = 'CardFooter'
