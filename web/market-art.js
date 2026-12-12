// Each still frame describes the chosen reply. Motion is optional, not a signal.
const tray = `<path d="M82 159l36-19h152v11l-30 23H87Z" fill="#194946"/>
  <path d="M82 159l36-19h152l-30 23Z" fill="#569586"/>
  <path d="M96 156h129" stroke="#ffdf9c" stroke-width="3" stroke-linecap="round"/>`

const bowl = `${tray}
  <g class="stallServe">
    <ellipse cx="172" cy="151" rx="55" ry="8" fill="#12332b" opacity=".5"/>
    <ellipse cx="166" cy="148" rx="28" ry="7" fill="#d0794e"/>
    <path d="M102 109Q108 152 166 152T230 109Z" fill="url(#stallCeramic)"/>
    <path d="M106 121Q166 146 226 121" fill="none" stroke="#cd5739" stroke-width="6"/>
    <ellipse cx="166" cy="109" rx="64" ry="17" fill="#fff3c9"/>
    <ellipse cx="166" cy="109" rx="57" ry="13" fill="#b7512d"/>
    <g fill="none" stroke="#ffcf65" stroke-width="3" stroke-linecap="round">
      <path d="M125 106q11-8 20-4t21 2m-45 8q12-8 23-3t20 1m-15 5q6 3 16 2t16-5"/>
      <path d="M190 107q13-5 22 2m-24 3q6 5 18 1"/>
    </g>
    <ellipse cx="182" cy="103" rx="17" ry="10" fill="#fff5d1" transform="rotate(-16 182 103)"/>
    <ellipse cx="184" cy="103" rx="9" ry="6" fill="#ffb330"/>
    <path d="M135 107q-1-18 11-16t9 14q4-11 14-8t-5 13" fill="#4f9654"/>
    <path d="M137 116l6-3m9 0 7 2m31 0 5-1" stroke="#7bc069" stroke-width="4"/>
    <path d="m198 107 38-45m-30 47 45-37" stroke="#743929" stroke-width="5" stroke-linecap="round"/>
    <path d="M134 85q6-7 1-12t2-13m21 23q7-8 1-15t0-16m21 30q4-4 1-10t1-9" fill="none" stroke="#fff5c9" stroke-width="3" stroke-linecap="round" opacity=".89"/>
  </g>`

const box = `<g class="stallServe">
    <path d="m104 123 118 5 33-17-14 36-29 19-96-6Z" fill="#b96538"/>
    <path d="m104 123 118 5-10 38-96-6Z" fill="url(#stallPaper)"/>
    <path d="m111 144 106 4m-108-10 107 4" stroke="#b74b38" stroke-width="2"/>
    <path d="m104 123 35-18 116 6-33 17Z" fill="#853f26"/>
    <g class="stallLid">
      <path d="m98 117 38-20 125 7-34 20-127-5z" fill="#ffefbc"/>
      <path d="m98 117 129 6 34-19-2 10-32 19-126-6Z" fill="#dc9153"/>
      <path d="m98 117 129 6v10l-126-6Z" fill="#ffd595"/>
      <path d="m182 100-27 20v9l16 1v-9l27-20" fill="#bd4a35"/>
      <ellipse cx="178" cy="110" rx="19" ry="8" fill="#27675c"/>
      <path d="m169 110 8 3 11-6" stroke="#fff4d9" fill="none" stroke-width="2.6"/>
    </g>
  </g>`

const tea = `${tray}
  <g class="stallServe">
    <ellipse cx="170" cy="151" rx="48" ry="8" fill="#203d35" opacity=".5"/>
    <path d="M198 104Q240 93 229 122Q224 135 192 135" stroke="#fdd19b" fill="none" stroke-width="10"/>
    <path d="M124 91l8 47q4 15 37 15t37-15l8-47Z" fill="url(#stallCeramic)"/>
    <ellipse cx="169" cy="91" rx="45" ry="13" fill="#fff0bb"/>
    <ellipse cx="169" cy="92" rx="39" ry="10" fill="#a13918"/>
    <path d="M136 93q24 13 64 0" stroke="#db7921" stroke-width="5" fill="none"/>
    <path d="M169 139q-21-5-14-23 14 2 14 23M169 139q1-25 20-26-1 19-20 26" fill="#427969"/>
    <path d="M153 72q5-7 1-11t1-12m16 20q7-8 1-15t0-16m17 37q4-4 1-10t1-9" stroke="#fff4d4" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`

