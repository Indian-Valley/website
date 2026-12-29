// What every page has around it, and how a page gets started.
import { basket, itemCount, itemsText } from './basket.js'
import { AppButton, appIsSoon, AppLink } from './getTheApp.js'
import { html, render, useErrorBoundary, useState } from './lib/preact.js'
import { Popups } from './popups.js'
import { PHONE_LINK, RESTAURANT } from './settings.js'
import { useStore } from './store.js'
import { rainFood, tellSecret, useSecretTaps } from './surprises.js'
import { Button, IconButton, Message, Row, Sheet } from './ui.js'
import { AppIsSoon, OfferApp, shouldOfferApp } from './welcome.js'

const ABOUT_APP = 'Earn points and follow your orders'
const PAGES = [['menu.html', 'Menu', 'silverware-fork-knife'], ['offers.html', 'Offers', 'ticket-percent']]

// The address can be "/menu.html" or just "/menu".
const here = location.pathname.split('/').pop().replace(/\.html$/, '')
const isHere = page => page.replace(/\.html$/, '') === here
const isHome = here === '' || here === 'index'

function Logo() {
    const tapped = useSecretTaps(rainFood)
    return html`
        <a class="logo" href="./" onClick=${event => { if (isHome) { event.preventDefault(); tapped() } }}>
            <picture>
                <source srcset="/images/logo-wide-dark.webp" media="(prefers-color-scheme: dark)"/>
                <img src="/images/logo-wide.webp" width="240" height="36" alt="Indian Valley"/>
            </picture>
        </a>`
}

function BasketButton() {
    const count = itemCount(useStore(basket))
    return html`
        <${IconButton} name="shopping" label=${`Basket, ${itemsText(count)}`} href="checkout.html" class="basket-button">
            ${count > 0 && html`<span class="count">${count}</span>`}
        <//>`
}

/** `quiet` is only the logo and a way to call: for checkout, so that nothing gets in the way of ordering, and for the pages outside of it. */
export function Header({ quiet }) {
    const [open, setOpen] = useState(false)
    return html`
        <header class="header">
            <div class="header-row page">
                <${Logo}/>
                ${quiet? html`<div class="header-end"><${Button} small variant="soft" icon="phone" title="Call us" href=${PHONE_LINK}/></div>` : html`
                    <nav class="links" aria-label="Main">
                        ${PAGES.map(([href, title]) => html`<a key=${href} href=${href} aria-current=${isHere(href)? 'page' : undefined}>${title}</a>`)}
                    </nav>
                    <div class="header-end">
                        ${!appIsSoon && html`<span class="on-wide"><${AppButton} small/></span>`}
                        <${BasketButton}/>
                        <span class="on-narrow"><${IconButton} name="menu" label="More" onClick=${() => setOpen(true)}/></span>
                    </div>
                    <${Sheet} title="Indian Valley" open=${open} onClose=${() => setOpen(false)}>
                        <nav class="divided sheet-rows" aria-label="More">
                            ${PAGES.map(([href, title, icon]) => html`<${Row} key=${href} icon=${icon} title=${title} href=${href}/>`)}
                            ${appIsSoon? html`<${Row} icon="cellphone" title=${appIsSoon} subtitle=${ABOUT_APP}/>` : html`
                                <${AppLink}>${link => html`<${Row} icon="cellphone" title="Get the app" subtitle=${ABOUT_APP} external ...${link}/>`}<//>`}
                            <${Row} icon="phone-outline" title="Call us" subtitle=${RESTAURANT.phone} href=${PHONE_LINK} external/>
                            <${Row} icon="map-marker-outline" title="Find us" subtitle=${`${RESTAURANT.street}, ${RESTAURANT.town}`} href=${RESTAURANT.map} external/>
                            <${Row} icon="information-outline" title="Support" href="/support.html"/>
                        </nav>
                    <//>`}
            </div>
        </header>`
}

export const LEGAL = [['/support.html', 'Support'], ['/terms.html', 'Terms and conditions'], ['/privacy.html', 'Privacy policy'], ['/delete-account.html', 'Delete your account']]

export function Footer() {
    const tapped = useSecretTaps(tellSecret, 7)
    return html`
        <footer class="footer">
            <div class="footer-columns page">
                <div>
                    <h2 class="heading">Indian Valley</h2>
                    <p class="muted">${RESTAURANT.about}</p>
                </div>
                <div>
                    <h2 class="eyebrow">Visit us</h2>
                    <a href=${RESTAURANT.map}>${RESTAURANT.street}, ${RESTAURANT.town}, ${RESTAURANT.postcode}</a>
                    <p>${RESTAURANT.hours}</p>
                </div>
                <div>
                    <h2 class="eyebrow">Get in touch</h2>
                    <a href=${PHONE_LINK}>${RESTAURANT.phone}</a>
                    <a href=${`mailto:${RESTAURANT.email}`}>${RESTAURANT.email}</a>
                    <a href=${RESTAURANT.facebook}>Facebook</a>
                </div>
                <div>
                    <h2 class="eyebrow">Help</h2>
                    ${LEGAL.map(([href, title]) => html`<a key=${href} href=${href}>${title}</a>`)}
                </div>
            </div>
            <p class="caption" onClick=${tapped}>© ${new Date().getFullYear()} Indian Valley</p>
        </footer>`
}

/** The page itself. If there's a mistake in it, this says so, as otherwise there would be nothing at all. */
function Content({ Page }) {
    const [broken] = useErrorBoundary(err => console.error('Failed to draw the page', err))
    return !broken? html`<${Page}/>` : html`
        <${Message} icon="emoticon-sad-outline" tone="danger" title="Something went wrong"
                    text=${`Please try again. If you’ve just ordered, call us on ${RESTAURANT.phone} first to see if we’ve got it.`}>
            <${Button} icon="refresh" title="Try again" onClick=${() => location.reload()}/>
            <${Button} icon="phone" title="Call us" variant="soft" href=${PHONE_LINK}/>
        <//>`
}

/** `offerApp` is for the pages where a visit can start: on a phone they begin with the app. */
function Site({ Page, offerApp, quiet }) {
    const [offering, setOffering] = useState(offerApp && shouldOfferApp())
    if (offering) return html`<${OfferApp} onStay=${() => { setOffering(false); scrollTo(0, 0) }}/><${Popups}/>`
    return html`
        <a class="skip" href="#main">Skip to the page</a>
        ${offerApp && html`<${AppIsSoon}/>`}
        <${Header} quiet=${quiet}/>
        <main id="main"><${Content} Page=${Page}/></main>
        <${Footer}/>
        <${Popups}/>`
}

/** Draws one of the pages for ordering. */
export const openPage = (Page, options) => render(html`<${Site} Page=${Page} ...${options}/>`, document.getElementById('site'))
