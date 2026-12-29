// Paying by card, with Apple Pay or with Google Pay, in a form of Stripe's. The card number is typed into
// their part of the page, so it never comes near this website or the server.
import { html, useEffect, useRef, useState } from './lib/preact.js'
import { ask } from './server.js'
import { RESTAURANT } from './settings.js'
import { useMedia } from './store.js'
import { Button, Icon, Loading } from './ui.js'

// It has to come from Stripe themselves. This version goes with the one that the server uses.
const SCRIPT = 'https://js.stripe.com/basil/stripe.js'

const addScript = src => new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.onload = resolve
    script.onerror = () => {
        script.remove()
        reject(new Error(`${src} didn't load`))
    }
    document.head.append(script)
})

let stripe = null

/** Only downloaded once somebody wants to pay by card. */
async function loadStripe() {
    if (!stripe) {
        const [{ data }] = await Promise.all([ask('/stripe/keys'), window.Stripe || addScript(SCRIPT)])
        stripe ??= window.Stripe(data.publishableKey, { locale: 'en-GB' })
    }
    return stripe
}

/** Makes the form look like the fields around it, with the colours from styles.css. */
function appearance() {
    const styles = getComputedStyle(document.documentElement)
    const colour = name => styles.getPropertyValue(`--${name}`).trim()
    const field = { backgroundColor: colour('field'), border: `1px solid ${colour('hairline')}`, boxShadow: 'none' }
    const chosen = { backgroundColor: colour('accent-soft'), borderColor: colour('accent'), color: colour('text'), boxShadow: 'none' }

    return {
        theme: 'stripe',
        variables: {
            colorPrimary: colour('accent'),
            colorBackground: colour('card'),
            colorText: colour('text'),
            colorTextSecondary: colour('muted'),
            colorTextPlaceholder: colour('muted'),
            colorDanger: colour('danger'),
            iconColor: colour('muted'),
            fontFamily: styles.getPropertyValue('--font'),
            fontSizeBase: '16px',
            fontSizeSm: '15px',
            borderRadius: '14px',
            gridRowSpacing: '16px',
            gridColumnSpacing: '12px'
        },
        rules: {
            '.Label': { fontWeight: '600', marginBottom: '6px', color: colour('text') },
            '.Input': { ...field, padding: '14px' },
            '.Input:focus': { borderColor: colour('accent'), boxShadow: `0 0 0 1px ${colour('accent')}` },
            '.Input--invalid': { borderColor: colour('danger'), boxShadow: 'none' },
            '.Tab': field,
            '.Tab:hover': { color: colour('text') },
            '.Tab--selected, .Tab--selected:hover, .Tab--selected:focus': chosen,
            '.TabLabel--selected': { color: colour('text') },
            '.TabIcon--selected': { fill: colour('accent') }
        }
    }
}

/**
 * `onReady` gets { stripe, elements } once it can be filled in, and null when it can't. `total` is in pence.
 */
export function CardForm({ total, hidden, onReady }) {
    const place = useRef(null)
    const elements = useRef(null)
    const [tries, setTries] = useState(1)
    const [stage, setStage] = useState('loading') // then 'ready' or 'failed'
    const dark = useMedia('(prefers-color-scheme: dark)')

    useEffect(() => {
        let gone = false
        const fail = err => {
            console.error('Failed to load the card form', err)
            if (!gone) setStage('failed')
        }

        setStage('loading')
        loadStripe().then(stripe => {
            if (gone) return
            elements.current = stripe.elements({ mode: 'payment', amount: total, currency: 'gbp', appearance: appearance() })
            const form = elements.current.create('payment', {
                layout: 'tabs',
                business: { name: RESTAURANT.name }, // or Apple Pay shows whose Stripe account it is
                defaultValues: { billingDetails: { address: { country: 'GB' } } },
                wallets: { link: 'never' } // it asks for more details, to save cards for other websites
            })
            form.on('ready', () => {
                setStage('ready')
                onReady({ stripe, elements: elements.current })
            })
            form.on('loaderror', ({ error }) => fail(error))
            form.mount(place.current)
        }).catch(fail)

        return () => {
            gone = true
            onReady(null)
            elements.current?.getElement('payment')?.destroy()
            elements.current = null
        }
    }, [tries])

    useEffect(() => { elements.current?.update({ amount: total }) }, [total])
    useEffect(() => { elements.current?.update({ appearance: appearance() }) }, [dark])

    return html`
        <div class="card-form" hidden=${hidden}>
            ${stage === 'loading' && html`<${Loading} text="Getting the card form"/>`}
            ${stage === 'failed' && html`
                <div class="empty">
                    <p class="muted">The card form didn’t load. Please check your connection.</p>
                    <${Button} small icon="refresh" title="Try again" onClick=${() => setTries(tries + 1)}/>
                </div>`}
            <div class=${stage !== 'ready' && 'waiting'} ref=${place}></div>
            ${stage === 'ready' && html`
                <p class="small card-note"><${Icon} name="lock-outline" size=${16}/>Your card details go straight to Stripe, who take the payment for us.</p>`}
        </div>`
}
