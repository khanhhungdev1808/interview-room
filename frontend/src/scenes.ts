/** Cảnh ngoài cửa sổ tàu của từng tuyến, khung 1200 x 130, đường ray ở y = 118. Lớp: a xa, b giữa, c gần, y đèn. */
const r = (x: number, y: number, w: number, h: number, c: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`
const p = (d: string, c: string) => `<path d="${d}" class="${c}"/>`
const o = (x: number, y: number, radius: number, c: string) => `<circle cx="${x}" cy="${y}" r="${radius}" class="${c}"/>`
const many = (xs: number[], draw: (x: number, i: number) => string) => xs.map(draw).join('')
const every = (step: number, from = 0) => Array.from({ length: Math.ceil((1200 - from) / step) }, (_, i) => from + i * step)

const palm = (x: number, h = 70, c = 'c') => p(`M${x} 118q6-${h / 2} 2-${h}`, `line-${c}`) + many([-26, -14, 14, 26], (d) => p(`M${x + 2} ${118 - h}q${d / 2}-14 ${d} ${Math.abs(d) > 20 ? 8 : -6}q${-d / 3} -2 ${-d} 6z`, c))
const tower = (x: number, w: number, h: number, c: string, lit = 0) => r(x, 118 - h, w, h, c) + many(Array.from({ length: lit }, (_, i) => i), (i) => r(x + 8 + (i % 2) * (w - 24), 128 - h + Math.floor(i / 2) * 16 + 2, 8, 8, 'y'))

export const scenes: Record<string, string> = {
  // Núi đá và mái chùa
  nen: p('M0 118L120 40l90 46 110-70 130 84 100-56 120 60 140-88 120 76 90-48 180 74z', 'a') + p('M0 118l180-44 120 30 160-62 140 60 200-48 160 40 240-34v58z', 'b') + many([300, 860], (x) => p(`M${x} 118V88h60v30zM${x - 14} 90q22-4 30-20h28q8 16 30 20zM${x + 10} 70V58h40v12zM${x} 60q18-4 24-16h12q6 12 24 16z`, 'c') + r(x + 24, 98, 12, 20, 'y')),
  // Phố cổ và đèn lồng
  ngon: many(every(110), (x) => p(`M${x} 118V62h96v56zM${x - 8} 64l20-22h72l20 22z`, (x / 110) % 2 ? 'a' : 'b')) + many(every(110, 14), (x) => r(x, 80, 18, 24, 'c') + r(x + 46, 80, 18, 24, 'c')) + p(`M0 18${'q100 32 200 0'.repeat(6)}`, 'line-c') + many(every(100, 50), (x) => p(`M${x} 30v12`, 'line-c') + p(`M${x - 10} 52a10 12 0 0 1 20 0a10 12 0 0 1-20 0z`, 'y')),
  // Bãi biển
  fe: o(900, 60, 34, 'y') + p('M0 78h1200v40H0z', 'a') + p('M0 96q60-10 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0v22H0z', 'b') + many([90, 360, 700, 1090], (x) => palm(x)) + many([200, 520, 800, 980], (x) => p(`M${x} 118V84`, 'line-c') + p(`M${x - 34} 86a34 26 0 0 1 68 0z`, 'c')),
  // Xưởng máy
  be: many(every(200), (x) => p(`M${x} 118V66l40-22v22l40-22v22l40-22v74z`, 'a') + r(x + 134, 30, 18, 88, 'b')) + many(every(200, 143), (x) => p(`M${x} 26q-8-8 2-14t4-12`, 'line-b')) + many(every(200, 14), (x) => r(x, 84, 18, 14, 'y') + r(x + 40, 84, 18, 14, 'c') + r(x + 80, 84, 18, 14, 'y')) + p('M0 106h1200v12H0z', 'c'),
  // Ruộng bậc thang
  data: p('M0 118V54q160-40 340-10t360-14 500 14v74z', 'a') + p('M0 118V74q200-34 420-6t420-12 360 14v48z', 'b') + p('M0 118V96q240-24 500-4t700-8v34z', 'c') + many([140, 170, 620, 960, 990], (x) => p(`M${x} 90l16-14 16 14zM${x + 3} 90h26v10h-26z`, 'y')),
  // Những cây cầu
  api: p('M0 100h1200v18H0z', 'a') + many([0, 400, 800], (x) => p(`M${x} 88h400`, 'line-c wide') + p(`M${x + 20} 88Q${x + 110}-24 ${x + 200} 88M${x + 200} 88Q${x + 290}-24 ${x + 380} 88`, 'line-b wide') + many([65, 110, 155, 245, 290, 335], (d) => p(`M${x + d} 88V${d % 90 === 20 ? 32 : 46}`, 'line-b')) + r(x + 192, 80, 16, 38, 'c')) + many(every(100, 50), (x) => o(x, 82, 3.5, 'y')),
  // Thành phố
  sys: many(every(60), (x) => tower(x, 61, 40 + ((x * 7) % 50), 'a')) + many(every(130, 20), (x) => tower(x, 60, 56 + ((x * 3) % 46), 'b', 4)) + many(every(210, 90), (x) => tower(x, 44, 30 + ((x * 5) % 24), 'c', 2)),
  // Cảng container
  ops: p('M0 96h1200v22H0z', 'a') + many([80, 480, 900], (x) => p(`M${x} 118V34h12v84zM${x + 60} 118V34h12v84zM${x - 40} 34h190v8H${x - 40}zM${x + 30} 34L${x + 40} 10l70 24z`, 'b') + p(`M${x + 120} 42v24`, 'line-b') + r(x + 104, 66, 34, 16, 'y', 2)) + many([230, 270, 310, 250, 290, 650, 690, 730, 670, 1070, 1110, 1090], (x, i) => r(x, [3, 4, 8, 11].includes(i) ? 84 : 101, 36, 16, i % 3 ? 'c' : 'y', 2)),
  // Đài thiên văn dưới trời sao
  ai: many(every(47, 20), (x) => o(x, 10 + ((x * 13) % 62), x % 3 ? 1.6 : 3, 'y')) + p('M0 118Q200 60 420 92t420-6 360 6v26z', 'a') + p('M0 118q300-34 620-10t580-12v22z', 'b') + many([240, 860], (x) => p(`M${x} 112V82h84v30zM${x} 82a42 42 0 0 1 84 0z`, 'c') + p(`M${x + 42} 74l44-38 9 11-42 37z`, 'y')),
}
