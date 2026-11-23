import { useEffect, useId, useState } from 'react'

export function FeatureGuide({ steps }: { steps: readonly string[] }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <div className="feature-help" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}>
      <button type="button" className="feature-help-button" aria-label="使用说明" aria-expanded={open}
        aria-controls={panelId} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}>
        <span aria-hidden="true">?</span>
      </button>
      <div className="feature-help-popover" id={panelId} hidden={!open}>
        <section className="feature-guide" aria-labelledby={titleId}>
          <h2 id={titleId}>使用说明</h2>
          <ol>
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
      </div>
    </div>
  )
}
