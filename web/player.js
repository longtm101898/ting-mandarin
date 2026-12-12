// One audio element keeps the user's playback permission throughout a dialogue.
const player = new Audio()
const clipVersions = {/*__TING_AUDIO__*/}
let version = 0,
  delay = null,
  active = null,
  speechTimer
export let slow = false

function applyRate(slowClip = slow) {
  player.defaultPlaybackRate = slowClip ? 0.7 : 1
  player.playbackRate = player.defaultPlaybackRate
}
function scheduleNext() {
  const gap = slow ? 1800 : 950
  clearTimeout(delay.timer)
  delay.timer = setTimeout(delay.begin, Math.max(0, gap - (performance.now() - delay.since)))
}
export function setSlow(value) {
  slow = value
  // Keep the buffered clip and count time already spent in the pause.
  if (delay) scheduleNext()
  else if (active) applyRate()
}
export function stop() {
  version++
  clearTimeout(speechTimer)
  player.onended = player.onerror = null
  player.pause()
  if (delay) {
    clearTimeout(delay.timer)
    delay = null
    player.removeAttribute('src')
    player.load()
  }
  window.speechSynthesis?.cancel()
  document.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing'))
  if (active) {
    active.removeAttribute('aria-pressed')
    if (active.dataset.original) active.innerHTML = active.dataset.original
  }
  active = null
}
function start(button) {
  const repeat = active === button
  stop()
  if (repeat) return false
  active = button
  button.classList.add('playing')
  return true
}
export function speak(text, button, voice, fallback, completed) {
  if (!start(button)) return
  const run = version
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang.replaceAll('_', '-') || 'zh-CN'
  if (voice) u.voice = voice
  u.rate = slow ? 0.64 : 0.91
  // Some engines deliver callbacks after cancel(), or never start at all.
  let started = false
  function finish(callback) {
    if (run !== version) return
    stop()
    if (button.isConnected) callback?.()
  }
  u.onstart = () => {
    if (run !== version) return
    started = true
    clearTimeout(speechTimer)
  }
  u.onend = () => finish(completed && !started ? fallback : completed)
  u.onerror = (e) => finish(['interrupted', 'canceled'].includes(e.error) ? null : fallback)
  speechTimer = setTimeout(() => finish(fallback), 4500)
  try {
    speechSynthesis.speak(u)
  } catch {
    finish(fallback)
  }
}
export function play(ids, button, { fail, finish, slowClip }) {
  if (!start(button)) return
  const run = version
  if (ids.length > 1) {
    button.dataset.original = button.innerHTML
    button.innerHTML = 'Dừng phát'
    button.setAttribute('aria-pressed', 'true')
  }
  let index = 0
  function segment(wait = false) {
    if (run !== version) return
    const id = ids[index]
    const row = document.querySelector('[data-sound="' + id + '"]')
    let started = false,
      loadFailed = false
    const failure = () => {
      if (run !== version) return
      stop()
      fail?.(id)
    }
    player.onerror = () => {
      if (started) failure()
      else loadFailed = true
    }
    player.onended = () => {
      if (run !== version || !started || !player.ended) return
      row?.classList.remove('playing')
      if (++index >= ids.length) {
        stop()
        finish?.()
        return
      }
      segment(true)
    }
    // Buffer on the same audio element during the listening pause, without a duplicate fetch.
    player.preload = wait ? 'auto' : 'none'
    const revision = clipVersions[id]
    player.src = revision ? `/voice/revised/${id}-${revision}.mp3` : `/voice/${id}.mp3`
    const begin = () => {
      if (run !== version) return
      delay = null
      if (loadFailed) return failure()
      started = true
      row?.classList.add('playing')
      applyRate(slowClip)
      player.preservesPitch = true
      player.play().catch(failure)
    }
    if (wait) {
      delay = { begin, since: performance.now() }
      scheduleNext()
    } else begin()
  }
  segment()
}
