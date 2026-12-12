// One audio element keeps the user's playback permission throughout a dialogue.
const player = new Audio()
let version = 0,
  delay = null,
  active = null
export function stop() {
  version++
  const waiting = delay !== null
  clearTimeout(delay)
  delay = null
  player.onended = player.onerror = null
  player.pause()
  if (waiting) {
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
export function play(ids, button, { speed = 1, gap = 0, fail, finish }) {
  if (active === button) {
    stop()
    return
  }
  stop()
  const run = version
  active = button
  if (ids.length > 1) {
    button.dataset.original = button.innerHTML
    button.innerHTML = 'Dừng phát'
    button.setAttribute('aria-pressed', 'true')
  }
  button.classList.add('playing')
  let index = 0
  function segment(wait = 0) {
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
      if (run !== version) return
      row?.classList.remove('playing')
      if (++index >= ids.length) {
        stop()
        finish?.()
        return
      }
      segment(gap)
    }
    // Buffer on the same audio element during the listening pause, without a duplicate fetch.
    player.preload = wait ? 'auto' : 'none'
    player.src = '/voice/' + id + '.mp3'
    const begin = () => {
      if (run !== version) return
      delay = null
      if (loadFailed) return failure()
      started = true
      row?.classList.add('playing')
      player.defaultPlaybackRate = speed
      player.playbackRate = speed
      player.preservesPitch = true
      player.play().catch(failure)
    }
    if (wait) delay = setTimeout(begin, wait)
    else begin()
  }
  segment()
}
