// Original inline artwork and scoped styles travel together in this optional module.
const illustration = `<svg aria-hidden="true" viewBox="0 0 400 370">
  <defs>
    <linearGradient id="teaWall" y1="1" y2=".05"><stop stop-color="#fff0cd"/><stop offset="1" stop-color="#f4c68e"/></linearGradient>
    <linearGradient id="teaMilk"><stop stop-color="#b55d25"/><stop offset=".12" stop-color="#d68741"/><stop offset=".31" stop-color="#ffca83"/><stop offset=".68" stop-color="#f8b469"/><stop offset=".9" stop-color="#ca7335"/><stop offset="1" stop-color="#a95123"/></linearGradient>
    <linearGradient id="teaAmber"><stop stop-color="#793516"/><stop offset=".14" stop-color="#9a4012"/><stop offset=".35" stop-color="#e8831a"/><stop offset=".70" stop-color="#ca570c"/><stop offset="1" stop-color="#6e250c"/></linearGradient>
    <linearGradient id="teaGlass"><stop stop-color="#ffe0aa"/><stop offset=".07" stop-color="#fff9e6" stop-opacity=".8"/><stop offset=".14" stop-color="#fbc894" stop-opacity=".2"/><stop offset=".50" stop-color="#fff9ec" stop-opacity=".3"/><stop offset=".92" stop-color="#a54817" stop-opacity=".18"/><stop offset="1" stop-color="#fff6da"/></linearGradient>
    <linearGradient id="teaLid"><stop stop-color="#b53222"/><stop offset=".24" stop-color="#ff7850"/><stop offset=".60" stop-color="#ef4e37"/><stop offset="1" stop-color="#a12d26"/></linearGradient>
    <linearGradient id="teaTable" x2="0" y2="1"><stop stop-color="#ffd1ac"/><stop offset="1" stop-color="#f59a75"/></linearGradient>
    <linearGradient id="teaStraw"><stop stop-color="#338881"/><stop offset=".3" stop-color="#80cdb6"/><stop offset="1" stop-color="#0a504f"/></linearGradient>
    <radialGradient id="teaShadow"><stop stop-color="#88321d" stop-opacity=".51"/><stop offset="1" stop-color="#772207" stop-opacity="0"/></radialGradient>
    <g id="teaCube" stroke="#fff" stroke-width="1.5" stroke-linejoin="round">
      <path d="M0 9 20 0 38 7 19 17Z" fill="#fffce9" fill-opacity=".84" />
      <path d="M0 9 19 17V37L0 27Z" fill="#e3f3ee" fill-opacity=".65" />
      <path d="M19 17 38 7 36 27 19 37Z" fill="#d2e9ec" fill-opacity=".48" />
    </g>
    <path id="teaBody" d="M115 109Q115 120 127 235L136 298Q139 315 200 316Q262 315 264 298L285 109Z"/>
    <path id="teaLiquid" d="M125 143Q197 123 275 143L260 295Q252 309 200 309T140 295Z"/>
  </defs>
  <path d="M-300 -200H700V370H-300Z" fill="url(#teaWall)"/>
  <circle cx="251" cy="169" r="127" fill="#fff2c2" opacity=".72"/>
  <path d="M-80 293V180h51v18h45v-36h48v27h13v-64h31v60h21v-6h29v68h29v-16h54v-20h20v-29h50v36h6v-63h22v-11h7v12h13v29h13v-52h39v91h53v-92h42v160Z" fill="#e8b484" opacity=".52"/>
  <path d="M72 291V162H65L58 139H65L58 116H65L58 93H67L63 74H76V58H82V30H86V58H92V74H105L101 93H110L103 116H110L103 139H110L103 162H96V291Z" fill="#aa9170" opacity=".59"/>
  <path d="M-85 270h51v-30h36v-21h16v-47h35v105h60v-66h25v43h129v25h36v-64h24v-34h53v65h39v-41h54v86H-85Z" fill="#d49d6d" opacity=".77"/>
  <path d="M-300 287H700V600H-300Z" fill="url(#teaTable)"/>
  <path d="M-300 289H700M-300 326H700M-300 382H700M-300 472H700M120 287 -70 480M180 287 155 480M232 287 348 480M285 287 545 480M60 287 -205 440" fill="none" stroke="#fff0d5" stroke-width="2" opacity=".50"/>
  <ellipse cx="222" cy="315" rx="131" ry="18" fill="url(#teaShadow)"/>
  <g id="teaCup">
    <use href="#teaBody" fill="#fff6de" stroke="#a65423" stroke-width="2"/>
    <use href="#teaLiquid" fill="url(#teaMilk)"/>
    <use id="teaBlack" href="#teaLiquid" fill="url(#teaAmber)"/>
    <ellipse cx="200" cy="144" rx="75" ry="12" fill="#fbd077" opacity=".51"/>
    <g id="teaIce">
      <use href="#teaCube" transform="translate(139 144) rotate(-12) scale(.95)"/>
      <use href="#teaCube" transform="translate(217 130) rotate(14) scale(.96)"/>
    </g>
    <use href="#teaBody" fill="url(#teaGlass)"/>
    <path d="M127 128 143 282" stroke="#fffaf4" stroke-width="5" opacity=".58"/>
    <path d="M270 136 255 291" stroke="#fff" stroke-width="2.5" opacity=".49"/>
    <g fill="#fff" opacity=".75">
      <circle cx="161" cy="201" r="2.4"/>
      <circle cx="169" cy="183" r="1.4"/>
      <circle cx="235" cy="193" r="2"/>
      <circle cx="248" cy="211" r="3"/>
      <circle cx="153" cy="254" r="2.7"/>
      <circle cx="163" cy="266" r="1.3"/>
      <circle cx="239" cy="260" r="2.3"/>
    </g>
    <ellipse cx="200" cy="230" rx="35" ry="40" fill="#fff6db" stroke="#fff" stroke-width="2"/>
    <text x="200" y="226" fill="#125c55" font-size="24" font-family="serif" font-weight="bold" text-anchor="middle" letter-spacing="-.9">Tīng</text>
    <path d="M180 232Q200 237 220 232" fill="none" stroke="#ed6340" stroke-width="3"/>
    <path d="M107 99H293V113A93 13 0 0 1 107 113Z" fill="url(#teaLid)"/>
    <ellipse cx="200" cy="99" rx="93" ry="14" fill="#fb7959" stroke="#bd3d25" stroke-width="1.5"/>
    <ellipse cx="200" cy="99" rx="78" ry="10" fill="#f86044" stroke="#ffb891" stroke-width="2"/>
    <g transform="rotate(17 215 97)">
      <rect x="207" y="12" width="17" height="88" rx="2.5" fill="url(#teaStraw)"/>
      <ellipse cx="215.5" cy="12" rx="8.5" ry="3" fill="#124b49" stroke="#a2e4cf" stroke-width="1.5"/>
    </g>
    <text id="teaSugar" x="200" y="255" text-anchor="middle" fill="#125c55" font-size="18" font-weight="700">50%</text>
  </g>
</svg>`

