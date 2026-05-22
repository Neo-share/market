'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'

export type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  /** 主操作按钮文案 */
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: 'primary' | 'destructive'
  onConfirm: () => void
  /** 主操作进行中时禁用按钮（如提交 mutation） */
  confirmPending?: boolean
}

const overlayClass = 'fixed inset-0 z-[120] bg-black/40'

/** 视口居中：left/top 50% + translate（Radix Portal 内，与 z-index 策略一致） */
const contentClass = cn(
  'fixed left-1/2 top-1/2 z-[120] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2',
  'rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg outline-none',
)

/**
 * 通用确认层：基于 Radix AlertDialog（禁止 `window.confirm` / 业务层勿用原生 `<dialog>` 做确认流）。
 * 内容默认置于屏幕几何中心。
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = '确定',
  cancelLabel = '取消',
  confirmVariant = 'primary',
  onConfirm,
  confirmPending = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlayClass} />
        <AlertDialog.Content
          className={contentClass}
          onOpenAutoFocus={(e) => {
            const root = e.currentTarget
            if (!(root instanceof HTMLElement)) return
            const el = root.querySelector<HTMLElement>('[data-confirm-dialog-default]')
            if (el) {
              e.preventDefault()
              el.focus()
            }
          }}
        >
          <AlertDialog.Title className="text-base font-semibold text-foreground">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-sm text-muted-foreground">{description}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end space-x-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="outline" size="sm" disabled={confirmPending}>
                {cancelLabel}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button
                type="button"
                variant={confirmVariant}
                size="sm"
                className="min-w-[5rem]"
                disabled={confirmPending}
                data-confirm-dialog-default
                onClick={(ev) => {
                  if (confirmPending) {
                    ev.preventDefault()
                    return
                  }
                  onConfirm()
                }}
              >
                {confirmPending ? '处理中…' : confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
