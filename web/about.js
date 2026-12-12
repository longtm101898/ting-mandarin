// The illustration, copy and styles load together only on #about.
const postcard = `<svg class="aboutArt" aria-hidden="true" viewBox="0 0 500 238">
  <defs>
    <linearGradient id="abSky" x2="0" y2="1">
      <stop stop-color="#f59a73"/><stop offset=".7" stop-color="#ffdfa0"/><stop offset="1" stop-color="#ffe7ae"/>
    </linearGradient>
    <linearGradient id="abCab" x2=".2" y2="1">
      <stop stop-color="#fff"/><stop offset=".72" stop-color="#fffae6"/><stop offset="1" stop-color="#e1d5ac"/>
    </linearGradient>
    <linearGradient id="abMetal" x2="0" y2="1">
      <stop stop-color="#9cb0ad"/><stop offset=".16" stop-color="#ffefc6"/><stop offset="1" stop-color="#b9bba9"/>
    </linearGradient>
    <linearGradient id="abGlass" x2=".1" y2="1">
      <stop stop-color="#153847"/><stop offset="1" stop-color="#397075"/>
    </linearGradient>
    <g id="abLantern">
      <path d="M0 0v20m0 31v20" stroke="#873a29" stroke-width="2"/>
      <rect x="-7" y="16" width="14" height="39" rx="3" fill="#733730"/>
      <rect x="-16" y="19" width="32" height="32" rx="13" fill="#c73821"/>
      <ellipse cy="35" rx="11" ry="16" fill="#fb6340"/>
      <ellipse cy="35" rx="5" ry="15" fill="#ff9650"/>
      <path d="M-8 19H8m-16 32H8" stroke="#ffd477" stroke-width="3"/>
      <path d="M0 60v10" stroke="#d54224" stroke-width="5"/>
    </g>
    <g id="abCarriage">
      <path d="M0 0h148v116H0Z" fill="url(#abMetal)"/>
      <path d="M0 12h148v2H0Z" fill="#fff9d7"/>
      <path d="M0 21h148v65H0Z" fill="#22565b"/>
      <path d="M0 75h148v12H0Z" fill="#178576"/>
      <path d="M0 90h148v3H0Z" fill="#ed6341"/>
      <g fill="url(#abGlass)" stroke="#679494">
        <rect x="6" y="26" width="37" height="39" rx="5"/>
        <rect x="49" y="26" width="37" height="39" rx="5"/>
      </g>
      <path fill="#d6d6be" stroke="#6f8c86" d="M96 21h44v90H96z"/>
      <path d="M118 22v89" stroke="#779794" stroke-width="2"/>
      <g fill="#224c54">
        <rect x="100" y="29" width="14" height="40" rx="4"/>
        <rect x="122" y="29" width="14" height="40" rx="4"/>
      </g>
      <path d="M8 59l20-31h10L15 63h-7ZM58 63l24-35v17L70 63Z" fill="#fff" opacity=".16"/>
    </g>
  </defs>
  <path fill="url(#abSky)" d="M0 0h500v238H0z"/>
  <circle cx="337" cy="71" r="59" fill="#ffefab"/>
  <circle cx="337" cy="71" r="70" fill="none" stroke="#ffdda0" stroke-width="2"/>
  <g fill="#fff3c7" opacity=".86">
    <path d="M70 75q4-10 16-7 18-27 38 1 12-3 22 6ZM228 33q5-10 18-6 14-20 28 0 10-3 17 6ZM320 88q6-9 22-6 18-24 36 0 12-3 22 6Z"/>
    <path d="M164 57h62m29-17h53M3 85h90" stroke="#fff3c7" stroke-width="3" stroke-linecap="round"/>
  </g>
  <path d="M0 160V96h28V78h15v24h35V89h17v40h27v-24h16V78h28v19h22V71h25v27h24V49h17v41h17V72h20v50h15V99h24v37h22V98h17V65h28v28h13V55h18v55h30V89h53v70Z" fill="#dc8864"/>
  <path d="M0 193v-65h31V94h35v38h22v-13h33v35h246V83h18V63l19-29 19 29v20h5v20h13V58h35v61h24v74Z" fill="#b26756"/>
  <path d="M44 106h12m-12 12h12m-12 12h12m340-58h16m-16 10h16M447 72h20m-20 10h20m-20 10h20" stroke="#ffc680" stroke-width="5"/>
  <path d="M120 20q7 0 10 7 2-8 10-10m30 23q6-1 9 5 3-6 8-6" fill="none" stroke="#773d31" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M-6 21Q61 8 116-6m267 0Q436 22 506 18" stroke="#743c33" stroke-width="3" fill="none"/>
  <use href="#abLantern" transform="translate(26 15) scale(1.18)"/>
  <use href="#abLantern" transform="translate(75 5) scale(.78)"/>
  <use href="#abLantern" transform="translate(462 17) scale(.84)"/>
  <path d="M0 188 500 155v83H0Z" fill="#335d5a"/>
  <path d="M0 229 500 175v63H0Z" fill="#23434d"/>
  <path d="M0 236 500 180m-267 60 267-35" stroke="#e5b27e" stroke-width="5"/>
  <path d="M130 199 500 147v32l-330 43Z" fill="#152e40"/>
  <g transform="matrix(1 -.112 0 1 203 76)">
    <path d="M15 0v-9q0-4 6-4h78q6 0 6 4v9m70 0v-7h71v7" fill="#78888a"/>
    <use href="#abCarriage"/>
    <use href="#abCarriage" x="152"/>
  </g>
  <path d="M112 83q4-9 16-11l68-8q33-3 50 12l-35 28Z" fill="#ffe7c0"/>
  <rect x="89" y="77" width="147" height="141" rx="30" fill="#af9e85"/>
  <rect x="86" y="73" width="146" height="139" rx="30" fill="url(#abCab)"/>
  <rect x="93" y="80" width="131" height="82" rx="23" fill="#122f40"/>
  <rect x="101" y="106" width="116" height="47" rx="12" fill="url(#abGlass)"/>
  <path d="m107 151 31-45h17l-33 47h-15Zm58 2 31-47h9l-32 47Z" fill="#fff" opacity=".15"/>
  <path d="M129 97h17m27 0h17" stroke="#ffad51" stroke-width="3" stroke-linecap="round"/>
  <path d="M152 94v3m5-7v10m5-9v8m5-5v3" stroke="#fff6db" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M86 157q0 16 18 16h110q18 0 18-16v18q0 11-16 11H102q-16 0-16-11Z" fill="#0b8b7a"/>
  <path d="M87 183q3 8 18 8h108q16 0 18-8" stroke="#e55c39" stroke-width="4" fill="none"/>
  <g fill="#fff6ae" stroke="#c7af89" stroke-width="3">
    <rect x="102" y="165" width="22" height="11" rx="5"/><rect x="194" y="165" width="22" height="11" rx="5"/>
  </g>
  <rect x="129" y="199" width="60" height="18" rx="5" fill="#31515a"/>
  <path d="M143 209h32" stroke="#142f38" stroke-width="4" stroke-linecap="round"/>
  <path d="M0 149q32 6 47 29-5-28 26-34-2 25-13 38 11-12 26-10-3 27-27 37L0 224Z" fill="#167467"/>
  <path d="M0 176q23-2 41 17-1-23 8-33 16 18 4 48 14-26 37-16-15 9-13 28l-77 14Z" fill="#214d49"/>
  <path d="M0 218 500 163v8L0 226Z" fill="#f7ce92"/>
  <path d="M0 222 500 167v10L0 232Z" fill="#8a6351"/>
  <path d="M20 220v18m44-23v23m44-29v29m44-33v33m44-37v37m44-42v42m44-47v47m44-52v52m44-57v57m44-62v62m44-67v67" stroke="#8a6351" stroke-width="7"/>
</svg>`

