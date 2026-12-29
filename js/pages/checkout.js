import { costRows, costsOf, useLines } from '../basket.js'
import { CardForm } from '../cardForm.js'
import { BasketLines, PausedNotice } from '../dishes.js'
import { openPage } from '../frame.js'
import { appIsSoon, AppLink, pointsFor } from '../getTheApp.js'
import { html, useEffect, useRef, useState } from '../lib/preact.js'
import { money } from '../menu.js'
import { checkShop, NeedsShop } from '../needsShop.js'
import { OPENING_TIME, orderTimes } from '../orderTimes.js'
import { finishPayment, orderPlaced, SendingOrder } from '../placeOrder.js'
import { showDialog } from '../popups.js'
import { ask, Refusal } from '../server.js'
import { PHONE_LINK, RESTAURANT } from '../settings.js'
import { visit } from '../storage.js'
import { useMedia } from '../store.js'
import { Button, Card, ChoiceRow, ChoiceTile, classes, Costs, Empty, Field, Message, Notice, Row } from '../ui.js'

// ── What they fill in ──

const NOTHING_YET = {
    type: '', // 'Delivery' or 'Collection'
    line1: '', line2: '', town: '', postcode: '', directions: '',
    isASAP: true, time: '',
    name: '', tel: '', email: '', notes: '',
    payment: '' // 'CASH' or 'CARD'
}

/** Kept while the tab is open, so that going back to the menu doesn't lose it. */
function useAnswers() {
    const [answers, setAnswers] = useState(() => ({ ...NOTHING_YET, ...visit.get('checkout') }))
    const change = changes => setAnswers(current => {
        const changed = { ...current, ...changes }
        visit.set('checkout', changed)
        return changed
    })
    return [answers, change]
}

/** Kept up to date, so "as soon as possible" is still right after a while on this page. */
function useOrderTimes() {
    const [times, setTimes] = useState(() => orderTimes())
    useEffect(() => {
        const timer = setInterval(() => setTimes(orderTimes()), 30_000)
        return () => clearInterval(timer)
    }, [])
    return times
}

/** "br52ra" -> "BR5 2RA", or null if it isn't a whole postcode. */
function tidyPostcode(typed) {
    const [, area, rest] = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/.exec(typed.toUpperCase().replace(/\s/g, '')) ?? []
    return area? `${area} ${rest}` : null
}

/** Whether the restaurant delivers to a postcode: true, false, or null while that isn't known. */
function useDeliversTo(postcode) {
    const [answer, setAnswer] = useState({ postcode: null, delivers: null })
    useEffect(() => {
        if (!postcode) return
        let changed = false
        ask(`/guests/delivers-to/${encodeURIComponent(postcode)}`)
            .then(({ delivers }) => { if (!changed) setAnswer({ postcode, delivers }) })
            .catch(err => console.error('Failed to check the postcode', err)) // it's checked again with the order
        return () => { changed = true }
    }, [postcode])
    return answer.postcode === postcode? answer.delivers : null
}

// The same rules as on the server.
const isPhone = typed => /^(?:0|\+44)\d{9,10}$/.test(typed.replace(/[^0-9+]/g, '').replace(/^00/, '+').replace(/^\+440/, '+44'))
const isEmail = typed => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(typed)

/** What still has to be filled in or put right, from top to bottom: [[field, what to say], ...]. */
function findMissing({ answers, accepting, time, postcode, delivers, card }) {
    const empty = name => !answers[name].trim()
    return [
        !accepting && ['notice', 'We’re not taking orders at the moment'],
        !answers.type && ['type', 'Choose delivery or collection'],
        ...(answers.type === 'Delivery'? [
            empty('line1') && ['line1', 'Enter your house number and street'],
            empty('town') && ['town', 'Enter your town'],
            empty('postcode')? ['postcode', 'Enter your postcode'] :
            !postcode? ['postcode', 'Check your postcode'] :
            delivers === false && ['postcode', `Sorry, we don’t deliver to ${postcode}`]
        ] : []),
        !time && ['time', 'Choose a time'],
        empty('name') && ['name', 'Enter your name'],
        empty('tel')? ['tel', 'Enter your phone number'] : !isPhone(answers.tel) && ['tel', 'Enter a UK phone number'],
        !empty('email') && !isEmail(answers.email.trim()) && ['email', 'Check your email address'],
        !answers.payment && ['payment', 'Choose how to pay'],
        answers.payment === 'CARD' && !card && ['payment', 'Waiting for the card form']
    ].filter(Boolean)
}

