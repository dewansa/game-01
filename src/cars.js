// Keep the original paint and roster indices stable for existing garages and ghosts.
// Factory paint, steering response, slip tendency, engine pitch and treble.
const character = [
  [7, 1.18, 1.08, 1.03, 0.92], // GTI
  [8, 1.12, 1.15, 0.86, 0.78], // BRZ
  [0, 1.09, 0.83, 1.16, 1.12], // Civic
  [2, 0.88, 1.19, 0.65, 0.58], // Mustang
  [9, 0.96, 0.95, 0.94, 0.95], // Z
  [1, 1.04, 1.06, 1.01, 1.08], // Supra
  [2, 1.13, 0.88, 1.42, 1.84], // 488
  [10, 0.98, 0.74, 1.18, 1.26], // Ford GT
  [11, 1.07, 0.54, 1.28, 1.48], // 720S
]
// Length in metres, kW, kg, drive axle, grip multiplier, cylinders
export const cars = [
  [2017, 'Volkswagen', 'Golf GTI', 'Common', 4.27, 169, 1375, 'FWD', 0.98, 4],
  [2012, 'Subaru', 'BRZ', 'Common', 4.24, 147, 1253, 'RWD', 0.99, 4],
  [2016, 'Honda', 'Civic Type R', 'Uncommon', 4.39, 228, 1382, 'FWD', 1.04, 4],
  [2015, 'Ford', 'Mustang GT', 'Uncommon', 4.78, 324, 1680, 'RWD', 0.98, 8],
  [2023, 'Nissan', 'Z NISMO', 'Rare', 4.4, 313, 1680, 'RWD', 1.08, 6],
  [2020, 'Toyota', 'GR Supra', 'Rare', 4.38, 285, 1510, 'RWD', 1.07, 6],
  [2016, 'Ferrari', '488 GTB', 'Epic', 4.57, 492, 1475, 'RWD', 1.14, 8],
  [2016, 'Ford', 'GT', 'Epic', 4.76, 482, 1485, 'RWD', 1.19, 6],
  [2017, 'McLaren', '720S', 'Epic', 4.54, 530, 1419, 'RWD', 1.16, 8],
].map(([year, make, name, rarity, length, power, mass, drive, grip, cyl], id) => ({
  fullName: `${make} ${name}`,
  paint: character[id][0],
  response: character[id][1],
  slipFactor: character[id][2],
  pitch: character[id][3],
  treble: character[id][4],
  year,
  make,
  name,
  rarity,
  length,
  power,
  mass,
  drive,
  grip,
  cyl,
}))
export const paints = [
  '#fffdf5',
  '#f8c635',
  '#ea453c',
  '#ec83a8',
  '#48ada0',
  '#246aca',
  '#8b70c2',
  '#555969',
  '#173f78',
  '#13573e',
  '#86d4f9',
  '#fa7a20',
]
export const tiers = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Drift']
export const prices = [30000, 45000, 80000]
export const parts = ['Engine', 'Tires', 'Gearbox', 'Brakes']
export const grades = ['Stock', 'Street', 'Pro', 'Extreme']
export const costs = [0, 3000, 7500, 15000]
export function stats(id, levels = [0, 0, 0, 0]) {
  const c = cars[id],
    [e, t, g, b] = levels
  const power = c.power * (1 + e * 0.115)
  return {
    ...c,
    power: Math.round(power),
    grip: c.grip * (1 + t * 0.055),
    shift: 0.34 - g * 0.075,
    brake: 8.8 + b * 0.66,
    gearing: 1 + g * 0.042,
    vmax: Math.min(356, Math.round(239 * (power / 169) ** 0.31)),
  }
}
