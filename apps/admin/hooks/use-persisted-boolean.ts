'use client'

import { useEffect, useState } from 'react'

export function usePersistedBoolean(
  key: string,
  defaultValue: boolean,
): [boolean, (value: boolean | ((prev: boolean) => boolean)) => void, boolean] {
  const [value, setValue] = useState<boolean>(defaultValue)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(key)
    if (stored !== null) {
      setValue(stored === 'true')
    }
    setHydrated(true)
  }, [key])

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(key, String(value))
    }
  }, [key, value, hydrated])

  return [value, setValue, hydrated]
}
