import { sudokuPuzzles } from './sudoku-puzzles'

export { sudokuPuzzles }
export type SudokuDifficulty = keyof typeof sudokuPuzzles

type CellEdit = { index: number; digit: number; notes: number }
export interface SudokuGame {
  difficulty: SudokuDifficulty
  puzzle: number
  digits: number[]
  notes: number[]
  history: CellEdit[]
}

export const sudokuStorageKey = 'toolkit.practice.sudoku.v1'
export const sudokuNumbers = Array.from({ length: 9 }, (_, index) => index + 1)
const historyLimit = 100

export const rowOf = (index: number) => Math.floor(index / 9)
export const columnOf = (index: number) => index % 9
const boxOf = (index: number) => Math.floor(index / 27) * 3 + Math.floor(columnOf(index) / 3)
export const noteBit = (digit: number) => 1 << (digit - 1)

const cells = Array.from({ length: 81 }, (_, index) => index)
const groups = [rowOf, columnOf, boxOf].flatMap((groupOf) =>
  sudokuNumbers.map((number) => cells.filter((index) => groupOf(index) === number - 1))
)

export function sharesGroup(first: number, second: number): boolean {
  return rowOf(first) === rowOf(second) || columnOf(first) === columnOf(second) || boxOf(first) === boxOf(second)
}

export function getClues(difficulty: SudokuDifficulty, puzzle: number): number[] {
  return Array.from(sudokuPuzzles[difficulty][puzzle], Number)
}

