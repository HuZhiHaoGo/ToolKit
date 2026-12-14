import { snapshotStudy } from './storage'
export { saveStudy } from './storage'
import { createContext, useContext } from 'react'
import { books, keyOf, contextualWord, lookup, type Word } from './dictionary'

export interface Progress {
  level: number
  due: number
  attempts: number
  errors: number
  spell: number
  spelled: number
}

export interface Day {
  answers: number
  correct: number
  fresh: number
  reviews: number
  typed: number
  byBook?: Record<string, { fresh: number; reviews: number }>
}

export type Rating = 'known' | 'unsure' | 'again' | 'right' | 'wrong'
export type Mode = '记忆' | '复习' | '拼写'
export type Lesson = { mode: Mode; ids: string[]; index: number; correct: number }

export interface Study {
  book: string
  goals?: Record<string, number>
  goal: number
  words: Record<string, Progress>
  stars: string[]
  custom: Word[]
  days: Record<string, Day>
  lessons: Record<string, Lesson>
  article?: string
  best: Record<string, number>
}

export const emptyDay = (): Day => ({ answers: 0, correct: 0, fresh: 0, reviews: 0, typed: 0 })
export const today = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
const gaps = [0, 1, 3, 7, 15, 30, 60]
export const isDue = (record: Progress, now: number) => record.due > 0 && record.due <= now

export function recordAnswer(state: Study, id: string, rating: Rating, spelling = false, now = Date.now()): Study {
  const date = today(new Date(now))
  const day = { ...(state.days[date] ?? emptyDay()) }
  const entry = Object.hasOwn(state.words, id) ? { ...state.words[id] }
    : { level: 0, due: 0, attempts: 0, errors: 0, spell: 0, spelled: 0 }
  const success = rating === 'known' || rating === 'right'
  let lessons = state.lessons
  if (rating === 'known' || rating === 'again' || rating === 'unsure') {
    // A shared word may also be waiting in another book's paused group.
    lessons = { ...state.lessons }
    for (const [book, lesson] of Object.entries(lessons)) {
      if (book === state.book || lesson.mode === '拼写' || !lesson.ids.includes(id, lesson.index)) continue
      const ids = lesson.ids.filter((word, i) => i < lesson.index || word !== id)
      if (ids.length === lesson.index) delete lessons[book]
      else lessons[book] = { ...lesson, ids }
    }
    const counter = entry.due ? 'reviews' : 'fresh'
    day[counter]++
    const counts = { ...(day.byBook?.[state.book] ?? { fresh: 0, reviews: 0 }) }
    counts[counter]++
    day.byBook = { ...day.byBook, [state.book]: counts }
    if (rating === 'known') {
      entry.level = Math.min(gaps.length - 1, entry.level + 1)
      const next = new Date(now)
      next.setDate(next.getDate() + gaps[entry.level])
      entry.due = next.setHours(0, 0, 0, 0)
    } else {
      entry.level = rating === 'again' ? 0 : Math.max(0, entry.level - 1)
      entry.due = now + (rating === 'again' ? 60_000 : 600_000)
    }
  } else if (!success) {
    entry.level = Math.max(0, entry.level - 1)
    entry.due = Math.min(entry.due || Infinity, now + 600_000)
  }
  entry.attempts++
  day.answers++
  if (!success) entry.errors++
  else day.correct++
  if (spelling) {
    entry.spell++
    if (success) entry.spelled++
  }
  return { ...state, lessons, days: { ...state.days, [date]: day }, words: { ...state.words, [id]: entry } }
}

export function wordList(state: Study, book = state.book): string[] {
  if (book === '生词本') return state.stars
  if (book === '自定义') return state.custom.map((w) => keyOf(w.word))
  if (book === '错词本') return Object.keys(state.words).filter((id) => state.words[id].errors)
    .sort((a, b) => state.words[b].errors - state.words[a].errors)
  return books[book] ?? []
}

export function bookPlan(state: Study, book: string, now: number) {
  const ids = wordList(state, book)
  const fresh = ids.filter((id) => !state.words[id]?.due)
  const due = ids.filter((id) => state.words[id] && isDue(state.words[id], now))
    .sort((a, b) => state.words[a].due - state.words[b].due)
  const day = state.days[today(new Date(now))]?.byBook?.[book] ?? { fresh: 0, reviews: 0 }
  const goal = state.goals?.[book] ?? state.goal
  const remaining = Math.max(0, goal - day.fresh)
  const plan = [...due.slice(0, 5), ...fresh.slice(0, remaining)].slice(0, 5)
  return { ids, fresh, due, day, remaining, plan, goal }
}

export function setLesson(state: Study, lesson?: Lesson): Study {
  const lessons = { ...state.lessons }
  if (lesson) lessons[state.book] = lesson
  else delete lessons[state.book]
  return { ...state, lessons }
}

// Keep submitted answers, but never resume a removed word or a legacy cross-book review.
export function reconcileLessons(state: Study): Study {
  const lessons: Study['lessons'] = {}
  for (const [book, lesson] of Object.entries(state.lessons)) {
    const members = new Set(wordList(state, book))
    const ids = lesson.ids.filter((id, i) => i < lesson.index || members.has(id))
    if (ids.length > lesson.index) lessons[book] = { ...lesson, ids }
  }
  return { ...state, lessons }
}

export function buildDictionary(custom: Word[]) {
  const own = new Map(custom.map((entry) => [keyOf(entry.word), entry]))
  function get(id: string, book?: string): Word {
    const item = own.get(id)
    const base = contextualWord(id, book)
    if (item) return { ...base, ...item, book: '自定义', example: item.example || base?.example,
      translation: item.example ? item.translation : base?.translation }
    return base ?? { word: id, meaning: '词条已移除' }
  }
  function find(text: string) {
    const id = keyOf(text)
    return own.has(id) ? id : lookup(id)
  }
  return { get, find, own }
}

const initial: Study = { book: '综合进阶', goal: 10, stars: [], custom: [], words: {}, days: {}, best: {}, lessons: {} }

export function restoreStudy(saved: Study & { lesson?: Lesson }): Study {
  const { lesson, ...state } = saved
  const date = today()
  const day = state.days[date]
  if (!state.lessons && day && !day.byBook) {
    const byBook = { [state.book]: { fresh: day.fresh, reviews: day.reviews } }
    state.days = { ...state.days, [date]: { ...day, byBook } }
  }
  state.lessons ??= lesson ? { [state.book]: lesson } : {}
  return reconcileLessons(state)
}

export async function loadStudy(): Promise<Study> {
  return restoreStudy(await snapshotStudy() ?? initial)
}

export type Change = (update: (state: Study) => Study) => void
interface StudyContextValue {
  state: Study
  update: Change
  dict: ReturnType<typeof buildDictionary>
  due: string[]
  now: number
}
export const StudyContext = createContext<StudyContextValue | null>(null)
export const useStudy = () => useContext(StudyContext)!
