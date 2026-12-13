import { play, setSlow, slow, speak, stop } from './player.js?v=__TING_RELEASE__'
import { draw } from './scene-art.js?v=__TING_RELEASE__'
const $ = (s) => document.querySelector(s),
  main = $('main'),
  modal = $('dialog')
const paths = {
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  talk: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 10v2m5-5v8m5-6v4',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4M9 22h6',
  ear: 'M4 10a8 8 0 1 1 15 4l-4 5a4 4 0 0 1-7-2 M8 10a4 4 0 1 1 7 3l-2 2',
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2Z M9 3v16m6-14v16',
  book: 'M5 4q0-1 2-1h10q2 0 2 1v17l-7-4-7 4Z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  play: 'M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1Z',
  chat: 'M8 17H6l-4 3 1-5A8 8 0 1 1 17 9 M22 15a6 6 0 1 0-3 5l3 1-1-3Q22 17 22 15Z',
  bar: 'M5 20v-6M12 20V9m7 11V4',
  sound: 'M3 9v6h4l5 4V5L7 9Z M16 8q4 4 0 8m3-11q7 7 0 14',
  eye: 'M2 12Q12 -4 22 12Q12 28 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  off: 'M2 2l20 20M9 5Q16 3 22 12l-3 4M6 6l-4 6q6 9 14 6M10 10q-3 5 4 4',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9Z M10 21h4M12 17v-6',
  check: 'M5 12l5 5L20 6',
  close: 'M5 5l14 14 M5 19 19 5',
  pause: 'M8 5v14M16 5v14',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  replay: 'M3 10a9 9 0 1 1 2 8 M3 4v6h6',
}
function icon(k) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${['bar', 'pause'].includes(k) ? 3 : 1.9}" stroke-linecap="round" stroke-linejoin="round" fill="${k === 'play' ? 'currentColor' : 'none'}"><path d="${paths[k]}"/></svg>`
}
const fire =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff742d" d="M12 1C12 6 7 7 8 12c-2-1-3-3-3-4C-1 19 8 23 12 23c9 0 13-11 4-17 1 4-1 4-1 4 1-6-3-9-3-9Z"/><path fill="#ffd260" d="M12 12c0 3-4 4-4 7a4 4 0 0 0 8-1c0-3-4-6-4-6Z"/></svg>'
const nav = [
  ['home', 'Hôm nay'],
  ['map', 'Lộ trình'],
  ['talk', 'Thực hành'],
  ['book', 'Sổ tay'],
  ['bar', 'Tiến độ'],
]
const stages = [
  'Bắt đầu giao tiếp',
  'Ăn uống và mua sắm',
  'Đi lại khi du lịch',
  'Lưu trú và nhờ giúp đỡ',
  'Chuyện hằng ngày',
  'Trò chuyện dài hơn',
]
const duration = (sec) =>
  sec >= 3600
    ? Math.floor(sec / 3600) + ' giờ ' + Math.floor((sec % 3600) / 60) + ' phút'
    : sec >= 60
      ? Math.floor(sec / 60) + ' phút'
      : sec + ' giây'
const resumeDay = () => {
  const d = state.resume ?? sessionDay
  return d && state['e' + d] ? d : core.next() || 180
}
let calendarMonth = 0,
  selectedDate = dayNum(),
  storedElapsed = 0
const minutes = [5, 10, 10, 5]
const steps = ['Ôn tập', 'Nghe và nhại', 'Luyện đối đáp', 'Tự kiểm tra']
const notes = [
  'Nghe lại một câu cũ và nói theo.',
  'Chạm nút loa, nhại lại từng cụm ba lần rồi nói liền cả câu.',
  'Nghe câu A và tự đáp B. Sau đó đổi vai.',
  'Nghe hết câu, chọn đáp án rồi thử nói lại.',
]
const pad = (n) => String(n).padStart(2, '0')
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
const bestChapterKey = (key) => /^x(?:[1-9]|[12]\d|30)$/.test(key)
const chapterRoute = (hash) => Number(/^chapter-([1-9]|[12]\d|30)$/.exec(hash)?.[1]) || 0
function dayNum(now = Date.now()) {
  return Math.floor((now + 25200000) / 86400000)
}
const date = (n) => new Date(n * 86400000)
const when = (n) => date(n).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
const read = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f
  } catch {
    return f
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
const cloudflare = document.documentElement.hasAttribute('data-cloudflare')
const localOnly = document.documentElement.dataset.cloudflare === 'local'
let needsLogin = cloudflare && (localOnly || !read('ting.sync', false))
if (cloudflare && !localOnly && new URLSearchParams(location.search).get('sync') === '1') {
  needsLogin = false
  history.replaceState(null, '', location.pathname + location.hash)
}
let useDevice = read('ting.deviceVoice', false)
function mergeProgress(stored, queued) {
  const result = { ...stored, ...queued }
  for (const key in queued) if (bestChapterKey(key) && stored[key] > queued[key]) result[key] = stored[key]
  return result
}
const chapterOutboxKey = /^ting\.chapterOutbox\.(x(?:[1-9]|[12]\d|30))\.([0-8])$/
function chapterOutbox() {
  const scores = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i)
      const match = chapterOutboxKey.exec(storageKey)
      if (match) scores.push([storageKey, match[1], Number(match[2])])
    }
  } catch {}
  return scores
}
function mergeBetterChapters(target, source) {
  let changed = false
  for (const key in source) {
    if (bestChapterKey(key) && source[key] > (target[key] ?? -1)) {
      target[key] = source[key]
      changed = true
    }
  }
  return changed
}
function collectChapterProgress(includeStored = false) {
  // Separate keys for each score let stale tabs write their own snapshot without
  // replacing this browser's higher unsent result.
  for (const [, key, score] of chapterOutbox()) pending[key] = Math.max(pending[key] ?? -1, score)
  const storedChanged = includeStored && mergeBetterChapters(state, read('ting.state', {}))
  return mergeBetterChapters(state, pending) || storedChanged
}
function acknowledgeChapterProgress(confirmed) {
  if (!Object.keys(confirmed).some(bestChapterKey)) return
  const stored = read('ting.state', {})
  if (mergeBetterChapters(stored, confirmed)) write('ting.state', stored)
  for (const [storageKey, key, score] of chapterOutbox()) {
    // An older acknowledgement cannot delete a higher score from another tab.
    if ((confirmed[key] ?? -1) >= score) try { localStorage.removeItem(storageKey) } catch {}
  }
}
const notebookField = /^[sr](?:0|[1-9][0-9]{0,2})$/
const notebookRecord = /^ting\.notebook\.([sr][0-9]{1,3})\.([0-9]+)\.([0-9a-z-]+)$/
const notebookMemory = new Map(), notebookAcknowledged = new Set()
let notebookOrder = 0
function notebookSnapshot() {
  const records = new Map(notebookMemory)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i)
      if (notebookRecord.test(storageKey) && !notebookAcknowledged.has(storageKey)) records.set(storageKey, read(storageKey, null))
    }
  } catch {}
  const entries = [...records].flatMap(([storageKey, value]) => {
    const match = notebookRecord.exec(storageKey)
    if (!match || !Number.isSafeInteger(value) || value < 0) return []
    const [ , field, stamp ] = match
    const id = Number(field.slice(1)), order = Number(stamp)
    if (!Number.isSafeInteger(order) || id >= 270 || (id >= 240 && id < 244) || value > (field[0] === 'r' ? 1000005 : 1)) return []
    return [{ storageKey, field, order, value }]
  }).sort((a, b) => a.order - b.order || a.storageKey.localeCompare(b.storageKey))
  if (entries.length) notebookOrder = Math.max(notebookOrder, entries.at(-1).order)
  return { entries, values: Object.fromEntries(entries.map(({ field, value }) => [field, value])) }
}
function queueNotebook(changes) {
  const fields = Object.keys(changes).filter((key) => notebookField.test(key))
  const durable = new Set()
  if (localOnly || !fields.length) return durable
  const previous = notebookSnapshot()
  const order = notebookOrder = Math.max(notebookOrder + 1, Date.now())
  const token = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
  for (const field of fields) {
    const storageKey = 'ting.notebook.' + field + '.' + order + '.' + token
    if (write(storageKey, changes[field])) {
      durable.add(field)
      // New durable intents supersede older ones; an in-flight acknowledgement
      // still knows only its original keys, not this replacement.
      for (const entry of previous.entries) if (entry.field === field) removeNotebookRecord(entry)
    } else notebookMemory.set(storageKey, changes[field])
  }
  return durable
}
function removeNotebookRecord({ storageKey }) {
  notebookMemory.delete(storageKey)
  try { localStorage.removeItem(storageKey) } catch { notebookAcknowledged.add(storageKey) }
}
function applyNotebook(values) {
  let changed = false
  for (const [key, value] of Object.entries(values)) {
    if (state[key] !== value) { state[key] = value; changed = true }
  }
  return changed
}
let pending = read('ting.pending', {}),
  state = mergeProgress(read('ting.state', {}), pending),
  timerBases = read('ting.timerBases', {})
collectChapterProgress()
if (!localOnly) applyNotebook(notebookSnapshot().values)
setSlow(read('ting.slow', false))
let busy = false,
  connected = false,
  savedOnDevice = true,
  retry = false,
  retryRefresh = false,
  hydrated = false,
  loading = true,
  progressReady = false,
  syncViewPending = false,
  syncRenderTimer
let course,
  core,
  lines,
  view,
  day,
  month,
  hidden = false,
  practice = false,
  running = false,
  studyClock = null,
  studyRemainder = 0,
  elapsed = 0,
  sessionCompletedOn = 0,
  shownPhase = -1,
  toastTimer
let sessionDay = read('ting.session', 0),
  answers = new Set(),
  quiz = false
function avoidCoveringFocus() {
  const notice = $('#toast'), active = document.activeElement
  if (!notice.textContent || !active || active === document.body || active === main || modal.open) return
  const box = notice.getBoundingClientRect(), focus = active.getBoundingClientRect()
  if (box.top < focus.bottom && box.bottom > focus.top && box.left < focus.right && box.right > focus.left)
    notice.classList.toggle('atTop')
}
document.addEventListener('focusin', () => {
  if ($('#toast').textContent) requestAnimationFrame(avoidCoveringFocus)
})
function toast(msg) {
  clearTimeout(toastTimer)
  const notice = $('#toast')
  notice.classList.remove('atTop')
  notice.textContent = msg
  avoidCoveringFocus()
  toastTimer = setTimeout(() => (notice.textContent = ''), 2700)
}
function progressToast(success) {
  if (savedOnDevice || (connected && !busy)) toast(success)
  else toast(needsLogin ? 'Chưa lưu trên thiết bị. Đừng đóng trang.' : 'Chưa lưu trên thiết bị. Đang thử đồng bộ.')
}
function dates(previous) {
  for (let d = 1; d <= 180; d++) {
    const key = 'd' + d, stamp = state[key] || 0
    if (!previous || (previous[key] || 0) !== stamp) core.mark(d, stamp)
  }
}
const memoryOnlyProgress = new Map()
function writePending(changes) {
  const saved = write('ting.pending', pending)
  const savedBases = write('ting.timerBases', timerBases)
  savedOnDevice = saved && savedBases
  if (savedOnDevice) memoryOnlyProgress.clear()
  else {
    for (const key of memoryOnlyProgress.keys()) if (!hasOwn(pending, key)) memoryOnlyProgress.delete(key)
    for (const key in changes || {}) memoryOnlyProgress.set(key, [pending[key], timerBases[key]])
  }
}
function mergeGuestProgress() {
  const previous = state
  pending = read('ting.pending', pending)
  timerBases = read('ting.timerBases', timerBases)
  // Preserve only this tab's unsaved edits when merging changes from other tabs.
  for (const [key, [value, basis]] of memoryOnlyProgress) {
    pending[key] = bestChapterKey(key) ? Math.max(value, pending[key] ?? 0) : value
    if (basis === undefined) delete timerBases[key]
    else timerBases[key] = basis
  }
  state = mergeProgress(read('ting.state', state), pending)
  if (!localOnly) applyNotebook(notebookSnapshot().values)
  collectChapterProgress()
  dates(previous)
}
function save(changes, completionAtStart = null) {
  if (needsLogin) {
    mergeGuestProgress()
    if (completionAtStart !== null) {
      for (const key in changes) {
        const lesson = /^e([1-9]\d{0,2})$/.exec(key)?.[1]
        if (lesson) {
          if ((state['d' + lesson] || 0) !== completionAtStart) {
            delete changes[key]
            if (changes.resume === Number(lesson)) delete changes.resume
          } else changes[key] = Math.max(changes[key], state[key] || 0)
        }
        if (/^t\d{5}$/.test(key)) changes[key] = Math.max(changes[key], state[key] || 0)
      }
    }
  } else collectChapterProgress(true)
  for (const key in changes) {
    if (!bestChapterKey(key)) continue
    if ((state[key] ?? -1) >= changes[key]) delete changes[key]
    else write('ting.chapterOutbox.' + key + '.' + changes[key], true)
  }
  if (!Object.keys(changes).length) return
  if (!needsLogin) {
    const disk = Object.fromEntries(Object.entries(read('ting.state', {})).filter(([key]) => notebookField.test(key)))
    applyNotebook(disk)
    applyNotebook(notebookSnapshot().values)
  }
  const durableNotebook = queueNotebook(changes)
  const sharedChanges = Object.fromEntries(Object.entries(changes).filter(([key]) => needsLogin || !durableNotebook.has(key)))
  Object.assign(state, changes)
  for (const field of durableNotebook) if (!needsLogin) delete pending[field]
  Object.assign(pending, sharedChanges)
  write('ting.state', state)
  for (const [key, stamp] of Object.entries(changes)) {
    if (/^d\d+$/.test(key)) core.mark(Number(key.slice(1)), stamp)
    if (/^e\d+$/.test(key)) {
      if (completionAtStart === null) delete timerBases[key]
      else timerBases[key] = completionAtStart
    }
  }
  writePending(sharedChanges)
  sync()
}
function syncText() {
  if (busy) return 'Đang đồng bộ…'
  if (connected) return 'Đã đồng bộ với tài khoản'
  if (localOnly) return savedOnDevice ? 'Đang lưu trên thiết bị' : 'Chưa lưu được tiến độ trên thiết bị'
  if (needsLogin) return savedOnDevice
    ? 'Đã lưu trên thiết bị · Đăng nhập để đồng bộ'
    : 'Chưa lưu được tiến độ · Đăng nhập để đồng bộ'
  return savedOnDevice ? 'Đang lưu trên thiết bị · Thử đồng bộ lại' : 'Chưa lưu được tiến độ · Thử đồng bộ lại'
}
function refreshAfterSync() {
  clearTimeout(syncRenderTimer)
  if (!syncViewPending || loading || practice || modal.open || studying ||
      (view === 'chapter' && chapterAttempt && !chapterAttempt.done) || document.activeElement?.matches('input,select')) return
  if (document.querySelector('.playing')) {
    // Wait for the current clip or dialogue; replacing its buttons would stop playback.
    syncRenderTimer = setTimeout(refreshAfterSync, 200)
    return
  }
  render()
}
function applySyncedLesson() {
  const next = location.hash.startsWith('#day-') ? day : resumeDay()
  if (next !== day) {
    day = next
    month = Math.floor((day - 1) / 30)
    quiz = core.mode(day) === 5
    hidden = false
    answers.clear()
  }
  elapsed = state['e' + day] || 0
}
async function requestProgress(options) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 9000)
  try {
    const response = await fetch('/state', { ...options, signal: controller.signal, redirect: 'manual' })
    if (cloudflare && (response.type === 'opaqueredirect' || [401, 403].includes(response.status))) {
      needsLogin = true
      hydrated = false
      write('ting.sync', false)
    }
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw Error()
    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}
