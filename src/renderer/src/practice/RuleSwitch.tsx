import { useEffect, useState } from 'react'
import { DifficultyPicker, PracticeFrame, PracticeLimit, PracticeStats, type Difficulty } from './PracticeFrame'
import { averageTime, shuffled, useBestScore, usePracticeKeys } from './practice-utils'

type Rule = 'color' | 'shape' | 'fill'
type Side = 'left' | 'right'
type Trial = { rule: Rule; color: 'blue' | 'orange'; shape: 'circle' | 'square'; fill: 'solid' | 'hollow' }
type Answer = { outcome: 'correct' | 'wrong' | 'timeout'; elapsed: number; comparison: 'first' | 'switch' | 'repeat' }
type Session = { mode: 'practice' | 'scored'; trials: Trial[]; answers: Answer[]; startedAt: number }
type Settings = { count: number; limit: number; conflict: number; rules: Rule[] }

const settings: Record<Difficulty, Settings> = {
  basic: { count: 24, limit: 0, conflict: 0.5, rules: ['color', 'shape'] },
  advanced: { count: 30, limit: 1450, conflict: 0.68, rules: ['color', 'shape'] },
  expert: { count: 36, limit: 1050, conflict: 0.78, rules: ['color', 'shape', 'fill'] }
}
const ruleLabel = { color: '按颜色', shape: '按形状', fill: '按填充' }
const choices = { color: ['蓝色', '橙色'], shape: ['圆形', '方形'], fill: ['实心', '空心'] } as const
const practiceTrials: Trial[] = [
  { rule: 'color', color: 'blue', shape: 'square', fill: 'hollow' },
  { rule: 'color', color: 'orange', shape: 'circle', fill: 'solid' },
  { rule: 'shape', color: 'orange', shape: 'circle', fill: 'hollow' },
  { rule: 'shape', color: 'blue', shape: 'square', fill: 'solid' },
  { rule: 'fill', color: 'blue', shape: 'circle', fill: 'hollow' },
  { rule: 'fill', color: 'orange', shape: 'square', fill: 'solid' }
]

function scoredTrials({ count, conflict, rules }: Settings): Trial[] {
  const [first, second] = shuffled(rules)
  const opening = [first, first, second]
  const perRule = count / rules.length
  const rest = rules.flatMap((rule) => Array<Rule>(perRule - opening.filter((item) => item === rule).length).fill(rule))

  return [...opening, ...shuffled(rest)].map((rule) => {
    const left = Math.random() < 0.5
    const matches = (feature: Rule) => feature === rule || Math.random() >= conflict ? left : !left
    return { rule, color: matches('color') ? 'blue' : 'orange', shape: matches('shape') ? 'circle' : 'square', fill: matches('fill') ? 'solid' : 'hollow' }
  })
}

function advance(session: Session, now: number, limit: number, side?: Side): Session {
  const index = session.answers.length
  const trial = session.trials[index]
  const elapsed = now - session.startedAt
  const expected = trial.rule === 'color' ? trial.color === 'blue' : trial.rule === 'shape' ? trial.shape === 'circle' : trial.fill === 'solid'
  const comparison = index === 0 ? 'first' : session.trials[index - 1].rule === trial.rule ? 'repeat' : 'switch'
  const outcome = side === undefined || (limit > 0 && elapsed >= limit) ? 'timeout'
    : expected === (side === 'left') ? 'correct' : 'wrong'

  return { ...session, answers: [...session.answers, { outcome, elapsed, comparison }], startedAt: now }
}

function summarize(answers: Answer[]) {
  if (answers.length === 0) return { score: '—', time: '—' }
  const correct = answers.filter((answer) => answer.outcome === 'correct')
  return { score: `${correct.length} / ${answers.length}`, time: averageTime(correct.map((answer) => answer.elapsed)) }
}

export function RuleSwitch() {
  const [difficulty, setDifficulty] = useState<Difficulty>('advanced')

  return (
    <PracticeFrame title="规则切换" description="看清提示，再按当前规则给图形分类。"
      steps={[
        '每题上方会提示按颜色、形状或填充作答。用左右方向键或点击对应选项。',
        '可以先点「练习」熟悉按键。进阶每题 1.45 秒，挑战每题 1.05 秒，并加入实心与空心的切换。',
        '正式结束会分别统计切换与沿用规则的正确数和反应时间。切换难度会结束本轮。'
      ]}>
      <RuleRound key={difficulty} difficulty={difficulty} onDifficulty={setDifficulty} />
    </PracticeFrame>
  )
}

