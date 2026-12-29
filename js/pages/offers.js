import { COLLECTION_OFFER } from '../basket.js'
import { BasketPill } from '../dishes.js'
import { openPage } from '../frame.js'
import { AppCode, StoreButtons } from '../getTheApp.js'
import { html, useEffect } from '../lib/preact.js'
import { refreshShop, shop } from '../shop.js'
import { useStore } from '../store.js'
import { Card, Icon, IconTile } from '../ui.js'

const HOW_IT_WORKS = [
    ['shopping', 'Order in the app', 'Delivery or collection'],
    ['star-circle', 'Earn 10 points for every £1', 'Added as soon as you order'],
    ['gift-outline', 'Spend them at checkout', 'Every 500 points takes £5 off']
]

function Offers() {
    const open = useStore(shop)
    useEffect(() => { refreshShop() }, [])

    const offers = [
        {
            icon: 'moped',
            colours: 'lagoon',
            title: 'Free delivery',
            text: `On orders of £${(open?.fees.freeDeliveryFrom ?? 1500) / 100} or\u00a0more.`,
            note: 'Taken off for you at checkout'
        },
        {
            icon: 'cash',
            colours: 'sky',
            title: `${COLLECTION_OFFER.percent}% off collection`,
            text: `When you collect and pay cash, on orders of £${COLLECTION_OFFER.from / 100}\u00a0or\u00a0more.`,
            note: 'Taken off for you at checkout. Set meals aren’t included.'
        },
        {
            icon: 'silverware-variant',
            colours: 'berry',
            title: 'Banquet nights',
            text: 'Wednesdays and Sundays: popadom and chutney, starter, main, side dish, and rice or naan, from\u00a0£18.95.',
            note: 'Dine in only. King prawn, mixed grill, lamb chops and salmon cost £3 extra.'
        }
    ]

    return html`
        <div class="offers-page page">
            <h1 class="display">Offers and rewards</h1>
            <ul class="offers">
                ${offers.map(({ icon, colours, title, text, note }) => html`
                    <li key=${title} class=${`offer offer-${colours}`}>
                        <${Icon} name=${icon} size=${150} class="watermark"/>
                        <span class="offer-icon"><${Icon} name=${icon} size=${26}/></span>
                        <div class="fill">
                            <h2 class="display">${title}</h2>
                            <p>${text}</p>
                        </div>
                        <p class="small">${note}</p>
                    </li>`)}
            </ul>
            <div class="rewards">
                <${Card}>
                    <div class="rewards-words">
                        <span class="star"><${IconTile} name="star-circle" tone="gold" size=${64}/></span>
                        <div>
                            <p class="eyebrow">Valley Rewards</p>
                            <h2 class="display">Points, only in the app</h2>
                        </div>
                    </div>
                    <p class="muted">Create a free account in the app, and every order you place there earns points towards money off the next one.</p>
                    <div class="app-links">
                        <${AppCode}/>
                        <${StoreButtons}/>
                    </div>
                <//>
                <${Card} title="How it works">
                    <ul class="steps">
                        ${HOW_IT_WORKS.map(([icon, title, text]) => html`
                            <li key=${title}>
                                <${IconTile} name=${icon} tone="gold"/>
                                <span><span class="label">${title}</span><span class="small">${text}</span></span>
                            </li>`)}
                    </ul>
                <//>
            </div>
            <${BasketPill} class="on-narrow"/>
        </div>`
}

openPage(Offers, { offerApp: true })