/** Takes them to one of those. It's a text box, or a group of choices. */
function showField(name) {
    const field = document.getElementById(name)
    const box = field?.matches('input')? field : field?.querySelector('input')
    box?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

// ── Page ──

function CheckoutPage() {
    const lines = useLines()

    // 'form', then 'paying' (which still shows the form, as the card details are in it) or 'sending'
    const [stage, setStage] = useState('form')

    // Somebody who paid by card may never have reached the page after this one, for instance because they
    // lost their signal or refreshed. Then their order is waiting to be placed.
    const [checking, setChecking] = useState(() => visit.get('paying') !== null)

    const leave = order => {
        setStage('sending') // the basket is about to be empty, and this page would say so
        orderPlaced(order)
        location.replace('order-placed.html')
    }

    useEffect(() => {
        if (!checking) return
        finishPayment(visit.get('paying'))
            .then(order => order? leave(order) : setChecking(false))
            .catch(() => setChecking(false)) // the server looks into it again before it takes another payment
    }, [])

    if (stage === 'sending') return html`<${SendingOrder}/>`
    if (checking) return html`<${Message} icon="credit-card-outline" busy title="One moment" text="We’re checking your last payment."/>`

    return html`
        <div class="checkout page">
            <div class="checkout-top">
                <${Button} small variant="plain" icon="chevron-left" title="Menu" href="menu.html"/>
                <h1 class="display">Checkout</h1>
            </div>
            <${NeedsShop}>${shop => lines.length > 0?
                html`<${Checkout} shop=${shop} lines=${lines} stage=${stage} setStage=${setStage} onPlaced=${leave}/>` :
                html`<${Empty} icon="basket-outline" title="Your basket is empty" text="Add something from the menu first." action=${{ title: 'See the menu', href: 'menu.html' }}/>`}
            <//>
        </div>`
}

function Checkout({ shop, lines, stage, setStage, onPlaced }) {
    const wide = useMedia('(min-width: 900px)')
    const times = useOrderTimes()

    const [answers, change] = useAnswers()
    const { type, isASAP, payment } = answers
    const isDelivery = type === 'Delivery'
    const paysByCard = payment === 'CARD'

    const time = isASAP? times.asap : times.later.includes(answers.time)? answers.time : null
    const postcode = tidyPostcode(answers.postcode)
    const delivers = useDeliversTo(isDelivery? postcode : null)

    const costs = costsOf(lines, shop.fees, { isDelivery, isCollection: type === 'Collection', paysCash: payment === 'CASH' })

    const [card, setCard] = useState(null) // Stripe's form, once it's there
    const [cardOpened, setCardOpened] = useState(paysByCard)

    // ── What's missing ──

    const missing = findMissing({ answers, accepting: shop.accepting, time, postcode, delivers, card })
    const [tried, setTried] = useState(false) // to order with something missing
    const [left, setLeft] = useState([]) // the fields they've been in

    // Nobody wants to be told off for a phone number they're still typing.
    const problem = name => {
        const found = missing.find(([field]) => field === name)?.[1]
        const show = tried || (name in answers && answers[name] !== '' && left.includes(name)) || (name === 'postcode' && delivers === false)
        return show? found : undefined
    }

    const field = name => ({
        id: name,
        name,
        value: answers[name],
        error: problem(name),
        onText: text => change({ [name]: text }),
        onBlur: () => setLeft(fields => [...fields, name])
    })

    // ── Placing the order ──

    const order = () => {
        const { name, tel, email, notes, line1, line2, town, directions } = answers
        if (!visit.get('attempt')) visit.set('attempt', crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`)
        return {
            attempt: visit.get('attempt'), // the server places each of these once, however often it's sent
            name, tel, email, notes,
            items: lines.map(({ id, quantity }) => ({ id, quantity })),
            total: costs.total,
            is_delivery: isDelivery,
            address: isDelivery? { line1, line2, town, postcode, directions } : undefined,
            is_asap: isASAP,
            target_time: time
        }
    }

    const payInCash = async () => {
        setStage('sending')

        // They may have tried to pay by card before, and changed their mind. As long as it isn't known
        // whether that went through, they mustn't order again.
        const earlier = visit.get('paying')
        const paid = earlier && await finishPayment(earlier).catch(err => {
            if (err.status !== 404) throw err // that's for a payment that doesn't exist any more
        })
        return paid ?? (await ask('/guests/orders', order())).order
    }

    /** Resolves to null if they still have to fill something in, or closed Apple Pay. */
    const payByCard = async () => {
        setStage('paying')

        // This has to come first. A browser only opens Apple Pay or Google Pay straight after a tap.
        const { error: mistake } = await card.elements.submit()
        if (mistake) {
            document.getElementById('payment').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
            return null
        }

        const { payment, order: alreadyPlaced } = await ask('/guests/payments', { ...order(), previous: visit.get('paying') ?? undefined })
        if (alreadyPlaced) return alreadyPlaced // an earlier try had gone through after all
        visit.set('paying', payment)

        const { error } = await card.stripe.confirmPayment({
            elements: card.elements,
            clientSecret: payment.secret,
            confirmParams: { return_url: new URL('order-placed.html', location.href).href }
        })

        // Once it's paid for, Stripe goes to that page. So something is wrong, and it's either their card, or
        // something that may have happened after the money moved.
        if (['card_error', 'validation_error'].includes(error.type)) throw new Refusal(error.message)
        const placed = await finishPayment(payment)
        if (!placed) throw new Refusal('The payment didn’t go through. Please try again.')
        return placed
    }

    const placing = useRef(false) // so that a double tap can't be two orders

    const place = async () => {
        setTried(true)
        if (missing.length > 0) return showField(missing[0][0])
        if (placing.current) return
        placing.current = true
        try {
            const placed = await (paysByCard? payByCard() : payInCash())
            if (placed) return onPlaced(placed)
        } catch (err) {
            console.error('Failed to place the order', err)
            const refused = err instanceof Refusal
            showDialog({
                icon: 'alert-circle-outline',
                tone: 'danger',
                title: refused? 'Your order wasn’t placed' : 'Your order didn’t go through',
                text: refused? err.message :
                    `Please check your connection and try again. ${paysByCard? 'You won’t pay twice.' : 'It won’t be placed twice.'} Or call us on ${RESTAURANT.phone}.`,
                actions: refused? undefined : [{ title: 'OK' }, { title: 'Call us', icon: 'phone', variant: 'soft', href: PHONE_LINK }]
            })
            if (refused) checkShop({ again: true }) // it may be because of a price or a dish that has changed
        }
        placing.current = false
        setStage('form')
    }

    // ── Drawing it ──

    const day = times.tomorrow? 'tomorrow' : 'today'

    const aboutCash = isDelivery? 'Pay the driver' :
                      costs.missing === 0? '10% off when you collect' :
                      type === ''? 'Pay when you get it' :
                      costs.hasSetMeal? 'Set meals aren’t part of the 10% off' :
                      `Spend ${money(costs.missing)} more for 10% off`

    const notice = !shop.accepting? html`<${PausedNotice} id="notice"/>` :
        times.closed && html`
        <${Notice} icon="door-closed" title="We’re closed right now">
            You can still order, and we’ll have it ready after we open at\u00a0${OPENING_TIME}${times.tomorrow && ' tomorrow'}.
        <//>`

    const points = pointsFor(costs.subtotal)
    const summary = html`
        <div class="checkout-sums">
            ${points > 0 && !appIsSoon && html`
                <${AppLink}>${link => html`
                    <div class="nudge"><${Row} icon="star-circle" tone="gold" title=${`Worth ${points} points in the app`} subtitle="Every 500 takes £5 off an order" external ...${link}/></div>`}
                <//>`}
            <${Costs} costs=${costRows(costs, isDelivery)} total=${costs.total}/>
            ${costs.delivery > 0 && html`<p class="small">Add ${money(shop.fees.freeDeliveryFrom - costs.subtotal)} more for free delivery.</p>`}
        </div>`

    const hint = missing.length > 0 && html`<p class="small hint">${missing[0][1]}</p>`
    const button = html`<${Button} title=${paysByCard? `Pay ${money(costs.total)}` : 'Place order'} loading=${stage === 'paying'} onClick=${place}/>`

    // The cards stay in the same place whatever the layout. Turning a tablet would otherwise start them
    // again, and lose the card details that are being typed in.
    return html`
        <div class="checkout-columns" inert=${stage === 'paying'}>
            <form class="checkout-form" novalidate onSubmit=${event => event.preventDefault()}>
                ${notice}

                <${Card} title="How would you like it?">
                    <${Choices} id="type" label="Delivery or collection" problem=${problem('type')} class="tiles">
                        <${ChoiceTile} name="type" icon="moped" title="Delivery" subtitle="To your door" selected=${isDelivery} onSelect=${() => change({ type: 'Delivery' })}/>
                        <${ChoiceTile} name="type" icon="food-takeout-box" title="Collection" subtitle="From the restaurant" selected=${type === 'Collection'} onSelect=${() => change({ type: 'Collection' })}/>
                    <//>
                    ${isDelivery && html`
                        <div class="fields">
                            <${Field} label="House number and street" autocomplete="address-line1" autocapitalize="words" maxlength="100" ...${field('line1')}/>
                            <${Field} label="Flat, building or area" optional autocomplete="address-line2" autocapitalize="words" maxlength="100" ...${field('line2')}/>
                            <div class="pair">
                                <${Field} label="Town" autocomplete="address-level2" autocapitalize="words" maxlength="100" ...${field('town')}/>
                                <${Field} label="Postcode" autocomplete="postal-code" autocapitalize="characters" autocorrect="off" spellcheck=${false} maxlength="10"
                                          hint=${delivers? 'We deliver to you' : undefined} ...${field('postcode')}/>
                            </div>
                            <${Field} label="Directions for the driver" optional multiline placeholder="The bell is broken, please knock" autocomplete="off" maxlength="250" ...${field('directions')}/>
                        </div>`}
                    ${type === 'Collection' && html`
                        <div class="collect-from">
                            <${Row} icon="map-marker-outline" title=${RESTAURANT.street} subtitle=${`${RESTAURANT.town}, ${RESTAURANT.postcode}`} href=${RESTAURANT.map} target="_blank" external/>
                        </div>`}
                <//>

                <${Card} title="When?">
                    <${Choices} id="when" label="When" class="stack">
                        <${ChoiceRow} name="when" icon="clock-fast" title=${times.closed? 'As soon as we open' : 'As soon as possible'}
                                      subtitle=${`Around ${times.asap}${times.closed? ` ${day}` : ''}`} selected=${isASAP} onSelect=${() => change({ isASAP: true })}/>
                        ${times.later.length > 0 && html`
                            <${ChoiceRow} name="when" icon="clock-outline" title="Choose a time"
                                          subtitle=${isASAP || !time? `Up to ${times.later.at(-1)} ${day}` : `${time} ${day}`} selected=${!isASAP} onSelect=${() => change({ isASAP: false })}/>`}
                    <//>
                    ${!isASAP && html`
                        <${Choices} id="time" label="Time" problem=${problem('time')} class="times">
                            ${times.later.map(later => html`
                                <label class=${classes('chip', later === time && 'chosen')} key=${later}>
                                    <input type="radio" name="time" checked=${later === time} onChange=${() => change({ time: later })}/>${later}
                                </label>`)}
                        <//>`}
                <//>

                <${Card} title="Your details" subtitle="So we can reach you about this order">
                    <div class="fields">
                        <${Field} label="Name" icon="account-outline" autocomplete="name" autocapitalize="words" maxlength="60" ...${field('name')}/>
                        <${Field} label="Phone number" icon="phone-outline" type="tel" autocomplete="tel" placeholder="07700 900123" maxlength="20" ...${field('tel')}/>
                        <${Field} label="Email" optional icon="email-outline" type="email" autocomplete="email" hint="If you’d like a receipt" maxlength="254" ...${field('email')}/>
                        <${Field} label="Notes for the kitchen" optional multiline placeholder="Allergies, extra spicy, no onions..." autocomplete="off" maxlength="250" ...${field('notes')}/>
                    </div>
                <//>

                ${!wide && html`<${Card} title="Your order" flush><${BasketLines}/>${summary}<//>`}

                <${Card} title="How would you like to pay?">
                    <${Choices} id="payment" label="Cash or card" problem=${problem('payment')} class="tiles">
                        <${ChoiceTile} name="payment" icon="cash" title="Cash" subtitle=${aboutCash} selected=${payment === 'CASH'} onSelect=${() => change({ payment: 'CASH' })}/>
                        <${ChoiceTile} name="payment" icon="credit-card-outline" title="Card" subtitle="Pay now, securely" selected=${paysByCard}
                                       onSelect=${() => { setCardOpened(true); change({ payment: 'CARD' }) }}/>
                    <//>
                    ${cardOpened && html`<${CardForm} total=${costs.total} hidden=${!paysByCard} onReady=${setCard}/>`}
                <//>

                <p class="small terms">
                    By ordering you agree to our <a href="/terms.html" target="_blank">terms and conditions</a>.
                    Our <a href="/privacy.html" target="_blank">privacy policy</a> says what we do with your details.
                </p>
            </form>

            ${wide && html`
                <aside class="card basket-panel" aria-label="Your order">
                    <div class="basket-top"><h2 class="title fill">Your order</h2></div>
                    <div class="basket-lines"><${BasketLines}/></div>
                    ${summary}
                    <div class="basket-end">${hint}${button}</div>
                </aside>`}
        </div>

        ${!wide && html`
            <div class="checkout-bar">
                ${hint}
                <div class="checkout-bar-row">
                    <p><span class="caption">Total</span><span class="title amount">${money(costs.total)}</span></p>
                    ${button}
                </div>
            </div>`}`
}

/** A group of choices, with what's wrong with it underneath. */
const Choices = ({ id, label, problem, class: extra, children }) => html`
    <div id=${id} role="radiogroup" aria-label=${label} aria-invalid=${problem? 'true' : undefined} aria-describedby=${problem? `${id}-about` : undefined}>
        <div class=${extra}>${children}</div>
        ${problem && html`<p id=${`${id}-about`} class="small danger problem">${problem}</p>`}
    </div>`

// Going back to this page can bring it back exactly as it was left, in the middle of paying.
window.addEventListener('pageshow', event => { if (event.persisted) location.reload() })

openPage(CheckoutPage, { quiet: true })
