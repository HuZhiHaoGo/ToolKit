const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

// Compile the same TS modules in memory. Emulate Vite's text imports and stub file I/O for the clock.
function source(file, stubs = {}) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText
  const result = {}
  new Function('exports', 'require', code)(result, (id) => {
    if (Object.hasOwn(stubs, id)) return stubs[id]
    if (!id.startsWith('.')) return require(id)
    const filename = path.resolve(path.dirname(file), id)
    if (id.endsWith('?raw')) return { default: fs.readFileSync(filename.slice(0, -4), 'utf8') }
    return source(filename + '.ts', stubs)
  })
  return result
}

const { weight, compareBom, sqlPreview, monday, formatJson } = source('src/renderer/src/work/logic.ts')
test('JSON 格式化保留长编号、精度、转义和空对象', () => {
  const compact = '{"id":9223372036854775807,"value":[1.2300,1e+5,{},[]],"text":"a, : \\" b"}'
  const formatted = formatJson(compact, true)
  assert.deepEqual(JSON.parse(formatted), JSON.parse(compact))
  assert.equal(formatJson(formatted, false), compact)
  assert.throws(() => formatJson('{1,}', true))
})
test('质量按 mm、g/cm³ 输入，输出 kg，拒绝不可能的壁厚及非整数件数', () => {
  assert.equal(weight('板材', 1000, 100, 10, 7.85, 2), 15.7)
  assert.equal(weight('圆管', 1000, 10, 5, 7.85, 1), null)
  assert.equal(weight('圆棒', 1000, 10, 0, 7.85, 1.5), null)
  assert.ok(Math.abs(weight('圆管', 1000, 10, 1, 7.85, 1) - (Math.PI * 9 * 7.85) / 1000) < 1e-8)
})
test('BOM 比较保留前导零，忽略行顺序，报告增删和变更，拒绝重复', () => {
  assert.deepEqual(
    compareBom('编码\t数量\n001\t2\tA\nB\t1\nC\t1', 'C,1\n001,3,B\nD,4').map((r) => [r[0], r[5]]),
    [
      ['001', '数量、规格'],
      ['B', '删除'],
      ['D', '新增']
    ]
  )
  assert.throws(() => compareBom('1,1\n1,2', '1,1'), /重复/)
})
test('SQL 文本转义、数值校验及分批', () => {
  assert.equal(sqlPreview("O'Brien\nO'Brien", false, '', 'code', false), "WHERE [code] IN (\n  N'O''Brien'\n)")
  assert.throws(() => sqlPreview('1x', false, '', 'id', true), /非数字/)
  assert.throws(() => sqlPreview('id\n1', true, 'a;', '', true), /表名/)
  const query = sqlPreview('id\n' + '1\n'.repeat(1001), true, 'dbo.Data', '', true)
  assert.equal(query.match(/INSERT INTO \[dbo\]\.\[Data\]/g).length, 2)
})
test('跨年周报从本地周一开始', () => {
  assert.equal(monday('2027-01-03'), '2026-12-28')
  assert.equal(monday('2027-01-04'), '2027-01-04')
})

const dict = source('src/renderer/src/english/dictionary.ts')
test('专业义项不覆盖通用词书，考试词书和变压器词书保留', () => {
  assert.equal(dict.contextualWord('housing', '机械与结构').meaning, '壳体')
  assert.notEqual(dict.contextualWord('housing', '高频英语').meaning, '壳体')
  assert.ok(dict.books.变压器与电气.length >= 405)
  assert.ok(dict.books.雅思词汇.length >= 5038)
  assert.ok(dict.books.托福词汇.length >= 6970)
})
test('不同词书目标独立，未设置时沿用原目标，复习优先', () => {
  const { bookPlan } = source('src/renderer/src/english/study.ts', { './dictionary': dict })
  const book = '雅思词汇',
    id = dict.books[book][20]
  const state = { goal: 10, goals: { [book]: 2 }, words: { [id]: { due: 1 } }, days: {} }
  const plan = bookPlan(state, book, Date.now())
  assert.equal(plan.plan[0], id)
  assert.equal(plan.plan.length, 3)
  assert.equal(bookPlan(state, '托福词汇', Date.now()).goal, 10)
})

function clock(t) {
  const { DailyClickScheduler } = source('src/main/daily-click-scheduler.ts', {
    'node:fs': { mkdirSync() {}, writeFileSync() {}, renameSync() {} }
  })
  const reminders = [],
    starts = [],
    skips = []
  const scheduler = new DailyClickScheduler(
    'test',
    () => {},
    (s) => reminders.push(s),
    (v) => starts.push(v),
    (m) => skips.push(m)
  )
  const start = new Date(2026, 11, 14, 16, 0).getTime()
  let now = start,
    callback
  t.mock.method(Date, 'now', () => now)
  t.mock.method(global, 'setTimeout', (cb) => {
    callback = cb
  })
  const enable = (time) => scheduler.enable({ time, click: { intervalSeconds: 30, x: 1275, y: 740 } }).ok
  const advance = (seconds, tick = true) => {
    now = start + seconds * 1000
    if (tick) callback()
  }
  assert.equal(enable('16:00:59'), false)
  assert.equal(enable('16:02:00'), true)
  return { scheduler, reminders, starts, skips, enable, advance }
}
test('两次提前提醒，到点启动，同日可设新的时间', (t) => {
  const { reminders, starts, enable, advance } = clock(t)
  advance(60)
  advance(90)
  assert.equal(reminders.length, 2)
  assert.equal(starts.length, 0)
  advance(120)
  assert.equal(starts.length, 1)
  assert.equal(enable('16:07:00'), true)
  advance(420)
  assert.equal(starts.length, 2)
})
test('休眠跨过启动点，1 秒后恢复也不补跑，后续新任务可用', (t) => {
  const { scheduler, starts, enable, advance } = clock(t)
  scheduler.setUnavailable(true)
  advance(121, false)
  scheduler.setUnavailable(false)
  assert.match(scheduler.state.lastResult, /休眠/)
  assert.equal(starts.length, 0)
  assert.equal(enable('16:07:00'), true)
  advance(420)
  assert.equal(starts.length, 1)
})
test('超过容差的定时任务明确记录并跳过', (t) => {
  const { skips, starts, advance } = clock(t)
  advance(122.001)
  assert.equal(starts.length, 0)
  assert.match(skips[0], /延迟/)
})
