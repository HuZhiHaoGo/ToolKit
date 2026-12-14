import { useEffect, useMemo, useRef, useState } from 'react'
import { FeatureGuide } from '../components/FeatureGuide'
import { buildDictionary, isDue, loadStudy, reconcileLessons, saveStudy, StudyContext, type Change, type Study } from './study'
import { Today } from './Today'
import { Challenges } from './Challenges'
import { Reading } from './Reading'
import { DictionaryPage } from './DictionaryPage'
import { Statistics } from './Statistics'
import './english.css'

const pages = {
  study: { title: '今日学习', Page: Today, intro: '每组最多 5 个词，优先复习当前词书的到期词。', steps: [
    '点击「切换词书」选择学习范围。新词、复习和拼写都来自当前词书，每本书单独计算今日目标。',
    '先回忆含义，再看释义自评。不认识的词会在本组再练一次，仍不认识则 1 分钟后再复习。模糊的词 10 分钟后再见。',
    '记住的词按 1、3、7、15、30、60 天逐步延长复习间隔。拼写错误或使用提示会安排复习。',
    '答题时也可以换书，切回后从上次未答的词继续。不同词书中的同一单词共享记忆记录。'
  ] },
  challenges: { title: '趣味练习', Page: Challenges, intro: '从当前词书出题，每次挑战只花几分钟。', steps: [
    '消消乐与翻牌需匹配英文和中文。单词还原与句子重组可点选、撤回、重新排列。',
    '快速判断有时间限制。语境填空与重组优先用当前词书中带例句的词，缺少题目时可以改用综合进阶。',
    '易混词按固定词对出题，优先练习曾经答错的词。答错的词会进入复习计划。'
  ] },
  reading: { title: '阅读与打字', Page: Reading, intro: '点词或划选短语查看释义，也可以粘贴自己的英文材料。', steps: [
    '选择短文或粘贴英文，点击单词或用鼠标选中词组查词，可将词加入生词本。',
    '打字时按原文输入，区分大小写和标点。绿色代表正确，红色代表需要更正。',
    '从输入第一个字符开始计时，完成后记录速度和准确率。每 5 个字符折合一个标准词。'
  ] },
  dictionary: { title: '词典与词库', Page: DictionaryPage, intro: '查英文、中文或词形，整理生词和自己的专业词表。', steps: [
    '输入单词或中文关键词，点结果查看详细释义和例句。支持常见变形还原。',
    '在自定义词库中可批量粘贴或导入 CSV、TXT 和 JSON。自定义释义优先显示。',
    '浏览内置词书、生词本、错词本或自定义词表时，点击「学习这本书」进入今日学习。'
  ] },
  statistics: { title: '学习统计', Page: Statistics, intro: '查看学习频率、拼写准确率和易错词。', steps: [
    '热力图涵盖本周和之前 11 周，颜色越深表示当天作答次数越多。打字练习完成一篇记一次活动。',
    '认识和独立答对计为正确。模糊、不认识或借助提示的拼写计入待巩固。掌握指复习间隔达到 30 天。'
  ] }
}

export default function English({ page, onStudy }: { page: string; onStudy: () => void }) {
  const [state, setState] = useState<Study>()
  const current = useRef<Study | undefined>(undefined)
  const [now, setNow] = useState(Date.now)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void loadStudy().then((value) => {
      if (!active) return
      current.current = value
      setState(value)
    }).catch(() => { if (active) setError('无法读取本地学习记录，请重新打开工具箱。') })
    const timer = window.setInterval(() => setNow(Date.now()), 10000)
    return () => { active = false; clearInterval(timer) }
  }, [])
  const update: Change = (change) => {
    if (!current.current) return
    const previous = current.current
    const changed = change(previous)
    const next = previous.custom !== changed.custom || previous.stars !== changed.stars || previous.book !== changed.book
      ? reconcileLessons(changed) : changed
    current.current = next
    setState(next)
    setNow(Date.now())
    void saveStudy(next, previous).then(() => setError('')).catch(() => setError('本次进度未能写入本机，请检查磁盘空间并重试。'))
  }
  const dict = useMemo(() => buildDictionary(state?.custom ?? []), [state?.custom])
  const due = useMemo(() => state ? Object.keys(state.words)
    .filter((id) => isDue(state.words[id], now) && dict.find(id))
    .sort((a, b) => state.words[a].due - state.words[b].due) : [], [state, dict, now])
  const { Page, title, intro, steps } = pages[page as keyof typeof pages]
  return <section className="english" aria-labelledby="english-title">
    <header className="feature-heading">
      <div><h1 id="english-title">{title}</h1><p>{intro}</p></div>
      <FeatureGuide steps={steps} />
    </header>
    {error && <p className="en-error" role="alert">{error}</p>}
    {state ? <StudyContext.Provider value={{ state, update, dict, due, now }}>
      <Page onStudy={onStudy} />
    </StudyContext.Provider> : !error && <p>正在读取学习记录…</p>}
  </section>
}
