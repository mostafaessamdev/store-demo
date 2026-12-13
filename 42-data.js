/* SANNA — demo catalogue. All products, stock and copy are fictional sample data. */

const BRAND = {
  name: 'SANNA',
  freeShipAt: 120,
  standardShip: 8,
  expressShip: 14,
  promos: { SANNA10: 0.1 }
};

const PRODUCTS = [
  {
    id: 'alba-mug',
    slug: 'alba-mug',
    name: 'Alba Mug',
    category: 'Cups',
    price: 32,
    blurb: 'A daily cup with a thumb-rest handle.',
    img: 'p-mug.jpg',
    stock: 18,
    desc: 'Thrown in one piece from a gritty stoneware body, then trimmed to leave the throwing rings visible under the glaze. The handle is pulled by hand, so it sits a little differently on every cup — the one you get is the one that came off the wheel that morning.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Bone', hex: '#E9E1D3' },
        { label: 'Ash', hex: '#B7B0A2' },
        { label: 'Terracotta', hex: '#B4623C' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: '250 ml' },
        { label: '350 ml', delta: 6 }
      ]}
    ],
    details: [
      ['Materials', 'Grogged stoneware, food-safe matte glaze'],
      ['Dimensions', '250 ml: 8.5 cm tall · 350 ml: 10 cm tall'],
      ['Care', 'Dishwasher safe on a low cycle. Avoid thermal shock.'],
      ['Made', 'Hand-thrown in small batches of 24']
    ]
  },
  {
    id: 'dune-vase',
    slug: 'dune-vase',
    name: 'Dune Vase',
    category: 'Vessels',
    price: 96,
    blurb: 'Tall, narrow-necked, glazed to look wind-worn.',
    img: 'p-vase.jpg',
    stock: 7,
    desc: 'A vase built for three stems and a lot of empty space. The neck is pulled narrow so a single branch stands up straight, and the body is left unglazed at the foot so the clay stays rough against the shelf.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Sand', hex: '#D9C7A7' },
        { label: 'Slate', hex: '#6E7379' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: '18 cm' },
        { label: '32 cm', delta: 34 }
      ]}
    ],
    details: [
      ['Materials', 'Stoneware, satin glaze over raw clay foot'],
      ['Dimensions', '18 cm or 32 cm tall · 9 cm at the widest'],
      ['Care', 'Watertight. Hand wash.'],
      ['Made', 'Thrown and assembled from two parts']
    ]
  },
  {
    id: 'nile-bowl',
    slug: 'nile-bowl',
    name: 'Nile Serving Bowl',
    category: 'Table',
    price: 128,
    blurb: 'Wide, shallow, built for the middle of the table.',
    img: 'p-bowl.jpg',
    stock: 9,
    desc: 'The bowl we use most in the studio: wide enough for a salad for six, shallow enough that nothing gets lost at the bottom. The rim is left slightly uneven on purpose, and the speckled glaze pools where the form dips.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Oatmeal', hex: '#D8CDB6' },
        { label: 'Charcoal', hex: '#4B4A46' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: '24 cm' },
        { label: '32 cm', delta: 46 }
      ]}
    ],
    details: [
      ['Materials', 'Speckled stoneware, food-safe glaze'],
      ['Dimensions', '24 cm or 32 cm across · 7 cm deep'],
      ['Care', 'Dishwasher safe. Oven safe to 180°C.'],
      ['Made', 'Pressed over a plaster hump mould, then hand-finished']
    ]
  },
  {
    id: 'pebble-plate',
    slug: 'pebble-plate',
    name: 'Pebble Plate',
    category: 'Table',
    price: 38,
    blurb: 'Soft-rimmed plates that stack without rattling.',
    img: 'p-plate.jpg',
    stock: 24,
    desc: 'A plate with a rim you can hold with one hand. Each one is thrown, then the edge is rolled back under itself so the profile stays low and the stack stays quiet in the cupboard.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Speckled Cream', hex: '#E7DECB' },
        { label: 'Charcoal', hex: '#4B4A46' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: 'Side · 20 cm' },
        { label: 'Dinner · 27 cm', delta: 12 }
      ]}
    ],
    details: [
      ['Materials', 'Speckled stoneware, food-safe glaze'],
      ['Dimensions', '20 cm or 27 cm across · 2.5 cm deep'],
      ['Care', 'Dishwasher and microwave safe.'],
      ['Made', 'Sold individually, thrown in runs of 40']
    ]
  },
  {
    id: 'oasis-pitcher',
    slug: 'oasis-pitcher',
    name: 'Oasis Pitcher',
    category: 'Table',
    price: 86,
    blurb: 'A pour that doesn’t dribble down the side.',
    img: 'p-pitcher.jpg',
    stock: 5,
    desc: 'The spout is cut after the second day of drying, when the clay is firm enough to hold a clean edge. It pours water, milk or a whole bottle of wine without running back down the body.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Sea', hex: '#6F8C86' },
        { label: 'Bone', hex: '#E9E1D3' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: '1 L' },
        { label: '1.6 L', delta: 18 }
      ]}
    ],
    details: [
      ['Materials', 'Stoneware, satin glaze inside and out'],
      ['Dimensions', '1 L or 1.6 L · 18 cm tall with handle'],
      ['Care', 'Hand wash recommended. Not for the hob.'],
      ['Made', 'Thrown body, hand-pulled handle']
    ]
  },
  {
    id: 'ember-tray',
    slug: 'ember-tray',
    name: 'Ember Tray',
    category: 'Vessels',
    price: 54,
    blurb: 'A small slab tray for keys, rings, salt.',
    img: 'p-tray.jpg',
    stock: 12,
    desc: 'Rolled from a slab and shaped over a wooden form, so the corners are round and slightly lifted. It goes from the hallway to the dinner table without looking out of place in either.',
    options: [
      { name: 'Glaze', type: 'swatch', values: [
        { label: 'Charcoal', hex: '#4B4A46' },
        { label: 'Terracotta', hex: '#B4623C' }
      ]},
      { name: 'Size', type: 'text', values: [
        { label: 'Small · 14 cm' },
        { label: 'Large · 22 cm', delta: 16 }
      ]}
    ],
    details: [
      ['Materials', 'Stoneware slab, matte glaze'],
      ['Dimensions', '14 cm or 22 cm across · 1.8 cm deep'],
      ['Care', 'Wipe clean. Dishwasher safe.'],
      ['Made', 'Slab-built, one at a time']
    ]
  }
];

const LIFESTYLE = 'hero.jpg';
const LIFE = 'life.jpg';
const STORY_IMG = 'story.jpg';

function findProduct(id) {
  return PRODUCTS.find(p => p.id === id || p.slug === id);
}