const styles = `
.teaOrder {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.teaPicture {
  display: grid;
  align-content: center;
  background: #f8e5c3;
  border-radius: 0 0 15px 15px;
  overflow: hidden;
}
.teaPicture svg {
  width: 100%;
  height: clamp(138px, 43vw, 220px);
  overflow: visible;
}
#teaCup, #teaIce, #teaBlack {
  transition: opacity .2s, transform .3s cubic-bezier(.2,.75,.33,1.2);
  transform-origin: 200px 309px;
}
#teaCup { transform: scale(.84) }
.largeTea #teaCup { transform: none }
#teaIce { transform-origin: 200px 175px }
.noIce #teaIce { opacity: 0; transform: translateY(15px) scale(.9) }
#teaBlack { opacity: 0 }
.blackTea #teaBlack { opacity: 1 }
.teaOrder form { container-type: inline-size }
.teaOrder form, #teaPhrase { display: grid; gap: 9px; min-width: 0 }
#teaPhrase {
  border-radius: 12px;
  background: #fff4e8;
  padding: 10px 12px;
  align-content: center;
  gap: 5px;
  font-size: .94rem;
  line-height: 1.45;
}
#teaPhrase b { min-height: 2.9em; font-size: 1rem; color: #8c311c }
#teaPhrase > span { min-height: 2.9em }
@container (max-width: 20rem) {
  #teaPhrase b { min-height: 4.35em }
}
#teaPhrase b span, #teaPhrase em { display: inline-block }
#teaPhrase em { font-style: normal; color: #075d50; text-decoration: underline; text-underline-offset: .2em }
.teaOrder [role=group], .teaButtons {
  display: grid;
  grid-template-columns: 3.5rem 1fr 1fr;
  align-items: center;
  gap: 6px;
  font-size: .86rem;
}
.teaOrder label { display: grid; position: relative; align-self: stretch }
.teaOrder input {
  position: absolute;
  inset: 0;
  margin: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
.teaOrder label span, .teaOrder button {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  border: 1px solid #788984;
  border-radius: 11px;
  font-size: .92rem;
  font-weight: 750;
  line-height: 1.35;
  padding: 5px 2px;
  text-align: center;
}
.teaOrder input:checked + span {
  background: var(--green);
  color: #0c6357;
  border: 2px solid var(--teal);
}
.teaOrder input:checked + span::before {
  content: '';
  width: .35em;
  height: .61em;
  transform: rotate(45deg);
  margin: -.18em .55em 0 0;
  border: solid;
  border-width: 0 2px 2px 0;
  flex: none;
}
.teaOrder input, .teaOrder button { scroll-margin-block: 10px 104px }
.teaOrder input:focus-visible + span, .teaOrder button:focus-visible {
  outline: 3px solid #94311e;
  outline-offset: 2px;
}
.teaButtons { grid-template-columns: 1fr 1fr; align-items: stretch }
.teaButtons button { color: var(--rust) }
.teaButtons button:first-child { background: var(--rust); color: white; border: 0 }
@container (max-width: 16rem) {
  .teaOrder [role=group] { grid-template-columns: 1fr 1fr }
  .teaOrder [role=group] > b { grid-column: 1 / -1 }
  .teaButtons { grid-template-columns: 1fr }
}
@container (min-width: 38rem) {
  .teaOrder { grid-template-columns: 41% minmax(0, 1fr) }
  .teaPicture svg { height: auto }
  .teaOrder form { padding-top: 12px }
}
@media (prefers-reduced-motion: reduce) {
  #teaCup, #teaIce, #teaBlack, .teaOrder button { transition: none }
  .teaOrder button:active { transform: none }
}
@media (forced-colors: active) {
  .teaOrder input:checked + span { outline: 2px solid Highlight; outline-offset: -4px }
}
`

