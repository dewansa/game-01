// Layout in metres. North is up. Each road is a centreline, width and surface.
// Curves are interpolated through the points. Append the first point to close a lap.
export const bounds = [520, 720]
export const start = [328, 672, 0.012]
const block = [
  [260, 533],
  [293, 533],
  [452, 535],
  [473, 537],
  [479, 557],
  [478, 648],
  [472, 664],
  [452, 670],
  [296, 667],
  [265, 667],
  [259, 648],
  [260, 557],
  [260, 533],
]
const bend = [
  [261, 667],
  [220, 667],
  [147, 678],
  [88, 676],
  [52, 649],
  [40, 605],
  [53, 526],
  [53, 441],
]
const trail = [
  [51, 553],
  [83, 558],
  [114, 548],
  [155, 556],
  [174, 584],
  [191, 597],
  [193, 660],
  [194, 671],
]
const circuit = [
  [235, 118],
  [230, 87],
  [203, 71],
  [202, 53],
  [229, 39],
  [261, 46],
  [286, 74],
  [323, 74],
  [329, 91],
  [302, 112],
  [293, 142],
  [274, 153],
  [260, 171],
  [236, 167],
  [233, 151],
  [235, 118],
]
const pit = [
  [144, 52],
  [173, 83],
  [175, 147],
  [147, 180],
]
const north = [
  [53, 441],
  [53, 395],
  [52, 370],
  [64, 361],
  [171, 356],
  [172, 347],
]
const loop = Array.from({ length: 17 }, (_, i) => [
  223 + 37 * Math.cos((i * Math.PI) / 8),
  401 + 37 * Math.sin((i * Math.PI) / 8),
])
// Stable discovery keys. A player can drive every route from the start.
export const roadNames = [
  'North road',
  'The curve',
  'Orchard lane',
  'Harbor loop',
  'South link',
  'City boulevard',
  'High street',
  'North parking',
  'Roundabout',
  'Harbor approach',
  'Market street',
  'Fountain lane',
  'Pit bypass',
  'Pit lane',
  'Drift circuit',
  'Orchard trail',
  'Parking spur',
  'City mews',
]
export const roads = [
  // The circuit sits above town. Keep the east side of the gap empty.
  [
    [
      [144, 0],
      [145, 180],
      [146, 230],
      [199, 281],
      [223, 325],
      [223, 364],
    ],
    17,
  ],
  [bend, 19],
  [
    [
      [202, 532],
      [202, 656],
      [213, 668],
    ],
    13,
  ],
  [block, 20],
  [
    [
      [259, 667],
      [221, 667],
    ],
    19,
  ],
  [
    [
      [53, 441],
      [174, 440],
      [223, 438],
    ],
    19,
  ],
  [
    [
      [53, 397],
      [186, 401],
    ],
    18,
  ],
  [north, 11],
  [loop, 19],
  [
    [
      [260, 532],
      [258, 483],
      [260, 401],
    ],
    19,
  ],
  [
    [
      [260, 533],
      [201, 533],
      [214, 500],
      [222, 438],
    ],
    16,
  ],
  [
    [
      [370, 649],
      [371, 634],
      [371, 621],
    ],
    14,
    'brick',
  ],
  [pit, 10],
  [
    [
      [175, 118],
      [234, 119],
    ],
    11,
    'pit',
  ],
  [circuit, 19, 'circuit'],
  [trail, 9, 'dirt'],
  [
    [
      [140, 357],
      [141, 375],
    ],
    12,
  ],
  [
    [
      [113, 398],
      [113, 421],
      [150, 421],
      [150, 398],
    ],
    7,
  ],
]
// Blocks, then plazas and landscaping
export const plazas = [
  [278, 546, 181, 108, 'stone'],
  [302, 566, 137, 64, 'brick'],
  [105, 336, 66, 39, 'lot'],
  [40, 330, 144, 49, 'city'],
  [41, 380, 139, 50, 'city'],
  [52, 344, 70, 21, 'city'],
]
export const roofs = [
  [283, 549, 21, 35],
  [310, 549, 48, 14, 1],
  [361, 549, 55, 15],
  [422, 549, 31, 47],
  [282, 588, 17, 41, 1],
  [281, 635, 77, 15],
  [382, 634, 47, 15, 1],
  [431, 598, 23, 48],
  [218, 548, 21, 46],
  [218, 599, 20, 46, 1],
  [132, 563, 24, 17],
  [44, 334, 36, 19, 2],
  [84, 334, 18, 19, 2],
  [179, 333, 25, 16, 2],
  [68, 412, 19, 18, 2],
  [90, 412, 14, 18, 2],
  [122, 407, 19, 9],
  [160, 411, 14, 19, 2],
]
export const fountains = [
  [335, 598, 5.5],
  [389, 598, 5.5],
  [223, 401, 10],
]
export const signs = [
  [192, 101, -1.56],
  [207, 147, -1.52],
  [308, 48, 0.47],
  [322, 129, -1.03],
]
export const orchards = [
  [63, 568, 4],
  [79, 568, 4],
  [95, 564, 4],
  [112, 558, 5],
  [63, 599, 6],
  [78, 597, 9],
  [95, 595, 11],
  [112, 595, 11],
  [129, 594, 11],
  [146, 594, 11],
  [163, 594, 11],
  [178, 605, 8],
]
export const traffic = [
  block,
  [...bend, ...north.slice(1), ...north.slice().reverse().slice(1), ...bend.slice().reverse().slice(1)],
  loop,
  [
    [53, 441],
    [55, 402],
    [83, 398],
    [180, 401],
    [192, 421],
    [166, 440],
    [53, 441],
  ],
]
export const events = [
  // title, kind, difficulty (0 to 2), route, target (seconds, approximate rival time, or drift points), drift time
  [
    'Around the Block',
    'Time attack',
    0,
    [
      [342, 672],
      [453, 675],
      [475, 668],
      [483, 649],
      [484, 548],
      [472, 532],
      [282, 528],
      [259, 532],
      [255, 548],
      [254, 650],
      [260, 667],
      [342, 672],
    ],
    65,
  ],
  [
    'Harbor Sprint',
    'Race',
    0,
    [
      [474, 555],
      [473, 640],
      [468, 660],
      [446, 665],
      [282, 663],
      [267, 658],
      [264, 641],
      [265, 552],
      [276, 537],
      [450, 540],
      [469, 544],
      [474, 555],
    ],
    60,
  ],
  ['Figure Eight', 'Drift', 1, [[369, 597]], 1450, 40],
  [
    'The Curve',
    'Drift',
    1,
    [
      [183, 671],
      [114, 679],
      [74, 671],
      [47, 638],
      [40, 604],
      [53, 525],
    ],
    1050,
    42,
  ],
  ['Orchard Run', 'Time attack', 2, trail, 22],
  [
    'Down the Curve',
    'Race',
    1,
    [
      [53, 479],
      [46, 548],
      [40, 610],
      [55, 652],
      [95, 678],
      [154, 678],
      [257, 667],
      [261, 648],
      [260, 555],
      [253, 534],
      [209, 534],
      [201, 552],
      [201, 633],
      [203, 665],
      [151, 678],
      [95, 677],
      [53, 653],
      [40, 607],
      [51, 537],
      [53, 479],
    ],
    78,
  ],
  ['Donuts, Basically', 'Drift', 0, [[143, 364]], 470, 34],
  [
    'City U-Turn',
    'Drift',
    1,
    [
      [167, 401],
      [187, 394],
      [201, 371],
      [222, 364],
      [248, 375],
      [259, 401],
      [249, 427],
      [223, 438],
      [90, 441],
    ],
    1200,
    40,
  ],
  ['PGR Drift Track', 'Drift', 2, circuit, 2400, 60],
  ['Hairpin Hero', 'Time attack', 2, [[233, 149], ...circuit.slice(0, -1)], 36],
  [
    'Northside Loop',
    'Race',
    1,
    [
      [82, 397],
      [171, 401],
      [188, 394],
      [205, 369],
      [228, 364],
      [255, 384],
      [255, 420],
      [220, 438],
      [72, 441],
      [55, 432],
      [53, 405],
      [82, 397],
    ],
    44,
  ],
]

// Decorative details can be moved independently of the roads.
export const shoreline = (x) => 694 + Math.max(0, 244 - x) * 0.45 + 2 * Math.sin(0.047 * x)
export const roadArrows = [[137, 421, 0]]
export const parking = [108, 336, 8, 8, 15]