const styles = `
#aboutGuide {
  overflow-wrap: anywhere;
  color: var(--ink);
}
.aboutHero {
  display: grid;
  grid-template-columns: 1.06fr 1fr;
  align-items: center;
  gap: clamp(24px, 4vw, 56px);
  background: #fff0dc;
  border-radius: 26px;
  padding: clamp(28px, 4vw, 48px);
}
.aboutHero h1 {
  color: var(--rust);
  font-size: .91rem;
  letter-spacing: .08em;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 8px;
}
.aboutHeadline {
  margin: 18px 0;
  font-weight: 800;
  font-size: clamp(2.25rem, 4vw, 3.4rem);
  line-height: 1.12;
  letter-spacing: -.045em;
}
.aboutHeadline span {
  display: block;
  color: var(--rust);
}
.aboutIntro {
  color: #3d5159;
  max-width: 45ch;
  font-size: 1.05rem;
}
.aboutIntro + .aboutIntro { margin-top: 10px }
.aboutActions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin-top: 22px;
}
.aboutActions a {
  min-height: var(--touch);
  max-width: 100%;
}
.aboutPostcard {
  position: relative;
  margin: 0;
  padding: 10px;
  background: white;
  border-radius: 19px;
  box-shadow: 0 3px #e7cab0, 0 12px 30px #7843231a;
}
.aboutPostcard::before {
  content: '';
  position: absolute;
  top: -11px;
  left: 36%;
  width: 28%;
  height: 27px;
  transform: rotate(-4deg);
  background: repeating-linear-gradient(90deg,#fbd68dbf 0 5px,#ffedb2bf 5px 6px);
}
.aboutArt {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 12px;
}
.aboutPostcard figcaption {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px 10px 7px;
}
.aboutExample { flex: 1 1 15rem }
.aboutExample b {
  display: block;
  color: #145f59;
  font-size: 1.08rem;
}
.aboutExample [lang="zh-Hans"] {
  display: block;
  font-size: .97rem;
  margin-bottom: 3px;
}
.aboutExample p {
  color: #455760;
  font-size: .94rem;
}
.aboutListen {
  color: #095d54;
  background: var(--green);
  padding: 10px 15px;
  min-height: var(--touch);
  font-size: .94rem;
  border-radius: 22px;
}
.aboutListen:hover, .aboutListen.playing { color: white; background: #10655d; box-shadow: none }
.aboutDaily {
  padding: clamp(20px, 3vw, 36px) 0;
}
.aboutSummary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.aboutDaily h2 {
  font-size: clamp(1.5rem, 2.6vw, 2rem);
  letter-spacing: -.035em;
}
.aboutSummary p {
  font-weight: 750;
  color: var(--teal);
}
.aboutSteps {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 0;
  margin: 0;
}
.aboutSteps li {
  position: relative;
  padding-inline-end: 20px;
}
.aboutSteps li:not(:last-child)::before {
  content: '';
  position: absolute;
  background: #b9d8cc;
  top: 22px;
  height: 4px;
  width: 100%;
}
.aboutSteps li > div {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #125d53;
  font-weight: 800;
  font-size: .94rem;
}
.aboutSteps svg, .aboutSteps span {
  position: relative;
  background: #faf9f6;
}
.aboutSteps svg {
  border-radius: 50%;
  width: 48px;
  height: 48px;
  padding: 11px;
  background: #d9f1ea;
  border: 2px solid currentColor;
}
.aboutSteps span { padding: 0 8px }
.aboutSteps h3 { margin: 12px 0 6px; font-size: 1.13rem }
.aboutSteps p { color: #455760; font-size: .97rem; max-width: 28ch }
.aboutPractice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 24px;
  border-top: 1px solid #d5dbd6;
  padding-top: 20px;
}
.aboutPractice p {
  flex: 1 1 34rem;
  color: #3d5159;
}
.aboutPractice a {
  min-height: var(--touch);
  color: var(--rust);
  text-decoration: underline;
  text-underline-offset: 4px;
}
@media (max-width: 900px) {
  .aboutHero { gap: 22px; padding: 24px }
  .aboutIntro { font-size: 1rem }
  .aboutActions { gap: 8px 16px }
  .aboutActions .primary { padding: 12px 18px }
  .aboutSteps li { padding-inline-end: 12px }
}
@media (max-width: 760px) {
  .aboutHero {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
    padding: 24px 18px 19px;
    border-radius: 20px;
  }
  .aboutIntro { line-height: 1.47 }
  .aboutHeadline { font-size: clamp(2rem, 8.5vw, 2.6rem); margin: 14px 0 }
  .aboutIntro { max-width: none }
  .aboutActions { margin-top: 16px }
  .aboutPostcard { max-width: 500px; margin: auto; width: 100%; padding: 7px }
  .aboutPostcard figcaption { padding: 12px 8px 7px }
  .aboutSteps { grid-template-columns: minmax(0, 1fr) }
  .aboutSteps li { padding: 0 0 20px 60px }
  .aboutSteps li:last-child { padding-bottom: 0 }
  .aboutSteps li:not(:last-child)::before {
    height: 100%;
    width: 4px;
    left: 22px;
  }
  .aboutSteps svg { position: absolute; left: 0; top: 0 }
  .aboutSteps span { padding: 0 }
  .aboutSteps h3 { margin: 2px 0 4px }
  .aboutSteps p { max-width: none }
}
@media (max-width: 380px) {
  .aboutHero { padding-inline: 14px }
  .aboutActions .primary { font-size: 1rem; padding-inline: 13px }
}
@media (forced-colors: active) {
  .aboutPostcard, .aboutListen, .aboutActions .primary { border: 1px solid }
}
`

