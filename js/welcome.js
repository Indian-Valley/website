// What a phone sees first. If there's an app for it, that's a page that takes them there unless they'd rather
// stay in the browser. If there isn't one yet, it's a line at the top of the website that says so.
import { appIsSoon, BENEFITS, phone } from './getTheApp.js'
import { html, useEffect, useState } from './lib/preact.js'
import { STORES } from './settings.js'
import { device } from './storage.js'
import { rainFood, useSecretTaps } from './surprises.js'
import { Button, Icon, IconButton } from './ui.js'

const HOUR = 60 * 60 * 1000
const STAYS_FOR = 12 * HOUR // for the rest of the evening, and then it asks again
const JUST_OPENED = HOUR / 2

// Search engines look at websites as a phone too, and would only find the store.
const isRobot = /bot|crawl|spider|lighthouse/i.test(navigator.userAgent)

const since = name => Date.now() - (device.get(name) ?? 0)
const isStaying = () => since('stayed') < STAYS_FOR
const stayHere = () => device.set('stayed', Date.now())

/** Whether to show them the app first. Not if they've already chosen to stay here. */
export const shouldOfferApp = () => phone !== null && !appIsSoon && !isRobot && !isStaying()

const FOOD = ['curry', 'naan', 'rice', 'tandoori', 'masala', 'drink']
const ANGLES = [215, 165, 121, 60, 13, 324] // degrees clockwise from the right, leaving the top free

/** The logo on a photo that ends in a curve, with plates of food floating around it. */
export function Picture() {
    const tapped = useSecretTaps(rainFood)
    return html`
        <div class="welcome-picture">
            <div class="welcome-photo"></div>
            <div class="welcome-logo" onClick=${tapped}>
                ${FOOD.map((food, i) => html`
                    <span key=${food} class="plate" style=${`--x: ${Math.cos(ANGLES[i] * Math.PI / 180)}; --y: ${Math.sin(ANGLES[i] * Math.PI / 180)}; --i: ${i}`}>
                        <img src=${`/images/food/${food}.webp`} width="36" height="36" alt=""/>
                    </span>`)}
                <img class="welcome-mark" src="/images/logo.webp" width="230" height="230" alt="Indian Valley"/>
            </div>
        </div>`
}

const COUNTDOWN = 5 // seconds

/**
 * Opens the app's page in the App Store or on Google Play after a few seconds. `onStay` is called if they'd
 * rather order in the browser, and without it they can't. Coming back from the store doesn't send them there again.
 */
export function OfferApp({ onStay }) {
    const { name, icon, url } = STORES[phone]
    const [seconds, setSeconds] = useState(() => since('store-opened') < JUST_OPENED? null : COUNTDOWN)

    const openStore = () => {
        device.set('store-opened', Date.now())
        setSeconds(null)
    }

    useEffect(() => {
        if (seconds === null) return
        if (seconds === 0) {
            openStore()
            location.href = url
            return
        }
        const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
        return () => clearTimeout(timer)
    }, [seconds])

    const stay = () => {
        stayHere()
        onStay()
    }

    return html`
        <main class="welcome">
            <${Picture}/>
            <div class="welcome-words">
                <h1 class="display">It’s better in the app</h1>
                <ul class="welcome-list">
                    ${BENEFITS.map(([icon, title]) => html`<li key=${title}><${Icon} name=${icon} size=${20}/>${title}</li>`)}
                </ul>
                <div class="stack">
                    <${Button} href=${url} icon=${icon} title=${`Open ${phone === 'ios'? 'the App Store' : name}`} onClick=${openStore}/>
                    ${onStay && html`<${Button} variant="soft" title="Stay in the browser" onClick=${stay}/>`}
                </div>
                <p class="small">${seconds === null? onStay && 'You can order here too, without an account.' : `Opening ${phone === 'ios'? 'the App Store' : name} in ${seconds}…`}</p>
            </div>
        </main>`
}

/** Tells a phone without an app that there's going to be one, until they close it. */
export function AppIsSoon() {
    const [open, setOpen] = useState(() => appIsSoon !== null && !isStaying())
    const close = () => {
        stayHere()
        setOpen(false)
    }
    return open && html`
        <aside class="soon">
            <div class="soon-row page">
                <img src="/images/logo.webp" width="44" height="44" alt=""/>
                <span class="fill"><span class="label">${appIsSoon}</span><span class="small">Until then, you can order here</span></span>
                <${IconButton} name="close" label="Close" size=${32} onClick=${close}/>
            </div>
        </aside>`
}
