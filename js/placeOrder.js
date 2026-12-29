// What checkout and the page after it have in common.
import { emptyBasket } from './basket.js'
import { html, useEffect, useState } from './lib/preact.js'
import { ask } from './server.js'
import { visit } from './storage.js'
import { Message } from './ui.js'
import { WHILE_SENDING } from './words.js'

/**
 * Asks the server to place the order that a card payment was for. It's only placed once, however often this
 * is asked. Resolves to the order, or to null if the payment didn't go through.
 */
export async function finishPayment({ id, secret }) {
    try {
        return (await ask('/guests/payments/finish', { id, secret })).order
    } catch (err) {
        if (err.status === 402) return null
        throw err
    }
}

/** Once an order has been placed, only the order itself is kept, for order-placed.html. */
export function orderPlaced(order) {
    visit.set('order', order)
    visit.set('celebrate', true)
    for (const name of ['checkout', 'attempt', 'paying']) visit.forget(name)
    emptyBasket()
}

const EACH = 1700 // ms

export function SendingOrder() {
    // It's usually done before the second one. On a slow connection, they show it's still going.
    const [shown, setShown] = useState(0)
    useEffect(() => {
        const timer = setInterval(() => setShown(shown => (shown + 1) % WHILE_SENDING.length), EACH)
        return () => clearInterval(timer)
    }, [])
    return html`<${Message} icon="chef-hat" busy title="Placing your order" text=${WHILE_SENDING[shown]}/>`
}
