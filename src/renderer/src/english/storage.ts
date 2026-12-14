import type { Study } from './study'

let database: Promise<IDBDatabase> | undefined
function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('toolkit.english', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('study')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      database = undefined
      reject(request.error)
    }
  })
  return database
}

function complete(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

export async function readStudy(): Promise<Study | null> {
  const db = await openDatabase()
  const tx = db.transaction('study')
  const store = tx.objectStore('study')
  const keys = store.getAllKeys(),
    values = store.getAll()
  await complete(tx)
  const entries = new Map(keys.result.map((key, i) => [key, values.result[i]]))
  const saved = entries.get('current')
  if (!saved) return null
  if (saved.format !== 2) return saved
  const { format, ...state } = saved
  state.custom = entries.get('custom') ?? []
  state.stars = entries.get('stars') ?? []
  state.article = entries.get('article')
  state.days = {}
  state.words = {}
  for (const [key, value] of entries) {
    if (typeof key !== 'string') continue
    if (key.startsWith('word:')) state.words[key.slice(5)] = value
    if (key.startsWith('day:')) state.days[key.slice(4)] = value
  }
  return state
}

// Keep the original object store. Replace a legacy snapshot only inside a successful transaction.
async function write(value: Study | null, previous?: Study) {
  const db = await openDatabase()
  const tx = db.transaction('study', 'readwrite')
  const store = tx.objectStore('study')
  const done = complete(tx)
  if (!previous) store.clear()
  if (value) {
    const { words, days, custom, stars, article, ...meta } = value
    store.put({ ...meta, format: 2 }, 'current')
    if (previous?.custom !== custom) store.put(custom, 'custom')
    if (previous?.stars !== stars) store.put(stars, 'stars')
    if (previous?.article !== article) store.put(article, 'article')
    for (const name of ['words', 'days'] as const) {
      const prefix = name === 'words' ? 'word:' : 'day:'
      const current = value[name],
        old = previous?.[name]
      if (current === old) continue
      for (const id of Object.keys(current)) if (current[id] !== old?.[id]) store.put(current[id], prefix + id)
      if (old) for (const id of Object.keys(old)) if (!Object.hasOwn(current, id)) store.delete(prefix + id)
    }
  }
  return done
}

let committed: Study | null = null
let queue = Promise.resolve()
export function saveStudy(next: Study | null, previous?: Study) {
  const job = queue.then(async () => {
    await write(next, committed === previous ? previous : undefined)
    committed = next
  })
  queue = job.catch(() => {
    committed = null
  })
  return job
}
export async function snapshotStudy() {
  await queue
  return readStudy()
}
