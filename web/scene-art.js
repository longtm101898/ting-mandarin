const art = {
  tea: '<path d="M49 22 57 4h11L57 26" fill="#fb6749"/><path d="M24 26h51l-7 52H31Z" fill="#fff4da"/><path d="M28 43h44l-4 34H32Z" fill="#e59853"/><path d="M22 22h55v7H22Z" fill="#ff6948"/><g fill="#5d342b"><circle cx="40" cy="67" r="4"/><circle cx="51" cy="69" r="4"/><circle cx="61" cy="65" r="4"/><circle cx="48" cy="57" r="4"/></g>',
  food: '<path d="M54 42 77 9M65 45 90 15" stroke-width="4"/><path d="M33 28q-9-6 0-16M44 28q-8-8 1-19" stroke="#d66f40"/><ellipse cx="50" cy="45" rx="35" ry="10" fill="#ffb742"/><path d="M13 45q9 28 30 28h15q24-2 29-28Z" fill="#ef6443"/><path d="M40 73h20v5H40Z" fill="#fff4ca"/><path d="M19 53h62" stroke="#fff4ca" stroke-width="5"/>',
  bag: '<path d="M23 26h49l12 48H13Z" fill="#ffb752"/><path d="M35 35q-1-26 12-26t13 26" fill="none" stroke-width="4"/><path d="M61 27 51 73h30L71 27Z" fill="#f07544"/><path d="M60 29v28l-9 16 9-10 20 10" fill="#f07544"/>',
  train:
    '<rect x="21" y="9" width="58" height="59" rx="13" fill="#fffbec"/><rect x="28" y="23" width="44" height="23" rx="4" fill="#5dabb0"/><path d="M50 23v23M42 16h16M34 68l-9 10M65 68l9 10M30 73h40"/><path fill="#fd6945" d="M22 50h56v8q-1 9-12 9H34q-12 0-12-9Z"/><g fill="#fff8d9"><circle cx="34" cy="58" r="4"/><circle cx="66" cy="58" r="4"/></g>',
  bus: '<path d="M13 22q0-9 10-9h47q10 0 12 8l8 29v16H12Z" fill="#ffae44"/><path d="M15 23h65l5 21H15Z" fill="#75bbc8"/><path d="M31 23v20M48 23v20M65 23v20"/><path d="M12 52h77v8H12Z" fill="#f36746"/><circle cx="29" cy="67" r="9" fill="#fff6d7"/><circle cx="72" cy="67" r="9" fill="#fff6d7"/>',
  ticket:
    '<g transform="rotate(-19 50 42)"><path d="M13 20h74v15a8 8 0 0 0 0 16v14H13V51a8 8 0 0 0 0-16Z" fill="#fff3ce"/><path d="M65 21v43" stroke-dasharray="4 6"/><path d="m38 27 5 10 12 2-9 7 2 10-10-5-10 5 2-10-9-7 12-2Z" fill="#ff7243"/></g>',
  hotel:
    '<path d="M23 75V13h54v62" fill="#ffeac1"/><path d="M18 10h64v8H18ZM18 74h64v4H18Z" fill="#ff7045"/><path d="M41 73V57h18v16" fill="#438a92"/><path d="M34 28h5v6h-5ZM48 28h5v6h-5ZM62 28h5v6h-5ZM34 42h5v6h-5ZM48 42h5v6h-5ZM62 42h5v6h-5Z" fill="#438a92"/>',
  wallet:
    '<path d="M16 30 68 9l7 22" fill="#65b3a0"/><rect x="14" y="26" width="70" height="47" rx="8" fill="#f77648"/><rect x="57" y="41" width="31" height="17" rx="5" fill="#ffcc67"/><circle cx="66" cy="49" r="2"/>',
  cup: '<circle cx="76" cy="45" r="13" fill="#fff8df"/><path d="M19 32h53v13q0 23-24 23h-4Q19 68 19 45Z" fill="#78c1bb"/><path d="M12 72h71l-8 5H20Z" fill="#fffae7"/><path d="M35 23q-8-5 0-14M49 23q-8-5 0-14" stroke="#cb774e"/>',
  camera:
    '<rect x="11" y="24" width="78" height="45" rx="8" fill="#386973"/><path d="M11 38V28q0-5 6-5h18l5-9h20l6 9h17q6 0 6 6v9Z" fill="#fff4e1"/><circle cx="51" cy="47" r="18" fill="#ffdb8a"/><circle cx="51" cy="47" r="12" fill="#68b4b4"/><circle cx="55" cy="43" r="3" fill="#fff" stroke="none"/><circle cx="24" cy="30" r="3" fill="#fa5b35"/>',
  clock:
    '<circle cx="50" cy="43" r="34" fill="#f67042"/><circle cx="50" cy="43" r="27" fill="#fffbec"/><path d="M50 25v18l14 7" stroke-width="4"/><circle cx="50" cy="43" r="3"/>',
  rain: '<path d="M49 9v56q1 17 14 6" stroke-width="5"/><path d="M10 46q7-31 39-31 31 0 41 31-16-7-27 0-16-7-30 0-9-6-23 0Z" fill="#fb7040"/><path d="M49 15Q30 23 33 46q14-7 30 0 2-23-14-31" fill="#ffcc64"/><path d="m21 54-6 12m18-8-3 9m49-13-4 10" stroke="#47979f" stroke-width="4"/>',
}
export const draw = (name) =>
  `<svg viewBox="0 0 100 88" fill="none" stroke="#24404a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="50" cy="78" rx="34" ry="4" fill="#334d51" stroke="none" opacity=".13"/>${art[name]}</svg>`
