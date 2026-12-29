import { shop } from './shop.js'
import { device } from './storage.js'
import { createStore, useStore } from './store.js'

const DAY = 24 * 60 * 60 * 1000
const MOST = 99 // of one dish, the same as the server allows

/** 10% off orders that are collected and paid for in cash, from £12. Set meals are left out of it. */
export const COLLECTION_OFFER = { percent: 10, from: 1200 }

// A basket from another day would only be in the way.
function recall() {
    const saved = device.get('basket')
    return saved && Date.now() - saved.at < DAY? saved.lines : []
}

/** What's been chosen: [{ id, name, quantity }]. The names are for telling the customer what has gone from the menu. */
export const basket = createStore(recall())

basket.listen(lines => device.set('basket', { lines, at: Date.now() }))

// The same website in another tab has the same basket.
window.addEventListener('storage', ({ key }) => {
    if (key !== 'basket') return
    const lines = recall()
    if (JSON.stringify(lines) !== JSON.stringify(basket.get())) basket.set(lines)
})

export const countOf = (lines, id) => lines.find(line => line.id === id)?.quantity ?? 0

export const itemCount = lines => lines.reduce((total, { quantity }) => total + quantity, 0)

export const itemsText = count => `${count} ${count === 1? 'item' : 'items'}`

/** Puts one more of a dish in the basket. Returns how many of it there are now. */
export function addToBasket({ id, name }) {
    const count = Math.min(countOf(basket.get(), id) + 1, MOST)
    basket.set(lines => count > 1? lines.map(line => line.id === id? { ...line, quantity: count } : line) : [...lines, { id, name, quantity: 1 }])
    return count
}

export const removeFromBasket = ({ id }) => basket.set(lines => lines
    .map(line => line.id === id? { ...line, quantity: line.quantity - 1 } : line)
    .filter(({ quantity }) => quantity > 0))

export const emptyBasket = () => basket.set([])

/** Takes out whatever isn't on the menu any more, and returns the names of it. */
export function dropMissing() {
    const { items } = shop.get()
    const missing = basket.get().filter(({ id }) => !items.has(id))
    if (missing.length > 0) basket.set(lines => lines.filter(({ id }) => items.has(id)))
    return missing.map(({ name }) => name)
}

/** What's in the basket at today's prices: [{ id, name, price, setMeal, quantity }]. */
export function useLines() {
    const lines = useStore(basket)
    const open = useStore(shop)
    return open? lines.filter(({ id }) => open.items.has(id)).map(({ id, quantity }) => ({ ...open.items.get(id), quantity })) : []
}

export const subtotalOf = lines => lines.reduce((total, { price, quantity }) => total + price * quantity, 0)

/**
 * What an order comes to. The server works out the same (services/guest_service.js), and won't take the
 * order if it gets something else. `missing` is how much more there has to be for the collection offer.
 */
export function costsOf(lines, fees, { isDelivery, isCollection, paysCash }) {
    const subtotal = subtotalOf(lines)
    const inOffer = subtotalOf(lines.filter(({ setMeal }) => !setMeal))
    const missing = Math.max(0, COLLECTION_OFFER.from - inOffer)

    const service = fees.service
    const delivery = isDelivery && subtotal < fees.freeDeliveryFrom? fees.delivery : 0
    const discount = isCollection && paysCash && missing === 0? Math.round(inOffer * COLLECTION_OFFER.percent / 100) : 0

    return { subtotal, service, delivery, discount, total: subtotal + service + delivery - discount, missing, hasSetMeal: lines.some(({ setMeal }) => setMeal) }
}

/** The same as a list to show with <Costs/>. */
export const costRows = ({ subtotal, service, delivery, discount, hasSetMeal }, isDelivery) => [
    ['Subtotal', subtotal],
    isDelivery && ['Delivery', delivery || 'Free'],
    ['Service fee', service],
    discount > 0 && [`${COLLECTION_OFFER.percent}% off${hasSetMeal? ', except set meals' : ' for cash on collection'}`, discount, true]
].filter(Boolean)