const receipt = `${tray}
  <g class="stallServe">
    <path d="m138 154 17-71 77 6-18 70-9-5-10 3-11-5-11 4-12-5-14 5Z" fill="#833f32" opacity=".6"/>
    <path d="m128 150 18-75 80 6-18 74-9-5-10 3-11-5-11 4-12-5-14 5Z" fill="#ffefc6"/>
    <path d="m156 88 54 5m-56 5 30 3m-33 5 51 5" stroke="#bb7142" stroke-width="3"/>
    <g class="stallStamp"><circle cx="181" cy="127" r="17" fill="#247366"/>
      <path d="m172 127 7 7 12-14" fill="none" stroke="#fff3c7" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></g>
  </g>`

export function draw(id) {
  return `<svg viewBox="0 0 360 200" aria-hidden="true" focusable="false">
    <style>
      @media (prefers-reduced-motion: no-preference) {
        .stallServe { animation: stallServe .34s ease-out }
        .stallLid { animation: stallFold .36s .18s ease-out backwards; transform-origin: 172px 104px }
        .stallStamp { animation: stallStamp .2s .21s ease-out backwards; transform-origin: 181px 127px }
      }
      @keyframes stallServe { from { opacity: 0; transform: translateY(-16px) } }
      @keyframes stallFold { from { transform: scaleY(-1.7) } }
      @keyframes stallStamp { from { opacity: 0; transform: scale(1.6) } }
    </style>
    <defs>
      <linearGradient id="stallSky" x2="0" y2="1"><stop stop-color="#123937"/><stop offset="1" stop-color="#377569"/></linearGradient>
      <linearGradient id="stallPaper"><stop stop-color="#dd8749"/><stop offset=".4" stop-color="#ffcb82"/><stop offset="1" stop-color="#f8b763"/></linearGradient>
      <linearGradient id="stallCeramic"><stop stop-color="#d17944"/><stop offset=".29" stop-color="#ffe0a0"/><stop offset=".47" stop-color="#fff3d1"/><stop offset="1" stop-color="#e59852"/></linearGradient>
      <linearGradient id="stallTable" x2="0" y2="1"><stop stop-color="#efa24d"/><stop offset="1" stop-color="#a34a36"/></linearGradient>
    </defs>
    <path d="M-250 0h860v200h-860Z" fill="url(#stallSky)"/>
    <circle cx="282" cy="69" r="34" fill="#f5d790"/>
    <path d="M-50 132V84h50V62h33v17h26V55h14v40h27v-9h36v18h50V68h24v33h32V79h25v19h37V62h33v10h58v70Z" fill="#28564e"/>
    <path d="M-250 122H610V200H-250Z" fill="url(#stallTable)"/>
    <path d="M-250 144H610m-860 40H610M87 122l-53 78m237-78 44 78" stroke="#783421" opacity=".33" fill="none" stroke-width="2"/>
    <path d="M-250 0h860v24h-860Z" fill="#e58150"/>
    <path d="M-250 15h860" stroke="#ffdb95" stroke-width="30" stroke-dasharray="30 38"/>
    <path d="M-250 29h860" fill="none" stroke="#b64836" stroke-width="11" stroke-linecap="round"/>
    <g fill="#fbe1a2">
      <circle cx="129" cy="54" r="2.2"/><circle cx="212" cy="58" r="2"/><circle cx="280" cy="112" r="2"/>
      <circle cx="55" cy="87" r="3"/><circle cx="110" cy="92" r="1.5"/><circle cx="303" cy="48" r="2.3"/>
    </g>
    <g transform="translate(90 33)">
      <path d="M0 0v13" stroke="#683528" stroke-width="3"/>
      <ellipse cy="32" rx="17" ry="22" fill="#ef6541"/>
      <ellipse cy="32" rx="9" ry="22" fill="#ffac55"/>
      <path d="M-8 10H8M-8 53H8m-8 2v10" stroke="#ffca75" stroke-width="4"/>
    </g>
    <ellipse cx="177" cy="166" rx="99" ry="16" fill="#703123" opacity=".45"/>
    ${{ 13: bowl, 249: box, 15: receipt, 251: tea }[id]}
  </svg>`
}
