import { useEffect, useState } from 'react'
import { clockTime, dailyStartOn, firstReminderLead, maxClickIntervalSeconds, scheduleTimingError, secondReminderLead } from '../../../shared/auto-clicker'

export function SchedulePreview({ time, interval, savedRun }: { time: string; interval: number; savedRun: number | null }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  if (time.split(':').some((part) => !part)) return null
  const today = new Date(now)
  const start = savedRun ?? dailyStartOn(today, time)?.getTime()
  const issue = start === undefined ? '今天没有这个本地时刻。'
    : !Number.isInteger(interval) || interval < 1 || interval > maxClickIntervalSeconds ? '请先设置有效的点击间隔。'
    : savedRun === null ? scheduleTimingError(start, now) : undefined
  if (issue || start === undefined) return <p className="schedule-preview-hint" role="status">{issue}</p>
  const items = [
    { label: '第一次提醒', at: start - firstReminderLead },
    { label: '第二次提醒', at: start - secondReminderLead },
    { label: '启动', at: start },
    { label: '首次点击', at: start + interval * 1000 }
  ]
  return (
    <ol className="schedule-preview" aria-label={savedRun === null ? '待启用时间线' : '已启用时间线'}>
      {items.map(({ label, at }) => {
        const date = new Date(at)
        return <li key={label}><span>{label}</span><time dateTime={date.toISOString()}>
          {date.toDateString() !== today.toDateString() && `${date.getMonth() + 1}/${date.getDate()} `}
          {clockTime.format(at)}
        </time></li>
      })}
    </ol>
  )
}
