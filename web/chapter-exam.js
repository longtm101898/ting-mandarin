// Choice IDs are chapter/turn (e.g. 143 = reply 3 in chapter 14).
// Use replies that do NOT naturally answer the prompt, borrowing from a nearby
// topic when the replies in the same conversation could both fit.
const replyDistractors = [
  [[12, 13], [13, 14], [11, 12], [12, 13]], // Greeting
  [[22, 23], [23, 24], [21, 22], [91, 92]], // Ordering
  [[32, 34], [22, 92], [63, 74], [22, 93]], // Numbers
  [[34, 94], [41, 73], [41, 44], [41, 42]], // Walking
  [[52, 53], [51, 63], [51, 52], [52, 53]], // Meeting
  [[62, 64], [61, 63], [62, 64], [62, 63]], // Drinks
  [[72, 73], [71, 74], [71, 74], [71, 72]], // Restaurants
  [[63, 84], [81, 84], [81, 84], [81, 92]], // Dietary needs
  [[93, 94], [91, 93], [91, 92], [92, 93]], // Payment
  [[102, 103], [101, 104], [101, 102], [101, 103]], // Shopping
  [[113, 143], [93, 142], [111, 114], [111, 112]], // Metro
  [[122, 92], [121, 123], [122, 93], [122, 63]], // Bus
  [[132, 133], [131, 134], [131, 132], [132, 133]], // Taxi
  [[142, 144], [141, 143], [141, 144], [142, 143]], // Tickets
  [[152, 154], [151, 154], [152, 154], [152, 153]], // Airport
  [[163, 164], [163, 164], [161, 164], [161, 163]], // Hotel
  [[173, 92], [171, 173], [171, 172], [171, 173]], // Reception
  [[183, 63], [181, 163], [181, 163], [182, 183]], // Clarity
  [[192, 93], [191, 193], [192, 194], [192, 193]], // Lost items
  [[203, 92], [203, 204], [201, 202], [203, 92]], // Help
  [[212, 213], [211, 214], [211, 212], [212, 213]], // Routine
  [[222, 223], [221, 223], [221, 224], [222, 223]], // About yourself
  [[171, 73], [233, 234], [231, 232], [231, 232]], // Photography
  [[244, 63], [122, 93], [244, 92], [242, 243]], // Coffee
  [[253, 254], [251, 254], [251, 252], [251, 252]], // Weather
  [[263, 264], [263, 264], [261, 262], [261, 262]], // Outing
  [[272, 274], [271, 274], [272, 93], [271, 272]], // Yesterday
  [[282, 92], [281, 283], [282, 92], [281, 283]], // Preferences
  [[142, 294], [144, 293], [291, 292], [291, 293]], // Delays
  [[302, 304], [303, 304], [301, 304], [301, 302]], // Travel recap
]

const replyId = (code) => (Math.floor(code / 10) - 1) * 8 + (code % 10 - 1) * 2 + 1

export function chapterQuestions(index, lines, listeningQuestion, shuffle) {
  const rows = replyDistractors[index]
  if (!rows) return []
  const first = index * 8
  const listen = rows.map((_, i) => {
    const question = listeningQuestion(first + i * 2 + 1, false)
    return { ...question, answer: question.id }
  })
  const reply = rows.map((alternatives, i) => {
    const id = first + i * 2
    const answer = id + 1
    return {
      id, answer, prompt: 'Trong hội thoại đã học, người kia đáp thế nào?',
      picks: shuffle([answer, ...alternatives.map(replyId)].map((id) => [id, lines[id]?.[2]])),
    }
  })
  const all = [...shuffle(listen), ...shuffle(reply)]
  return all.every((q) =>
    q.picks.length === 3 && new Set(q.picks.map(([id]) => id)).size === 3 &&
    new Set(q.picks.map(([, label]) => label?.trim().toLowerCase())).size === 3 &&
    q.picks.every(([, label]) => label) && q.picks.some(([id]) => id === q.answer),
  ) ? all : []
}
