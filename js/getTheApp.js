// Points, live tracking and ordering again are only in the app, so the website says so wherever it helps.
import { html, useState } from './lib/preact.js'
import { STORES } from './settings.js'
import { Button, classes, Icon, Sheet } from './ui.js'

const agent = navigator.userAgent
const isIPhone = /iPhone|iPod/.test(agent)
const isIPad = /iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1) // it says it's a Mac, but no Mac has a touchscreen

/** The store for the phone or tablet this is, 'ios' or 'android', or null on a computer. */
export const phone = isIPhone || isIPad? 'ios' : /Android/.test(agent)? 'android' : null

/** What to say on a phone or tablet that can't have the app yet. Null on the ones that can, and on a computer. */
export const appIsSoon = phone && !STORES[phone].launched? `Our ${phone === 'android'? 'Android' : isIPad? 'iPad' : 'iPhone'} app is coming soon` : null

export const BENEFITS = [
    ['star-circle', '10 points for every £1', 'Every 500 takes £5 off an order'],
    ['moped', 'Follow your order live', 'From the kitchen to your door'],
    ['history', 'Order again in one tap', 'Your favourites and addresses are saved']
]

/** What an order would earn in the app: 10 points for every whole pound. */
export const pointsFor = subtotal => Math.floor(subtotal / 100) * 10

/** The App Store or Google Play on a phone, whichever it has. Both on a computer. */
export const StoreButtons = ({ onFill, class: extra }) => html`
    <div class=${classes('stores', extra)}>
        ${(phone? [phone] : Object.keys(STORES)).map(store => {
            const { name, icon, url, launched } = STORES[store]
            const words = launched? (store === 'ios'? 'Download on the' : 'Get it on') : `Coming soon to${store === 'ios'? ' the' : ''}`
            const content = html`<${Icon} name=${icon} size=${26}/><span><small>${words}</small>${name}</span>`
            const look = classes('store', onFill && 'store-on-fill', !launched && 'store-soon')
            return launched?
                html`<a key=${store} class=${look} href=${url}>${content}</a>` :
                html`<span key=${store} class=${look}>${content}</span>`
        })}
    </div>`

/** For computers: a phone that scans this comes to this website, which takes it to the right store. */
export const AppCode = () => !phone && html`
    <figure class="code">
        <img src="/images/app-qr.svg" width="120" height="120" alt="QR code for the Indian Valley app"/>
        <figcaption>Scan with your phone</figcaption>
    </figure>`

export const Benefits = () => html`
    <ul class="benefits">
        ${BENEFITS.map(([icon, title, text]) => html`
            <li key=${title}>
                <span class="benefit-icon"><${Icon} name=${icon}/></span>
                <span><span class="label">${title}</span><span class="small">${text}</span></span>
            </li>`)}
    </ul>`

/** The section about the app on the home page. */
export const AppPanel = () => html`
    <section class="app-panel" id="app">
        <div class="app-words">
            <p class="eyebrow">The Indian Valley app</p>
            <h2 class="display">Hungry often?</h2>
            <p>You can order here without an account. In the app you get more out of every order.</p>
            <${Benefits}/>
            <div class="app-links"><${AppCode}/><${StoreButtons} onFill/></div>
        </div>
        <div class="app-phone"><img src="/images/app.webp" width="560" height="1217" loading="lazy" alt="The app’s home page, showing an order on its way"/></div>
    </section>`

/**
 * Something that leads to the app, like a button. On a phone it opens the store. On a computer it opens a
 * panel with a code to scan. `children` gets what to put on it: { href } or { onClick }.
 */
export function AppLink({ children }) {
    const [open, setOpen] = useState(false)
    if (phone) return children({ href: STORES[phone].url })
    return html`
        ${children({ onClick: () => setOpen(true) })}
        <${Sheet} title="Get the app" open=${open} width=${440} onClose=${() => setOpen(false)}>
            <${Benefits}/>
            <${AppCode}/>
            <${StoreButtons}/>
        <//>`
}

export const AppButton = props => html`
    <${AppLink}>${link => html`<${Button} title="Get the app" icon="cellphone" variant="soft" ...${props} ...${link}/>`}<//>`