function fetchProgress() {
  return requestProgress({ cache: 'no-store' })
}
function reconcileQueuedProgress(remote) {
  let dirty = false
  for (const key in pending) {
    if ((/^t\d{5}$/.test(key) && pending[key] < remote[key]) ||
        (bestChapterKey(key) && pending[key] <= remote[key])) {
      // Cumulative time and best scores cannot be reduced by an offline snapshot.
      delete pending[key]
      dirty = true
      continue
    }
    const lesson = /^e([1-9]\d{0,2})$/.exec(key)?.[1]
    if (!lesson) continue
    const completion = 'd' + lesson
    // A completion or undo is an explicit action, not a competing timer checkpoint.
    if (hasOwn(pending, completion)) continue
    const wasComplete = state[completion] || 0, isComplete = remote[completion] || 0
    const finishedElsewhere = !wasComplete && isComplete && !remote[key]
    if (finishedElsewhere && pending.resume === Number(lesson)) delete pending.resume
    if (finishedElsewhere || (wasComplete === isComplete && pending[key] < remote[key])) {
      delete pending[key]
      delete timerBases[key]
      dirty = true
    }
  }
  if (dirty) writePending()
}
function nextProgressBatch(queued = pending) {
  const entries = Object.entries(queued)
  if (entries.length <= 500) return Object.fromEntries(entries)
  // At most 180 completion/timer pairs can exist. Keep those together even when
  // a long offline session needs several requests to drain its queue.
  const paired = ([key]) => /^[de]\d+$/.test(key) && pending['d' + key.slice(1)] > 0 && hasOwn(pending, 'e' + key.slice(1))
  return Object.fromEntries([...entries.filter(paired), ...entries.filter((entry) => !paired(entry))].slice(0, 500))
}
async function sync(refresh = false) {
  if (needsLogin) {
    document.querySelectorAll('[data-sync]').forEach((el) => (el.textContent = syncText()))
    return
  }
  if (busy) {
    retry = true
    retryRefresh ||= refresh
    return
  }
  busy = true
  document.querySelectorAll('[data-sync]').forEach((el) => (el.textContent = syncText()))
  const collectFromOtherTabs = () => {
    if (!collectChapterProgress()) return
    syncViewPending = true
    refreshAfterSync()
  }
  const repaintBook = () => {
    syncViewPending = true
    // Keep toggle intent correct even when a dialog or search defers the redraw.
    main.querySelectorAll('[data-btn="save"]').forEach((button) => {
      paintBookmark(button, !!state['s' + button.dataset.i])
    })
    refreshAfterSync()
  }
  try {
    if (refresh || !hydrated) {
      const remote = await fetchProgress()
      if (cloudflare) write('ting.sync', true)
      acknowledgeChapterProgress(remote)
      const chapterChanged = collectChapterProgress()
      reconcileQueuedProgress(remote)
      const previous = state
      const merged = mergeProgress(remote, { ...pending, ...notebookSnapshot().values })
      const changed = chapterChanged ||
        Object.keys(state).length !== Object.keys(merged).length ||
        Object.keys(merged).some((k) => merged[k] !== state[k])
      state = merged
      hydrated = true
      if (changed) {
        write('ting.state', state)
        if (core) dates(previous)
        repaintBook()
      }
    }
    const flush = async (includeNotebook) => {
      collectFromOtherTabs()
      const notebook = includeNotebook ? notebookSnapshot() : { entries: [], values: {} }
      if (applyNotebook(notebook.values)) repaintBook()
      const before = { ...pending }
      const batch = nextProgressBatch({ ...before, ...notebook.values })
      if (!Object.keys(batch).length) return
      const bases = Object.fromEntries(Object.keys(batch).filter((key) => hasOwn(timerBases, key)).map((key) => [key, timerBases[key]]))
      const headers = { 'Content-Type': 'application/json', 'X-Ting': '1' }
      if (Object.keys(bases).length) headers['X-Ting-Timer-Bases'] = JSON.stringify(bases)
      const sendsNotebook = Object.keys(batch).some((key) => notebookField.test(key))
      const response = await requestProgress({ method: 'POST', headers, body: JSON.stringify(batch), keepalive: !sendsNotebook })
      if (!response?.ok) throw Error()
      acknowledgeChapterProgress(batch)
      for (const entry of notebook.entries) if (hasOwn(batch, entry.field)) removeNotebookRecord(entry)
      for (const k in batch) {
        if (pending[k] === before[k] && timerBases[k] === bases[k]) {
          delete pending[k]
          delete timerBases[k]
        }
      }
      collectFromOtherTabs()
      const nextNotebook = notebookSnapshot()
      if (applyNotebook(nextNotebook.values)) repaintBook()
      writePending()
      if (response?.refresh) retry = retryRefresh = true
      if (Object.keys(pending).length || nextNotebook.entries.length) retry = true
    }
    const hasNotebook = notebookSnapshot().entries.length > 0 || Object.keys(pending).some((key) => notebookField.test(key))
    if (hasNotebook && navigator.locks?.request) {
      // Serialize same-browser tab posts so an older request cannot arrive
      // after a newer opposite bookmark intent has already been acknowledged.
      await navigator.locks.request('ting-notebook-sync', () => flush(true))
    } else await flush(hasNotebook)
    connected = true
  } catch {
    connected = false
  } finally {
    busy = false
    document.querySelectorAll('[data-sync]').forEach((el) => (el.textContent = syncText()))
    if (retry) {
      const refreshQueued = retryRefresh
      retry = false
      retryRefresh = false
      sync(refreshQueued)
    }
  }
}
function header() {
  const streak = core.streak(dayNum())
  $('nav').innerHTML = nav
    .map(
      ([id, str]) =>
        `<a href="#${id}" ${id === view ? 'aria-current="page"' : ''} class="${id === view ? 'on' : ''}">${icon(id)}${str}</a>`,
    )
    .join('')
  $('#profile').innerHTML =
    `<button class="streak" data-btn="history" aria-label="Chuỗi ngày học: ${streak} ngày">${fire} ${streak} ngày</button><button data-btn="profile" aria-label="Hồ sơ và cài đặt" aria-haspopup="dialog" class="avatar">L</button>`
}
let situations = [],
  scene = -1,
  walk = [],
  chosen = null,
  showQuestion = false,
  topicFilter = '',
  term = '',
  lookupLimit = 12,
  recordOnly = false,
  missedDeck = false
const cue = (id) => lines[id]
const memoryWalks = new Map()
function saveConversation() {
  const complete = walk.length === situations[scene].turns.length
  const history = complete ? [] : walk.slice()
  if (write('ting.scenario.' + scene, history)) memoryWalks.delete(scene)
  else {
    if (!memoryWalks.has(scene)) toast('Chỉ giữ lượt này trong tab hiện tại. Tải lại trang có thể mất lượt đang luyện.')
    memoryWalks.set(scene, history)
  }
}
function restoreConversation(index) {
  const history = memoryWalks.get(index) ?? read('ting.scenario.' + index, [])
  const turns = situations[index].turns
  if (!Array.isArray(history) || history.length >= turns.length) return []
  return history.every(
    (row, j) =>
      Array.isArray(row) && row.length === 2 && row[0] === turns[j][0] && turns[j].slice(1).includes(row[1]),
  )
    ? history
    : []
}
function forTopic(id, topic) {
  if (id < 240) return Math.floor(id / 8) === topic
  return situations.some((s) => s.topics.includes(topic + 1) && s.turns.some((turn) => turn.includes(id)))
}
function placeFor(id) {
  return situations.findIndex((s) => s.topics.includes(id))
}
function scenarioTile(index, compact = false) {
  const s = situations[index],
    resume = restoreConversation(index).length
  return `<a class="travelTile ${compact ? 'compact' : ''} color-${index % 4}" href="#talk-${index + 1}">
 <div class="spot">${draw(s.art)}</div>
 <div><small>${compact ? 'Thực hành theo tình huống' : s.where}</small><h2>${s.title}</h2><span>${resume ? 'Tiếp tục lượt ' + (resume + 1) + '/' + s.turns.length : state['c' + index] ? icon('check') + ' Đã luyện' : s.turns.length + ' lượt đối đáp'}</span></div></a>`
}
function phraseLink(i) {
  if (i < 240) {
    const dayNo = Math.floor(i / 8) * 6 + Math.floor((i % 8) / 2) + 1
    return `<a class="link" href="#day-${dayNo}">Ngày ${dayNo}</a>`
  }
  const s = situations.findIndex((s) => s.turns.some((turn) => turn.includes(i)))
  return `<a class="link" href="#talk-${s + 1}">${situations[s].title}</a>`
}
function lookupMatches() {
  const query = phraseQuery(term)
  const listed = lines.map((_, i) => i).filter((i) => (i < 240 || i >= 244) && (!topicFilter || forTopic(i, +topicFilter - 1)))
  const found = listed.filter(
    (i) =>
      matchesPhrase(i, query) ||
      (i < 240 && !query.hanzi && query.roman && matchesTopic(Math.floor(i / 8), query)),
  )
  return found.length ? found : listed.filter((i) => matchesWords(i, query))
}
function lookupRows(ids) {
  return ids.map((i) => `<div class="savedRow">${sentence(i)}<div class="spread small">${phraseLink(i)}<button class="link" data-btn="sample" aria-haspopup="dialog" data-i="${i}">${icon('mic')}Tập nói</button></div></div>`).join('')
}
function lookupCount(count) {
  if (count) return `${Math.min(count, lookupLimit)}/${count} câu phù hợp`
  // Recognition only: an old place name must never play a different destination.
  const sign = foldHanzi(term)
  if (sign === '台北车站' || sign === '请问怎么去台北车站')
    return 'Táiběi Chēzhàn là ga chính Đài Bắc. Để hỏi đường đến ga tàu hỏa nói chung, tìm “huǒchēzhàn”.'
  const hint = regionalTerms[sign]
  if (hint) return `Ở Đài Loan bạn có thể gặp “${hint[0]}”. Tìm “${hint[1]}” để nghe cách nói trong bài.`
  return 'Không tìm thấy. Thử “tàu”, “ni3 hao3” hoặc “车站”.'
}
function updateLookup() {
  // Keep the live count mounted while replacing the results it describes.
  const ids = lookupMatches()
  if ($('#lookupRows .playing')) stop()
  $('#lookupCount').textContent = lookupCount(ids.length)
  $('#lookupPace').innerHTML = ids.length ? speedButton() : ''
  $('#lookupResults').innerHTML = `<div id="lookupRows">${lookupRows(ids.slice(0, lookupLimit))}</div>${ids.length > lookupLimit ? '<button class="outline full sub" data-btn="moreLines">Xem thêm</button>' : ''}`
}
function travelHome() {
  const n = situations.filter((s, i) => state['c' + i]).length
  const search = location.hash === '#lookup'
  return `<div class="spread travelTitle"><h1 class="routeTitle">${search ? 'Tra câu' : 'Thực hành'}</h1><a href="${search ? '#talk' : '#lookup'}" class="outline">${icon(search ? 'chat' : 'search')}${search ? 'Tình huống' : 'Tra câu'}</a></div>
 ${
   search
     ? `<section class="card lookup"><h2>Tra nhanh ${lines.length - 4} câu</h2><div class="fields">
 <input type="search" class="lookupText" aria-label="Tra câu" placeholder="Tiếng Việt, Pinyin hoặc chữ Hán">
 <select aria-label="Chọn chủ đề" id="topicFilter"><option value="">Mọi chủ đề</option>${course.map((t, i) => `<option value="${i + 1}" ${+topicFilter === i + 1 ? 'selected' : ''}>${t.title}</option>`).join('')}</select></div>
 <div id="found"><div class="spread"><p class="small sub" id="lookupCount" role="status"></p><span id="lookupPace"></span></div><div id="lookupResults"></div></div></section>`
     : `<div class="spread journeyIntro"><p>Nghe người đối diện, tự trả lời rồi so với câu mẫu.</p><b>${n}/${situations.length} tình huống</b></div>
 <div class="journeys">${situations.map((_, i) => scenarioTile(i)).join('')}</div>`
 }`
}
const bookmarkLabel = (kept) => kept ? 'Bỏ lưu' : 'Lưu vào sổ tay'
function bookmarkButton(id) {
  const kept = !!state['s' + id]
  return `<button class="save${kept ? ' saved' : ''}" data-btn="save" data-i="${id}" aria-label="${bookmarkLabel(kept)}" aria-pressed="${kept}">${icon('book')}</button>`
}
function paintBookmark(button, kept) {
  button.classList.toggle('saved', kept)
  button.setAttribute('aria-label', bookmarkLabel(kept))
  button.setAttribute('aria-pressed', String(kept))
}
function lineControls(id, allowMic = false) {
  return `<div class="miniActions"><button class="listen" data-btn="audio" data-i="${id}" aria-label="Nghe mẫu">${icon('sound')}</button>
 ${allowMic ? `<button class="listen" data-btn="sample" aria-haspopup="dialog" data-i="${id}" aria-label="Ghi âm câu của bạn">${icon('mic')}</button>` : ''}
 ${bookmarkButton(id)}</div>`
}
const speedLabel = () => slow ? 'Chậm · 0,7×' : 'Thường · 1×'
function speedButton(style = 'speed') {
  return `<button class="${style}" data-btn="slow">${style === 'speed' ? icon('clock') : ''}<span>${speedLabel()}</span></button>`
}
function sequenceControl(ids, label = 'Nghe liền mạch') {
  return `<button class="sequence" data-btn="sequence" data-list="${ids.join(',')}">${icon('play')}${label}</button>`
}
function speakView() {
  if (scene < 0) return travelHome()
  const s = situations[scene],
    step = walk.length,
    done = step === s.turns.length
  const back = `<div class="spread sceneLinks"><a href="#talk">${icon('list')}Tình huống</a>${speedButton()}</div>`
  const title = `<div class="sceneHeading color-${scene % 4}"><div class="spot">${draw(s.art)}</div><div><small>${s.where}</small><h1>${s.title}</h1></div></div>`
  if (done) {
    return `<div class="content">${back}<div class="card conversation">${title}
  <div class="spread sceneResult"><h2>Đã luyện ${step} lượt</h2>${sequenceControl(walk.flat(), 'Nghe cả đoạn')}</div>
  ${walk.map(([q, r]) => `<div class="reviewDialogue">${[q, r].map((id, j) => `<div data-sound="${id}" class="speechLine"><div><small>${j ? 'Bạn' : s.role}</small><b lang="zh-Latn">${cue(id)[1]}</b>${cue(id)[2]}</div>${lineControls(id, j)}</div>`).join('')}</div>`).join('')}
  <div class="spread sceneFoot"><button class="outline" data-btn="repeatScene">Luyện lại</button><a class="primary" href="#talk-${((scene + 1) % situations.length) + 1}">Tình huống khác</a></div></div></div>`
  }
  const [q, ...replies] = s.turns[step]
  const current = chosen !== null
  return `<div class="content">${back}<section class="card conversation">${title}
 <div class="turn"><b>Lượt ${step + 1} / ${s.turns.length}</b><div>${s.turns.map((_, i) => `<i class="${i < step ? 'pastTurn' : i === step ? 'thisTurn' : ''}"></i>`).join('')}</div></div>
 <section class="questionBubble"><div class="spread"><div><small>${s.role}</small>
 <h2>${showQuestion || current ? `<span lang="zh-Latn">${cue(q)[1]}</span>` : 'Nghe và thử đoán nghĩa'}</h2></div>${lineControls(q)}</div>
 ${showQuestion || current ? `<p>${cue(q)[2]}</p>` : '<button class="link" data-btn="prompt">Xem lời thoại</button>'}</section>
 <div class="reply"><b>Đến lượt bạn</b>
 ${
   current
     ? `<div class="speechLine"><div><b lang="zh-Latn">${cue(chosen)[1]}</b>${cue(chosen)[2]}</div>${lineControls(chosen, true)}</div><button class="link" data-btn="retrySpeak">${icon('replay')}Thử nói lại</button>`
     : `<p class="muted">Thử nói bằng tiếng Trung trước. Chưa học câu này? Chạm vào ý bạn chọn để xem và nghe câu mẫu.</p>
 ${replies.map((id) => `<button class="answerIdea" data-btn="say" data-i="${id}">${cue(id)[2]}${icon('eye')}</button>`).join('')}`
 }</div>
 <div class="spread sceneFoot"><button class="small" data-btn="prevTurn" ${step ? '' : 'disabled'}>Lượt trước</button>${current ? `<button class="primary" data-btn="nextTurn">${step + 1 === s.turns.length ? 'Hoàn thành' : 'Lượt tiếp theo'}</button>` : ''}</div>
 </section></div>`
}
function mistakeIds() {
  return lines
    .map((_, id) => id)
    .filter((id) => state['m' + id] > 0)
    .sort((a, b) => state['m' + a] - state['m' + b])
}
function mistakeBanner() {
  const n = mistakeIds().length
  if (!n) return ''
  return `<section class="missed"><div><b>${n} câu từng nghe sai</b><p>Ôn lại bằng thẻ nghe.</p></div><button class="outline" data-btn="mistakes">Ôn câu sai</button></section>`
}
// Prefer the bundled clip over a device voice tagged for a different region.
// Some engines report cmn-Hans-CN, zh_CN or zh-Hans-CN instead of zh-CN.
function mainlandVoice(voices) {
  return voices?.find((v) => /^(?:zh(?:[-_]cmn)?|cmn)(?:[-_]Hans)?[-_]CN(?:[-_]|$)/i.test(v.lang))
}
function playSequence(ids, button, { finish, fail } = {}) {
  if (recorder?.state === 'recording') return
  mine?.pause()
  const preferred = useDevice && ids.length === 1 && deviceSpeech(ids[0])
  if (preferred) {
    speak(preferred.text, button, preferred.voice, () => {
      // Don't retry the same voice if device playback and its bundled backup both fail.
      play(ids, button, { finish, fail: fail || (() => toast('Không tải được âm thanh. Thử lại sau.')) })
    }, finish)
    return
  }
  play(ids, button, { speech: deviceSpeech, finish, fail: fail || unavailableAudio })
}
main.addEventListener('input', (e) => {
  if (e.target.matches('.lookupText')) term = e.target.value
  else if (e.target.id === 'topicFilter') topicFilter = e.target.value
  else return
  lookupLimit = 12
  updateLookup()
})

