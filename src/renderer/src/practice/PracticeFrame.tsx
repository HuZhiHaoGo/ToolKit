import { useId, type ReactNode } from 'react'
import { FeatureGuide } from '../components/FeatureGuide'

interface PracticeFrameProps {
  title: string
  description: string
  steps: readonly string[]
  children: ReactNode
}

export type Difficulty = 'basic' | 'advanced' | 'expert'
const difficulties: { id: Difficulty; label: string }[] = [
  { id: 'basic', label: '基础' }, { id: 'advanced', label: '进阶' }, { id: 'expert', label: '挑战' }
]

export function PracticeFrame({ title, description, steps, children }: PracticeFrameProps) {
  const titleId = useId()

  return (
    <section className="practice" aria-labelledby={titleId}>
      <header className="feature-heading">
        <div>
          <h1 id={titleId}>{title}</h1>
          <p>{description}</p>
        </div>
        <FeatureGuide steps={steps} />
      </header>
      <div className="practice-card">{children}</div>
    </section>
  )
}

export function DifficultyPicker({ difficulty, onChange }: { difficulty: Difficulty; onChange: (value: Difficulty) => void }) {
  return (
    <div className="level-picker difficulty-picker" role="group" aria-label="难度">
      {difficulties.map(({ id, label }) => (
        <button type="button" key={id} aria-pressed={difficulty === id} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  )
}

export function PracticeLimit({ milliseconds }: { milliseconds: number }) {
  return (
    <div className="practice-limit">
      <span>{milliseconds / 1000} 秒</span>
      <div aria-hidden="true"><span style={{ animationDuration: `${milliseconds}ms` }} /></div>
    </div>
  )
}

export function PracticeStats({ items }: { items: { label: string; value: string; detail?: string }[] }) {
  return (
    <dl className="practice-stats">
      {items.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
          {detail && <dd className="practice-stat-detail">{detail}</dd>}
        </div>
      ))}
    </dl>
  )
}
