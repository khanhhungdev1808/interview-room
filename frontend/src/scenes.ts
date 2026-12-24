/** Cảnh ngoài cửa sổ tàu của từng tuyến. Mỗi vật gồm tên hình, vị trí ngang (%), cỡ (% chiều cao). Vật sau đứng trước. */
export interface Scene { sky: string; ground: string; things: [name: string, x: number, size: number, up?: number][] }

const day = 'linear-gradient(#a9dcff, #eaf7ff)'
const dusk = 'linear-gradient(#7c6bc4, #f3a6a0 62%, #ffd9a0)'
const night = 'linear-gradient(#131b45, #3b3f86)'
const grass = 'linear-gradient(#7fcf7a, #4ea65b)'
const sea = 'linear-gradient(#4fb8e8, #1f7fc0)'
const sand = 'linear-gradient(#f7dfa2, #e6bf72)'
const road = 'linear-gradient(#b9c3cc, #8f9ba6)'

export const scenes: Record<string, Scene> = {
  nen: { sky: day, ground: grass, things: [['cloud', 12, 30, 58], ['cloud', 63, 24, 66], ['mountain', 3, 74], ['mountain', 25, 88], ['mountain', 48, 70], ['hindu-temple', 38, 70], ['evergreen-tree', 18, 50], ['evergreen-tree', 57, 56], ['evergreen-tree', 64, 44], ['deciduous-tree', 88, 60]] },
  ngon: { sky: dusk, ground: road, things: [['houses', 2, 74], ['houses', 17, 66], ['houses', 32, 78], ['houses', 48, 68], ['houses', 64, 76], ['houses', 84, 70], ['red-paper-lantern', 12, 34, 62], ['red-paper-lantern', 27, 38, 58], ['red-paper-lantern', 43, 34, 62], ['red-paper-lantern', 59, 38, 58], ['red-paper-lantern', 77, 34, 62], ['red-paper-lantern', 93, 38, 58]] },
  fe: { sky: day, ground: sand, things: [['sun-with-face', 76, 40, 54], ['cloud', 36, 28, 60], ['cloud', 8, 24, 66], ['palm-tree', 4, 84], ['palm-tree', 13, 66], ['umbrella-on-ground', 24, 48], ['palm-tree', 44, 80], ['umbrella-on-ground', 56, 48], ['crab', 37, 24, -4], ['coconut', 52, 18, -4], ['palm-tree', 91, 78]] },
  be: { sky: day, ground: grass, things: [['cloud', 22, 28, 62], ['cloud', 68, 24, 66], ['factory', 3, 84], ['deciduous-tree', 16, 52], ['factory', 27, 72], ['gear', 40, 34], ['factory', 50, 84], ['deciduous-tree', 63, 50], ['factory', 86, 74]] },
  data: { sky: 'linear-gradient(#ffd7a0, #fff2d2)', ground: 'linear-gradient(#cfd968, #8fb548)', things: [['sun-with-face', 60, 36, 56], ['mountain', 74, 74], ['mountain', 88, 60], ['hut', 6, 56], ['sheaf-of-rice', 16, 54], ['sheaf-of-rice', 21, 46], ['water-buffalo', 31, 50], ['sheaf-of-rice', 43, 54], ['sheaf-of-rice', 48, 46], ['hut', 54, 48]] },
  api: { sky: day, ground: sea, things: [['cloud', 18, 30, 58], ['cloud', 52, 24, 66], ['mountain', 70, 58], ['mountain', 84, 74], ['satellite-antenna', 4, 62], ['sailboat', 22, 58], ['canoe', 36, 34, -4], ['sailboat', 47, 46], ['ship', 57, 54]] },
  sys: { sky: dusk, ground: road, things: [['department-store', 0, 74], ['office-building', 9, 92], ['department-store', 19, 78], ['office-building', 29, 86], ['ferris-wheel', 39, 80], ['office-building', 52, 92], ['department-store', 62, 72], ['office-building', 74, 84], ['department-store', 86, 76], ['deciduous-tree', 48, 40]] },
  ops: { sky: day, ground: sea, things: [['cloud', 30, 28, 62], ['building-construction', 2, 90], ['package', 13, 32], ['package', 17, 32], ['package', 15, 30, 34], ['ship', 26, 66], ['building-construction', 40, 84], ['package', 51, 32], ['anchor', 57, 34], ['ship', 84, 60]] },
  ai: { sky: night, ground: 'linear-gradient(#4a4f9c, #2b2f6b)', things: [['star', 8, 12, 74], ['star', 26, 16, 62], ['star', 41, 11, 80], ['star', 57, 15, 68], ['star', 71, 10, 58], ['star', 95, 14, 72], ['ringed-planet', 48, 40, 46], ['crescent-moon', 84, 36, 54], ['telescope', 14, 66], ['satellite-antenna', 32, 60], ['evergreen-tree', 2, 46]] },
}
