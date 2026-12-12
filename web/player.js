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
  narrate({ text, voice }, () => {
    stop()
    fallback()
  }, () => {
    stop()
    if (button.isConnected) completed?.()
  })
}
function utterance({ text, voice }) {
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang.replaceAll('_', '-') || 'zh-CN'
  if (voice) u.voice = voice
  u.rate = slow ? 0.64 : 0.91
  return u
}
function narrate(sample, fail, next) {
  const run = ++version
  let started = false
  function settle(callback) {
    if (run !== version) return
    if (!active?.isConnected || document.hidden) return stop()
    callback()
  }
  try {
    const u = utterance(sample)
    u.onstart = () => {
      if (run !== version) return
      started = true
      clearTimeout(speechTimer)
    }
    // A canceled or silent utterance must never advance a dialogue.
    u.onend = () => {
      settle(started ? next : fail)
    }
    u.onerror = (e) => settle(['interrupted', 'canceled'].includes(e.error) ? stop : fail)
    speechTimer = setTimeout(() => settle(fail), 4500)
    speechSynthesis.speak(u)
  } catch {
    settle(fail)
  }
}
export function play(ids, button, { speech, fail, finish, slowClip }) {
  if (!start(button)) return
  if (ids.length > 1) {
    button.dataset.original = button.innerHTML
    button.innerHTML = 'Dừng phát'
    button.setAttribute('aria-pressed', 'true')
  }
  let index = 0
  function segment(wait = false) {
    // Ignore late play() rejections and speech events, including within one dialogue.
    const run = ++version
    const id = ids[index]
    const row = document.querySelector('[data-sound="' + id + '"]')
    let started = false,
      loadFailed = false
    function next() {
      row?.classList.remove('playing')
      if (++index >= ids.length) {
        stop()
        finish?.()
        return
      }
      segment(true)
    }
    function unavailable() {
      stop()
      if (button.isConnected) fail?.(id)
    }
    function failure() {
      if (run !== version) return
      const sample = speech?.(id)
      if (!sample) return unavailable()
      // Keep the same row, Stop control and listening pause when a clip is missing.
      player.onerror = player.onended = null
      player.pause()
      narrate(sample, unavailable, next)
    }
    player.onerror = () => {
      if (run !== version || !player.error) return
      if (started) failure()
      else loadFailed = true
    }
    player.onended = () => {
      if (run === version && started && player.ended) next()
    }
    // Buffer on the same audio element during the listening pause, without a duplicate fetch.
    player.preload = wait ? 'auto' : 'none'
    const revision = clipVersions[id]
    player.src = revision ? `/voice/revised/${id}-${revision}.mp3` : `/voice/${id}.mp3`
    const begin = () => {
      if (run !== version) return
      delay = null
      row?.classList.add('playing')
      if (loadFailed) return failure()
      started = true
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
