import { costRows } from '../basket.js'
import { openPage } from '../frame.js'
import { AppCode, appIsSoon, Benefits, pointsFor, StoreButtons } from '../getTheApp.js'
import { html, useEffect, useState } from '../lib/preact.js'
import { displayName, money } from '../menu.js'
import { dueTime } from '../orderTimes.js'
import { finishPayment, orderPlaced, SendingOrder } from '../placeOrder.js'
import { startShower } from '../popups.js'
import { PHONE_LINK, RESTAURANT } from '../settings.js'
import { pence } from '../shop.js'
import { visit } from '../storage.js'
import { Badge, Button, Card, Costs, Message, Row } from '../ui.js'

// Stripe comes here once a card has been charged, with the payment in the address. It's kept for this tab
// instead, so that it isn't in anyone's history.
const address = new URLSearchParams(location.search)
if (address.has('payment_intent')) {
    visit.set('paying', { id: address.get('payment_intent'), secret: address.get('payment_intent_client_secret') })
    history.replaceState(null, '', location.pathname)
}

const WAITS = [0, 2000, 5000] // ms before each time it asks the server

function PlacedPage() {
    const [order, setOrder] = useState(() => visit.get('order'))
    const [stage, setStage] = useState(() => visit.get('paying')? 'checking' : 'done') // or 'unpaid', or 'unsure'

    const check = async () => {
        setStage('checking')
        for (const wait of WAITS) {
            await new Promise(resolve => setTimeout(resolve, wait))
            try {
                const paidFor = await finishPayment(visit.get('paying'))
                if (!paidFor) return setStage('unpaid')
                orderPlaced(paidFor)
                setOrder(paidFor)
                return setStage('done')
            } catch (err) {
                console.error('Failed to finish the order', err)
            }
        }
        setStage('unsure')
    }

    useEffect(() => { if (stage === 'checking') check() }, [])

    const call = variant => html`<${Button} icon="phone" title="Call us" variant=${variant} href=${PHONE_LINK}/>`

    return stage === 'checking'? html`<${SendingOrder}/>` :
           stage === 'unpaid'? html`
               <${Message} icon="credit-card-outline" tone="danger" title="Your payment didn’t go through"
                           text="Nothing has been ordered, and you haven’t paid anything. Your basket is still here.">
                   <${Button} title="Back to checkout" href="checkout.html"/>
                   ${call('soft')}
               <//>` :
           stage === 'unsure'? html`
               <${Message} icon="emoticon-sad-outline" tone="danger" title="We couldn’t confirm your order"
                           text=${`You may already have paid, so please don’t order again yet. Check again, or call us on ${RESTAURANT.phone} and we’ll sort it out.`}>
                   <${Button} icon="refresh" title="Check again" onClick=${check}/>
                   ${call('soft')}
               <//>` :
           html`<${Placed} order=${order}/>`
}

function Placed({ order }) {
    useEffect(() => {
        if (!visit.get('celebrate')) return // they've come back to have another look
        visit.forget('celebrate')
        startShower('confetti')
    }, [])

    const { is_delivery: isDelivery, address, items, other, payment_method } = order
    const total = pence(order.total_price)
    const subtotal = pence(other.Subtotal)
    const costs = { subtotal, service: pence(other['Service Fee']), delivery: pence(other['Delivery Fee']), discount: pence(other.Discounts) }
    const due = dueTime(order)

    const { method, last4, wallet } = other.Payment ?? {}
    const paidWith = [wallet, method && `${method} ending in ${last4}`].filter(Boolean).join(', ')

    return html`
        <div class="placed page">
            <section class="thanks">
                <${Badge} icon="pot-steam" tone="onFill" size=${104}/>
                <div class="thanks-words">
                    <h1 class="display">Thank you!</h1>
                    <p>${order.is_asap && !due.closed? 'We’ve got your order and we’re getting started.' : 'We’ve got your order and we’ll have it ready for you.'}</p>
                </div>
                <p class="thanks-time"><span class="small">${isDelivery? 'With you' : 'Ready to collect'}${!order.is_asap && ' at'}</span><span class="title">${due.text}</span></p>
            </section>

            <div class="placed-summary">
                <${Card} title="Your order" right=${html`<span class="small">#${order.id}</span>`} flush>
                    <div class="divided placed-rows">
                        ${isDelivery?
                            html`<${Row} icon="moped" title=${`Delivery to ${address.line1}`} subtitle=${[address.line2, address.town, address.postcode].filter(Boolean).join(', ')}/>` :
                            html`<${Row} icon="food-takeout-box" title="Collection" subtitle=${`${RESTAURANT.street}, ${RESTAURANT.town}`} href=${RESTAURANT.map} external/>`}
                        ${payment_method === 'CARD'?
                            html`<${Row} icon="credit-card-outline" title=${`${money(total)} paid`} subtitle=${paidWith || 'Nothing left to pay'}/>` :
                            html`<${Row} icon="cash" title=${`${money(total)} to pay in cash`} subtitle=${isDelivery? 'Please have it ready for the driver' : 'When you collect'}/>`}
                    </div>
                    <ul class="placed-items">
                        ${items.map(({ name, quantity, price }) => html`
                            <li key=${name}><span class="label amount">${quantity} ×</span><span class="fill">${displayName(name)}</span><span class="amount">${money(pence(price) * quantity)}</span></li>`)}
                    </ul>
                    <div class="checkout-sums"><${Costs} costs=${costRows(costs, isDelivery)} total=${total}/></div>
                <//>
                <${Card} flush>
                    <${Row} icon="phone-outline" title="Something not right?" subtitle=${`Call us on ${RESTAURANT.phone}`} href=${PHONE_LINK} external/>
                <//>
                <${Card} icon="star-circle" tone="gold" title=${appIsSoon ?? 'Next time, order in the app'}
                         subtitle=${`This order would ${appIsSoon? 'earn' : 'have earned'} ${pointsFor(subtotal)} points${appIsSoon? ' there' : ''}`}>
                    <${Benefits}/>
                    <div class="app-links"><${AppCode}/><${StoreButtons}/></div>
                <//>
                <${Button} variant="plain" title="Back to the home page" href="./"/>
            </div>
        </div>`
}

if (visit.get('paying') || visit.get('order')) openPage(PlacedPage, { quiet: true })
else location.replace('./') // there's nothing to see here without an order
