// Seed catalogue for Malhar by Pamrock Coffee & Spices.
// Prices are in INR and inclusive of GST. Edit freely here before the first run,
// or later from the admin area (/admin → Products) once the database exists.
//
// theme.pouch  – main pouch colour      theme.ink    – label text colour
// theme.accent – highlight colour       theme.fill   – what shows in the pouch window

module.exports = [
  {
    slug: 'wayanad-black-pepper',
    name: 'Wayanad Black Pepper',
    variant: 'Whole · Bold 5mm+',
    category: 'pepper',
    badge: 'Bestseller',
    heat: 4,
    short: 'Sun-dried bold berries from the misty hills of Wayanad — bright, piney and properly hot.',
    description:
      'Hand-picked when the spikes just begin to blush, sun-dried on bamboo mats and graded to 5mm+. ' +
      'High piperine and volatile oil give a clean, citrusy bite that flattens supermarket pepper. ' +
      'Grind it fresh over everything.',
    origin: 'Wayanad, Kerala · 800–1,100m',
    notes: ['Citrus peel', 'Pine resin', 'Woody heat'],
    uses: 'Steaks, rasam, eggs, pepper chicken, finishing salads.',
    theme: { pouch: '#193F34', ink: '#ABFC79', accent: '#F2652A', fill: 'pepper' },
    variants: [
      { label: '100g', grams: 100, price: 180, mrp: 220, stock: 120 },
      { label: '250g', grams: 250, price: 420, mrp: 520, stock: 90 },
      { label: '500g', grams: 500, price: 799, mrp: 990, stock: 60 },
      { label: '1kg', grams: 1000, price: 1499, mrp: 1890, stock: 40 }
    ]
  },
  {
    slug: 'tellicherry-extra-bold',
    name: 'Tellicherry Extra Bold',
    variant: 'TGEB · Hand-sorted 4.8mm+',
    category: 'pepper',
    badge: 'Export grade',
    heat: 4,
    short: 'The world’s most prized pepper grade — only the largest, ripest berries make the cut.',
    description:
      'Tellicherry Garden Extra Bold is the top 10% of the harvest, left on the vine longer to develop ' +
      'deep, fruity complexity. Each lot is screened to 4.8mm+ and hand-sorted twice before it is ' +
      'nitrogen-flushed into our pouch.',
    origin: 'Malabar coast & Wayanad, Kerala',
    notes: ['Ripe fruit', 'Clove', 'Rounded heat'],
    uses: 'Cacio e pepe, steak au poivre, pepper sauce, gifting.',
    theme: { pouch: '#151A17', ink: '#E9C46A', accent: '#ABFC79', fill: 'pepper-bold' },
    variants: [
      { label: '100g', grams: 100, price: 240, mrp: 290, stock: 80 },
      { label: '250g', grams: 250, price: 560, mrp: 690, stock: 60 },
      { label: '500g', grams: 500, price: 1050, mrp: 1290, stock: 35 },
      { label: '1kg', grams: 1000, price: 1999, mrp: 2490, stock: 20 }
    ]
  },
  {
    slug: 'white-pepper',
    name: 'White Pepper',
    variant: 'Whole · Water-retted',
    category: 'pepper',
    badge: null,
    heat: 3,
    short: 'Ripe berries soaked and skinned for a smooth, earthy heat that disappears into pale sauces.',
    description:
      'Fully ripe red berries are soaked in running spring water, the skins rubbed away and the white ' +
      'cores sun-dried. The result is a mellow, musky heat — essential for white sauces, soups and ' +
      'Asian stir-fries.',
    origin: 'Wayanad, Kerala',
    notes: ['Earthy', 'Musky', 'Smooth heat'],
    uses: 'Béchamel, mashed potato, hot & sour soup, fish.',
    theme: { pouch: '#EFE8D2', ink: '#193F34', accent: '#F2652A', fill: 'white-pepper' },
    variants: [
      { label: '100g', grams: 100, price: 260, mrp: 310, stock: 70 },
      { label: '250g', grams: 250, price: 620, mrp: 750, stock: 45 },
      { label: '500g', grams: 500, price: 1180, mrp: 1420, stock: 25 }
    ]
  },
  {
    slug: 'green-pepper',
    name: 'Green Pepper',
    variant: 'Whole · Dehydrated',
    category: 'pepper',
    badge: 'New',
    heat: 2,
    short: 'Picked young and gently dried to lock in a fresh, herbal snap. Bright, grassy, lively.',
    description:
      'Young green berries are blanched and low-temperature dehydrated so they keep their colour and ' +
      'fresh aroma. Lighter heat with a herbaceous lift — crush into butters, marinades and Thai curries.',
    origin: 'Wayanad, Kerala',
    notes: ['Fresh herbs', 'Green apple', 'Light heat'],
    uses: 'Green pepper sauce, curries, compound butter, pickles.',
    theme: { pouch: '#ABFC79', ink: '#193F34', accent: '#F2652A', fill: 'green-pepper' },
    variants: [
      { label: '100g', grams: 100, price: 280, mrp: 340, stock: 60 },
      { label: '250g', grams: 250, price: 650, mrp: 790, stock: 30 }
    ]
  },
  {
    slug: 'crushed-black-pepper',
    name: 'Crushed Black Pepper',
    variant: 'Coarse grind · Fresh milled',
    category: 'pepper',
    badge: null,
    heat: 5,
    short: 'Our bold Wayanad pepper, cracked coarse in small batches for maximum aroma.',
    description:
      'We crack bold black pepper in small weekly batches and pack it the same day, so the oils that ' +
      'make pepper smell like pepper are still there when you open the pouch.',
    origin: 'Wayanad, Kerala',
    notes: ['Sharp', 'Aromatic', 'Lingering heat'],
    uses: 'Rubs, pepper fry, pasta, roasted vegetables.',
    theme: { pouch: '#8A3B1E', ink: '#FCEBD2', accent: '#ABFC79', fill: 'crushed' },
    variants: [
      { label: '100g', grams: 100, price: 170, mrp: 210, stock: 100 },
      { label: '250g', grams: 250, price: 399, mrp: 480, stock: 80 },
      { label: '500g', grams: 500, price: 760, mrp: 920, stock: 40 }
    ]
  },
  {
    slug: 'green-cardamom-8mm',
    name: 'Green Cardamom',
    variant: 'Bold 8mm+ · AGEB',
    category: 'cardamom',
    badge: 'Premium',
    heat: 1,
    short: 'Plump, parrot-green 8mm pods bursting with sticky black seeds and sweet eucalyptus aroma.',
    description:
      'Grown under the shade canopy of the Western Ghats and cured in small batches to keep their vivid ' +
      'green. Only 8mm+ bold pods with unsplit shells are selected — the grade spice merchants keep for ' +
      'themselves.',
    origin: 'Wayanad & Idukki, Kerala',
    notes: ['Eucalyptus', 'Lemon', 'Floral sweetness'],
    uses: 'Chai, biryani, payasam, coffee, baking.',
    theme: { pouch: '#2F7D4F', ink: '#F8F5E4', accent: '#ABFC79', fill: 'cardamom' },
    variants: [
      { label: '50g', grams: 50, price: 320, mrp: 380, stock: 90 },
      { label: '100g', grams: 100, price: 599, mrp: 720, stock: 70 },
      { label: '250g', grams: 250, price: 1450, mrp: 1750, stock: 40 },
      { label: '500g', grams: 500, price: 2799, mrp: 3390, stock: 20 }
    ]
  },
  {
    slug: 'green-cardamom-7mm',
    name: 'Everyday Cardamom',
    variant: '7–8mm · Kitchen grade',
    category: 'cardamom',
    badge: null,
    heat: 1,
    short: 'The same Kerala aroma at an everyday price — for chai drinkers who go through a lot of it.',
    description:
      'Graded 7–8mm with the same careful curing as our bold pods. Ideal for daily chai, masalas and ' +
      'anything you grind, where pod size matters less than flavour.',
    origin: 'Wayanad & Idukki, Kerala',
    notes: ['Sweet', 'Herbal', 'Warm'],
    uses: 'Masala chai, garam masala, kheer, cookies.',
    theme: { pouch: '#D9EFC4', ink: '#193F34', accent: '#2F7D4F', fill: 'cardamom' },
    variants: [
      { label: '100g', grams: 100, price: 480, mrp: 560, stock: 80 },
      { label: '250g', grams: 250, price: 1150, mrp: 1380, stock: 50 },
      { label: '500g', grams: 500, price: 2200, mrp: 2650, stock: 30 }
    ]
  },
  {
    slug: 'wild-long-pepper',
    name: 'Wild Long Pepper',
    variant: 'Thippali · Whole catkins',
    category: 'pepper',
    badge: 'Rare',
    heat: 4,
    short: 'The ancient pepper of the Romans — sweet, smoky heat from forest-grown thippali catkins.',
    description:
      'Collected from forest edges around Wayanad, long pepper was the spice of choice long before black ' +
      'pepper. Sweeter and more complex, with notes of nutmeg and smoke. Grind or simmer whole.',
    origin: 'Forest-grown, Wayanad',
    notes: ['Nutmeg', 'Smoke', 'Sweet heat'],
    uses: 'Braises, mulled drinks, Ayurvedic tonics, chocolate.',
    theme: { pouch: '#5A3E2B', ink: '#F8F5E4', accent: '#F2652A', fill: 'long-pepper' },
    variants: [
      { label: '50g', grams: 50, price: 220, mrp: 260, stock: 40 },
      { label: '100g', grams: 100, price: 399, mrp: 480, stock: 30 }
    ]
  },
  {
    slug: 'wayanad-robusta-coffee',
    name: 'Wayanad Robusta',
    variant: 'Coffee · Filter grind',
    category: 'coffee',
    badge: 'From our estate',
    heat: 0,
    short: 'Shade-grown Wayanad robusta, medium-dark roast — chocolatey, bold and made for filter coffee.',
    description:
      'Grown under pepper vines and silver oak on the same Wayanad slopes as our spices. Roasted medium-' +
      'dark and ground for South Indian filter, French press or moka pot. Low acid, big body.',
    origin: 'Wayanad, Kerala · Shade grown',
    notes: ['Dark chocolate', 'Toasted nuts', 'Low acidity'],
    uses: 'South Indian filter, French press, moka pot, cold brew.',
    theme: { pouch: '#3B2418', ink: '#F8F5E4', accent: '#F2652A', fill: 'coffee' },
    variants: [
      { label: '250g', grams: 250, price: 380, mrp: 450, stock: 80 },
      { label: '500g', grams: 500, price: 720, mrp: 860, stock: 50 },
      { label: '1kg', grams: 1000, price: 1350, mrp: 1650, stock: 25 }
    ]
  }
];
