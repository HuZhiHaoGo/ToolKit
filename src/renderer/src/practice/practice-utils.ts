import { useCallback, useEffect, useState } from 'react'

export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const item = result[index]
    result[index] = result[other]
    result[other] = item
  }
  return result
}

export function averageTime(times: number[]): string {
  if (times.length === 0) return '—'
  const total = times.reduce((sum, time) => sum + time, 0)
  return `${Math.round(total / times.length)} 毫秒`
}

export function usePracticeKeys(handler: (event: KeyboardEvent) => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.defaultPrevented && !event.ctrlKey && !event.altKey && !event.metaKey) handler(event)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handler])
}

export function useBestScore(id: string, order: 'higher' | 'lower' = 'higher') {
  const key = `toolkit.practice.${id}.best`
  const [best, setBest] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved === null) return null
      const score = Number(saved)
      return Number.isSafeInteger(score) && score >= 0 ? score : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (best === null) return
    try {
      localStorage.setItem(key, String(best))
    } catch {
      // Storage can be unavailable in some sessions.
    }
  }, [key, best])

  const record = useCallback((score: number) => {
    setBest((previous) => {
      if (previous === null) return score
      return order === 'higher' ? Math.max(previous, score) : Math.min(previous, score)
    })
  }, [order])

  return [best, record] as const
}
