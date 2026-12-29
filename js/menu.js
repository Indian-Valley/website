import { everySpelling, nearlyIncludes } from './spelling.js'

// A picture for each category, matched on a word in its name. Anything new gets the last one.
const CATEGORY_ICONS = [
    [/starter/i, 'food-drumstick'],
    [/chef/i, 'chef-hat'],
    [/special/i, 'star-four-points'],
    [/tandoori/i, 'grill'],
    [/biryani/i, 'pot-mix'],
    [/masala/i, 'pot-steam'],
    [/jalfr/i, 'chili-hot'],
    [/kor?rai/i, 'fire'],
    [/passanda/i, 'fruit-grapes'],
    [/balti/i, 'bowl-mix'],
    [/traditional/i, 'silverware-variant'],
    [/sauce/i, 'pot'],
    [/vegetable/i, 'leaf'],
    [/english/i, 'french-fries'],
    [/rice/i, 'rice'],
    [/naan|bread/i, 'bread-slice'],
    [/set meal/i, 'food-takeout-box'],
    [/drink/i, 'bottle-soda'],
    [/extra/i, 'shaker'],
    [/./, 'silverware-fork-knife']
]

// Categories by their id.
const MAINS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const SET_MEALS = 18

const SMALL_WORDS = ['and', 'for', 'in', 'of', 'or', 'the', 'with']

const tidy = name => name.trim().replace(/\s+/g, ' ')

/** All money on the website is in pence, so that it adds up exactly. 1050 -> "£10.50" */
export const money = pence => `£${(pence / 100).toFixed(2)}`

/** The menu is written in capitals, which suits the kitchen. "KING PRAWN KORMA" -> "King Prawn Korma" */
export function displayName(name) {
    return tidy(name).split(' ').map((word, i) => {
        if (/\d/.test(word)) return word // sizes: (330ml), (1.25L)
        const lower = word.toLowerCase()
        if (i > 0 && SMALL_WORDS.includes(lower)) return lower
        return lower.replace(/[a-z]/, letter => letter.toUpperCase())
    }).join(' ')
}

const fullName = (dish, option) => tidy([option?.prefix, dish.name, option?.suffix].filter(Boolean).join(' '))

/** What goes in the basket for a dish, or for one of its options (chicken, lamb, side, main...). */
export function toBasketItem(dish, option) {
    return {
        id: option? `${dish.id}.${option.id}` : String(dish.id),
        name: dish.orderName ?? fullName(dish, option),
        price: Math.round((Number(dish.price) + Number(option?.price_modifier ?? 0)) * 100),
        setMeal: dish.category === SET_MEALS // they're left out of the offers
    }
}

/** "Chicken", "Side", "With Naan": just the part of the name that the options differ in. */
export function optionLabel(option) {
    const label = displayName([option.prefix, option.suffix].filter(Boolean).join(' ').replace(/[()]/g, ''))
    return label.replace(/^with\b/, 'With')
}

/** The menu in order, from what the server has: [{ id, slug, title, description, icon, dishes }]. */
export function buildMenu(categories, allDishes) {
    // A few dishes are both a starter and a main, at different prices. Orders show a dish by its
    // name, so those need their category in it to tell which one it was.
    const counts = {}
    for (const { name } of allDishes) counts[tidy(name)] = (counts[tidy(name)] ?? 0) + 1

    return categories
        .map(({ id, name, description }) => ({
            id,
            slug: name.toLowerCase().replace(/[^a-z]+/g, '-'),
            title: name,
            description,
            icon: CATEGORY_ICONS.find(([word]) => word.test(name))[1],
            dishes: allDishes
                .filter(({ category }) => category === id)
                .map(dish => counts[tidy(dish.name)] > 1? { ...dish, orderName: `${tidy(dish.name)} (${name.toUpperCase()})` } : dish)
        }))
        .filter(({ dishes }) => dishes.length > 0)
        .sort((a, b) => a.id - b.id)
}

/** Everything that can be ordered, once for each kind it comes in: { item, icon, description, category }. */
export const everyDish = menu => menu.flatMap(({ dishes, icon, title }) => dishes.flatMap(dish => (dish.options ?? [undefined]).map(option => ({
    item: toBasketItem(dish, option),
    icon,
    description: dish.description,
    category: title
}))))

export const everyMain = menu => everyDish(menu.filter(({ id }) => MAINS.includes(id)))

/** Everything that can go in a basket, by its id there. */
export const everyItem = menu => new Map(everyDish(menu).map(({ item }) => [item.id, item]))

/**
 * The part of the menu that matches a search, including the names of options ("lamb korma"). Any
 * usual spelling will do, and if nothing matches it looks for dishes that nearly do.
 */
export function searchMenu(menu, search) {
    const words = search.toUpperCase().split(/\s+/).filter(Boolean)

    const find = matches => menu
        .map(category => ({
            ...category,
            dishes: category.dishes.filter(dish => (dish.options ?? [undefined]).some(option => {
                const name = everySpelling(fullName(dish, option))
                return words.every(word => matches(name, word))
            }))
        }))
        .filter(category => category.dishes.length > 0)

    const found = find((name, word) => name.includes(word))
    return found.length > 0? found : find((name, word) => name.includes(word) || nearlyIncludes(name, word))
}