const saved = () => lines.map((_, i) => i).filter((i) => state['s' + i])
function sentence(i) {
  const [, py, vi] = lines[i],
    masked = quiz && i % 2 === (practice ? role : 1) && !answers.has(i)
  return `<div class="pair" data-sound="${i}"><div class="person ${i % 2 ? 'b' : ''}">${i % 2 ? 'B' : 'A'}</div><div class="phrase">${masked ? `<button class="reveal" data-btn="show" data-i="${i}">Xem đáp án</button><div class="meaning"${hidden ? ' hidden' : ''}>${vi}</div>` : `<div class="py" lang="zh-Latn" id="pinyin-${i}">${py}</div><div class="meaning"${hidden ? ' hidden' : ''}>${vi}</div>`}</div>
 <button class="listen" data-btn="audio" data-i="${i}" aria-label="Nghe câu ${i % 2 ? 'B' : 'A'}" ${masked ? '' : `aria-describedby="pinyin-${i}"`}>${icon('sound')}</button>${bookmarkButton(i)}</div>`
}
function deviceSpeech(id) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return
  const voice = mainlandVoice(speechSynthesis.getVoices?.())
  if (voice) return { text: cue(id)[0], voice }
}
function unavailableAudio(id) {
  if (modal.open && $('#recordArea')) {
    $('#external').hidden = false
    return
  }
  openDialog(
    'Nghe phát âm',
    `<p>Thiết bị chưa phát được giọng tiếng Trung. Bạn có thể mở Google Dịch và nhấn biểu tượng loa.</p><a class="primary full" target="_blank" rel="noopener" href="https://translate.google.com/?sl=zh-CN&tl=vi&text=${encodeURIComponent(cue(id)[0])}&op=translate">Nghe trên Google Dịch</a>`,
  )
}
function stats() {
  const today = dayNum(),
    start = today - ((date(today).getUTCDay() + 6) % 7),
    days = Array.from({ length: 7 }, (_, i) => start + i)
  const n = core.count(0, 180),
    pct = Math.round((n * 100) / 180)
  return `<div class="card stats"><div class="spread"><h2 class="label"><a href="#bar">${icon('bar')}Tiến độ của bạn</a></h2><strong>${pct}%</strong></div><div class="progress"><div style="width:${(n * 100) / 180}%"></div></div><div class="muted">Đã hoàn thành <b>${n}/180</b> ngày</div>
 <div class="week"><div class="spread"><h3>Tuần này</h3><span class="small">${days.filter((d) => core.active(d)).length}/7 ngày</span></div>
 <div class="days">${days.map((d, i) => `<div class="${d === today ? 'now' : ''}">${i === 6 ? 'CN' : 'T' + (i + 2)}<span role="img" class="circle ${core.active(d) ? 'done' : ''}" aria-label="${when(d)}${d === today ? ', hôm nay' : ''}${core.active(d) ? ', đã hoàn thành bài' : ''}">${core.active(d) ? icon('check') : date(d).getUTCDate()}</span></div>`).join('')}</div></div></div>`
}
function quizStats() {
  const results = Object.keys(state)
    .filter((k) => /^q[0-9]+$/.test(k))
    .map((k) => {
      const d = +k.slice(1),
        total = core.mode(d) < 4 ? 2 : 8
      return { d, points: state[k], total }
    })
    .sort((a, b) => a.points / a.total - b.points / b.total || a.d - b.d)
  if (!results.length)
    return `<section class="card"><h3>Kiểm tra nghe</h3><p class="muted sub">Khi vào buổi học, chọn “Kiểm tra” và trả lời hết các câu để lưu điểm.</p></section>`
  const wrong = results.filter((x) => x.points < x.total)
  return `<section class="card"><h3>Điểm nghe gần nhất mỗi bài</h3>
 <p class="muted sub">Đã kiểm tra ${results.length} bài · ${wrong.length} bài cần ôn</p>
 ${results
   .slice(0, 5)
   .map(
     (x) =>
       `<a class="past spread" href="#day-${x.d}"><span>Ngày ${x.d} · ${course[core.topic(x.d)].title}</span><b>${x.points}/${x.total}</b></a>`,
   )
   .join('')}
 ${results.length > 5 ? '<p class="small">Hiển thị 5 bài có tỉ lệ đúng thấp nhất. Mở từng bài trong Lộ trình để xem điểm.</p>' : ''}</section>`
}
function historyView() {
  const today = dayNum(),
    now = date(today)
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + calendarMonth, 1) / 86400000
  const d = date(start),
    monthName = 'Tháng ' + (d.getUTCMonth() + 1) + ' · ' + d.getUTCFullYear()
  const end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 86400000
  const first = start - ((d.getUTCDay() + 6) % 7),
    total = core.count(0, 180)
  const byDay = {}
  for (let i = 1; i <= 180; i++) {
    const n = state['d' + i]
    if (n) (byDay[n] ??= []).push(i)
  }
  const sec = Object.keys(state)
    .filter((k) => /^t[0-9]+$/.test(k))
    .reduce((a, k) => a + state[k], 0)
  const dates = Array.from({ length: end - start }, (_, i) => i + start)
  const picked =
    selectedDate >= start && selectedDate < end
      ? selectedDate
      : [...dates].reverse().find((n) => byDay[n] || state['t' + n] || state['h' + n]) || Math.min(today, end - 1)
  const lessons = byDay[picked] || []
  const scenesOfDay = situations.map((_, i) => i).filter((i) => (state['h' + picked] || 0) & (1 << i))
  return `<div class="spread"><h1 class="routeTitle">Tiến độ của bạn</h1><button class="link" data-btn="today">Hôm nay</button></div>
 <section class="metrics">${[
   [total + '/180', 'Bài đã học'],
   [duration(sec), 'Thời gian bấm giờ'],
   [core.streak(today) + ' ngày', 'Chuỗi hiện tại'],
   [core.longest() + ' ngày', 'Chuỗi dài nhất'],
 ]
   .map(([v, k]) => `<div class="card"><small>${k}</small><h2>${v}</h2></div>`)
   .join('')}</section>
 <div class="grid"><section class="card"><div class="spread"><button class="calBtn" data-btn="calendar" data-i="-1" aria-label="Tháng trước" ${calendarMonth <= -120 ? 'disabled' : ''}>‹</button><h2>${monthName}</h2><button class="calBtn" data-btn="calendar" data-i="1" aria-label="Tháng sau" ${calendarMonth >= 0 ? 'disabled' : ''}>›</button></div>
 <div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<b>${x}</b>`).join('')}${'<span></span>'.repeat(start - first)}${dates.map((n) => `<button aria-label="${when(n)} · ${byDay[n]?.length || 0} bài${!byDay[n] && (state['t' + n] || state['h' + n]) ? ', đã luyện' : ''}" ${n === today ? 'aria-current="date"' : ''} aria-pressed="${n === picked}" data-btn="date" data-i="${n}" ${n > today ? 'disabled' : ''} class="${byDay[n] ? 'done' : state['t' + n] || state['h' + n] ? 'partial' : ''}">${n - start + 1}</button>`).join('')}</div>
 <div class="legend"><span>Đã luyện</span><span>Đã hoàn thành bài</span></div></section>
 <aside class="stack"><section class="card"><h2>${when(picked)}</h2><p class="muted sub">${duration(state['t' + picked] || 0)} bấm giờ · ${lessons.length} bài hoàn thành</p>
 ${scenesOfDay.map((i) => `<a class="past" href="#talk-${i + 1}">${icon('talk')}${situations[i].title}</a>`).join('')}
 ${lessons.map((n) => `<a href="#day-${n}" class="past">${icon('check')}Ngày ${n} · ${course[core.topic(n)].title}</a>`).join('') || (scenesOfDay.length ? '' : `<p class="sub">${state['t' + picked] ? 'Bạn đã luyện tập nhưng chưa đánh dấu bài nào.' : 'Chưa có hoạt động trong ngày này.'}</p>`)}
 <a href="#home" class="primary full">${icon('play')}${total === 180 ? 'Ôn bài' : 'Học ngày ' + resumeDay()}</a></section>
 ${mistakeBanner()}${quizStats()}<section class="card"><h3>Cách tính tiến độ</h3><p class="muted sub">Mỗi ngày hoàn thành bài mới được tính một lần vào chuỗi, theo giờ Việt Nam. Thời gian học chỉ tính khi đồng hồ chạy.</p></section></aside></div>`
}
function timeline() {
  const ph = core.phase(elapsed)
  return `<div class="card timeline"><h2 class="label">${icon('clock')}Buổi học 30 phút</h2>${steps.map((s, i) => `<div class="row"><span class="tick ${ph === i && practice ? 'current' : ph > i ? 'done' : ''}">${ph > i ? icon('check') : ''}</span>${i === 0 && day === 1 ? 'Làm quen thanh điệu' : s}<small>${minutes[i]} phút</small></div>`).join('')}</div>`
}
const toggleLabel = () => icon(hidden ? 'eye' : 'off') + (hidden ? 'Hiện nghĩa' : 'Ẩn nghĩa')
const toggle = () => `<button class="small" data-btn="hide">${toggleLabel()}</button>`
let drill = 'dialogue',
  role = 1,
  round = 0,
  questions = [],
  answer = null,
  score = 0
function toolsBar() {
  if (practice && drill === 'test') return '<div class="training spread">' + speedButton() + '</div>'
  const ids = Array.from({ length: core.mode(day) < 4 ? 1 : 4 }, (_, j) => core.pair(day, j) * 2).flatMap((i) => [
    i,
    i + 1,
  ])
  return `<div class="training spread">${!quiz && (!practice || drill === 'dialogue') ? sequenceControl(ids, 'Nghe cả đoạn') : ''}${speedButton()}<button class="link" data-btn="record" aria-haspopup="dialog">${icon('mic')}Luyện nói</button></div>`
}
function training() {
  const ph = core.phase(elapsed),
    tone = day === 1 && ph === 0
  const prev = day > 1 ? core.pair(day - 1, 0) * 2 : 0
  return `<div class="session">
 <div class="spread"><h1 class="badge">NGÀY ${pad(day)}</h1><button class="small" data-btn="stop" aria-label="Đóng buổi học">${icon('close')}</button></div>
 <div class="spread"><h2>${ph === 4 ? 'Đã đủ 30 phút' : tone ? 'Bốn thanh điệu' : steps[ph]}</h2><div class="row"><strong id="time" role="timer" aria-label="Thời gian còn lại">${clock()}</strong>${ph < 4 ? `<button class="pause" aria-label="${running ? 'Tạm dừng' : 'Tiếp tục'}" data-btn="pause">${icon(running ? 'pause' : 'play')}</button>` : ''}</div></div>
 <div class="timerline"><div style="width:${elapsed / 18}%"></div></div>
 <p>${tone ? 'Chạm từng âm để nghe. Nhại lại theo đường giọng bên dưới.' : ph === 4 ? 'Bạn có thể kết thúc buổi học khi đã sẵn sàng.' : notes[ph]}</p>
 ${tone ? `<div class="tones">${['mā', 'má', 'mǎ', 'mà'].map((x, i) => `<button data-btn="tone" data-i="${i}"><svg aria-hidden="true" viewBox="0 0 42 23"><path d="${['M4 4H38', 'M4 18L38 3', 'M4 10Q17 32 38 3', 'M4 3L38 20'][i]}" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round"/></svg><span lang="zh-Latn">${x}</span><small>${['Ngang', 'Lên', 'Hạ rồi lên', 'Xuống'][i]}</small></button>`).join('')}</div>` : ph === 0 ? `<button class="outline" data-btn="audio" data-i="${prev}">${icon('sound')}Nghe câu ngày ${day - 1}</button>` : ''}
 </div>`
}
function sessionView(t, ids) {
  const title = core.mode(day) < 4 ? t.goals[core.mode(day)] : t.scene
  return `<div class="studio"><div class="stack">${training()}<div class="wide">${timeline()}</div></div>
 <div class="stack"><div class="card sheet"><div class="spread"><h2>${drill === 'test' ? 'Kiểm tra nghe' : t.title}</h2>${drill !== 'test' ? toggle() : ''}</div>
 ${drill === 'test' ? '' : `<p class="muted sub">${title}</p>`}
 <div class="switch" role="group" aria-label="Cách luyện tập">${['Nghe mẫu', 'Đóng vai', 'Kiểm tra'].map((v, i) => `<button aria-pressed="${drill === ['dialogue', 'role', 'test'][i]}" data-btn="mode" data-i="${i}">${v}</button>`).join('')}</div>
 ${toolsBar()}
 ${drill === 'test' ? testView() : `${drill === 'role' ? `<div class="spread sub"><span>Bạn đóng vai <b>${role ? 'B' : 'A'}</b></span><button class="link" data-btn="swap">${icon('replay')} Đổi vai</button></div><p class="small">Tự nói phần của bạn trước khi mở lời thoại.</p>` : ''}<div class="phrases">${ids.map((i) => sentence(i) + sentence(i + 1)).join('')}</div>`}</div>
 <div class="spread"><button class="outline" data-btn="stop">Lưu và thoát</button><button class="primary" data-btn="finish" aria-haspopup="dialog">${icon('check')}Hoàn thành</button></div>
 ${drill === 'test' || core.mode(day) ? '' : `<div class="tip">${icon('bulb')}<div><b>Mẹo giao tiếp</b><p>${t.tip}</p></div></div>`}
 <div class="narrow">${timeline()}</div></div></div>`
}
function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// Use real translations from this topic, never a random sentence from a different lesson.
// A two-line day must not be solvable by finding the one translation seen on the home screen.
function listeningQuestion(id, single) {
  if (id === 20 || id === 21) {
    // "Is it fifty?" / "No, fifteen." The polarity of the sentence must not give away the number.
    const numbers = [[20, '50'], [21, '15'], [23, '120']]
    const valid = lines[20][0] === '是五十吗' && lines[21][0] === '不是，是十五' && lines[23][0] === '一百二十块'
    return { id, prompt: 'Bạn nghe thấy số nào?', picks: valid ? shuffle(numbers) : [] }
  }
  const start = id - (id % 8)
  const group = Array.from({ length: 8 }, (_, n) => start + n)
  const pair = id - (id % 2)
  const required = single ? [pair, pair + 1] : [id]
  // Avoid near-equivalent meanings: 15 vs "No, 15"; generic yes; photos vs street photos.
  const ambiguous = [[19, 21], [59, 61], [177, 179]]
  const available = group.filter((n) => (single || n % 2 === id % 2) && !required.includes(n))
  const picks = []
  for (const n of [...required, ...shuffle(available)]) {
    const text = lines[n][2]
    if (!fold(text) || picks.some(([other, label]) =>
      fold(label) === fold(text) || ambiguous.some((pair) => pair.includes(other) && pair.includes(n))
    )) {
      if (required.includes(n)) break
      continue
    }
    picks.push([n, text])
    if (picks.length === 3) break
  }
  // Bad or undersized future data must not offer duplicate answers or a free point.
  return { id, prompt: 'Bạn nghe thấy gì?', picks: picks.length === 3 ? shuffle(picks) : [] }
}
function setMode(i) {
  drill = ['dialogue', 'role', 'test'][i]
  role = 1
  answers.clear()
  quiz = i === 1
  if (i === 2) {
    const single = core.mode(day) < 4
    const indices = Array.from({ length: single ? 1 : 4 }, (_, i) => core.pair(day, i) * 2).flatMap(
      (i) => [i, i + 1],
    )
    round = 0
    score = 0
    answer = null
    questions = shuffle(indices).map((id) => listeningQuestion(id, single))
  }
}
function listenForQuiz(button) {
  const q = questions[round]
  if (!q || q.id !== Number(button.dataset.i)) return
  const current = () => button.isConnected && !document.hidden && questions[round] === q
  playSequence([q.id], button, {
    finish() {
      if (!current() || !q.picks.length) return
      if (answer !== null) {
        $('#listenStatus').textContent = ''
        return
      }
      q.played = true
      // Keep focus on the playback control. Replays and cancellations cannot record a grade.
      $('#quizOptions').hidden = false
      $('#listenStatus').textContent = 'Chọn đáp án phù hợp nhất.'
    },
    fail() {
      if (current()) $('#listenStatus').textContent = q.played || answer !== null
        ? 'Chưa phát lại được. Bạn có thể thử lại.'
        : 'Chưa phát được câu này. Bạn có thể thử lại hoặc xem lời để tự ôn.'
    },
  })
}
function testView() {
  const q = questions[round]
  const skipped = questions.some((item) => item.skipped)
  if (!q) {
    const summary = skipped
      ? '<h2>Đã tự ôn</h2><p class="sub">Bạn đã xem lời trước khi trả lời nên lượt này không tính điểm.</p>'
      : `<h2>Đúng ${score}/${questions.length} câu</h2><p class="sub">${score === questions.length ? 'Thử đổi vai và tự nói nhé.' : 'Nghe lại các câu mẫu, rồi thử thêm một lượt.'}</p>`
    return `<div class="result">${summary}<button class="outline" data-btn="mode" data-i="2">${icon('replay')}Thử lại</button></div>`
  }
  const status = answer !== null ? '' : !q.picks.length ? 'Câu này chưa có đủ lựa chọn. Xem lời để tự ôn.'
    : q.played ? 'Chọn đáp án phù hợp nhất.' : 'Nghe hết câu để mở các lựa chọn.'
  const verdict = q.skipped ? 'Tự ôn · Không tính điểm' : q.id === answer ? 'Đúng rồi!' : 'Nghe lại câu này nhé.'
  return `<div class="question"><p id="questionPrompt">Câu ${round + 1}/${questions.length} · ${q.prompt}</p>
 <button class="primary" aria-describedby="questionPrompt listenStatus" data-btn="audio" data-i="${q.id}">${icon('sound')}Nghe câu</button>
 <p class="small" role="status" id="listenStatus">${status}</p>
 <div id="quizOptions" ${q.played && !q.skipped ? '' : 'hidden'}>
 ${q.picks.map(([j, label]) => `<button class="option ${answer === null ? '' : j === q.id ? 'right' : answer === j ? 'wrong' : ''}" ${answer === null ? '' : 'disabled'} data-i="${j}" data-btn="choose">${label} ${answer !== null && j === q.id ? icon('check') : ''}</button>`).join('')}
 </div>
 ${answer === null
    ? `<button class="link" data-btn="skipQuiz">Xem lời (không tính điểm cả lượt)</button>`
    : `<div class="feedback"><b id="scoreVerdict">${verdict}</b><p lang="zh-Latn">${lines[q.id][1]}</p><p id="scoreMeaning">${lines[q.id][2]}</p><button class="outline" aria-describedby="scoreVerdict scoreMeaning" data-btn="advance">${round + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</button></div>`}</div>`
}
function clock() {
  return pad(Math.floor((1800 - elapsed) / 60)) + ':' + pad((1800 - elapsed) % 60)
}
// A single optional exchange, deliberately independent of the lesson timer, quiz and scene history.
const marketTurns = {
  9: {
    intro: 'Bạn vừa gọi món ở chợ đêm.',
    question: 12,
    replies: [[13, 'Ăn tại chỗ', 'Chủ quán đặt tô lên khay.'], [249, 'Mang đi', 'Chủ quán gói món vào hộp.']],
  },
  10: {
    intro: 'Chủ quán hỏi thêm một câu trước khi bạn đi.',
    question: 14,
    replies: [[15, 'Thế thôi', 'Chủ quán đưa bạn phiếu gọi món.'], [251, 'Thêm trà', 'Chủ quán rót thêm một ly trà.']],
  },
}
let market = null, marketArt
function marketOptions(turn) {
  return `<p>Chọn ý bạn muốn nói để nghe mẫu. Cả hai đều được.</p>
    <div class="marketChoices">${marketTurns[turn].replies.map(([id, label]) =>
      `<button class="outline" data-btn="marketReply" data-i="${id}">${icon('sound')}${label}</button>`
    ).join('')}</div>`
}
function marketPanel() {
  const { turn, answer, choosing, hint, picture } = market
  const { question, intro } = marketTurns[turn]
  const phrase = (id) => `<div class="marketWords"><b lang="zh-Latn">${cue(id)[1]}</b><p>${cue(id)[2]}</p></div>`
  const prompt = `<div class="marketTools">
    <button class="outline" data-btn="marketPlay">${icon('sound')}${answer ? 'Nghe mẫu' : 'Nghe lại'}</button>
    <button class="link" data-btn="marketSlow">${icon('clock')}Nghe chậm</button>
    ${answer ? '' : `<button class="link" data-btn="marketHint" aria-expanded="${hint}" aria-controls="marketHint">${hint ? 'Ẩn lời' : 'Xem lời'}</button>`}
  </div>
  <p id="marketError" role="status"></p>
  ${answer ? '' : `<div id="marketHint" ${hint ? '' : 'hidden'}>${phrase(question)}</div>`}`
  const speakFirst = `<p>${intro} Thử đáp bằng tiếng Trung, nói nhỏ hoặc nhẩm trong đầu.</p>
    <button class="outline" data-btn="marketChoices">Chọn ý trả lời</button>`
  return `<section class="card market" aria-labelledby="marketTitle">
    <div class="spread"><div><small>Chợ đêm · ${turn !== day ? 'Xem trước ngày 10' : 'Ngày ' + turn}</small>
    <h2 id="marketTitle">Một câu ra phố</h2></div>
    <button class="link" data-btn="marketClose" aria-label="Đóng lượt luyện ở chợ đêm">${icon('close')}Đóng</button></div>
    ${answer ? `<div class="marketResult"><div>
      <h3 id="marketOutcome">${answer[2]}</h3>${phrase(answer[0])}${prompt}
      </div><div id="marketPicture" ${picture ? '' : 'hidden'}></div></div>
      <div class="marketTools"><button class="outline" data-btn="marketRetry">${icon('replay')}Nghe lại, thử cách khác</button>
      ${turn === 9 ? `<button class="link" data-btn="marketPreview">${icon('sound')}Nghe thử cảnh Ngày 10</button>` : ''}</div>` :
      `${prompt}<div id="marketStep">${choosing ? marketOptions(turn) : speakFirst}</div>`}
    <div class="marketFoot"><label><input type="checkbox" data-btn="marketPicture" ${picture ? 'checked' : ''}>Hiện minh họa</label>
    <small>Không ghi âm, không tính điểm hay đánh dấu bài.</small></div>
  </section>`
}
function marketPlay(button, slowClip) {
  const id = market.answer ? market.answer[0] : marketTurns[market.turn].question
  const error = $('#marketError')
  error.textContent = ''
  // Play the actual clip in the activating gesture. No stored speed change or network wait for art.
  play([id], button, { slowClip, fail() {
    error.textContent = market?.answer ? 'Chưa phát được mẫu. Bạn có thể thử lại.' : 'Chưa phát được câu hỏi. Thử lại hoặc chọn “Xem lời”.'
  } })
}
function marketStart(turn, answer = null) {
  market = { lesson: day, turn, answer, choosing: false, hint: false, picture: market?.picture ?? true }
  render({ focus: answer ? '#marketOutcome' : '[data-btn="marketPlay"]' })
  // A pending sync can select a different lesson on #home.
  if (market) marketPlay($('[data-btn="marketPlay"]'))
}
async function marketPicture() {
  const slot = $('#marketPicture')
  if (!slot) return
  slot.hidden = !market.picture
  if (slot.hidden || slot.firstElementChild) return
  try {
    const { draw } = await (marketArt ??= import('./market-art.js?v=__TING_RELEASE__'))
    if (slot.isConnected && !slot.hidden && !slot.firstElementChild) slot.innerHTML = draw(market.answer[0])
  } catch {
    marketArt = null
    if (slot.isConnected) slot.textContent = 'Chưa tải được hình minh họa.'
  }
}
function home() {
  const t = course[core.topic(day)],
    k = core.mode(day),
    done = state['d' + day],
    extra = k >= 4
  const title = t.title
  const subtitle = extra
    ? t.scene
    : day === 1
      ? 'Tập chào hỏi và cảm ơn khi bước vào cửa hàng.'
      : day === 2
        ? 'Tập hỏi và trả lời về quê hương của bạn.'
        : day === 3
          ? 'Hỏi vị trí nhà ga và nghe chỉ dẫn.'
          : day === 4
            ? 'Nhờ người đối diện nhắc lại khi bạn chưa nghe rõ.'
            : t.goals[k] + '.'
  const ids = Array.from({ length: extra ? 4 : 1 }, (_, i) => core.pair(day, i) * 2)
  if (practice) return sessionView(t, ids)
  const turn = marketTurns[day]
  const hero = `<section class="hero${market ? ' marketOpen' : ''}"><div class="copy"><div class="meta"><span class="badge">NGÀY ${pad(day)} / 180</span><span class="label">${icon('clock')}30 phút</span>${extra ? `<b>${k === 4 ? 'Đóng vai' : 'Tự kiểm tra'}</b>` : ''}</div>
 <h1>${title}</h1>${market ? '' : `<p>${subtitle}</p>`}
 <div class="actions"><button class="primary" data-btn="start">${icon('play')}${elapsed === 1800 ? 'Kết thúc buổi học' : elapsed ? 'Học tiếp · ' + clock() : done ? 'Ôn lại' : 'Bắt đầu học'}</button>${done && core.next() ? `<a class="outline" href="#day-${core.next()}">Bài tiếp theo</a>` : ''}</div>
 ${turn && !market ? `<button class="marketLaunch" data-btn="marketOpen">${icon('sound')}Nghe chủ quán · 1 lượt</button>` : ''}
 </div></section>`
  // Do not leave the normal lesson's transcript visible or accessible during the turn.
  if (market) return hero + marketPanel()
  return `${hero}
 ${k === 5 ? `<section class="chapterCallout"><p><b>Cuối chủ đề</b> · 8 câu, không giới hạn thời gian</p><div>${chapterLink(core.topic(day) + 1)}</div></section>` : ''}
 <div class="grid"><section><div class="card"><div class="spread"><h2 class="label">${icon('chat')}Hội thoại ${extra ? 'ôn tập' : 'hôm nay'}</h2>${toggle()}</div>${toolsBar()}<div class="phrases">${ids.map((i) => sentence(i) + sentence(i + 1)).join('')}</div>
 ${state['q' + day] !== undefined ? `<div class="sub small">Lần kiểm tra gần nhất · ${state['q' + day]}/${extra ? 8 : 2} câu đúng</div>` : ''}</div>
 <div class="contextSpot">${scenarioTile(placeFor(core.topic(day) + 1), true)}</div>
 ${k ? '' : `<div class="tip">${icon('bulb')}<div><b>Mẹo phát âm & giao tiếp</b><p>${t.tip}</p></div></div>`}
 <a class="link lookupEntry" href="#lookup">${icon('search')}Tra nhanh một câu cần nói</a>
 <div class="actions">${done ? `<b class="label">${icon('check')}Đã học ${when(done)}</b><button class="link" data-btn="undo" aria-haspopup="dialog">Bỏ đánh dấu</button>` : !practice ? `<button class="outline" data-btn="finish" aria-haspopup="dialog">${icon('check')}Đánh dấu đã học</button>` : ''}</div></section>
 <aside class="stack">${stats()}${mistakeBanner()}${dueBanner()}${timeline()}</aside></div>`
}
let chapterNumber = 0, chapterAttempt
const chapterEnd = (number) => number * 6
const chapterKey = (number) => 'x' + number
function chapterLink(number, topicLabel = '') {
  const score = state[chapterKey(number)]
  const labelId = 'chapter-map-link-' + number
  const label = topicLabel ? `<span id="${labelId}">Thi cuối chủ đề</span>` : 'Thi cuối chủ đề'
  const labelledBy = topicLabel ? ` aria-labelledby="${labelId} ${topicLabel}"` : ''
  return `<a class="outline" href="#chapter-${number}"${labelledBy}>${icon('ear')}${label}</a>${score === undefined ? '' : `<span class="small chapterBest">Tốt nhất: ${score}/8</span>`}`
}
function chapterView() {
  const end = chapterEnd(chapterNumber)
  const title = course[chapterNumber - 1].title
  const best = state[chapterKey(chapterNumber)]
  const attempt = chapterAttempt
  const head = `<div class="chapterShell">
  <div class="chapterNav"><a class="link" href="#day-${end}">Về ngày ${end}</a><a class="link" href="#map">Lộ trình</a></div>
  <div class="chapterHead"><p class="label">CHỦ ĐỀ ${pad(chapterNumber)} · NGÀY ${end - 5}–${end}</p>
    <h1>Thi cuối chủ đề</h1><p class="chapterTitle">${title}</p></div>`
  if (!attempt) return head + `<section class="card chapterCard">
    <h2>Nghe hiểu và chọn câu đáp</h2>
    <p>8 câu: 4 câu nghe hiểu, 4 câu chọn lời đáp trong hội thoại đã học. Không giới hạn thời gian, không cần đọc hay viết chữ Hán.</p>
    <p class="small sub">Bài thi không chấm phần nói và không khóa bài tiếp theo.${best === undefined ? '' : ` Điểm tốt nhất: ${best}/8.`}</p>
    <button class="primary" data-btn="chapterStart">${icon('play')}Bắt đầu thi</button></section></div>`
  if (attempt.done) {
    const missed = attempt.questions.filter((q) => q.choice !== q.answer)
    const score = attempt.questions.length - missed.length
    return head + `<section class="card chapterCard chapterResult">
      <p class="label">KẾT QUẢ</p><h2 tabindex="-1" id="chapterResult">Đúng ${score}/8 câu</h2>
      <p class="small">Điểm tốt nhất: ${Math.max(best ?? 0, score)}/8.</p>
      ${missed.length ? `<h3>Nghe lại câu cần ôn</h3>
      <ol class="chapterReview">${missed.map((q) => `<li><div>
        <p lang="zh-Latn">${cue(q.id)[1]}</p><p>${cue(q.id)[2]}</p>
        <p class="small"><b>Bạn đã chọn:</b> ${q.picks.find(([id]) => id === q.choice)?.[1] ?? 'chưa chọn'}</p>
        ${q.answer !== q.id ? `<p><b>Câu đáp:</b> <span lang="zh-Latn">${cue(q.answer)[1]}</span> · ${cue(q.answer)[2]}</p>` : ''}
        <div class="chapterNav"><button class="outline" data-btn="audio" data-i="${q.id}">${icon('sound')}Nghe câu</button>
        ${q.answer !== q.id ? `<button class="outline" data-btn="audio" data-i="${q.answer}">${icon('sound')}Nghe câu đáp</button>` : ''}</div>
        </div></li>`).join('')}</ol>` : '<p class="sub">Thử nói thành tiếng câu đáp mà không nhìn lời mẫu nhé.</p>'}
      <div class="chapterNav"><button class="primary" data-btn="chapterStart">${icon('replay')}Thi lại</button>
      <a class="outline" href="${end < 180 ? '#day-' + (end + 1) : '#map'}">${end < 180 ? 'Học ngày ' + (end + 1) : 'Về lộ trình'}</a></div>
      </section></div>`
  }
  const q = attempt.questions[attempt.index]
  return head + `<section class="card chapterCard">
    <div class="chapterCue"><p class="label">PHẦN ${attempt.index < 4 ? '1 · NGHE HIỂU' : '2 · CHỌN CÂU ĐÁP'}</p>
    <span class="small">Câu ${attempt.index + 1}/8</span></div>
    <h2 id="chapterPrompt" tabindex="-1">${q.prompt}</h2>
    <div class="chapterNav"><button class="primary" data-btn="chapterListen" aria-describedby="chapterPrompt chapterStatus">${icon('sound')}${q.played ? 'Nghe lại' : 'Nghe câu'}</button>${speedButton('outline')}</div>
    <p id="chapterStatus" class="small sub" role="status">${q.played ? 'Chọn một đáp án rồi tiếp tục.' : 'Nghe hết câu để mở lựa chọn.'}</p>
    <div id="chapterChoices" role="group" aria-label="Chọn đáp án" ${q.played ? '' : 'hidden'}>
      ${q.picks.map(([id, label]) => `<button class="option" aria-pressed="${q.choice === id}" data-btn="chapterChoose" data-i="${id}">${label}</button>`).join('')}
      <button class="primary chapterAdvance" ${q.choice === undefined ? 'disabled' : ''} data-btn="chapterAdvance">${attempt.index === 7 ? 'Nộp bài' : 'Câu tiếp theo'}</button>
    </div>
    <p class="small sub">Có thể nghe lại. Đáp án hiện sau khi nộp cả bài.</p>
  </section></div>`
}
let chapterModule, chapterStartVersion = 0, chapterRetries = 0
const chapterLoadError = 'Chưa tải được câu hỏi. Thử lại nhé.'
function loadChapterModule() {
  if (!chapterRetries) return import('./chapter-exam.js?v=__TING_RELEASE__')
  // Some engines cache a failed dynamic import for the lifetime of the document.
  const url = new URL('./chapter-exam.js?v=__TING_RELEASE__', import.meta.url)
  url.searchParams.set('retry', chapterRetries)
  return import(url.href)
}
async function startChapterExam(button) {
  const run = ++chapterStartVersion
  button.disabled = true
  const loadingChapter = (chapterModule ??= loadChapterModule())
  try {
    const { chapterQuestions } = await loadingChapter
    if (run !== chapterStartVersion || view !== 'chapter') return
    const questions = chapterQuestions(chapterNumber - 1, lines, listeningQuestion, shuffle)
    if (!questions.length) throw Error('Incomplete chapter question set')
    chapterAttempt = { number: chapterNumber, questions, index: 0, done: false }
    if ($('#toast').textContent === chapterLoadError) {
      clearTimeout(toastTimer)
      $('#toast').textContent = ''
    }
    render({ focus: '#chapterPrompt' })
  } catch {
    if (chapterModule === loadingChapter) {
      chapterModule = null
      chapterRetries++
    }
    if (run === chapterStartVersion && view === 'chapter') {
      const retry = $('[data-btn="chapterStart"]')
      if (retry) retry.disabled = false
      toast(chapterLoadError)
    }
  }
}
function listenForChapter(button) {
  const attempt = chapterAttempt
  const q = attempt?.questions[attempt.index]
  if (!q || attempt.done) return
  const current = () => view === 'chapter' && attempt === chapterAttempt &&
    attempt.questions[attempt.index] === q && button.isConnected && !document.hidden
  playSequence([q.id], button, {
    finish() {
      if (!current()) return
      q.played = true
      button.innerHTML = icon('sound') + 'Nghe lại'
      $('#chapterChoices').hidden = false
      $('#chapterStatus').textContent = 'Chọn một đáp án rồi tiếp tục.'
    },
    fail() {
      if (current()) $('#chapterStatus').textContent = q.played
        ? 'Chưa phát lại được. Bạn vẫn có thể trả lời.'
        : 'Chưa nghe được câu này. Thử lại hoặc về bài học. Lượt chưa nộp không tính điểm.'
    },
  })
}
function mapView() {
  return `<h1 class="routeTitle">Lộ trình 180 ngày</h1><div class="tabs" role="group" aria-label="Tháng học">${stages.map((s, i) => `<button data-btn="month" data-i="${i}" aria-pressed="${month === i}" class="${month === i ? 'selected' : ''}">Tháng ${i + 1}</button>`).join('')}</div>
 <div class="spread sub"><h2>${stages[month]}</h2><b>${core.count(month * 30, 30)}/30</b></div>
 <div class="legend"><span>Bài tiếp theo</span><span>Đã hoàn thành</span></div>
 <div class="legend kinds"><span>${icon('sound')}Bài mới</span><span>${icon('chat')}Đóng vai</span><span>${icon('list')}Tự kiểm tra</span></div>
 <div class="lessonGrid">${course
   .slice(month * 5, month * 5 + 5)
   .map((t, i) => {
     const start = month * 30 + i * 6 + 1
     const chapter = core.topic(start) + 1
     const topicLabel = 'chapter-map-topic-' + chapter
     return `<div class="card"><small>Ngày ${start} – ${start + 5}</small><h3 id="${topicLabel}">${t.title}</h3><div class="picker">${Array.from(
       { length: 6 },
       (_, j) => {
         const n = start + j
         return `<a class="${state['d' + n] ? 'done' : core.next() === n ? 'active' : ''}" href="#day-${n}" ${core.next() === n ? 'aria-current="step"' : ''} aria-label="Ngày ${pad(n)}${state['d' + n] ? ', đã hoàn thành' : ''}">${pad(n)}${state['d' + n] ? icon('check') : icon(j === 4 ? 'chat' : j === 5 ? 'list' : 'sound')}</a>`
       },
     ).join('')}</div><div class="chapterMapLink">${chapterLink(chapter, topicLabel)}</div></div>`
   })
   .join('')}</div>`
}
let deck = [],
  flipped = false,
  heardCard = false,
  revealAfterClip = false,
  reviewed = 0,
  again = 0,
  deckSize = 0,
  studying = false,
  bookFilter = '',
  onlyDue = false
function dueIds() {
  return saved()
    .filter((i) => core.due(dayNum(), state['r' + i] || 0))
    .sort((a, b) => (state['r' + a] || 0) - (state['r' + b] || 0))
}
function dueBanner() {
  const n = dueIds().length
  return n
    ? `<div class="card recall"><h3>${n} câu đến lúc ôn</h3><p class="small sub">Nghe lại các câu đã lưu trong sổ tay.</p><button class="outline" data-btn="due">Ôn ngay</button></div>`
    : ''
}
function adjacentBookmark(row) {
  const neighbor = row.nextElementSibling || row.previousElementSibling
  const id = neighbor?.querySelector('[data-btn="save"]')?.dataset.i
  return $(`#savedList [data-btn="save"][data-i="${id}"]`) || $('[data-btn="filter"]') || $('.empty a')
}
function toggleBookmark(id, kept) {
  if (kept !== !!state['s' + id]) save({ ['s' + id]: Number(kept), ['r' + id]: 0 })
  main.querySelectorAll(`[data-btn="save"][data-i="${id}"]`).forEach((button) => paintBookmark(button, kept))
  if (view === 'book') {
    const playing = $('#savedList .listen.playing')
    if (playing) {
      // Leave the audio button and focused search mounted, even if the clip is still loading.
      const total = saved().length, due = dueIds().length
      $('#bookReview').innerHTML = total ? bookReviewHead(due) : ''
      $('[data-btn="filter"]').textContent = bookFilterLabel(total, due)
      if (!kept && Number(playing.dataset.i) !== id) {
        const row = $(`#savedList [data-sound="${id}"]`)?.closest('.savedRow')
        const next = row?.contains(document.activeElement) && adjacentBookmark(row)
        row?.remove()
        if (next) moveFocus(next)
      }
    }
    // Only the playing row itself needs to wait until the clip finishes.
    if (!playing || Number(playing.dataset.i) === id) {
      syncViewPending = true
      refreshAfterSync()
    }
  } else {
    const sidebar = view === 'home' && !practice ? $('.grid > aside') : null
    if (sidebar) {
      const banner = sidebar.querySelector('.recall')
      if (banner) banner.outerHTML = dueBanner()
      else sidebar.querySelector('.timeline')?.insertAdjacentHTML('beforebegin', dueBanner())
    }
  }
  progressToast(kept ? 'Đã lưu vào sổ tay' : 'Đã bỏ lưu')
}
function startDeck(only) {
  missedDeck = only === 'wrong'
  deck = (missedDeck ? mistakeIds() : only ? dueIds() : shuffle(saved())).slice(0, 10)
  if (!deck.length) {
    studying = false
    return
  }
  flipped = heardCard = revealAfterClip = false
  again = 0
  reviewed = 0
  deckSize = deck.length
  studying = true
  window.scrollTo(0, 0)
}
function grade(ok) {
  if (!deck.length || !flipped) return
  const item = deck.shift()
  if (missedDeck) save({ ['m' + item]: ok ? 0 : dayNum() })
  else save({ ['r' + item]: core.review(dayNum(), state['r' + item] || 0, ok) })
  if (ok) reviewed++
  else again++
  flipped = heardCard = revealAfterClip = false
  render({ focus: '.flash .listen, .result h2' })
}
// The answer opens once the clip has been heard; a clip that cannot play must not block the card.
function hearCard(reveal) {
  const card = deck[0],
    listen = $('.flash [data-btn="audio"]')
  revealAfterClip = reveal
  // Asking for the answer while the clip is playing waits for it instead of restarting or stopping it.
  if (reveal && listen.classList.contains('playing')) return
  const heard = () => {
    if (!studying || flipped || deck[0] !== card) return
    heardCard = true
    if (revealAfterClip) {
      flipped = true
      render({ focus: '.flash h2' })
    } else if ($('.flash [data-btn="flip"]')) $('.flash [data-btn="flip"]').textContent = 'Xem đáp án'
  }
  playSequence([card], listen, { finish: heard, fail: (id) => (revealAfterClip ? heard() : unavailableAudio(id)) })
}
function flashView() {
  const item = deck[0]
  if (!deck.length && missedDeck)
    return `<section class="card result"><h2>Nhớ lại ${reviewed}/${deckSize} câu</h2><p class="sub">${mistakeIds().length ? 'Bạn còn ' + mistakeIds().length + ' câu cần luyện.' : 'Bạn đã ôn hết các câu từng nghe sai.'}</p><div class="actions">${mistakeIds().length ? '<button class="primary" data-btn="mistakes">Ôn tiếp</button>' : ''}<a class="outline" href="#home">Về bài học</a></div></section>`
  if (!deck.length)
    return `<section class="card result"><h2>Đã ôn ${deckSize} câu</h2><p class="sub">Bạn nhớ ${reviewed} câu. ${again ? 'Còn ' + again + ' câu cần nghe lại.' : 'Các câu đã nhớ sẽ được hẹn ôn lại.'}</p><div class="actions">${dueIds().length ? '<button class="primary" data-btn="due">Ôn tiếp</button>' : ''}<button class="outline" data-btn="enddeck">Về sổ tay</button></div></section>`
  const [, py, vi] = lines[item]
  const gap = Math.floor(core.review(dayNum(), state['r' + item] || 0, 1) / 10) - dayNum()
  return `<section class="card flash"><div class="spread"><b id="flashPosition">Câu ${deckSize - deck.length + 1}/${deckSize}</b><button class="link" data-btn="enddeck">Kết thúc</button></div>
 <div class="progress"><div style="width:${((deckSize - deck.length) * 100) / deckSize}%"></div></div>
 <button class="listen" aria-label="Nghe câu đã lưu" aria-describedby="flashPosition" data-btn="audio" data-i="${item}">${icon('sound')}</button>
 ${speedButton('small')}
 ${flipped ? `<h2 lang="zh-Latn">${py}</h2><p>${vi}</p><div class="actions"><button class="outline" data-btn="again">Chưa nhớ</button><button class="primary" data-btn="known">Đã nhớ</button></div><p class="small">${missedDeck ? 'Chọn “Đã nhớ” để bỏ câu này khỏi danh sách cần luyện.' : 'Chọn “Đã nhớ” để ôn lại sau ' + gap + ' ngày.'}</p>` : `<h2>Thử nói lại câu vừa nghe</h2><p>Bạn có hiểu câu này nghĩa là gì không?</p><button class="primary" data-btn="flip">${heardCard ? 'Xem đáp án' : 'Nghe rồi xem đáp án'}</button>`}</section>`
}
const fold = (str) =>
  str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/[^a-z0-9]/g, '')
