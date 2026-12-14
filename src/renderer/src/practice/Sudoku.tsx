import { useRef, useState, type KeyboardEvent } from 'react'
import { PracticeFrame } from './PracticeFrame'
import {
  columnOf, editSudoku, findConflicts, getClues, newSudoku, noteBit, readSudoku, rowOf, sharesGroup,
  getSudokuHint, sudokuNumbers, sudokuPuzzles, sudokuStorageKey, undoSudoku, type HintResult, type SudokuDifficulty, type SudokuGame
} from './sudoku-game'
import './sudoku.css'

const difficulties: { id: SudokuDifficulty; label: string }[] = [
  { id: 'easy', label: '简单' }, { id: 'normal', label: '普通' }, { id: 'hard', label: '困难' }
]

function loadGame(): SudokuGame {
  try {
    return readSudoku(localStorage.getItem(sudokuStorageKey))
  } catch {
    return newSudoku()
  }
}

function initialCell(game: SudokuGame): number {
  const blank = game.digits.indexOf(0)
  return blank === -1 ? getClues(game.difficulty, game.puzzle).indexOf(0) : blank
}

export function Sudoku() {
  const [game, setGame] = useState(loadGame)
  const [selected, setSelected] = useState(() => initialCell(game))
  const [noteMode, setNoteMode] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [hint, setHint] = useState<HintResult | null>(null)
  const [revealed, setRevealed] = useState(false)
  const step = hint && 'region' in hint ? hint : null
  const cells = useRef<(HTMLButtonElement | null)[]>([])
  const clues = getClues(game.difficulty, game.puzzle)
  const conflicts = findConflicts(game.digits)
  const emptyCount = game.digits.filter((digit) => digit === 0).length
  const completed = emptyCount === 0 && conflicts.size === 0
  const readOnly = Boolean(clues[selected]) || completed
  const total = sudokuPuzzles[game.difficulty].length

  function commit(next: SudokuGame) {
    setHint(null)
    setRevealed(false)
    setGame(next)
    try {
      localStorage.setItem(sudokuStorageKey, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  function start(difficulty: SudokuDifficulty, puzzle: number) {
    const hasProgress = game.digits.some((digit, index) => digit !== clues[index]) || game.notes.some(Boolean)
    if (hasProgress && !completed && !window.confirm('换题会清除当前进度。确定继续吗？')) return
    const next = newSudoku(difficulty, puzzle)
    commit(next)
    setSelected(initialCell(next))
    setNoteMode(false)
  }

  function enter(digit: number) {
    if (!readOnly) {
      const next = editSudoku(game, selected, digit, noteMode)
      if (next !== game) commit(next)
    }
    cells.current[selected]?.focus()
  }

  function undo() {
    const previous = game.history.at(-1)
    if (!previous) return
    commit(undoSudoku(game))
    setSelected(previous.index)
    cells.current[previous.index]?.focus()
  }

  function toggleNotes() {
    if (completed) return
    setNoteMode((value) => !value)
    cells.current[selected]?.focus()
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey) return
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
      }
      return
    }

    const row = rowOf(selected)
    const column = columnOf(selected)
    const destinations: Record<string, number> = {
      ArrowUp: Math.max(0, row - 1) * 9 + column,
      ArrowDown: Math.min(8, row + 1) * 9 + column,
      ArrowLeft: row * 9 + Math.max(0, column - 1),
      ArrowRight: row * 9 + Math.min(8, column + 1)
    }
    const next = destinations[event.key]
    if (typeof next === 'number') {
      event.preventDefault()
      cells.current[next]?.focus()
    } else if (/^[1-9]$/.test(event.key)) {
      event.preventDefault()
      enter(Number(event.key))
    } else if (event.key === 'Delete' || event.key === 'Backspace' || event.key === '0') {
      event.preventDefault()
      enter(0)
    } else if (event.key.toLowerCase() === 'n' && !event.repeat) {
      toggleNotes()
    }
  }

  return (
    <PracticeFrame title="数独" description="在 9×9 棋盘填入 1 到 9，让每行、每列和每个九宫格都没有重复。"
      steps={[
        '先选一个格子，再点数字按钮或按键盘 1 到 9。用方向键移动，题目给出的数字不能修改。',
        '开启「笔记」（N）后，可以在空格里标记多个候选数字。按 Delete 擦除，按 Ctrl+Z 撤销上一步。',
        '点「提示一步」先观察高亮的行、列或宫。需要帮助时再点「查看推理」，读完后自己填数。',
        '红色标出同行、同列或同宫的重复数字。填满且没有冲突即可完成。进度和笔记会自动保存。'
      ]}>
      <div className="sudoku">
        <div className="practice-controls">
          <div className="level-picker difficulty-picker" role="group" aria-label="难度">
            {difficulties.map(({ id, label }) => (
              <button type="button" key={id} aria-pressed={game.difficulty === id}
                onClick={() => { if (id !== game.difficulty) start(id, 0) }}>{label}</button>
            ))}
          </div>
          <div className="sudoku-next">
            <span>第 {game.puzzle + 1} / {total} 题</span>
            <button type="button" onClick={() => start(game.difficulty, (game.puzzle + 1) % total)}>换一题</button>
          </div>
        </div>
        <div className="practice-progress sudoku-progress" role="status">
          <span>{completed ? '已完成，所有行、列和宫均正确。' : `还剩 ${emptyCount} 格`}</span>
          {conflicts.size > 0 && <span className="sudoku-conflict-count">{conflicts.size} 格存在重复</span>}
        </div>
        <div className="sudoku-layout">
          <div className="sudoku-board" role="grid" aria-label="数独棋盘" onKeyDown={handleKey}>
            {sudokuNumbers.map((row) => (
              <div className="sudoku-row" role="row" key={row}>
                {sudokuNumbers.map((column) => {
                  const index = (row - 1) * 9 + column - 1
                  const digit = game.digits[index]
                  const mask = game.notes[index]
                  const given = Boolean(clues[index])
                  const conflicting = conflicts.has(index)
                  const notes = mask ? sudokuNumbers.filter((number) => mask & noteBit(number)) : []
                  const valueLabel = digit ? `${given ? '题目数字' : '已填'} ${digit}`
                    : notes.length ? `候选 ${notes.join('、')}` : '空格'
                  return (
                    <button type="button" key={column} ref={(element) => { cells.current[index] = element }}
                      className="sudoku-cell" role="gridcell" aria-selected={index === selected} aria-readonly={given || completed}
                      aria-label={`第 ${row} 行，第 ${column} 列，${valueLabel}${conflicting ? '，重复数字' : ''}`}
                      tabIndex={selected === index ? 0 : -1}
                      data-given={given} data-conflict={conflicting} data-peer={sharesGroup(index, selected)}
                      data-hint-region={step?.region.includes(index)} data-hint-target={revealed && step?.cell === index}
                      onFocus={() => setSelected(index)} onClick={() => setSelected(index)}>
                      {digit || (notes.length > 0 && (
                        <span className="sudoku-notes" aria-hidden="true">
                          {sudokuNumbers.map((number) => <span key={number}>{mask & noteBit(number) ? number : ''}</span>)}
                        </span>
                      ))}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="sudoku-tools">
            <div className="sudoku-number-pad" role="group" aria-label={noteMode ? '标记候选数字' : '填入数字'}>
              {sudokuNumbers.map((number) => (
                <button type="button" key={number} disabled={readOnly || (noteMode && Boolean(game.digits[selected]))}
                  onClick={() => enter(number)}>{number}</button>
              ))}
            </div>
            <div className="sudoku-actions">
              <button type="button" aria-pressed={noteMode} disabled={completed} onClick={toggleNotes}>笔记</button>
              <button type="button" disabled={readOnly || !(game.digits[selected] || game.notes[selected])} onClick={() => enter(0)}>擦除</button>
              <button type="button" disabled={!game.history.length} onClick={undo}>撤销</button>
            </div>
            <button type="button" disabled={completed} onClick={() => {
              if (!hint) setHint(getSudokuHint(game.digits))
              else if (step && !revealed) setRevealed(true)
              else { setHint(null); setRevealed(false) }
            }}>{!hint ? '提示一步' : step && !revealed ? '查看推理' : '收起提示'}</button>
          </div>
        </div>
        {hint && <p className="sudoku-hint-text" role="status">
          {'message' in hint ? hint.message : revealed ? hint.explanation : `先观察${hint.regionName}，看看哪一格能确定下来。`}
        </p>}
        {storageError && <p className="sudoku-conflict-count" role="alert">无法保存本局进度。</p>}
      </div>
    </PracticeFrame>
  )
}
