import React from 'react'
import { cn } from '../../lib/utils'

export const Table = React.forwardRef(({ className = '', ...props }, ref) => (
  <div className="relative w-full overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-900/40">
    <table ref={ref} className={cn("w-full caption-bottom text-sm text-left text-zinc-300", className)} {...props} />
  </div>
))
Table.displayName = 'Table'

export const TableHeader = React.forwardRef(({ className = '', ...props }, ref) => (
  <thead ref={ref} className={cn("bg-zinc-900/90 text-xs font-semibold text-zinc-400 uppercase tracking-wider border-b border-zinc-800", className)} {...props} />
))
TableHeader.displayName = 'TableHeader'

export const TableBody = React.forwardRef(({ className = '', ...props }, ref) => (
  <tbody ref={ref} className={cn("divide-y divide-zinc-800/50", className)} {...props} />
))
TableBody.displayName = 'TableBody'

export const TableRow = React.forwardRef(({ className = '', ...props }, ref) => (
  <tr ref={ref} className={cn("transition-colors hover:bg-zinc-800/30 data-[state=selected]:bg-zinc-800", className)} {...props} />
))
TableRow.displayName = 'TableRow'

export const TableHead = React.forwardRef(({ className = '', ...props }, ref) => (
  <th ref={ref} className={cn("h-10 px-4 align-middle font-medium text-zinc-400 [&:has([role=checkbox])]:pr-0", className)} {...props} />
))
TableHead.displayName = 'TableHead'

export const TableCell = React.forwardRef(({ className = '', ...props }, ref) => (
  <td ref={ref} className={cn("p-4 align-middle [&:has([role=checkbox])]:pr-0", className)} {...props} />
))
TableCell.displayName = 'TableCell'
