// The restaurant's own photos of its dishes, which are in images/dishes. They go by the id of a dish on the
// menu. If it comes in several kinds the photo is of all of them, unless it says which: 666.2 is the lamb pathia.
const PHOTOS = {
    '509.1': 'popadoms',

    // Starters
    516: 'mixed-kebab',
    517: 'chicken-tikka-starter',
    518: 'lamb-tikka-starter',
    521: 'tikka-roll',
    522: 'tikka-roll',
    524: 'tandoori-chicken-starter',
    526: 'king-prawn-puri',
    527: 'king-prawn',
    528: 'garlic-king-prawn',
    529: 'aloo-chaat',
    533: 'potato-chop',
    534: 'onion-bhaji',
    535: 'lamb-samosa',
    536: 'punjabi-samosa',
    537: 'vegetable-samosa',
    540: 'sheek-kebab-starter',
    542: 'reshmi-kebab',

    // Main courses
    546: 'bengal-roast-chicken',
    548: 'nawabi-lamb',
    555: 'rezala',
    556: 'rezala',
    559: 'chicken-makkani',
    567: 'chilli-masala',
    568: 'chilli-masala',
    575: 'king-prawn-joydha',
    576: 'hariyali-chicken',
    584: 'mojadar-chicken',
    586: 'lamb-khodu',
    592: 'lamb-tikka',
    601: 'sheek-kebab',
    605: 'paneer-shaslik',
    606: 'biryani',
    615: 'veg-biryani',
    618: 'tikka-masala',
    628: 'special-jalfrezi',
    631: 'jalfrezi',
    '664.8': 'vegetable-curry',
    '665.8': 'vegetable-bhuna',
    666: 'pathia',
    '666.2': 'lamb-pathia',
    667: 'dansak',

    // Vegetable and English dishes
    '686.1': 'mixed-vegetable-curry',
    '686.2': 'vegetable-curry',
    687: 'bombay-aloo',
    692: 'brinjal-bhaji',
    694: 'mushroom-bhaji',
    697: 'saag-bhaji',
    704: 'chana-masala',
    709: 'nuggets-and-chips',
    714: 'spicy-doner',

    // Rice and bread
    719: 'plain-rice',
    720: 'special-rice',
    721: 'keema-rice',
    722: 'tikka-rice',
    728: 'oriental-rice',
    729: 'mushroom-rice',
    733: 'onion-rice',
    734: 'coconut-rice',
    736: 'plain-naan',
    739: 'chilli-naan',
    741: 'peshwari-naan',
    742: 'garlic-naan',
    743: 'cheese-naan'
}

/** The photo of something that goes in the basket, or null if there isn't one. */
export function photoOf({ id }) {
    const name = PHOTOS[id] ?? PHOTOS[id.split('.')[0]]
    return name? `/images/dishes/${name}.webp` : null
}
