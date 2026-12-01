import { useEffect, useRef } from 'react'
import { AlertTriangle, AlertCircle, Info } from 'lucide-react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'

export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  showCancel = true,
  onConfirm,
  onCancel,
}) {
  const cancelBtnRef = useRef(null)

  useEffect(() => {
    if (open) cancelBtnRef.current?.focus()
  }, [open])

  const iconMap = {
    danger: <AlertTriangle size={20} className="text-rose-400" />,
    warning: <AlertCircle size={20} className="text-amber-400" />,
    info: <Info size={20} className="text-cyan-400" />,
  }

  const btnVariantMap = {
    danger: 'destructive',
    warning: 'primary',
    info: 'primary',
  }

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      icon={() => iconMap[variant] || iconMap.danger}
      footer={
        <>
          {showCancel && (
            <Button
              ref={cancelBtnRef}
              variant="ghost"
              onClick={onCancel}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            variant={btnVariantMap[variant] || 'destructive'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {message && <p className="text-sm text-zinc-300 leading-relaxed">{message}</p>}
    </Modal>
  )
}