export function newSudoku(difficulty: SudokuDifficulty = 'easy', puzzle = 0): SudokuGame {
  const digits = getClues(difficulty, puzzle)
  return { difficulty, puzzle, digits, notes: digits.map(() => 0), history: [] }
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

export function readSudoku(raw: string | null): SudokuGame {
  if (!raw) return newSudoku()
  try {
    const saved = JSON.parse(raw) as Partial<SudokuGame> | null
    if (!saved) return newSudoku()
    const difficulty = saved.difficulty
    if (difficulty !== 'easy' && difficulty !== 'normal' && difficulty !== 'hard') return newSudoku()
    const puzzle = saved.puzzle
    if (!isIntegerBetween(puzzle, 0, sudokuPuzzles[difficulty].length - 1)) return newSudoku(difficulty)

    const clues = getClues(difficulty, puzzle)
    const { digits, notes } = saved
    if (!Array.isArray(digits) || digits.length !== 81 || !digits.every((digit, index) =>
      isIntegerBetween(digit, 0, 9) && (!clues[index] || clues[index] === digit)
    )) return newSudoku(difficulty, puzzle)
    if (!Array.isArray(notes) || notes.length !== 81 || !notes.every((mask, index) =>
      isIntegerBetween(mask, 0, 511) && (!digits[index] || mask === 0)
    )) return newSudoku(difficulty, puzzle)

    const history = Array.isArray(saved.history) ? saved.history.slice(-historyLimit).filter((edit) =>
      edit && isIntegerBetween(edit.index, 0, 80) && clues[edit.index] === 0 &&
      isIntegerBetween(edit.digit, 0, 9) && isIntegerBetween(edit.notes, 0, 511) && (!edit.digit || edit.notes === 0)
    ) : []
    return { difficulty, puzzle, digits, notes, history }
  } catch {
    return newSudoku()
  }
}

function setCell(game: SudokuGame, index: number, digit: number, mask: number, history: CellEdit[]): SudokuGame {
  const digits = [...game.digits]
  const notes = [...game.notes]
  digits[index] = digit
  notes[index] = mask
  return { ...game, digits, notes, history }
}

export function editSudoku(game: SudokuGame, index: number, digit: number, noteMode: boolean): SudokuGame {
  if (sudokuPuzzles[game.difficulty][game.puzzle][index] !== '0') return game
  const previous = { index, digit: game.digits[index], notes: game.notes[index] }
  const takingNote = noteMode && digit !== 0
  if (takingNote && previous.digit) return game
  const nextDigit = takingNote ? 0 : digit
  const nextNotes = takingNote ? previous.notes ^ noteBit(digit) : 0
  if (previous.digit === nextDigit && previous.notes === nextNotes) return game
  return setCell(game, index, nextDigit, nextNotes, [...game.history.slice(1 - historyLimit), previous])
}

export function undoSudoku(game: SudokuGame): SudokuGame {
  const previous = game.history.at(-1)
  return previous ? setCell(game, previous.index, previous.digit, previous.notes, game.history.slice(0, -1)) : game
}

export function findConflicts(digits: number[]): Set<number> {
  const conflicts = new Set<number>()
  for (const group of groups) {
    const firstByDigit = new Map<number, number>()
    for (const index of group) {
      const digit = digits[index]
      if (!digit) continue
      const previous = firstByDigit.get(digit)
      if (previous === undefined) firstByDigit.set(digit, index)
      else {
        conflicts.add(previous)
        conflicts.add(index)
      }
    }
  }
  return conflicts
}

const peers = cells.map((cell) => cells.filter((index) => index !== cell && sharesGroup(index, cell)))

function candidates(board: number[], cell: number): number[] {
  let used = 0
  for (const peer of peers[cell]) if (board[peer]) used |= noteBit(board[peer])
  return sudokuNumbers.filter((n) => !(used & noteBit(n)))
}

// Work on a copy so requesting a hint never changes the player's board or undo history.
function completeBoard(board: number[]): boolean {
  let best = -1
  let options: number[] = []
  for (const cell of cells) {
    if (board[cell]) continue
    const available = candidates(board, cell)
    if (!available.length) return false
    if (best < 0 || available.length < options.length) {
      best = cell
      options = available
    }
  }
  if (best < 0) return true
  for (const n of options) {
    board[best] = n
    if (completeBoard(board)) return true
  }
  board[best] = 0
  return false
}

export type SudokuHint = { region: number[]; regionName: string; cell: number; digit: number; explanation: string }
export type HintResult = SudokuHint | { message: string }

export function getSudokuHint(digits: number[]): HintResult {
  if (findConflicts(digits).size) return { message: '请先检查棋盘上标红的重复数字。' }
  const blanks = cells.filter((cell) => !digits[cell])
  if (!blanks.length) return { message: '本题已完成。' }
  const solution = [...digits]
  if (!completeBoard(solution)) return { message: '当前填法无法完成这道题，请检查或撤销之前填入的数字。' }

  const options = digits.map((n, cell) => n ? [] : candidates(digits, cell))
  const regionOrder = groups.map((_, index) => index)
    .sort((a, b) => groups[a].filter((cell) => !digits[cell]).length - groups[b].filter((cell) => !digits[cell]).length)
  function hint(group: number, cell: number, reason: string): SudokuHint {
    const n = group % 9 + 1
    const regionName = group < 9 ? `第 ${n} 行` : group < 18 ? `第 ${n} 列` : `第 ${n} 宫`
    const digit = solution[cell]
    return { region: groups[group], regionName, cell, digit, explanation:
      `第 ${rowOf(cell) + 1} 行第 ${columnOf(cell) + 1} 列可以填 ${digit}。${reason}` }
  }
  for (const group of regionOrder) {
    const region = groups[group]
    const single = region.find((cell) => options[cell].length === 1)
    if (single !== undefined) return hint(group, single, '对照这个格子的行、列和宫，其他八个数字都已出现。')
    for (const digit of sudokuNumbers) {
      const places = region.filter((cell) => options[cell].includes(digit))
      if (places.length === 1) return hint(group, places[0], `这一区域里的其他格子都不能填 ${digit}，只剩这一处。`)
    }
  }
  // On the built-in unique-solution puzzles, testing alternatives resolves harder positions.
  const cell = blanks.reduce((best, next) => options[next].length < options[best].length ? next : best)
  const group = regionOrder.find((g) => groups[g].includes(cell))!
  const others = options[cell].filter((n) => n !== solution[cell])
  return hint(group, cell, `从行、列和宫看，候选数有 ${options[cell].join('、')}。分别试填 ${others.join('、')} 后，后续都无法填完整盘。`)
}
