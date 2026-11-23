import { useEffect, useState } from 'react'
import { DifficultyPicker, PracticeFrame, PracticeStats, type Difficulty } from './PracticeFrame'
import { averageTime, shuffled, useBestScore, usePracticeKeys } from './practice-utils'

type Signal = 'green' | 'red' | 'amber'
type Outcome = 'hit' | 'held' | 'early' | 'miss' | 'false-alarm' | 'amber-alarm'
type Answer = { outcome: Outcome; elapsed?: number }
type Trial = { signal: Signal; delay: number }
type Session = { trials: Trial[]; answers: Answer[]; stage: 'waiting' | 'signal' | 'feedback' | 'finished'; signalAt: number }

const settings = {
  basic: { green: 18, red: 6, amber: 0, delay: 450, variance: 650, window: 900 },
  advanced: { green: 24, red: 6, amber: 0, delay: 320, variance: 880, window: 650 },
  expert: { green: 26, red: 5, amber: 5, delay: 220, variance: 1000, window: 480 }
}
const labels: Record<Outcome, string> = { hit: '绿灯命中', held: '成功忍住', early: '抢按', miss: '绿灯漏按', 'false-alarm': '红灯误按', 'amber-alarm': '黄灯误按' }
const signalLabels: Record<Signal, string> = { green: '绿灯 · 按', red: '红灯 · 等', amber: '黄灯 · 等' }

export function ResponseControl() {
  const [difficulty, setDifficulty] = useState<Difficulty>('advanced')

  return (
    <PracticeFrame title="绿灯按、红灯忍" description="看准信号，再决定该按下还是等待。" steps={[
      '点「开始练习」，只有看到绿灯才按空格或点击「响应」。红灯和挑战中的黄灯都要等到下一题。',
      '灯亮前按算抢按，绿灯熄灭前没按算漏按。进阶可作答 650 毫秒，挑战缩短到 480 毫秒。切换难度会结束本轮。',
      '结算会分别显示正确数、误按、漏按、抢按和绿灯反应时间。'
    ]}>
      <ResponseRound key={difficulty} difficulty={difficulty} onDifficulty={setDifficulty} />
    </PracticeFrame>
  )
}

function ResponseRound({ difficulty, onDifficulty }: { difficulty: Difficulty; onDifficulty: (value: Difficulty) => void }) {
  const config = settings[difficulty]
  const trialCount = config.green + config.red + config.amber
  const responseWindow = config.window
  const [session, setSession] = useState<Session>()
  const [best, recordBest] = useBestScore(difficulty === 'basic' ? 'response' : `response.${difficulty}`)
  const trial = session?.trials[session.answers.length]
  const finished = session?.stage === 'finished'
  const last = session?.answers.at(-1)

  useEffect(() => {
    if (!session || session.stage === 'finished') return

    let timeout: number
    if (session.stage === 'waiting' && trial) {
      timeout = window.setTimeout(() => {
        const signalAt = performance.now()
        setSession((current) => current === session ? { ...session, stage: 'signal', signalAt } : current)
      }, trial.delay)
    } else if (session.stage === 'signal' && trial) {
      timeout = window.setTimeout(() => {
        const answer: Answer = { outcome: trial.signal === 'green' ? 'miss' : 'held' }
        setSession((current) => current === session
          ? { ...session, stage: 'feedback', answers: [...session.answers, answer] } : current)
      }, Math.max(0, session.signalAt + responseWindow - performance.now()))
    } else if (session.stage === 'feedback') {
      timeout = window.setTimeout(() => {
        setSession((current) => current === session
          ? { ...session, stage: trial ? 'waiting' : 'finished' } : current)
      }, 320)
    } else {
      return
    }

    return () => window.clearTimeout(timeout)
  }, [session, trial, responseWindow])

  useEffect(() => {
    if (!finished) return
    recordBest(session.answers.filter(({ outcome }) => outcome === 'hit' || outcome === 'held').length)
  }, [finished, recordBest, session])

  function start() {
    const signals = shuffled([...Array<Signal>(config.green).fill('green'), ...Array<Signal>(config.red).fill('red'), ...Array<Signal>(config.amber).fill('amber')])
    setSession({ trials: signals.map((signal) => ({ signal, delay: config.delay + Math.random() * config.variance })), answers: [], stage: 'waiting', signalAt: 0 })
  }

  function press() {
    if (!session || !trial || (session.stage !== 'waiting' && session.stage !== 'signal')) return
    const elapsed = performance.now() - session.signalAt
    if (session.stage === 'signal' && elapsed >= responseWindow) return

    const answer: Answer = session.stage === 'waiting' ? { outcome: 'early' }
      : trial.signal === 'green' ? { outcome: 'hit', elapsed }
        : { outcome: trial.signal === 'amber' ? 'amber-alarm' : 'false-alarm' }
    setSession((current) => current === session
      ? { ...session, stage: 'feedback', answers: [...session.answers, answer] } : current)
  }

  usePracticeKeys((event) => {
    if (!session || finished || event.code !== 'Space') return
    event.preventDefault()
    if (!event.repeat) press()
  })

  const count = (outcome: Outcome) => session?.answers.filter((answer) => answer.outcome === outcome).length ?? 0
  const responseTimes = session?.answers.flatMap((answer) => answer.elapsed === undefined ? [] : [answer.elapsed]) ?? []
  const visibleSignal = session?.stage === 'signal' ? trial?.signal : undefined

  return (
    <>
      <div className="practice-controls">
        <DifficultyPicker difficulty={difficulty} onChange={onDifficulty} />
        {best !== null && <span className="practice-record">最佳 {best} / {trialCount}</span>}
      </div>
      {session && !finished ? (
        <>
          <div className="practice-progress"><span>反应练习</span><span>第 {session.stage === 'feedback' ? session.answers.length : session.answers.length + 1} / {trialCount} 题</span></div>
          <div className="signal-stage" data-signal={visibleSignal ?? 'none'}>
            <span className="signal-lamp" aria-hidden="true" />
            <strong aria-live="polite">{visibleSignal ? signalLabels[visibleSignal] : session.stage === 'feedback' && last ? labels[last.outcome] : '等待信号'}</strong>
          </div>
          <div className="practice-actions">
            <button type="button" className="practice-primary" onClick={press} disabled={session.stage === 'feedback'}>响应　<kbd>空格</kbd></button>
          </div>
        </>
      ) : (
        <>
          {finished ? (
            <PracticeStats items={[
              { label: '正确', value: String(count('hit') + count('held')), detail: `共 ${trialCount} 题` },
              { label: '绿灯反应', value: averageTime(responseTimes) },
              { label: '红灯误按', value: String(count('false-alarm')) },
              ...(config.amber ? [{ label: '黄灯误按', value: String(count('amber-alarm')) }] : []),
              { label: '绿灯漏按', value: String(count('miss')) },
              { label: '抢按', value: String(count('early')) }
            ]} />
          ) : (
            <div className="practice-intro signal-example">
              <p><span className="signal-dot green" aria-hidden="true" />绿灯较多，看见就按</p>
              <p><span className="signal-dot red" aria-hidden="true" />红灯出现时忍住</p>
              {config.amber > 0 && <p><span className="signal-dot amber" aria-hidden="true" />黄灯也是干扰信号</p>}
            </div>
          )}
          <div className="practice-actions"><button type="button" className="practice-primary" onClick={start}>{finished ? '再来一轮' : '开始练习'}</button></div>
        </>
      )}
    </>
  )
}
