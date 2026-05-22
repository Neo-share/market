'use client'

import { useCallback, useLayoutEffect, useState } from 'react'

/**
 * 布尔偏好写入 localStorage（'1' / '0'）。
 * hydrated 为 true 后值才与本地存储对齐，避免 SSR 与首帧不一致。
 */
export function usePersistedBoolean(
  storageKey: string,
  defaultValue: boolean,
): [
  value: boolean,
  setValue: (next: boolean | ((prev: boolean) => boolean)) => void,
  hydrated: boolean,
] {
  const [value, setValueState] = useState(defaultValue)
  const [hydrated, setHydrated] = useState(false)

  useLayoutEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw === '0') setValueState(false)
      else if (raw === '1') setValueState(true)
    } catch {
      // 隐私模式等
    }
    setHydrated(true)
  }, [storageKey])

  const setValue = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setValueState((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next
        try {
          localStorage.setItem(storageKey, resolved ? '1' : '0')
        } catch {
          // ignore
        }
        return resolved
      })
    },
    [storageKey],
  )

  return [value, setValue, hydrated]
}
