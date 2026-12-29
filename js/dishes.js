// Dishes with their price and buttons, wherever they're listed.
import { addToBasket, basket, countOf, itemCount, removeFromBasket, subtotalOf, useLines } from './basket.js'
import { html, useState } from './lib/preact.js'
import { displayName, money, optionLabel, toBasketItem } from './menu.js'
import { useStore } from './store.js'
import { dishAdded } from './surprises.js'
import { classes, Icon, Notice, Stepper } from './ui.js'

export function BasketStepper({ item, size }) {
    const count = countOf(useStore(basket), item.id)
    return html`<${Stepper} count=${count} name=${displayName(item.name)} size=${size}
                            onAdd=${() => dishAdded(item, addToBasket(item))}
                            onRemove=${() => removeFromBasket(item)}/>`
}

const Words = ({ dish, price }) => html`
    <span class="fill">
        <span class="label">${displayName(dish.name)}</span>
        <span class="small price">${price}</span>
        ${dish.description && html`<span class="small">${dish.description}</span>`}
    </span>`

/** A dish with its price and + and − buttons. Dishes that come in several kinds open up to list them. */
export const Dish = ({ dish }) => dish.options? html`<${DishWithOptions} dish=${dish}/>` : html`
    <div class="dish">
        <${Words} dish=${dish} price=${money(toBasketItem(dish).price)}/>
        <${BasketStepper} item=${toBasketItem(dish)}/>
    </div>`

function DishWithOptions({ dish }) {
    const [open, setOpen] = useState(false)
    const lines = useStore(basket)

    const options = dish.options.map(option => ({ label: optionLabel(option), item: toBasketItem(dish, option) }))
    const inBasket = options.reduce((total, { item }) => total + countOf(lines, item.id), 0)

    const prices = options.map(({ item }) => item.price)
    const cheapest = Math.min(...prices)
    const price = `${Math.max(...prices) > cheapest? 'from ' : ''}${money(cheapest)} · ${options.length} choices`

    return html`
        <div>
            <button type="button" class="dish" aria-expanded=${open} onClick=${() => setOpen(!open)}>
                <${Words} dish=${dish} price=${price}/>
                <span class="toggle">${inBasket > 0 && !open?
                    html`<span class="label" aria-label=${`${inBasket} in your basket`}>${inBasket}</span>` :
                    html`<${Icon} name=${open? 'chevron-up' : 'chevron-down'} size=${20}/>`}</span>
            </button>
            ${open && html`
                <div class="options">
                    ${options.map(({ label, item }) => html`
                        <div class="option" key=${item.id}>
                            <span class="label fill">${label}</span>
                            <span class="label amount">${money(item.price)}</span>
                            <${BasketStepper} item=${item}/>
                        </div>`)}
                </div>`}
        </div>`
}

/** What's in the basket so far, one line per dish. */
export const BasketLines = () => html`
    <div class="divided">
        ${useLines().map(({ quantity, ...item }) => html`
            <div class="dish" key=${item.id}>
                <span class="fill">
                    <span class="label">${displayName(item.name)}</span>
                    <span class="small amount">${money(item.price * quantity)}${quantity > 1 && ` · ${money(item.price)} each`}</span>
                </span>
                <${BasketStepper} size=${32} item=${item}/>
            </div>`)}
    </div>`

/** Leads to checkout. It stays at the bottom of the screen once there's something in the basket. */
export function BasketPill({ class: extra }) {
    const lines = useLines()
    const count = itemCount(lines)
    return count > 0 && html`
        <div class=${classes('pill-place', extra)}>
            <a class="pill-button heading" href="checkout.html">
                <span class="pill-count label">${count}<span class="hidden"> in your basket,</span></span>
                <span class="fill">Checkout</span>
                <span class="amount">${money(subtotalOf(lines))}</span>
                <${Icon} name="chevron-right"/>
            </a>
        </div>`
}

export const AllergyNotice = () => html`
    <${Notice} icon="alert-outline" title="Food allergies">
        Please tell us about any allergy or intolerance before you order: call or email us, or use the notes at checkout.
    <//>`

/** For when staff have paused new orders. */
export const PausedNotice = props => html`
    <${Notice} icon="pause-circle-outline" tone="danger" title="We’re not taking orders at the moment" ...${props}>Please try again a little later.<//>`
