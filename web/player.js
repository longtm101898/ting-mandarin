// One audio element keeps the user's playback permission throughout a dialogue.
const player = new Audio()
let version = 0,
  delay = null,
  active = null
export function stop() {
  version++
  clearTimeout(delay)
  player.onended = player.onerror = null
  player.pause()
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
  function segment() {
    if (run !== version) return
    const id = ids[index]
    const row = document.querySelector('[data-sound="' + id + '"]')
    row?.classList.add('playing')
    const failure = () => {
      if (run !== version) return
      stop()
      fail?.(id)
    }
    player.onerror = failure
    player.onended = () => {
      if (run !== version) return
      row?.classList.remove('playing')
      if (++index >= ids.length) {
        stop()
        finish?.()
        return
      }
      delay = setTimeout(segment, gap)
    }
    player.src = '/voice/' + id + '.mp3'
    player.defaultPlaybackRate = speed
    player.playbackRate = speed
    player.preservesPitch = true
    player.play().catch(failure)
  }
  segment()
}