export function guide({ aboutLesson, icon, cue, steps, minutes }) {
  const [hanzi, pinyin, meaning] = cue(4)
  const prompts = [
    ['replay', 'Nghe lại câu cũ. Ngày đầu, làm quen với bốn thanh điệu.'],
    ['ear', 'Nghe từng cụm rồi nói liền cả câu theo mẫu.'],
    ['chat', 'Nghe câu hỏi, tự trả lời rồi đổi vai.'],
    ['check', 'Nghe và chọn nghĩa mà không nhìn Pinyin.'],
  ]
  return `<article id="aboutGuide">
    <style>${styles}</style>
    <section class="aboutHero">
      <div>
        <h1>${icon('talk')}Giới thiệu Tīng</h1>
        <p class="aboutHeadline">Nghe trước.<span>Thử nói ngay.</span></p>
        <p class="aboutIntro">Tīng dành cho người Việt mới học tiếng Trung. Luyện nghe và nói tiếng Phổ thông qua các tình huống du lịch và đời thường.</p>
        <p class="aboutIntro">Xem Pinyin và nghĩa tiếng Việt, tra câu bằng chữ giản thể. Không cần tập viết.</p>
        <div class="aboutActions">
          <a class="primary" href="${aboutLesson}">Về bài học</a>
          <a href="#map">${icon('map')}Xem lộ trình</a>
        </div>
      </div>
      <figure class="aboutPostcard">
        ${postcard}
        <figcaption>
          <div class="aboutExample">
            <span lang="zh-Hans">${hanzi}？</span>
            <b lang="zh-Latn" id="aboutPinyin">${pinyin}</b>
            <p>${meaning}</p>
          </div>
          <button class="aboutListen" data-btn="audio" data-i="4" aria-describedby="aboutPinyin">${icon('sound')}Nghe thử</button>
        </figcaption>
      </figure>
    </section>
    <section class="aboutDaily">
      <div class="aboutSummary">
        <h2>30 phút mỗi ngày</h2>
        <p>6 tháng · 30 chủ đề · 180 ngày</p>
      </div>
      <ol class="aboutSteps" role="list">${steps.map((step, i) => `
        <li><div>${icon(prompts[i][0])}<span>${minutes[i]} phút</span></div>
          <h3>${step}</h3><p>${prompts[i][1]}</p></li>`).join('')}
      </ol>
    </section>
    <div class="aboutPractice">
      <p>Mỗi chủ đề có 4 ngày học hội thoại, 1 ngày đóng vai và 1 ngày tự kiểm tra. Khi tập gọi món hay hỏi đường, hãy lưu câu khó vào Sổ tay để nghe lại.</p>
      <a href="#talk">${icon('chat')}Thử một tình huống</a>
    </div>
  </article>`
}
