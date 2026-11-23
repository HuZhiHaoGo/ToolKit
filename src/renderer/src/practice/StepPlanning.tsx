import { useEffect, useState, type CSSProperties } from 'react'
import { PracticeFrame } from './PracticeFrame'
import { useBestScore, usePracticeKeys } from './practice-utils'
import { levels, move, solved, type Direction, type Level, type Position } from './warehouse'

const keyboardDirections: Partial<Record<string, Direction>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const directionButtons: { direction: Direction; arrow: string; label: string }[] = [
  { direction: 'up', arrow: '↑', label: '向上' },
  { direction: 'left', arrow: '←', label: '向左' },
  { direction: 'down', arrow: '↓', label: '向下' },
  { direction: 'right', arrow: '→', label: '向右' }
]

export function StepPlanning() {
  const [selected, setSelected] = useState(levels.length - 1)

  return (
    <PracticeFrame title="三步规划" description="先想好箱子的去路，再把它们推进指定位置。" steps={[
      '选关后用方向键或屏幕方向按钮移动蓝色圆点。面对箱子继续往前走，就能把箱子推一格。',
      '把所有箱子推进绿色虚线目标格即可通关。箱子卡进墙角时，可以撤销一步或重开本关。',
      '「回廊」「折返」「三重门」需要同时规划三个箱子。走动和推箱都计入步数，可以挑战每关的目标步数。'
    ]}>
      <div className="level-picker" aria-label="选择关卡">
        {levels.map((level, index) => (
          <button type="button" aria-pressed={selected === index} key={level.name} onClick={() => setSelected(index)}>{level.name}</button>
        ))}
      </div>
      <PlanningBoard key={selected} level={levels[selected]} scoreId={`planning.${selected}`} />
    </PracticeFrame>
  )
}

function PlanningBoard({ level, scoreId }: { level: Level; scoreId: string }) {
  const [history, setHistory] = useState<Position[]>([level.initial])
  const [best, recordBest] = useBestScore(scoreId, 'lower')
  const position = history[history.length - 1]
  const steps = history.length - 1
  const complete = solved(level, position)

  useEffect(() => {
    if (complete) recordBest(steps)
  }, [complete, recordBest, steps])

  function step(direction: Direction) {
    setHistory((current) => {
      const previous = current[current.length - 1]
      if (solved(level, previous)) return current
      const next = move(level, previous, direction)
      return next === previous ? current : [...current, next]
    })
  }

  usePracticeKeys((event) => {
    const direction = keyboardDirections[event.key]
    if (!direction) return
    event.preventDefault()
    step(direction)
  })

  return (
    <>
      <div className="practice-progress">
        <span aria-live="polite">{complete ? `通关，用了 ${steps} 步${steps <= level.targetSteps ? ' · 达成目标' : ''}` : `已走 ${steps} 步`}</span>
        <span>目标 {level.targetSteps} 步{best !== null && ` · 最少 ${best} 步`}</span>
      </div>
      <div className="warehouse-board" style={{ '--columns': level.width } as CSSProperties} role="img"
        aria-label={`${level.name}棋盘，玩家位于第 ${Math.floor(position.player / level.width) + 1} 行第 ${position.player % level.width + 1} 列`}>
        {Array.from({ length: level.width * level.height }, (_, cell) => {
          const wall = level.walls.has(cell)
          const goal = level.goals.has(cell)
          const box = position.boxes.includes(cell)
          return (
            <span key={cell} className={`warehouse-tile${wall ? ' wall' : ''}${goal ? ' goal' : ''}`} aria-hidden="true">
              {box && <span className={`warehouse-box${goal ? ' placed' : ''}`} />}
              {position.player === cell && <span className="warehouse-player" />}
            </span>
          )
        })}
      </div>
      <div className="planning-controls">
        <div className="practice-actions">
          <button type="button" disabled={steps === 0} onClick={() => setHistory((current) => current.length > 1 ? current.slice(0, -1) : current)}>撤销</button>
          <button type="button" disabled={steps === 0} onClick={() => setHistory([level.initial])}>重开</button>
        </div>
        <div className="direction-pad" aria-label="移动">
          {directionButtons.map(({ direction, arrow, label }) => (
            <button type="button" key={direction} className={direction} disabled={complete} aria-label={label} onClick={() => step(direction)}>{arrow}</button>
          ))}
        </div>
      </div>
    </>
  )
}