function RuleRound({ difficulty, onDifficulty }: { difficulty: Difficulty; onDifficulty: (value: Difficulty) => void }) {
  const config = settings[difficulty]
  const [session, setSession] = useState<Session>()
  const [best, recordBest] = useBestScore(difficulty === 'basic' ? 'rules' : `rules.${difficulty}`)
  const trial = session?.trials[session.answers.length]
  const finished = !!session && !trial
  const limit = session?.mode === 'scored' ? config.limit : 0
  const practice = practiceTrials.filter((item) => config.rules.includes(item.rule))
  const lastAnswer = session?.answers.at(-1)

  useEffect(() => {
    if (!trial || !session || !limit) return
    const timer = window.setTimeout(() => {
      const expired = advance(session, performance.now(), limit)
      setSession((current) => current === session ? expired : current)
    }, Math.max(0, session.startedAt + limit - performance.now()))
    return () => window.clearTimeout(timer)
  }, [session, trial, limit])

  useEffect(() => {
    if (finished && session.mode === 'scored') recordBest(session.answers.filter((answer) => answer.outcome === 'correct').length)
  }, [finished, recordBest, session])

  function start(mode: Session['mode']) {
    setSession({ mode, trials: mode === 'practice' ? practice : scoredTrials(config), answers: [], startedAt: performance.now() })
  }

  function answer(side: Side) {
    if (!trial || !session) return
    const next = advance(session, performance.now(), limit, side)
    setSession((current) => current === session ? next : current)
  }

  usePracticeKeys((event) => {
    if (trial && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault()
      if (!event.repeat) answer(event.key === 'ArrowLeft' ? 'left' : 'right')
    }
  })

  const total = summarize(session?.answers ?? [])
  const switched = summarize(session?.answers.filter((item) => item.comparison === 'switch') ?? [])
  const repeated = summarize(session?.answers.filter((item) => item.comparison === 'repeat') ?? [])

  return (
    <>
      <div className="practice-controls">
        <DifficultyPicker difficulty={difficulty} onChange={onDifficulty} />
        {best !== null && <span className="practice-record">最佳 {best} / {config.count}</span>}
      </div>
      {trial && session ? (
        <>
          <div className="practice-progress"><span>{session.mode === 'practice' ? '练习' : '正式挑战'}</span><span>第 {session.answers.length + 1} / {session.trials.length} 题</span></div>
          <div className="rule-stage">
            <strong className="practice-cue">{ruleLabel[trial.rule]}</strong>
            <span className={`rule-stimulus ${trial.shape} ${trial.color} ${difficulty === 'expert' ? trial.fill : ''}`} role="img"
              aria-label={`${trial.color === 'blue' ? '蓝色' : '橙色'}${difficulty === 'expert' ? (trial.fill === 'solid' ? '实心' : '空心') : ''}${trial.shape === 'circle' ? '圆形' : '方形'}`} />
          </div>
          {limit > 0 && <PracticeLimit milliseconds={limit} key={session.answers.length} />}
          <div className="practice-actions rule-choices">
            <button type="button" onClick={() => answer('left')}><span aria-hidden="true">← </span>{choices[trial.rule][0]}</button>
            <button type="button" onClick={() => answer('right')}>{choices[trial.rule][1]}<span aria-hidden="true"> →</span></button>
          </div>
          <p className="practice-feedback" aria-live="polite">
            {lastAnswer && (lastAnswer.outcome === 'correct' ? '上一题正确' : lastAnswer.outcome === 'timeout' ? '上一题超时' : '上一题错误')}
          </p>
        </>
      ) : (
        <>
          {finished && session.mode === 'scored' ? (
            <PracticeStats items={[
              { label: '总正确数', value: total.score, detail: total.time },
              { label: '切换规则', value: switched.score, detail: switched.time },
              { label: '沿用规则', value: repeated.score, detail: repeated.time },
              ...(config.limit ? [{ label: '超时', value: String(session.answers.filter((answer) => answer.outcome === 'timeout').length) }] : [])
            ]} />
          ) : finished ? (
            <p className="practice-summary">练习完成，答对 {total.score} 题。</p>
          ) : (
            <div className="practice-intro">
              {config.rules.map((rule) => <p key={rule}><strong>{ruleLabel[rule]}</strong>　{choices[rule][0]} ←　{choices[rule][1]} →</p>)}
            </div>
          )}
          <div className="practice-actions">
            <button type="button" onClick={() => start('practice')}>练习 {practice.length} 题</button>
            <button type="button" className="practice-primary" onClick={() => start('scored')}>{finished ? '再来一轮' : '开始挑战'}</button>
          </div>
          {finished && session.mode === 'scored' && <p className="practice-note">反应时间按答对的题目计算。</p>}
        </>
      )}
    </>
  )
}
