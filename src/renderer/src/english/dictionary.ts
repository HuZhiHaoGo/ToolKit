import data from './lexicon.tsv?raw'
import { terminology, topics } from './materials'
import { transformerTopics } from './transformers'
import { examExamples } from './exam-examples'

export interface Word {
  word: string
  meaning: string
  example?: string
  translation?: string
  phonetic?: string
  forms?: string
  book?: string
  alternatives?: { domain: string; meaning: string }[]
}

export const keyOf = (word: string) => word.trim().replace(/[’]/g, "'").replace(/\s+/g, ' ').toLowerCase()
export const compact = (value: string) => value.split(/[；;，,]/)[0].trim().slice(0, 32) || value.slice(0, 32)
export const library = new Map<string, Word>()
const baseForm = new Map<string, string>()
const levels: Record<string, string[]> = { 四级词汇: [], 六级拓展: [], 高频英语: [], 雅思词汇: [], 托福词汇: [] }
const curated: Record<string, string[]> = {}
const senses = new Map<string, Word[]>()

for (const line of data.split('\n')) {
  if (!line) continue
  const [word, phonetic, meaning, level, forms] = line.trimEnd().split('\t')
  const id = keyOf(word)
  library.set(id, { word, phonetic, meaning, forms })
  if (forms) for (const form of forms.split(',')) if (!baseForm.has(form)) baseForm.set(form, id)
  // The fourth column combines CET level with independent IELTS (I) and TOEFL (T) tags.
  if (level?.includes('4')) levels.四级词汇.push(id)
  if (level?.includes('6')) levels.六级拓展.push(id)
  if (level?.includes('I')) levels.雅思词汇.push(id)
  if (level?.includes('T')) levels.托福词汇.push(id)
  if (levels.高频英语.length < 3000 && /^[a-z]{3,}$/.test(word)) levels.高频英语.push(id)
}

function addEntries(book: string, lines: string[]) {
  return lines.map((line) => {
    const [word, meaning, example, translation] = line.split('|')
    const id = keyOf(word)
    const entry = library.get(id)
    const variant = { word, meaning, example, translation, book, phonetic:entry?.phonetic, forms:entry?.forms }
    const variants = senses.get(id) ?? []
    variants.push(variant)
    senses.set(id, variants)
    if (!entry) library.set(id, variant)
    return id
  })
}

for (const [book, lines] of Object.entries(topics)) {
  curated[book] = addEntries(book, lines.trim().split('\n'))
}

const decks = Object.values(curated)
const mixed = Array.from({ length: Math.max(...decks.map((ids) => ids.length)) }, (_, i) =>
  decks.map((ids) => ids[i])).flat().filter(Boolean)
for (const [book, terms] of Object.entries(terminology)) {
  curated[book].push(...addEntries(book, terms.trim().split('\n')))
}
// Keep the original foundation deck and mixed deck in their existing order.
for (const [book, terms] of Object.entries(transformerTopics)) {
  curated[book] = addEntries(book, terms.trim().split('\n'))
  curated.变压器与电气.push(...curated[book])
}
for (const [book, lines] of Object.entries(examExamples)) {
  const opening = new Set(addEntries(book, lines.trim().split('\n')))
  levels[book] = [...opening, ...levels[book].filter((id) => !opening.has(id))]
}
export const books: Record<string, string[]> = { 综合进阶: mixed, ...curated, ...levels }
export function contextualWord(id:string, book?:string):Word|undefined {
  const base=library.get(id)
  const variants=senses.get(id)
  if(!base || !variants)return base
  const selected=variants.find(v=>v.book===book)
    ?? (book==='变压器与电气'?variants.find(v=>Object.hasOwn(transformerTopics,v.book!)):undefined)
    ?? (book==='综合进阶'?variants.find(v=>Object.hasOwn(topics,v.book!)):undefined)
    ?? base
  const alternatives=[base,...variants].filter((v,i,all)=>v.meaning!==selected.meaning && all.indexOf(v)===i)
    .map(v=>({domain:v.book??'通用',meaning:v.meaning}))
  const sample=selected.example?selected:variants.find(v=>v.example && v.meaning===selected.meaning)
  return { ...selected, alternatives, example:sample?.example, translation:sample?.translation }
}
export const bookGroups = [
  { title: '考试词汇', names: ['四级词汇', '六级拓展', '雅思词汇', '托福词汇'] },
  { title: '变压器', names: ['变压器与电气', ...Object.keys(transformerTopics)] },
  { title: '通用与职场', names: ['综合进阶', '日常英语', '高频英语', '易混词', '机械与结构', '编程与 SQL', '商务邮件'] }
]
export const personalBooks = { title: '我的词表', names: ['生词本', '错词本', '自定义'] }
export const dictionaryKeys = [...library.keys()]
export const lookup = (id: string) => library.has(id) ? id : baseForm.get(id)
export const wordPattern = /[a-z]+(?:['’-][a-z]+)*/gi

export function parseImport(text: string): Word[] {
  const content = text.replace(/^\uFEFF/, '').trim()
  if (content.length > 2_000_000) throw Error('文件太大，请按每批 2 MB 以内拆分。')
  if (!content) throw Error('请先粘贴词表或选择文件。')
  const rows: unknown[][] = []
  if (content.startsWith('[')) {
    const json = JSON.parse(content)
    if (!Array.isArray(json)) throw Error('请使用 JSON 数组。')
    for (const item of json) rows.push([item?.word, item?.meaning ?? item?.translation, item?.example, item?.meaning ? item?.translation : ''])
  } else {
    for (const row of content.split(/\r?\n/)) {
      if (!row.trim()) continue
      if (row.includes('\t')) rows.push(row.split('\t'))
      else if (row.includes('|')) rows.push(row.split('|'))
      else if (row.includes(',')) {
        const fields = []
        let field = '', quoted = false
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '"') {
            if (quoted && row[i + 1] === '"') { field += '"'; i++ }
            else quoted = !quoted
          } else if (row[i] === ',' && !quoted) {
            fields.push(field)
            field = ''
          } else field += row[i]
        }
        if (quoted) throw Error('请检查 CSV 的引号，每条记录占一行。')
        rows.push([...fields, field])
      } else rows.push(row.split(/\s+(?=[\u4e00-\u9fff])/u, 2))
    }
    if (/^(word|单词|英文)$/i.test(String(rows[0]?.[0]).trim()) && /^(meaning|translation|释义|中文)$/i.test(String(rows[0]?.[1]).trim())) rows.shift()
  }
  if (!rows.length || rows.length > 5000) throw Error('每次可导入 1 至 5,000 条。')
  const result = new Map<string, Word>()
  rows.forEach((row, index) => {
    const [word, meaning, example, translation] = row.map((v) => typeof v === 'string' ? v.trim() : '')
    if (!word || !/^[a-z][\w .+'’/-]{0,99}$/i.test(word) || row.length > 4 || row.some((v) => typeof v === 'string' && v.length > 1000)) {
      throw Error('请检查第 ' + (index + 1) + ' 条。每条最多四列，英文词条不超过 100 个字符。')
    }
    const id = keyOf(word)
    const definition = meaning || library.get(id)?.meaning
    if (!definition) throw Error('请补充 ' + word + ' 的中文释义。')
    result.set(id, { word, meaning: definition, example, translation })
  })
  return [...result.values()]
}
