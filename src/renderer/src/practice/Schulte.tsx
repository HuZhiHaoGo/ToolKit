import { useEffect, useState } from 'react'
import { shuffled, useBestScore } from './practice-utils'
import { PracticeFrame } from './PracticeFrame'

export default function Schulte() {
  const [size, setSize] = useState(5)
  return (
    <PracticeFrame
      title="舒尔特方格"
      description="按从小到大的顺序找出所有数字。"
      steps={[
        '选择方格大小，点击开始后从 1 依次点到最后一个数字。',
        '点错会计入错误数。各尺寸分别记录无误通关的最短时间。切换窗口会暂停计时。'
      ]}
    >
      <div className="desk">
        <div className="row">
          {[3, 4, 5, 6, 7].map((n) => (
            <button key={n} aria-pressed={n === size} onClick={() => setSize(n)}>
              {n} × {n}
            </button>
          ))}
        </div>
        <Board size={size} key={size} />
      </div>
    </PracticeFrame>
  )
}

function Board({ size }: { size: number }) {
  const [best, record] = useBestScore('schulte.' + size, 'lower')
  const [cells, setCells] = useState<number[]>([])
  const [target, setTarget] = useState(1)
  const [errors, setErrors] = useState(0)
  const [start, setStart] = useState<number>()
  const [elapsed, setElapsed] = useState(0)
  const done = cells.length > 0 && target > cells.length
  useEffect(() => {
    if (start === undefined) return
    const pause = () => {
      setElapsed(performance.now() - start)
      setStart(undefined)
    }
    const timer = setInterval(() => setElapsed(performance.now() - start), 100)
    window.addEventListener('blur', pause)
    return () => {
      clearInterval(timer)
      window.removeEventListener('blur', pause)
    }
  }, [start])
  function begin() {
    setCells(shuffled(Array.from({ length: size * size }, (_, i) => i + 1)))
    setTarget(1)
    setErrors(0)
    setElapsed(0)
    setStart(performance.now())
  }
  function choose(n: number) {
    if (start === undefined) return
    if (n !== target) {
      setErrors(errors + 1)
      return
    }
    setTarget(target + 1)
    if (n === cells.length) {
      const time = Math.round(performance.now() - start)
      if (!errors) record(time)
      setElapsed(time)
      setStart(undefined)
    }
  }
  return (
    <div className="pane">
      <div className="row">
        <button className="primary" onClick={begin}>
          {cells.length ? '重新开始' : '开始练习'}
        </button>
        {cells.length > 0 && !done && start === undefined && (
          <button onClick={() => setStart(performance.now() - elapsed)}>继续练习</button>
        )}
        <span>
          {(elapsed / 1000).toFixed(1)} 秒　失误 {errors}
        </span>
        {best !== null && <small>最佳 {(best / 1000).toFixed(2)} 秒</small>}
      </div>
      <strong role="status">
        {done
          ? '已完成'
          : start !== undefined
            ? '请找 ' + target
            : cells.length
              ? '已暂停'
              : '准备好后点击开始练习。'}
      </strong>
      {start !== undefined && (
        <div className="board" style={{ gridTemplateColumns: 'repeat(' + size + ',1fr)' }}>
          {cells.map((n) => (
            <button key={n} onClick={() => choose(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
