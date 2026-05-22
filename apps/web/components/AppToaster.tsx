'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'

/** 全局 Sonner：供各页 toast.success / toast.error 使用；主题与 next-themes 一致 */
export function AppToaster() {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const toastTheme: 'light' | 'dark' | 'system' = !mounted
    ? 'system'
    : resolvedTheme === 'dark'
      ? 'dark'
      : 'light'

  return (
    <Toaster
      richColors
      theme={toastTheme}
      position="top-center"
      closeButton
      /* 避免被受保护布局顶栏等 stacking context 盖住 */
      style={{ zIndex: 100000 }}
    />
  )
}