// Common Traditional characters found on travel signs. The lesson text and
// pronunciation stay unchanged; these aliases are only for matching queries.
const signAliases = {
  臺: '台', 灣: '湾', 車: '车', 運: '运', 機: '机', 場: '场', 廁: '厕', 門: '门', 號: '号', 線: '线',
  請: '请', 問: '问', 樓: '楼', 轉: '转', 電: '电', 張: '张', 間: '间', 飛: '飞', 櫃: '柜', 買: '买',
  換: '换', 邊: '边', 進: '进', 衛: '卫', 檯: '台', 營: '营', 業: '业', 醫: '医', 藥: '药',
  錢: '钱', 飯: '饭', 館: '馆', 銀: '银', 鐵: '铁', 鐘: '钟', 傘: '伞', 嗎: '吗', 裡: '里', 裏: '里',
  遊: '游', 幾: '几', 點: '点', 開: '开', 紅: '红', 麼: '么', 時: '时', 結: '结', 帳: '账', 謝: '谢',
  內: '内', 帶: '带', 廣: '广', 無: '无', 廳: '厅', 這: '这', 還: '还',
}
const regionalTerms = {
  捷运: ['jiéyùn', 'dìtiě'], 捷运站: ['jiéyùnzhàn', 'dìtiězhàn'], 月台: ['yuètái', 'zhàntái'],
  内用: ['nèiyòng', 'zài zhèlǐ chī'], 外带: ['wàidài', 'dǎbāo'],
}
// Both tone placements are in use (hoả / hỏa, thuỷ / thủy), so compare them as one spelling.
const exact = (str) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/o([\u0300\u0301\u0303\u0309\u0323])([ae])/g, 'o$2$1')
    .replace(/u([\u0300\u0301\u0303\u0309\u0323])y/g, 'uy$1')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]/gu, '')
