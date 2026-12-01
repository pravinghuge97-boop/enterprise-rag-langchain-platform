import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Modal({
  open = false,
  onClose,
  title,
  icon: Icon,
  children,
  footer,
  className = '',
  maxWidth = 'max-w-md'
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && open && onClose) onClose()
    }
    if (open) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/95 p-6 shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-200",
          maxWidth,
          className
        )}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-800/60">
          <h3 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
            {Icon && <Icon size={18} className="text-indigo-400" />}
            <span>{title}</span>
          </h3>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="space-y-4">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 pt-4 mt-6 border-t border-zinc-800/60">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
