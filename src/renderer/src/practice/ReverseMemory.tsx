import { useEffect, useState, type CSSProperties } from 'react'
import { DifficultyPicker, PracticeFrame, PracticeLimit, PracticeStats, type Difficulty } from './PracticeFrame'
import { useBestScore } from './practice-utils'

type Round = { sequence: number[]; index: number; phase: 'lit' | 'gap' | 'recall' | 'next' | 'finished'; longest: number; deadline: number; wrongCell?: number; timedOut?: boolean }
const settings = {
  basic: { columns: 3, start: 3, flash: 470, gap: 200, perCell: 0 },
  advanced: { columns: 4, start: 5, flash: 340, gap: 155, perCell: 1600 },
  expert: { columns: 5, start: 7, flash: 235, gap: 115, perCell: 1000 }
}

function newRound(length: number, cellCount: number, longest: number): Round {
  const sequence: number[] = []
  for (let index = 0; index < length; index++) {
    const previous = sequence.at(-1)
    const pick = Math.floor(Math.random() * (previous === undefined ? cellCount : cellCount - 1))
    sequence.push(previous !== undefined && pick >= previous ? pick + 1 : pick)
  }
  return { sequence, index: 0, phase: 'lit', longest, deadline: 0 }
}

export function ReverseMemory() {
  const [difficulty, setDifficulty] = useState<Difficulty>('advanced')

  return (
    <PracticeFrame title="倒序记忆" description="记住亮起的顺序，再从最后一格倒着点回来。" steps={[
      '点「开始练习」，等格子全部演示完，再从最后亮起的一格开始点击。答对一题，下一题多记一格。',
      '基础从 3 格开始。进阶在 4×4 棋盘上从 5 格开始；挑战用 5×5 棋盘，从 7 格开始。难度越高，闪烁越快。',
      '进阶和挑战在演示结束后开始计时。点错或超时会结算本轮最长纪录，切换难度会结束本轮。'
    ]}>
      <MemoryRound key={difficulty} difficulty={difficulty} onDifficulty={setDifficulty} />
    </PracticeFrame>
  )
}

function MemoryRound({ difficulty, onDifficulty }: { difficulty: Difficulty; onDifficulty: (value: Difficulty) => void }) {
  const config = settings[difficulty]
  const cellCount = config.columns ** 2
  const [round, setRound] = useState<Round>()
  const [best, recordBest] = useBestScore(difficulty === 'basic' ? 'memory' : `memory.${difficulty}`)
  const recallLimit = (round?.sequence.length ?? 0) * config.perCell

  useEffect(() => {
    if (!round || round.phase === 'finished' || (round.phase === 'recall' && !round.deadline)) return
    const delay = round.phase === 'lit' ? config.flash : round.phase === 'gap' ? config.gap
      : round.phase === 'recall' ? Math.max(0, round.deadline - performance.now()) : 800
    const timer = window.setTimeout(() => {
      let next: Round
      if (round.phase === 'lit') next = { ...round, phase: 'gap' }
      else if (round.phase === 'next') next = newRound(round.sequence.length + 1, cellCount, round.longest)
      else if (round.phase === 'recall') next = { ...round, phase: 'finished', timedOut: true }
      else if (round.index + 1 === round.sequence.length) {
        next = { ...round, index: 0, phase: 'recall', deadline: recallLimit ? performance.now() + recallLimit : 0 }
      }
      else next = { ...round, index: round.index + 1, phase: 'lit' }
      setRound((current) => current === round ? next : current)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [round, cellCount, config, recallLimit])

  useEffect(() => {
    if (round && round.longest > 0) recordBest(round.longest)
  }, [recordBest, round?.longest])

  function pick(cell: number) {
    const now = performance.now()
    setRound((current) => {
      if (!current || current.phase !== 'recall') return current
      if (current.deadline && now >= current.deadline) return { ...current, phase: 'finished', timedOut: true }
      const expected = current.sequence[current.sequence.length - current.index - 1]
      if (cell !== expected) return { ...current, phase: 'finished', wrongCell: cell }
      if (current.index + 1 === current.sequence.length) return { ...current, phase: 'next', longest: current.sequence.length }
      return { ...current, index: current.index + 1 }
    })
  }

  const active = round && round.phase !== 'finished'
  const lit = round?.phase === 'lit' ? round.sequence[round.index] : undefined

  return (
    <>
      <div className="practice-controls">
        <DifficultyPicker difficulty={difficulty} onChange={onDifficulty} />
        {best !== null && <span className="practice-record">最佳 {best} 格</span>}
      </div>
      {round?.phase === 'finished' && (
        <PracticeStats items={[
          { label: '本轮最长', value: `${round.longest} 格` },
          { label: '本题长度', value: `${round.sequence.length} 格`, detail: round.timedOut ? '作答超时' : `第 ${round.index + 1} 格选错` }
        ]} />
      )}
      <div className="practice-progress">
        <span aria-live="polite">{round?.phase === 'recall' ? '请倒序点击' : round?.phase === 'next' ? '答对了，下一题多一格' : active ? '记住亮起顺序' : `${config.columns} × ${config.columns} 棋盘`}</span>
        {active && <span>{round.phase === 'recall' ? `${round.index} / ${round.sequence.length} 格` : `${round.sequence.length} 格`}</span>}
      </div>
      {round?.phase === 'recall' && recallLimit > 0 && <PracticeLimit milliseconds={recallLimit} />}
      <div className="memory-board" style={{ '--columns': config.columns } as CSSProperties} aria-label="记忆棋盘">
        {Array.from({ length: cellCount }, (_, cell) => (
          <button type="button" key={cell} data-lit={cell === lit} data-wrong={cell === round?.wrongCell}
            aria-label={`第 ${Math.floor(cell / config.columns) + 1} 行第 ${cell % config.columns + 1} 列`}
            disabled={round?.phase !== 'recall'} onClick={() => pick(cell)} />
        ))}
      </div>
      {!active && <div className="practice-actions"><button type="button" className="practice-primary" onClick={() => setRound(newRound(config.start, cellCount, 0))}>{round ? '再来一轮' : '开始练习'}</button></div>}
    </>
  )
}
