// Paint index, steering response, breakaway, engine pitch, exhaust pulse.
const setup = [
  [7, 1.16, 0.88, 1.0, 0.08],
  [8, 1.1, 1.14, 0.85, 0.16],
  [0, 1.12, 0.64, 1.18, 0.04],
  [2, 0.86, 1.23, 0.54, 0.34],
  [9, 0.96, 0.94, 0.88, 0.12],
  [1, 1.04, 1.07, 1.03, 0.1],
  [2, 1.13, 0.83, 1.68, 0.03],
  [10, 0.99, 0.7, 1.26, 0.07],
  [11, 1.08, 0.48, 1.39, 0.05],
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
  [2017, 'McLaren', '720S', 'Epic', 4.54, 530, 1419, 'RWD', 1.24, 8],
].map(([year, make, name, rarity, length, power, mass, drive, grip, cyl], id) => ({
  paint: setup[id][0],
  steering: setup[id][1],
  breakaway: setup[id][2],
  pitch: setup[id][3],
  pulse: setup[id][4],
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
  '#18396f',
  '#16503d',
  '#8dd4fa',
  '#ff8314',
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
