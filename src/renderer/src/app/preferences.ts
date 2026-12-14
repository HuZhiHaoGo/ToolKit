import { findTool } from './catalog'

export const prefsKey = 'toolkit.preferences.v1'
export type Preferences = {
  start: string
  sidebar: boolean
  collapsed: string[]
  favorites: string[]
  recent: string[]
  compact: boolean
  autoBackup: boolean
}
export function preferences(): Preferences {
  const defaults = {
    start: 'home',
    sidebar: true,
    collapsed: [],
    favorites: ['study', 'bom', 'journal', 'json'],
    recent: [],
    compact: false,
    autoBackup: true
  }
  try {
    const value = JSON.parse(localStorage.getItem(prefsKey) || 'null')
    if (!value) return defaults
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [])
    return {
      start: findTool(value.start) ? value.start : 'home',
      sidebar: value.sidebar !== false,
      compact: !!value.compact,
      autoBackup: value.autoBackup !== false,
      collapsed: list(value.collapsed),
      favorites: list(value.favorites).filter(findTool),
      recent: list(value.recent).filter(findTool).slice(0, 6)
    }
  } catch {
    return defaults
  }
}
export const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
