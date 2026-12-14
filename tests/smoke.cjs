const { app, BrowserWindow, Tray } = require('electron')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const { PassThrough } = require('node:stream'),
  { EventEmitter } = require('node:events')
fs.mkdirSync('.cache', { recursive: true })
app.setPath('userData', fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'toolkit-test-')))
app.disableHardwareAcceleration()
const log = (t) => fs.writeFileSync('.cache/upgrade-status.log', t)
log('Starting login test')
const password = process.env.TOOLKIT_TEST_PASSWORD
if (!password || !/^\d+$/.test(password)) throw Error('Set TOOLKIT_TEST_PASSWORD to the numeric test password')
let child, tray
require('node:child_process').spawn = (exe) => {
  assert.match(exe, /AutoClicker.exe$/)
  child = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    stdin: new PassThrough(),
    kill: () => {}
  })
  child.stdin.on('data', (data) =>
    setImmediate(() => child.stdout.write(data.toString().trim() === 'stop' ? 'stopped\n' : 'active paused\n'))
  )
  setImmediate(() => child.stdout.write('ready\n'))
  return child
}
const oldTip = Tray.prototype.setToolTip
Tray.prototype.setToolTip = function (v) {
  tray = this
  return oldTip.call(this, v)
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const fail = (e) => {
  log(e.stack || String(e))
  app.exit(1)
}
app.on('browser-window-created', (_event, win) => {
  win.setOpacity(0)
  win.show = () => win.showInactive()
  win.webContents.setBackgroundThrottling(false)
  win.webContents.once('did-finish-load', () => run(win).catch(fail))
})
async function run(win) {
  const wc = win.webContents,
    js = (s) =>
      wc.executeJavaScript(s).catch((e) => {
        throw Error(s + ' ' + e.message)
      })
  const exists = (s) => js('!!document.querySelector(' + JSON.stringify(s) + ')')
  const until = async (s) => {
    for (let i = 0; i < 70; i++) {
      if (await exists(s)) return
      await wait(80)
    }
    throw Error(s + ' missing: ' + (await js("document.querySelector('main')?.innerText")))
  }
  const click = async (name) => {
    await js(
      "[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===" + JSON.stringify(name) + ').click()'
    )
    await wait(140)
  }
  const login = async (p, enter = false) => {
    assert.ok(win.isVisible(), 'Test window did not open')
    await js(
      "(()=>{const input=document.querySelector('#clicker-password');input.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input," +
        JSON.stringify(p) +
        ");input.dispatchEvent(new Event('input',{bubbles:true}))})()"
    )
    await wait(70)
    assert.ok((await js("document.querySelector('#clicker-password').value")) === p)
    if (enter) await js("document.querySelector('.clicker-login form').requestSubmit()")
    else await click('登录')
    await wait(120)
  }
  const denied = async () => {
    for (const api of [
      'getState',
      'getHistory',
      'getSchedule',
      'start',
      'stop',
      'disableSchedule',
      'saveSchedule'
    ]) {
      assert.equal(await js('window.autoClicker.' + api + '().then(()=>false,()=>true)'), true, api)
    }
  }
  const fill = async (selector, value) => {
    await js(
      '(()=>{const el=document.querySelector(' +
        JSON.stringify(selector) +
        ");Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el," +
        JSON.stringify(value) +
        ");el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})()"
    )
    await wait(100)
  }
  await until('.hub')
  await wait(800)
  fs.writeFileSync('.cache/home.png', (await wc.capturePage()).toPNG())
  await fill('.hub input', 'BOM')
  assert.equal(await js("document.querySelectorAll('.hub-open').length"), 1)
  await js("document.querySelector('.hub-star').click()")
  await click('BOM 对比')
  await until('textarea')
  await fill('textarea', 'A001\t2\tQ235')
  await fill('label:last-child textarea', 'A001\t3\tQ235')
  await click('对比 BOM')
  await until('td')
  assert.match(await js("document.querySelector('table').innerText"), /数量/)
  await click('JSON 工具')
  await fill('textarea', '{"id": 213}')
  await click('压缩')
  assert.equal(await js("document.querySelector('textarea[readonly]').value"), '{"id":213}')
  await click('舒尔特方格')
  await until('.desk')
  await click('3 × 3')
  await click('开始练习')
  for (let i = 1; i <= 9; i++) {
    if (await js("document.querySelector('main').innerText.includes('继续练习')")) await click('继续练习')
    await click(String(i))
  }
  assert.ok(await js("Number(localStorage['toolkit.practice.schulte.3.best'])>0"))
  await click('设置')
  await until('.desk select')
  await until('.desk .row .right')
  await click('工作日志')
  await fill('form input', '回归检查')
  await click('添加')
  assert.ok(await js("localStorage['toolkit.journal.v1'].includes('回归检查')"))
  await click('设置')
  await until('.desk .row .right')
  await js('window.confirm=()=>true;void 0')
  await click('恢复')
  await wait(850)
  await until('.hub')
  assert.equal(await js("localStorage.getItem('toolkit.journal.v1')"), null)
  await click('设置')
  await until('.desk .row .right')
  await js('window.confirm=()=>true;void 0')
  assert.match(await js("document.querySelector('.desk .row .right').parentElement.innerText"), /上次恢复前/)
  await click('恢复')
  await wait(850)
  await until('.hub')
  assert.ok(await js("localStorage['toolkit.journal.v1'].includes('回归检查')"))
  // Seed an old single-record database, then edit through the current UI.
  const studyStore = (action) =>
    js(`new Promise((resolve,reject)=>{
    const open=indexedDB.open('toolkit.english',1)
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('study','readwrite'),store=tx.objectStore('study')
      const req=${action}
      tx.oncomplete=()=>{db.close();resolve(req.result)}
      tx.onabort=()=>reject(tx.error)
    }
  })`)
  await studyStore(
    "store.put({book:'综合进阶',goal:10,words:{housing:{level:1,due:1,attempts:1,errors:0,spell:0,spelled:0}},stars:['housing'],custom:[],days:{},best:{},lessons:{}},'current')"
  )
  await click('今日学习')
  await until('.en-picker select')
  await fill('.en-picker select', '15')
  await fill('.en-picker select', '20')
  const saved = await studyStore("store.get('current')")
  assert.equal(saved.format, 2)
  assert.equal(saved.goals.综合进阶, 20)
  assert.equal((await studyStore("store.get('word:housing')")).level, 1)
  // Exercise backup with a migrated study record and round-trip the current word.
  await click('设置')
  await until('.desk .row .right')
  const destination = path.join(app.getPath('userData'), 'backup.json')
  const download = new Promise((resolve, reject) => {
    wc.session.once('will-download', (_event, item) => {
      item.setSavePath(destination)
      item.once('done', (_event, state) => (state === 'completed' ? resolve() : reject(Error(state))))
    })
  })
  await click('导出备份')
  await download
  const file = fs.readFileSync(destination, 'utf8')
  const archive = JSON.parse(file)
  assert.equal(archive.snapshot.study.goals.综合进阶, 20)
  assert.ok(!Object.keys(archive.snapshot.data).some((key) => /click|password|schedule/i.test(key)))
  const upload = async (body) => {
    await js(`(()=>{
      const input=document.querySelector('input[type=file]')
      const transfer=new DataTransfer()
      transfer.items.add(new File([${JSON.stringify(body)}],'test.json',{type:'application/json'}))
      input.files=transfer.files
      input.dispatchEvent(new Event('change',{bubbles:true}))
    })()`)
    await wait(300)
  }
  archive.snapshot.study.goals.综合进阶 = 30
  await upload(JSON.stringify(archive))
  await until('.desk [role=alert]')
  assert.match(await js("document.querySelector('.desk [role=alert]').innerText"), /校验失败/)
  assert.equal((await studyStore("store.get('current')")).goals.综合进阶, 20)
  await js('window.confirm=()=>true;void 0')
  await click('恢复')
  await until('.hub')
  assert.equal(await studyStore("store.get('word:housing')"), undefined)
  await click('设置')
  await until('.desk .row .right')
  await upload(file)
  await until('.hub')
  assert.equal((await studyStore("store.get('word:housing')")).level, 1)
  await click('滴答')
  await until('#clicker-password')
  await wait(650)
  assert.equal(await exists('#interval'), false)
  assert.ok(
    await js(
      "document.querySelector('#clicker-password').type==='password'&&document.querySelector('.login-submit').disabled"
    )
  )
  await denied()
  fs.writeFileSync('.cache/login-view.png', (await wc.capturePage()).toPNG())
  await login(password + '0')
  await until('#login-error')
  assert.equal(await js("document.querySelector('#clicker-password').value"), '')
  await click('今日学习')
  await until('.en-current')
  await until('.en-picker select')
  assert.equal(await js("document.querySelector('.en-picker select').value"), '20')
  await click('滴答')
  await login(password, true)
  await until('#interval')
  await click('锁定')
  await until('#clicker-password')
  await denied()
  await login(password)
  await click('网段 IP 检查')
  await denied()
  await click('滴答')
  await until('#clicker-password')
  await login(password)
  await js('window.toolkit.minimizeToTray()')
  await wait(180)
  assert.equal(win.isVisible(), false)
  tray.emit('click')
  await until('#clicker-password')
  await denied()
  await login(password)
  await click('开始')
  assert.equal(win.isVisible(), false)
  tray.emit('click')
  await until('.login-keypad')
  await denied()
  await wait(350)
  fs.writeFileSync('.cache/login-keypad.png', (await wc.capturePage()).toPNG())
  for (const digit of password) await click(digit)
  await click('登录')
  await until('#interval')
  await click('停止本次点击')
  await wait(100)
  assert.equal((await js('window.autoClicker.getState()')).status, 'idle')
  wc.reload()
  await wait(850)
  await until('.hub')
  await click('滴答')
  await until('#clicker-password')
  await denied()
  log(
    'PASS: home, search, BOM, JSON, Schulte, journal, backup + undo, password masked, invalid/valid login, guarded IPC, lock, navigation, English, manual tray, simulated active tray, keypad, stop, reload'
  )
  app.exit(0)
}
setTimeout(() => fail(Error('timeout')), 48000)
require(
  path.resolve(
    process.argv.includes('--release')
      ? 'release/win-unpacked/resources/app.asar/out/main/index.js'
      : 'out/main/index.js'
  )
)
