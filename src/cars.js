// Length in metres, kW, kg, drive axle, grip multiplier, cylinders
export const cars = [
  [2017, 'VW', 'Golf GTI', 'Common', 4.27, 169, 1375, 'FWD', 0.98, 4],
  [2012, 'Subaru', 'BRZ', 'Common', 4.24, 147, 1253, 'RWD', 0.99, 4],
  [2016, 'Honda', 'Civic Type R', 'Uncommon', 4.39, 228, 1382, 'FWD', 1.04, 4],
  [2015, 'Ford', 'Mustang GT', 'Uncommon', 4.78, 324, 1680, 'RWD', 0.98, 8],
  [2023, 'Nissan', 'Z Nismo', 'Rare', 4.4, 313, 1680, 'RWD', 1.08, 6],
  [2020, 'Toyota', 'GR Supra', 'Rare', 4.38, 285, 1510, 'RWD', 1.07, 6],
  [2016, 'Ferrari', '488 GTB', 'Epic', 4.57, 492, 1475, 'RWD', 1.14, 8],
  [2016, 'Ford', 'GT', 'Epic', 4.76, 482, 1485, 'RWD', 1.19, 6],
  [2017, 'McLaren', '720S', 'Epic', 4.54, 530, 1419, 'RWD', 1.16, 8],
].map(([year, make, name, rarity, length, power, mass, drive, grip, cyl]) => ({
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
