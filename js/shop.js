// What the restaurant sells, and on what terms. It comes from the server, and is kept on the device so that
// the next page can show it straight away.
import { buildMenu, everyItem } from './menu.js'
import { ask } from './server.js'
import { device } from './storage.js'
import { createStore } from './store.js'

/** The server has its money in pounds. */
export const pence = pounds => Math.round(Number(pounds ?? 0) * 100)

function openShop({ version, categories, dishes, values }) {
    const menu = buildMenu(categories, dishes)
    return {
        version,
        menu,
        items: everyItem(menu),
        fees: {
            service: pence(values['Service Fee']),
            delivery: pence(values['Delivery Fee']),
            freeDeliveryFrom: pence(values['Minimum Delivery'])
        },
        accepting: Number(values['Accepting Orders'] ?? 1) !== 0, // staff can pause new orders
        checked: false // whether the server has said that this is still right
    }
}

function recall() {
    try {
        return openShop(device.get('shop'))
    } catch {
        return null // the first visit, or it was saved by an older version of this website
    }
}

/** Null until there's a menu to show. */
export const shop = createStore(recall())

/** Set if there's no menu to show and the server can't be reached. */
export const shopProblem = createStore(false)

/**
 * Checks for changes, and downloads the menu again if the restaurant has changed it. `again` downloads it
 * either way, for when the server says that something on it isn't right.
 */
export async function refreshShop({ again = false } = {}) {
    shopProblem.set(false)
    try {
        const { data } = await ask('/app-data')
        const values = Object.fromEntries(data.map(({ data, value }) => [data, value]))
        const version = values['Menu Version']

        let saved = device.get('shop')
        if (again || !shop.get() || saved?.version !== version) {
            const [categories, dishes] = await Promise.all([ask('/menu/categories'), ask('/menu/items')])
            saved = { version, categories: categories.data, dishes: dishes.data }
        }
        saved = { ...saved, values }
        device.set('shop', saved)
        shop.set({ ...openShop(saved), checked: true })
    } catch (err) {
        console.error('Failed to check the menu', err)
        if (!shop.get()) shopProblem.set(true)
    }
}
