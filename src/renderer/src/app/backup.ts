import { snapshotStudy, saveStudy } from '../english/storage'
import type { Study } from '../english/study'
import { dateKey } from '../work/logic'
import { prefsKey } from './preferences'

const allowed = (key: string) =>
  key === prefsKey ||
  /^toolkit\.(journal|checklist)\.v1$/.test(key) ||
  /^toolkit\.practice\.([\w.-]+\.best|sudoku\.v1)$/.test(key) ||
  /^toolkit\.subnet\.(fixed\.v1|last\.v1\.[\d./]+)$/.test(key)
export type Snapshot = { version: 1; at: number; data: Record<string, string>; study: Study | null }
type Archive = { id: string; snapshot: Snapshot; hash: string }
const isMap = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const validNumber = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0
function validate(s: Snapshot) {
  if (s?.version !== 1 || !validNumber(s.at) || !isMap(s.data)) throw Error('文件版本或数据格式不支持。')
  for (const [key, raw] of Object.entries(s.data)) {
    if (!allowed(key) || typeof raw !== 'string') throw Error('备份含未知设置。')
    const v = JSON.parse(raw)
    if (
      key.endsWith('.best')
        ? !validNumber(v)
        : /journal|checklist/.test(key)
          ? !Array.isArray(v) ||
            v.some(
              (x) =>
                !x ||
                typeof x.title !== 'string' ||
                typeof x.project !== 'string' ||
                typeof x.done !== 'boolean' ||
                typeof x.id !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(x.date)
            )
          : !isMap(v)
    )
      throw Error('本地数据格式有误。')
  }
  const v = s.study
  if (v === null) return
  if (
    !v ||
    typeof v.book !== 'string' ||
    !validNumber(v.goal) ||
    !Array.isArray(v.custom) ||
    !Array.isArray(v.stars) ||
    !v.stars.every((x) => typeof x === 'string') ||
    !v.custom.every((x) => x && typeof x.word === 'string' && typeof x.meaning === 'string') ||
    !isMap(v.words) ||
    !isMap(v.days) ||
    !isMap(v.best) ||
    !isMap(v.lessons ?? {}) ||
    (v.article !== undefined && typeof v.article !== 'string') ||
    !isMap(v.goals ?? {}) ||
    !Object.values(v.goals ?? {}).every(validNumber) ||
    !Object.values(v.best).every(validNumber) ||
    !Object.values(v.words).every(
      (x) => x && [x.level, x.due, x.errors, x.attempts, x.spell, x.spelled].every(validNumber)
    ) ||
    !Object.values(v.days).every(
      (x) => x && [x.fresh, x.typed, x.correct, x.answers, x.reviews].every(validNumber)
    ) ||
    !Object.values(v.lessons ?? {}).every(
      (x) =>
        x &&
        Array.isArray(x.ids) &&
        x.ids.every((id) => typeof id === 'string') &&
        Number.isInteger(x.index) &&
        x.index >= 0 &&
        x.index <= x.ids.length &&
        ['记忆', '复习', '拼写'].includes(x.mode)
    )
  )
    throw Error('学习数据格式有误。')
}

async function snapshot(): Promise<Snapshot> {
  const data = Object.fromEntries(
    Object.keys(localStorage)
      .filter(allowed)
      .map((key) => [key, localStorage.getItem(key)!])
  )
  return { version: 1, at: Date.now(), data, study: await snapshotStudy() }
}
async function digest(value: Snapshot) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
async function archive(id: string): Promise<Archive> {
  const value = await snapshot()
  return { id, snapshot: value, hash: await digest(value) }
}

function storage() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('toolkit.backups', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('archives')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function transact<T>(fn: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode = 'readonly') {
  const db = await storage()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('archives', mode)
      const request = fn(tx.objectStore('archives'))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export async function history() {
  const keys = await transact((s) => s.getAllKeys())
  return keys.map(String).sort().reverse()
}
const put = (a: Archive) => transact((s) => s.put(a, a.id), 'readwrite')
export async function dailyBackup() {
  const today = dateKey()
  const keys = (await history()).filter((id) => id !== 'before')
  if (keys.includes(today)) return
  await put(await archive(today))
  for (const id of keys.slice(6)) await transact((s) => s.delete(id), 'readwrite')
  window.dispatchEvent(new Event('toolkit-backup'))
}
export async function exportBackup() {
  const a = await archive('file')
  const url = URL.createObjectURL(new Blob([JSON.stringify(a)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ToolKit-' + dateKey() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
async function verify(a: Archive) {
  if (!a?.snapshot || (await digest(a.snapshot)) !== a.hash) throw Error('备份校验失败，文件不完整或已被修改。')
  validate(a.snapshot)
  return a.snapshot
}
function writeLocal(data: Record<string, string>) {
  Object.keys(localStorage)
    .filter(allowed)
    .forEach((k) => localStorage.removeItem(k))
  for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v)
}
export async function restore(source: File | string, onRestored: () => void) {
  const a = typeof source === 'string' ? await transact((s) => s.get(source)) : JSON.parse(await source.text())
  const value = await verify(a)
  if (
    !window.confirm(
      '将以 ' +
        new Date(value.at).toLocaleString() +
        ' 的备份替换本机设置、日志、学习、练习及地址记录。恢复前会保留当前副本，成功后自动刷新。继续吗？'
    )
  )
    return
  const previous = await archive('before')
  await put(previous)
  try {
    writeLocal(value.data)
    await saveStudy(value.study)
  } catch {
    writeLocal(previous.snapshot.data)
    throw Error('恢复失败，已保留恢复前的备份。')
  }
  onRestored()
}