// The two alternatives match the order of the four replies in the tea scenario.
const options = [
  ['Loại trà', 'Trà sữa', 'Trà đen', 'nǎichá', 'hóngchá'],
  ['Cỡ ly', 'Vừa', 'Lớn', 'zhōng bēi', 'dà bēi'],
  ['Đường', '50%', 'Không', 'bàn táng', 'wú táng'],
  ['Đá', 'Ít đá', 'Không đá', 'shǎo bīng', 'qù bīng'],
]

export function mount(slot, order) {
  const rows = options.map(([name, first, second], index) => {
    const choices = [first, second].map((label, value) =>
      `<label><input type="radio" name="tea${index}" value="${value}" ${order[index] === value ? 'checked' : ''}><span>${label}</span></label>`
    )
    return `<div role="group" aria-labelledby="teaLabel${index}"><b id="teaLabel${index}">${name}</b>${choices.join('')}</div>`
  })
  slot.removeAttribute('role')
  slot.className = 'teaOrder'
  slot.innerHTML = `<style>${styles}</style>
    <div class="teaPicture">${illustration}</div>
    <form>
      <div id="teaPhrase" role="status" aria-atomic="true"></div>
      ${rows.join('')}
      <div class="teaButtons">
        <button type="button" aria-controls="teaPhrase">Ẩn câu mẫu</button>
        <button type="button">Về món vừa gọi</button>
      </div>
    </form>`

  const form = slot.querySelector('form')
  const picture = slot.querySelector('.teaPicture')
  const phrase = slot.querySelector('#teaPhrase')
  const [reveal, reset] = form.querySelectorAll('button')
  let hidden = false
  function update(changed) {
    const values = options.map((_, index) => Number(form.elements['tea' + index].value))
    const [black, large, sugarFree, noIce] = values
    picture.classList.toggle('blackTea', !!black)
    picture.classList.toggle('largeTea', !!large)
    picture.classList.toggle('noIce', !!noIce)
    picture.querySelector('#teaSugar').textContent = sugarFree ? '0%' : '50%'
    const words = options.map((row, index) => {
      const word = row[3 + values[index]]
      return changed === 'tea' + index ? `<em>${word}</em>` : `<span>${word}</span>`
    })
    const vi = `Cho mình một ly ${black ? 'trà đen' : 'trà sữa'} cỡ ${large ? 'lớn' : 'vừa'}, ${sugarFree ? 'không đường' : '50% đường'}, ${noIce ? 'không' : 'ít'} đá. Cảm ơn!`
    const model = hidden ? '<b>Thử tự gọi món bằng tiếng Trung.</b>'
      : `<b lang="zh-Latn">Wǒ yào yì bēi ${words.join(', ')}, xièxie.</b>`
    phrase.innerHTML = model + `<span>${vi}</span>`
    reveal.textContent = hidden ? 'Xem lại câu mẫu' : 'Ẩn câu mẫu'
  }
  form.onchange = (event) => update(event.target.name)
  form.onsubmit = (event) => event.preventDefault()
  reveal.onclick = () => {
    hidden = !hidden
    update()
  }
  reset.onclick = () => {
    form.reset()
    hidden = false
    update()
  }
  update()
}
