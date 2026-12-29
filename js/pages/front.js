// The front of the website until the restaurant is ready for orders: the app is coming soon. The website that
// takes orders is in the testing folder until then.
import { LEGAL } from '../frame.js'
import { appIsSoon, BENEFITS, phone, StoreButtons } from '../getTheApp.js'
import { html, render } from '../lib/preact.js'
import { Popups } from '../popups.js'
import { PHONE_LINK, RESTAURANT, STORES } from '../settings.js'
import { Button, Icon } from '../ui.js'
import { OfferApp, Picture } from '../welcome.js'

const allSoon = Object.values(STORES).every(({ launched }) => !launched)

const Front = () => html`
    <main class="welcome">
        <${Picture}/>
        <div class="welcome-words">
            <h1 class="display">${appIsSoon ?? (allSoon? 'Our app is coming soon' : 'Get our app')}</h1>
            <ul class="welcome-list">
                ${BENEFITS.map(([icon, title]) => html`<li key=${title}><${Icon} name=${icon} size=${20}/>${title}</li>`)}
            </ul>
            <${StoreButtons} class="welcome-stores"/>
            <div class="stack">
                <${Button} variant="soft" icon="phone" title=${`Call us on ${RESTAURANT.phone}`} href=${PHONE_LINK}/>
            </div>
            <p class="small">${RESTAURANT.hours}<br/>${RESTAURANT.street}, ${RESTAURANT.town}, ${RESTAURANT.postcode}</p>
        </div>
        <nav class="welcome-links small" aria-label="Help">
            ${LEGAL.map(([href, title]) => html`<a key=${href} href=${href}>${title}</a>`)}
        </nav>
    </main>`

const hasApp = phone && STORES[phone].launched
render(html`${hasApp? html`<${OfferApp}/>` : html`<${Front}/>`}<${Popups}/>`, document.getElementById('site'))