const foldHanzi = (text) => (text.match(/\p{Script=Han}/gu) || []).map((ch) => signAliases[ch] || ch).join('')
let phraseIndex, topicIndex
function matchesTopic(topic, query) {
  topicIndex ??= course.map(({ title }) => ({ plain: fold(title), strict: exact(title) }))
  const { plain, strict } = topicIndex[topic]
  return query.strict ? marksIn(query.strict, query.roman, strict, plain) : plain.includes(query.roman)
}
const signDigits = '零一二三四五六七八九'
const markSignNumbers = (hanzi) => hanzi.replace(/[零〇一二两三四五六七八九十百千]+/g,
  (word) => '|' + word.replaceAll('两', '二').replaceAll('〇', '零') + '|')
function signNumber(digits) {
  let word = '', zero = false
  for (let i = 0; i < digits.length; i++) {
    const unit = ['', '十', '百', '千'][digits.length - 1 - i]
    const digit = digits[i]
    if (digit === '0') {
      zero = !!word
      continue
    }
    if (zero) word += '零'
    if (digit !== '1' || unit !== '十' || word) word += signDigits[digit]
    word += unit
    zero = false
  }
  return word || '零'
}
function phraseQuery(text) {
  let numberedSign = false
  text = text.replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - '０'.charCodeAt(0)))
  if (/\p{Script=Han}/u.test(text)) {
    // Only reinterpret standalone digits in a Hanzi query, not Pinyin tone marks.
    text = text.replace(/(^|[^\p{Script=Latin}\d])(\d{1,4})(?![\p{Script=Latin}\d])/gu, (match, prefix, digits) => {
      if (digits.length > 1 && digits[0] === '0') return match
      numberedSign = true
      return prefix + signNumber(digits)
    })
  }
  const roman = fold(text)
  const strict = exact(text.replace(/\p{Script=Han}/gu, ''))
  // Letters and marks that only Vietnamese uses mean the query is not Pinyin (rẻ must not match rén).
  const vietnamese = /[đ\u0302\u0303\u0306\u0309\u031b\u0323]/.test(text.toLowerCase().normalize('NFD'))
  const pinyin = vietnamese ? '' : roman.replace(/([a-z])[1-5](?=[a-z]|$)/g, '$1').replace(/([ln])v/g, '$1u')
  const hanzi = foldHanzi(text)
  // A query typed with Vietnamese tone marks must not match a different word
  // that only shares its unaccented letters (đắt quá / đặt qua).
  return { empty: !text.trim(), roman, pinyin, hanzi: numberedSign ? markSignNumbers(hanzi) : hanzi, numberedSign,
    strict: strict !== roman ? strict : '', words: text.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(exact) }
}
function matchesPhrase(id, query) {
  if (query.empty) return true
  if (!query.hanzi && !query.roman) return false
  phraseIndex ??= lines.map(([zh, py, vi]) => ({ hanzi: foldHanzi(zh), pinyin: fold(py), vietnamese: fold(vi), strict: exact(vi) }))
  const row = phraseIndex[id]
  // Compare whole numeric tokens so 2号 does not match 十二号.
  const hanzi = query.numberedSign ? (row.numberedHanzi ??= markSignNumbers(row.hanzi)) : row.hanzi
  return (!query.hanzi || hanzi.includes(query.hanzi)) &&
    (!query.roman || (query.pinyin && row.pinyin.includes(query.pinyin)) ||
      (query.strict ? marksIn(query.strict, query.roman, row.strict, row.vietnamese) : row.vietnamese.includes(query.roman)))
}
// A letter typed with a Vietnamese mark must carry the same mark in the sentence;
// a letter typed without one matches any mark, so half-typed and unaccented words still work.
function marksIn(typed, plainTyped, text, plainText) {
  if (typed.length !== plainTyped.length || text.length !== plainText.length) return text.includes(typed)
  for (let at = plainText.indexOf(plainTyped); at >= 0; at = plainText.indexOf(plainTyped, at + 1))
    if ([...typed].every((letter, i) => letter === plainTyped[i] || letter === text[at + i])) return true
  return false
}
// Fallback for a Vietnamese query whose words are all in the sentence but not side by side.
function matchesWords(id, query) {
  if (query.hanzi || query.words.length < 2 || !phraseIndex) return false
  const words = (phraseIndex[id].words ??= lines[id][2].split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(exact))
  const plain = (phraseIndex[id].plainWords ??= words.map(fold))
  return query.words.every((word) => words.some((text, i) => plain[i] === fold(word) && marksIn(word, fold(word), text, plain[i])))
}
function bookList() {
  const query = phraseQuery(bookFilter)
  const ids = (onlyDue ? dueIds() : saved()).filter((i) => matchesPhrase(i, query))
  return ids.length
    ? ids
        .map(
          (i) =>
            `<div class="savedRow">${sentence(i)}<div class="spread small">${phraseLink(i)}<span>${!state['r' + i] ? 'Ôn lần đầu' : core.due(dayNum(), state['r' + i]) ? 'Đến lúc ôn' : 'Ôn ngày ' + when(Math.floor(state['r' + i] / 10))}</span></div></div>`,
        )
        .join('')
    : '<p class="sub">Không có câu nào phù hợp.</p>'
}
function bookReviewHead(n) {
  return `<div class="reviewhead"><div><h2>${n ? 'Có ' + n + ' câu đến lúc ôn' : 'Đã ôn xong hôm nay'}</h2><p>Ôn tối đa 10 câu mỗi lượt.</p></div><button class="primary" data-btn="${n ? 'due' : 'allcards'}">${icon('play')}${n ? 'Ôn ngay' : 'Ôn tự do'}</button></div>`
}
function bookFilterLabel(total, n) {
  return `${onlyDue ? 'Đến lúc ôn (' + n + ')' : 'Tất cả (' + total + ')'} · Đổi bộ lọc`
}
function bookView() {
  const ids = saved(),
    n = dueIds().length
  if (studying)
    return `<section class="content"><h1 class="routeTitle">${missedDeck ? 'Ôn câu từng nghe sai' : 'Ôn bằng thẻ nghe'}</h1>${flashView()}</section>`
  return `<section class="content"><div class="spread"><h1 class="routeTitle">Sổ tay</h1>${ids.length ? toggle() : ''}</div>${mistakeBanner()}
 ${
   ids.length
     ? `<div id="bookReview">${bookReviewHead(n)}</div>
 <input class="search" type="search" aria-label="Tìm trong sổ tay" placeholder="Tiếng Việt, Pinyin hoặc chữ Hán">
 <div class="spread sub"><button class="small" data-btn="filter">${bookFilterLabel(ids.length, n)}</button>${speedButton('link')}</div><div class="card" id="savedList">${bookList()}</div>`
     : `<div class="card empty">${icon('book')}<h2>Lưu câu bạn muốn ôn</h2><p class="muted">Chạm biểu tượng đánh dấu bên cạnh một câu hội thoại để ôn bằng thẻ nghe.</p><a class="primary" href="#home">Mở bài học</a></div>`
 }</section>`
}
main.addEventListener('input', (e) => {
  if (e.target.matches('.search')) {
    if ($('#savedList .playing')) stop()
    bookFilter = e.target.value
    $('#savedList').innerHTML = bookList()
  }
})
// Native Tab scrolling can leave most of a month or search field clipped at larger text sizes.
main.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && market && !modal.open) {
    $('[data-btn="marketClose"]').click()
    return
  }
  if (event.key !== 'Tab') return
  requestAnimationFrame(() => {
    main.querySelector('.tabs button:focus, input[type="search"]:focus')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
})
// Keep keyboard users in the same task when a view replaces its controls.
function moveFocus(target) {
  if (!target.matches('button, a, input, select, [tabindex]')) target.tabIndex = -1
  target.focus({ preventScroll: true })
  if (target !== main) target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function restoreFocus(previous, scope, next) {
  if (!next && previous.isConnected) return
  const { btn, i } = previous.dataset
  if (!next && btn) {
    const id = i === undefined ? '' : `[data-i="${i}"]`
    next = scope.querySelector(`[data-btn="${btn}"]${id}:not(:disabled)`)
    if (!next && btn === 'calendar') next = scope.querySelector('[data-btn="date"][aria-pressed="true"]')
  } else if (!next && previous.matches('a[href^="#"]')) {
    next = scope.querySelector(`a[href="${previous.getAttribute('href')}"]`)
  }
  const row = previous.closest('#savedList .savedRow')
  if (!next && row) next = adjacentBookmark(row)
  moveFocus(next || (scope === modal ? modal.querySelector('[data-btn="close"]') : main))
}
$('.skipLink').addEventListener('click', (event) => {
  // A normal fragment jump would replace the route, e.g. #day-5.
  event.preventDefault()
  moveFocus(main)
  main.scrollIntoView({ block: 'start' })
})
// Keep the guide off the lesson's loading path and out of active practice.
function aboutLink() {
  return practice || market || studying || scene >= 0 || view === 'about' ? ''
    : '<a class="aboutLink" href="#about">Giới thiệu Tīng</a>'
}
let guide, guideImport, aboutLesson
function aboutOrigin(hash) {
  const lesson = /^#day-([1-9]\d{0,2})$/.exec(hash)
  return hash === '#home' || (lesson && Number(lesson[1]) <= 180) ? hash : null
}
function aboutView() {
  if (guide) return guide({ aboutLesson, icon, cue, steps, minutes })
  guideImport ??= import('./about.js?v=__TING_RELEASE__').then((module) => {
    guide = module.guide
    // Navigation, or an earlier import during sync, may have replaced the placeholder.
    if ($('#aboutLoading')) render()
  }, () => {
    guideImport = null
    const message = $('#aboutLoading')
    if (message) message.textContent = 'Chưa mở được trang giới thiệu. Hãy thử tải lại trang.'
  })
  return `<h1 class="routeTitle">Giới thiệu Tīng</h1><p id="aboutLoading" role="status">Đang mở trang giới thiệu…</p>
    <a class="primary sub" href="${aboutLesson}">Về bài học</a>`
}
function render({ keepMode = false, focus } = {}) {
  const previous = document.activeElement
  const scope = previous.closest('header') || main
  clearTimeout(syncRenderTimer)
  if (syncViewPending && !practice && !studying && !modal.open) {
    if (view === 'home') applySyncedLesson()
    syncViewPending = false
  }
  stop()
  const phase = practice ? core.phase(elapsed) : -1
  if (!keepMode && shownPhase !== -1 && phase !== shownPhase && drill !== 'test') {
    if (phase === 2) setMode(1)
    if (phase === 3) setMode(2)
  }
  shownPhase = phase
  if (market && (practice || day !== market.lesson)) market = null
  header()
  const pages = { home, map: mapView, talk: speakView, book: bookView, bar: historyView, about: aboutView, chapter: chapterView }
  main.innerHTML = pages[view]() +
    `<div class="status"><button data-sync data-btn="sync">${syncText()}</button>${aboutLink()}</div>`
  if (view === 'talk' && situations[scene]?.art === 'tea' && walk.length === situations[scene].turns.length)
    attachTeaPractice(situations[scene].turns)
  if (market?.answer) {
    if (previous.id === 'marketOutcome') focus ??= '#marketOutcome'
    queueMicrotask(marketPicture)
  }
  if ($('.search')) $('.search').value = bookFilter
  if ($('.lookupText')) {
    $('.lookupText').value = term
    updateLookup()
  }
  const title = view === 'home' ? `Ngày ${pad(day)} · ${practice && drill === 'test' ? 'Kiểm tra nghe' : course[core.topic(day)].title}`
    : location.hash === '#lookup' ? 'Tra câu' : main.querySelector('h1').textContent
  document.title = view === 'about' ? title : title + ' · Tīng'
  main.setAttribute('aria-label', title)
  if (!modal.open) restoreFocus(previous, scope, focus && $(focus))
}
// A study heartbeat normally samples every 300 ms. Allow scheduling jitter,
// but don't turn time spent suspended (or a system clock correction) into study.
const maxStudyGap = 5000
const maxClockSkew = 1000
function readStudyClock() {
  return { monotonic: performance.now(), wall: Date.now() }
}
function startStudyClock() {
  studyClock = readStudyClock()
  running = true
}
function sampleStudyClock() {
  const now = readStudyClock()
  const gap = now.monotonic - studyClock.monotonic
  const wallGap = now.wall - studyClock.wall
  if (!Number.isFinite(gap) || !Number.isFinite(wallGap) || gap < 0 ||
      gap > maxStudyGap || Math.abs(wallGap - gap) > maxClockSkew) return false
  studyClock = now
  const activeMs = studyRemainder + gap
  elapsed = Math.min(1800, elapsed + Math.floor(activeMs / 1000))
  studyRemainder = elapsed === 1800 ? 0 : activeMs % 1000
  return true
}
function checkpoint() {
  const key = 't' + dayNum(studyClock?.wall),
    inc = Math.max(0, elapsed - storedElapsed)
  const completedOn = state['d' + day] || 0
  const synced = state['e' + day] || 0
  if (completedOn === sessionCompletedOn && synced > elapsed) {
    // Adopt the later checkpoint without counting another device's seconds as local time.
    elapsed = synced
    studyRemainder = 0
  }
  storedElapsed = elapsed
  // An older timer should not reopen a first completion already observed from another tab.
  const delta = !sessionCompletedOn && completedOn && !synced ? {} : { ['e' + day]: elapsed, resume: day }
  if (inc) delta[key] = Math.min(86400, (state[key] || 0) + inc)
  if (Object.keys(delta).length) save(delta, sessionCompletedOn)
}
function pause(sample = true) {
  if (!practice || !running) return
  if (sample) sampleStudyClock()
  running = false
  checkpoint()
  studyClock = null
}
function paintStudyTimer() {
  const timer = $('#time')
  if (!timer) return
  timer.textContent = clock()
  $('.timerline div').style.width = elapsed / 18 + '%'
  const button = $('[data-btn="pause"]')
  if (!button) return
  if (elapsed === 1800) {
    // The study view may wait for current audio before it can render the next
    // stage. Don't leave a completed timer with an actionable pause button.
    if (document.activeElement === button) {
      timer.tabIndex = -1
      timer.focus({ preventScroll: true })
    }
    button.remove()
    return
  }
  const label = running ? 'Tạm dừng' : 'Tiếp tục'
  if (button.getAttribute('aria-label') !== label) {
    button.setAttribute('aria-label', label)
    button.innerHTML = icon(running ? 'pause' : 'play')
  }
}
function suspendStudyClock() {
  if (!running) return
  // Don't accrue an unobserved interval as the page is hidden or suspended.
  pause(false)
  paintStudyTimer()
}
function route({ initial = false, oldURL } = {}) {
  chapterStartVersion++
  market = null
  clearTimeout(toastTimer)
  $('#toast').textContent = ''
  if (practice) pause()
  if (modal.open) modal.close()
  stop()
  practice = false
  answers.clear()
  hidden = false
  const hash = location.hash.slice(1)
  const previousHash = oldURL ? new URL(oldURL).hash : ''
  // oldURL still identifies the originating chapter if Back beats its route render.
  const previousChapter = hash === 'map' && chapterRoute(previousHash.slice(1))
  const chapterMonth = previousChapter ? Math.floor((chapterEnd(previousChapter) - 1) / 30) : null
  if (hash === 'about') {
    // Keep each guide's own return link when browser history revisits that entry.
    const origin = aboutOrigin(history.state?.tingAboutLesson)
    aboutLesson = origin ?? aboutOrigin(previousHash) ?? '#home'
    if (!origin) history.replaceState({ ...history.state, tingAboutLesson: aboutLesson }, '')
  }
  chapterNumber = chapterRoute(hash)
  if (chapterNumber && chapterAttempt?.number !== chapterNumber) chapterAttempt = null
  view = chapterNumber ? 'chapter' : ['map', 'book', 'bar', 'about'].includes(hash) ? hash : 'home'
  studying = false
  bookFilter = ''
  onlyDue = false
  const path = /^talk-(\d{1,2})$/.exec(hash)
  scene = path && Number(path[1]) >= 1 && Number(path[1]) <= situations.length ? Number(path[1]) - 1 : -1
  if (hash === 'talk' || scene >= 0 || hash === 'lookup') {
    view = 'talk'
    walk = scene >= 0 ? restoreConversation(scene) : []
    chosen = null
    showQuestion = false
    term = ''
    topicFilter = ''
    lookupLimit = 12
  }
  if (hash === 'mistakes') {
    view = 'book'
    startDeck('wrong')
  }
  if (hash === 'review') {
    view = 'book'
    startDeck(true)
  }
  const requested = chapterNumber ? chapterEnd(chapterNumber) : hash.startsWith('day-') ? Number(hash.split('-')[1]) : 0
  day = Number.isInteger(requested) && requested >= 1 && requested <= 180 ? requested : resumeDay()
  month = chapterMonth ?? Math.floor((day - 1) / 30)
  elapsed = state['e' + day] || 0
  quiz = view === 'home' && core.mode(day) === 5
  render({ focus: initial ? null : 'main' })
  window.scrollTo(0, 0)
  $('.tabs .selected')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}
function openDialog(title, content) {
  const previous = document.activeElement
  modal.innerHTML = `<div class="dialogHead"><h2 id="dialogTitle">${title}</h2><button aria-label="Đóng" data-btn="close">${icon('close')}</button></div>${content}`
  if (!modal.open) modal.showModal()
  else restoreFocus(previous, modal)
}
function finish() {
  pause()
  const review = !!state['d' + day]
  save({ ['d' + day]: state['d' + day] || dayNum(), ['e' + day]: 0, resume: 0 })
  sessionDay = 0
  write('ting.session', 0)
  practice = false
  quiz = false
  hidden = false
  elapsed = 0
  storedElapsed = 0
  render()
  window.scrollTo(0, 0)
  openDialog(
    review ? 'Đã ôn lại ngày ' + day : 'Hoàn thành ngày ' + day + '!',
    `<p>Bạn đã hoàn thành <b>${core.count(0, 180)}/180 ngày</b>. ${core.next() ? 'Bạn có thể nghỉ tại đây hoặc học tiếp.' : 'Bạn đã đi hết lộ trình. Hãy ôn lại những câu đã lưu.'}</p>${core.mode(day) === 5 ? `<div class="chapterCallout"><p>Ôn lại chủ đề với 8 câu nghe. Bài thi không bắt buộc.</p><div>${chapterLink(core.topic(day) + 1)}</div></div>` : ''}<div class="spread"><button class="outline" data-btn="close">Đóng</button><button data-btn="next" class="primary">${core.next() ? 'Học ngày ' + core.next() : 'Mở sổ tay'}</button></div>`,
  )
}
let recorder = null,
  mine = null,
  sample = 0,
  timeoutMic = null,
  micVersion = 0
function openRecorder() {
  recordOnly = false
  sample = core.pair(day, 0) * 2 + 1
  if (practice && drill === 'role') sample = core.pair(day, 0) * 2 + role
  recordDialog()
}
function recordDialog() {
  const [zh, py, vi] = lines[sample],
    base = core.topic(day) * 8
  const ids = recordOnly
    ? []
    : core.mode(day) >= 4
      ? Array.from({ length: 8 }, (_, i) => base + i)
      : [core.pair(day, 0) * 2, core.pair(day, 0) * 2 + 1]
  openDialog(
    'Luyện nói',
    `<div id="recordArea"><div class="switch" role="group" aria-label="Chọn câu luyện nói" ${recordOnly ? 'style="display:none"' : ''}>${ids.map((id, k) => `<button data-btn="line" data-i="${id}" aria-pressed="${id === sample}">${k % 2 ? 'B' : 'A'}${ids.length > 2 ? Math.floor(k / 2) + 1 : ''}</button>`).join('')}</div>
 <div class="py" id="recordLine" lang="zh-Latn">${py}</div><div class="meaning">${vi}</div>
 <div class="spread sub sampleControls"><button data-btn="audio" data-i="${sample}" class="outline" id="sample" aria-describedby="recordLine">${icon('sound')}Nghe mẫu</button>${speedButton('link')}</div>
 <div hidden id="external"><a href="https://translate.google.com/?sl=zh-CN&tl=vi&text=${encodeURIComponent(zh)}&op=translate" class="link" target="_blank" rel="noopener">Nghe qua Google Dịch</a></div>
 <div id="micControls"><button class="primary full" data-btn="mic">${icon('mic')}Bắt đầu ghi âm</button></div>
 <div id="micNote" role="status" class="muted sub">Ghi tối đa 15 giây. Nghe lại và so với mẫu. Âm thanh chỉ nằm trên thiết bị và sẽ bị xóa khi đổi câu hoặc đóng cửa sổ.</div></div>`,
  )
}
function endRecording(discard = false) {
  clearTimeout(timeoutMic)
  if (discard) micVersion++
  if (recorder?.state === 'recording') recorder.stop()
  recorder?.stream.getTracks().forEach((t) => t.stop())
  if (discard) {
    recorder = null
    mine?.pause()
    if (mine) URL.revokeObjectURL(mine.src)
    mine = null
  }
}
function playMine() {
  stop()
  if (mine) {
    mine.currentTime = 0
    mine.play().catch(() => {
      if ($('#micNote')) $('#micNote').textContent = 'Không phát được bản ghi trên trình duyệt này.'
    })
  }
}
modal.addEventListener('close', () => {
  endRecording(true)
  if (modal.querySelector('#recordArea')) stop()
  refreshAfterSync()
})
async function recordNow() {
  endRecording(true)
  const version = micVersion
  const note = $('#micNote'),
    bar = $('#micControls'),
    sampleButton = $('#sample')
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    note.textContent = 'Trình duyệt này chưa hỗ trợ ghi âm. Hãy thử mở trang trong Safari hoặc Chrome.'
    return
  }
  stop()
  // Do not let sample playback overlap the microphone permission request.
  sampleButton.disabled = true
  function controls(html) {
    const focused = bar.contains(document.activeElement)
    bar.innerHTML = html
    if (focused) moveFocus(bar.querySelector('button') || bar)
  }
  controls('<b>Đang mở micro…</b>')
  function fail(message) {
    if (micVersion !== version || !modal.open) return
    endRecording(true)
    sampleButton.disabled = false
    note.textContent = message
    controls('<button class="outline full" data-btn="mic">Thử lại</button>')
  }
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (micVersion !== version || !modal.open) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    const rec = (recorder = new MediaRecorder(stream)),
      parts = []
    rec.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data)
    }
    rec.onerror = () => fail('Bản ghi bị gián đoạn. Thử ghi lại nhé.')
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      if (micVersion !== version || !modal.open) return
      clearTimeout(timeoutMic)
      sampleButton.disabled = false
      if (parts.length)
        mine = new Audio(URL.createObjectURL(new Blob(parts, { type: rec.mimeType || parts[0].type })))
      controls(`${mine ? `<button class="primary full" data-btn="playmine">${icon('play')}Nghe giọng mình</button>` : ''}<button class="outline full sub" data-btn="mic">Ghi lại</button>`)
      note.textContent = mine
        ? 'So sánh nhịp và thanh điệu với mẫu. Đóng cửa sổ sẽ xóa bản ghi.'
        : 'Không có âm thanh. Thử ghi lại nhé.'
    }
    rec.start()
    controls(`<button class="primary full" data-btn="micstop">${icon('pause')}Dừng ghi âm</button>`)
    note.textContent = 'Đang ghi âm… Tự dừng sau 15 giây.'
    timeoutMic = setTimeout(() => endRecording(), 15000)
  } catch {
    if (!recorder) stream?.getTracks().forEach((t) => t.stop())
    fail('Chưa mở được micro. Bạn có thể cho phép dùng micro trong trình duyệt hoặc chỉ luyện theo mẫu.')
  }
}
function profile() {
  openDialog(
    cloudflare ? 'Hồ sơ học tập' : 'Hồ sơ của Long',
    `<p>Bạn đã hoàn thành ${core.count(0, 180)} bài và lưu ${saved().length} câu. Chuỗi học hiện tại là ${core.streak(dayNum())} ngày.</p><p class="small">Chuỗi ngày được tính theo ngày hoàn thành bài ở múi giờ Việt Nam.</p><div class="spread"><b>Giọng đọc</b>${speedButton('outline')}</div><p class="small"><button class="link" data-btn="voiceMode">${useDevice ? 'Giọng thiết bị' : 'Giọng có sẵn trong bài'} · Đổi giọng</button><br><button class="link" data-btn="audio" data-i="0">${icon('sound')}Nghe thử</button><br>Bài học dùng tiếng Phổ thông ở Trung Quốc đại lục và chữ giản thể. Nếu máy có giọng tương ứng, bạn có thể dùng giọng đó cho từng câu. Khi nghe cả đoạn hoặc chọn “Nghe chủ quán”, bạn sẽ nghe giọng tổng hợp có sẵn.</p><button class="link" data-sync data-btn="sync">${syncText()}</button>`,
  )
  modal.insertAdjacentHTML('beforeend', aboutLink())
}
function start() {
  if (!practice) {
    // The latest time can already be synced while a playing clip defers the redraw.
    elapsed = state['e' + day] || 0
    studyRemainder = 0
    sessionCompletedOn = state['d' + day] || 0
    setMode(
      core.phase(elapsed) === 3 || core.mode(day) === 5
        ? 2
        : core.phase(elapsed) === 2 || core.mode(day) === 4
          ? 1
          : 0,
    )
  }
  storedElapsed = elapsed
  if (elapsed >= 1800) {
    practice = true
    running = false
    render({ focus: 'main' })
    window.scrollTo(0, 0)
    return
  }
  practice = true
  startStudyClock()
  sessionDay = day
  write('ting.session', day)
  render({ focus: 'main' })
  window.scrollTo(0, 0)
}
const progressActions = new Set(['start', 'save', 'finish', 'remove', 'confirm', 'nextTurn', 'choose', 'again', 'known'])
document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-btn]')
  if (!btn) return
  if (!progressReady && !hydrated && progressActions.has(btn.dataset.btn)) {
    toast('Đang tải tiến độ. Bạn vẫn có thể nghe câu mẫu.')
    return
  }
  const i = Number(btn.dataset.i)
  switch (btn.dataset.btn) {
    case 'marketOpen':
      marketStart(day)
      break
    case 'marketPlay':
    case 'marketSlow':
      marketPlay(btn, btn.dataset.btn === 'marketSlow' ? true : undefined)
      break
    case 'marketHint':
      market.hint = !market.hint
      $('#marketHint').hidden = !market.hint
      btn.setAttribute('aria-expanded', String(market.hint))
      btn.textContent = market.hint ? 'Ẩn lời' : 'Xem lời'
      break
    case 'marketChoices':
      market.choosing = true
      $('#marketStep').innerHTML = marketOptions(market.turn)
      moveFocus($('[data-btn="marketReply"]'))
      break
    case 'marketReply':
      marketStart(market.turn, marketTurns[market.turn].replies.find(([id]) => id === i))
      break
    case 'marketPicture':
      market.picture = btn.checked
      marketPicture()
      break
    case 'marketPreview':
      marketStart(10)
      break
    case 'marketRetry':
      marketStart(market.turn)
      break
    case 'marketClose':
      market = null
      render({ focus: '[data-btn="marketOpen"]' })
      break
    case 'sequence':
      playSequence(btn.dataset.list.split(',').map(Number), btn)
      break
    case 'voiceMode':
      useDevice = !useDevice
      write('ting.deviceVoice', useDevice)
      profile()
      break
    case 'moreLines': {
      const ids = lookupMatches(), start = lookupLimit
      const next = ids.slice(start, start + 24)
      const rows = $('#lookupRows')
      rows.insertAdjacentHTML('beforeend', lookupRows(next))
      lookupLimit += next.length
      $('#lookupCount').textContent = lookupCount(ids.length)
      if (next.length) moveFocus(rows.children[start].querySelector('.listen'))
      if (lookupLimit >= ids.length) btn.remove()
      break
    }
    case 'prompt':
      showQuestion = true
      render({ focus: '.questionBubble h2' })
      break
    case 'say':
      chosen = i
      render({ focus: '.reply .listen' })
      playSequence([i], document.querySelector('.reply .listen'))
      break
    case 'retrySpeak':
      chosen = null
      render({ focus: '.answerIdea' })
      break
    case 'prevTurn':
      if (walk.length) walk.pop()
      saveConversation()
      showQuestion = false
      chosen = null
      render({ focus: '.questionBubble .listen' })
      break
    case 'nextTurn':
      if (scene < 0 || chosen === null) break
      walk.push([situations[scene].turns[walk.length][0], chosen])
      chosen = null
      showQuestion = false
      saveConversation()
      if (walk.length === situations[scene].turns.length)
        save({ ['c' + scene]: dayNum(), ['h' + dayNum()]: (state['h' + dayNum()] || 0) | (1 << scene) })
      window.scrollTo(0, 0)
      render({ focus: '.questionBubble .listen, .sceneResult h2' })
      if (walk.length < situations[scene].turns.length)
        playSequence([situations[scene].turns[walk.length][0]], $('.questionBubble .listen'))
      break
    case 'repeatScene':
      walk = []
      saveConversation()
      chosen = null
      showQuestion = false
      window.scrollTo(0, 0)
      render({ focus: '.questionBubble .listen' })
      break
    case 'sample':
      stop()
      sample = i
      recordOnly = true
      recordDialog()
      break
    case 'mistakes':
      if (location.hash !== '#mistakes') location.hash = 'mistakes'
      else {
        startDeck('wrong')
        render()
      }
      break
    case 'start':
      start()
      break
    case 'due':
      if (view !== 'book' || location.hash === '#mistakes') location.hash = 'review'
      else {
        startDeck(true)
        render()
      }
      break
    case 'filter':
      onlyDue = !onlyDue
      render()
      break
    case 'allcards':
      startDeck(false)
      render()
      break
    case 'flip':
      if (heardCard) {
        flipped = true
        render({ focus: '.flash h2' })
      } else hearCard(true)
      break
    case 'again':
      grade(false)
      break
    case 'known':
      grade(true)
      break
    case 'enddeck':
      studying = false
      if (location.hash === '#review' || location.hash === '#mistakes') location.hash = 'book'
      else render()
      break
    case 'chapterStart':
      if (view === 'chapter') startChapterExam(btn)
      break
    case 'chapterListen':
      if (view === 'chapter') listenForChapter(btn)
      break
    case 'chapterChoose': {
      if (view !== 'chapter' || !chapterAttempt || chapterAttempt.done) break
      const q = chapterAttempt.questions[chapterAttempt.index]
      if (!q.played || !q.picks.some(([id]) => id === i)) break
      q.choice = i
      main.querySelectorAll('[data-btn="chapterChoose"]').forEach((b) => b.setAttribute('aria-pressed', b === btn))
      $('[data-btn="chapterAdvance"]').disabled = false
      break
    }
    case 'chapterAdvance': {
      if (view !== 'chapter' || !chapterAttempt || chapterAttempt.done) break
      const q = chapterAttempt.questions[chapterAttempt.index]
      if (!q.played || q.choice === undefined) break
      window.scrollTo(0, 0)
      if (chapterAttempt.index === chapterAttempt.questions.length - 1) {
        const score = chapterAttempt.questions.filter((item) => item.choice === item.answer).length
        chapterAttempt.done = true
        save({ [chapterKey(chapterNumber)]: score })
        render({ focus: '#chapterResult' })
      } else {
        chapterAttempt.index++
        render({ focus: '#chapterPrompt' })
      }
      break
    }
    case 'audio':
      if (btn.closest('.question')) listenForQuiz(btn)
      else if (btn.closest('.flash')) hearCard(false)
      else playSequence([i], btn)
      break
    case 'tone':
      playSequence([240 + i], btn)
      break
    case 'mode':
      setMode(i)
      render({ keepMode: true })
      break
    case 'swap':
      role = 1 - role
      answers.clear()
      render()
      break
    case 'skipQuiz':
      if (answer !== null || !questions[round]) break
      questions[round].skipped = true
      answer = -1
      render({ focus: '[data-btn="advance"]' })
      break
    case 'choose': {
      const q = questions[round]
      if (answer !== null || !q?.played || !q.picks.some(([id]) => id === i)) break
      answer = i
      const correct = q.id === i
      if (correct) score++
      const delta = { ['m' + q.id]: correct ? 0 : dayNum() }
      if (round === questions.length - 1 && !questions.some((item) => item.skipped)) delta['q' + day] = score
      save(delta)
      render({ focus: '[data-btn="advance"]' })
      break
    }
    case 'advance':
      answer = null
      round++
      render({ focus: '.question [data-btn="audio"], .result h2' })
      break
    case 'record':
      stop()
      openRecorder()
      break
    case 'mic':
      recordNow()
      break
    case 'micstop':
      endRecording()
      break
    case 'playmine':
      playMine()
      break
    case 'line':
      endRecording(true)
      stop()
      sample = i
      recordDialog()
      break
    case 'show':
      answers.add(i)
      render({ focus: `[data-sound="${i}"] .listen` })
      break
    case 'save':
      toggleBookmark(i, btn.getAttribute('aria-pressed') !== 'true')
      break
    case 'hide':
      hidden = !hidden
      main.querySelectorAll('.pair .meaning').forEach((meaning) => (meaning.hidden = hidden))
      btn.innerHTML = toggleLabel()
      break
    case 'slow':
      setSlow(!slow)
      write('ting.slow', slow)
      document.querySelectorAll('[data-btn="slow"] span').forEach((label) => (label.textContent = speedLabel()))
      break
    case 'month':
      month = i
      render()
      $('.tabs .selected').scrollIntoView({ inline: 'center', block: 'nearest' })
      break
    case 'history':
      location.hash = 'bar'
      break
    case 'calendar':
      calendarMonth = Math.max(-120, Math.min(0, calendarMonth + i))
      selectedDate = 0
      render()
      break
    case 'date':
      selectedDate = i
      render()
      break
    case 'today':
      calendarMonth = 0
      selectedDate = dayNum()
      render()
      break
    case 'profile':
      profile()
      break
    case 'pause':
      if (elapsed === 1800) break
      if (running) pause()
      else startStudyClock()
      // This control pauses the clock, not the listening exercise.
      paintStudyTimer()
      break
    case 'stop':
      pause()
      practice = false
      quiz = core.mode(day) === 5
      hidden = false
      window.scrollTo(0, 0)
      render({ focus: '[data-btn="start"]' })
      progressToast('Đã lưu thời gian học')
      break
    case 'finish':
      if (practice && elapsed < 1800) {
        if (running) pause()
        render()
        openDialog(
          'Kết thúc buổi học?',
          `<p>Bạn đã học ${duration(elapsed)} trong buổi này. Chọn hoàn thành nếu bạn đã tự nói được câu hôm nay.</p><div class="spread"><button class="outline" data-btn="more">Học tiếp</button><button class="primary" data-btn="confirm">Hoàn thành</button></div>`,
        )
      } else finish()
      break
    case 'more':
      modal.close()
      start()
      break
    case 'confirm':
      modal.close()
      finish()
      break
    case 'undo':
      openDialog(
        'Bỏ đánh dấu ngày ' + day + '?',
        `<p>Bài này sẽ trở về trạng thái chưa hoàn thành.</p><div class="spread"><button class="outline" data-btn="close">Hủy</button><button class="primary" data-btn="remove">Bỏ đánh dấu</button></div>`,
      )
      break
    case 'remove':
      modal.close()
      save({ ['d' + day]: 0 })
      render()
      break
    case 'next':
      modal.close()
      location.hash = core.next() ? 'day-' + core.next() : 'book'
      break
    case 'close':
      modal.close()
      break
    case 'sync':
      if (needsLogin) {
        if (running && !localOnly) {
          pause()
          render()
        }
        if (!savedOnDevice) {
          mergeGuestProgress()
          write('ting.state', state)
          writePending()
          sync()
          if (!savedOnDevice) {
            toast('Chưa lưu được tiến độ. Đừng đóng trang.')
            break
          }
        }
        if (localOnly) toast('Tiến độ được lưu trong trình duyệt trên thiết bị này.')
        else location.assign('/state?login')
      } else sync(true)
      break
  }
})
function tick() {
  if (!practice) return
  const before = elapsed
  if (running) {
    if (document.hidden) suspendStudyClock()
    else if (!sampleStudyClock()) {
      suspendStudyClock()
      toast('Đồng hồ đã tạm dừng do gián đoạn. Bấm Tiếp tục khi sẵn sàng.')
    } else {
      if (elapsed !== before && (elapsed - storedElapsed >= 15 || elapsed === 1800)) checkpoint()
      if (elapsed === 1800) {
        running = false
        studyClock = null
      }
    }
  }
  const phase = core.phase(elapsed)
  // The timer keeps going, but the next stage can wait until the clip or recording ends.
  if (phase !== shownPhase && !modal.open && !document.querySelector('.playing')) {
    render()
  } else if (before !== elapsed) {
    paintStudyTimer()
  }
}
// Keep the optional counter out of listening prompts and the normal lesson bundle.
function attachTeaPractice(turns) {
  const order = walk.map(([, reply], index) => reply === turns[index][2] ? 1 : 0)
  const panel = document.createElement('details')
  panel.id = 'teaPractice'
  panel.innerHTML = '<summary>Tập gọi trà bằng một câu</summary><div role="status">Đang mở quầy trà…</div>'
  $('.sceneResult').after(panel)
  panel.ontoggle = async () => {
    if (!panel.open) return
    try {
      const { mount } = await import('./tea-practice.js?v=__TING_RELEASE__')
      // The learner can close, repeat or leave while the module loads.
      if (!panel.isConnected || !panel.open || !panel.ontoggle) return
      mount(panel.lastElementChild, order)
      panel.ontoggle = null
    } catch {
      if (panel.isConnected && panel.open)
        panel.lastElementChild.textContent = 'Chưa mở được quầy trà. Bạn vẫn có thể nghe lại đoạn hội thoại.'
    }
  }
}
async function init() {
  const initialProgress = sync(true).finally(() => {
    progressReady = true
  })
  const progress = Promise.race([initialProgress, new Promise((resolve) => setTimeout(resolve, 2600))])
  const [data, wasm, scenarios] = await Promise.all([
    fetch('/course.json?v=__TING_RELEASE__').then((r) => r.json()),
    fetch('/course.wasm?v=__TING_RELEASE__')
      .then((r) => r.arrayBuffer())
      .then((b) => WebAssembly.instantiate(b)),
    fetch('/situations.json?v=__TING_RELEASE__').then((r) => r.json()),
  ])
  course = data
  core = wasm.instance.exports
  situations = scenarios.scenes
  lines = [
    ...data.flatMap((t) => t.pairs.flat()),
    ...['妈', '麻', '马', '骂'].map((c) => [c, '', '']),
    ...scenarios.extra,
  ]
  dates()
  // Direct links can render and play audio without waiting for account progress.
  // Writes wait for the first sync attempt; the progress-led views wait up to 2.6 s.
  const hash = location.hash.slice(1)
  const direct = /^(day|talk)-([1-9]\d{0,2})$/.exec(hash)
  const fixedRoute = chapterRoute(hash) || ['map', 'talk', 'lookup', 'about'].includes(hash) ||
    (direct && +direct[2] <= (direct[1] === 'day' ? 180 : situations.length))
  if (!fixedRoute) await progress
  loading = false
  route({ initial: true })
  window.addEventListener('hashchange', route)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href="#home"]')
    if (link && location.hash === '#home') {
      e.preventDefault()
      route()
    }
  })
  window.addEventListener('online', () => sync(true))
  main.addEventListener('focusout', (event) => {
    if (event.target.matches('input,select')) setTimeout(refreshAfterSync, 0)
  })
  setInterval(() => {
    if (!document.hidden && !busy && !connected &&
        (Object.keys(pending).length || notebookSnapshot().entries.length)) sync(true)
  }, 30000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const wasRunning = running
      suspendStudyClock()
      stop()
      endRecording(true)
      if ($('#recordArea')) modal.close()
      if (wasRunning) render()
    } else if (!practice) sync(true)
  })
  document.addEventListener('freeze', suspendStudyClock)
  document.addEventListener('resume', suspendStudyClock)
  addEventListener('pagehide', suspendStudyClock)
  addEventListener('pageshow', (event) => {
    if (event.persisted) suspendStudyClock()
  })
  window.speechSynthesis?.getVoices?.()
  setInterval(tick, 300)
}
init().catch((e) => {
  console.error(e)
  main.innerHTML = '<p>Chưa mở được bài học. Hãy kiểm tra kết nối và tải lại trang.</p><a href="/">Tải lại</a>'
})
