import { COLLECTION_OFFER } from '../basket.js'
import { BasketPill, BasketStepper } from '../dishes.js'
import { openPage } from '../frame.js'
import { AppPanel } from '../getTheApp.js'
import { html, useEffect, useRef, useState } from '../lib/preact.js'
import { displayName, everyDish, money } from '../menu.js'
import { LAST_ORDER_TIME, OPENING_TIME, orderTimes } from '../orderTimes.js'
import { photoOf } from '../photos.js'
import { PHONE_LINK, RESTAURANT } from '../settings.js'
import { refreshShop, shop } from '../shop.js'
import { useReducedMotion, useStore } from '../store.js'
import { Button, Icon, IconTile, Row } from '../ui.js'
import { PUNS } from '../words.js'

// ── The banner ──

const EACH_SLIDE = 5000 // ms

const SLIDES = [
    { photo: 'samosa', lead: 'Hey there!', punch: 'HUNGRY?' },
    { photo: 'curry', lead: 'Keep calm and', punch: 'CURRY ON!' },
    { photo: 'naan', lead: 'Naan-stop', punch: 'FLAVOUR!' },
    { photo: 'traditional', lead: 'Hey now, don’t', punch: 'DAAL-AY!' }
]

/** On phones the words are on the photo. Wider screens have them on a green panel beside it. */
function Hero() {
    const slides = useRef(null)
    const [index, setIndex] = useState(0)
    const [puns, setPuns] = useState({}) // for slides whose words have been tapped
    const nextPun = useRef(0)
    const [paused, setPaused] = useState(useReducedMotion())
    const busy = useRef(false) // with a finger or a mouse on it

    const goTo = slide => slides.current.scrollTo({ left: slide * slides.current.clientWidth, behavior: paused? 'auto' : 'smooth' })

    useEffect(() => {
        if (paused) return
        const timer = setInterval(() => {
            if (!busy.current && !document.hidden) goTo((index + 1) % SLIDES.length)
        }, EACH_SLIDE)
        return () => clearInterval(timer)
    }, [index, paused, puns])

    const tellPun = slide => {
        const pun = PUNS[nextPun.current++ % PUNS.length]
        setPuns(told => ({ ...told, [slide]: pun }))
    }

    const hold = held => () => { busy.current = held }

    return html`
        <section class="hero" aria-label="Welcome" onPointerEnter=${hold(true)} onPointerLeave=${hold(false)} onFocusIn=${hold(true)} onFocusOut=${hold(false)}>
            <div class="slides" ref=${slides} tabindex="0" role="group" aria-label="Pictures of our food" onScroll=${() => setIndex(Math.round(slides.current.scrollLeft / slides.current.clientWidth))}>
                ${SLIDES.map(({ photo, lead, punch }, i) => {
                    const [first, second] = puns[i] ?? [lead, punch]
                    return html`
                        <div class="slide" key=${photo} aria-hidden=${i !== index}>
                            <img src=${`/images/slides/${photo}-800.webp`} srcset=${`/images/slides/${photo}-800.webp 800w, /images/slides/${photo}-1190.webp 1190w`}
                                 sizes="(min-width: 600px) 54vw, 100vw" alt="" loading=${i === 0? 'eager' : 'lazy'} fetchpriority=${i === 0? 'high' : undefined}/>
                            <div class="slide-words" onClick=${() => tellPun(i)}>
                                <p key=${second} class=${puns[i] && 'pop'} style=${`--letters: ${second.length}`}>
                                    <span class="lead">${first}</span>
                                    <span class="punch">${second}</span>
                                </p>
                            </div>
                        </div>`
                })}
            </div>
            <div class="hero-controls">
                <a class="order-now heading" href="menu.html"><${Icon} name="silverware-fork-knife" size=${20}/>Order now</a>
                <div class="dots">
                    ${SLIDES.map(({ photo }, i) => html`
                        <button type="button" key=${photo} class=${i === index && 'now'} aria-label=${`Picture ${i + 1} of ${SLIDES.length}`} onClick=${() => goTo(i)}></button>`)}
                    <button type="button" class="pause" aria-label=${paused? 'Keep changing the picture' : 'Stop changing the picture'} onClick=${() => setPaused(!paused)}>
                        <${Icon} name=${paused? 'play' : 'pause'} size=${16}/>
                    </button>
                </div>
            </div>
        </section>`
}

// ── Good to know ──

function Facts() {
    const open = useStore(shop)
    const { closed, tomorrow } = orderTimes()

    const now = open && !open.accepting? ['pause-circle-outline', 'Not taking orders', 'Please try again a little later'] :
                closed? ['door-closed', `Open at ${OPENING_TIME}${tomorrow? ' tomorrow' : ''}`, 'You can order now for then'] :
                ['door-open', 'Open now', `Last orders at ${LAST_ORDER_TIME}`]

    const facts = [
        now,
        ['moped', 'Free delivery', `On orders of £${(open?.fees.freeDeliveryFrom ?? 1500) / 100} or more`],
        ['cash', `${COLLECTION_OFFER.percent}% off collection`, `Paying cash, from £${COLLECTION_OFFER.from / 100}`],
        ['silverware-variant', 'Banquet nights', 'Wednesdays and Sundays']
    ]

    return html`
        <ul class="facts">
            ${facts.map(([icon, title, text], i) => html`
                <li class="card" key=${i}>
                    <${IconTile} name=${icon} tone=${i === 0 && closed? 'gold' : 'accent'}/>
                    <span><span class="label">${title}</span><span class="small">${text}</span></span>
                </li>`)}
        </ul>`
}

// ── From the kitchen ──

const SHOWN = 8
const MOST_FROM_ONE_CATEGORY = 2 // or it could be all rice

const shuffled = list => list.map(value => [Math.random(), value]).sort(([a], [b]) => a - b).map(([, value]) => value)

/** A few dishes with a photo, from all over the menu: [id, photo]. They're different every time. */
function pickDishes(menu) {
    // Where one photo is of several, like the chicken and the lamb of a dish, it's the first of them.
    const byPhoto = new Map()
    for (const dish of everyDish(menu)) {
        const photo = photoOf(dish.item)
        if (photo && !byPhoto.has(photo)) byPhoto.set(photo, dish)
    }

    const counts = {}
    return shuffled([...byPhoto])
        .filter(([, { category }]) => (counts[category] = (counts[category] ?? 0) + 1) <= MOST_FROM_ONE_CATEGORY)
        .slice(0, SHOWN)
        .map(([photo, { item }]) => [item.id, photo])
}

function Favourites() {
    const open = useStore(shop)
    const picked = useRef(null) // they stay the same while the page is open, also when there's a new menu
    if (!open) return null

    picked.current ??= pickDishes(open.menu)
    const shown = picked.current.filter(([id]) => open.items.has(id))
    const count = open.menu.reduce((total, { dishes }) => total + dishes.length, 0)

    return html`
        <section>
            <div class="section-top">
                <h2 class="display">From our kitchen</h2>
                <${Button} small variant="plain" title=${`See all ${count} dishes`} iconRight="arrow-right" href="menu.html"/>
            </div>
            <ul class="favourites">
                ${shown.map(([id, photo]) => {
                    const item = open.items.get(id)
                    return html`
                        <li class="card" key=${id}>
                            <div class="favourite-photo">
                                <img class="dish-photo" src=${photo} alt="" loading="lazy"/>
                                <${BasketStepper} item=${item}/>
                            </div>
                            <p class="favourite-words">
                                <span class="label">${displayName(item.name)}</span><br/>
                                <span class="small price">${money(item.price)}</span>
                            </p>
                        </li>`
                })}
            </ul>
        </section>`
}

// ── The restaurant ──

const VisitUs = () => html`
    <section class="card visit">
        <img src="/images/restaurant-700.webp" srcset="/images/restaurant-700.webp 700w, /images/restaurant-1200.webp 1200w" sizes="(min-width: 700px) 45vw, 100vw"
             width="1200" height="800" loading="lazy" alt="The front of the restaurant"/>
        <div>
            <div class="visit-words">
                <h2 class="title">Visit us</h2>
                <p class="muted">${RESTAURANT.about}</p>
            </div>
            <div class="divided">
                <${Row} icon="clock-outline" title="Opening hours" subtitle=${RESTAURANT.hours}/>
                <${Row} icon="map-marker-outline" title=${RESTAURANT.street} subtitle=${`${RESTAURANT.town}, ${RESTAURANT.postcode}`} href=${RESTAURANT.map} external/>
                <${Row} icon="phone-outline" title=${RESTAURANT.phone} subtitle="Call us" href=${PHONE_LINK} external/>
            </div>
        </div>
    </section>`

function Home() {
    useEffect(() => { refreshShop() }, [])
    return html`
        <div class="home page">
            <h1 class="hidden">Indian Valley, Indian restaurant and takeaway in Orpington</h1>
            <${Hero}/>
            <${Facts}/>
            <${Favourites}/>
            <${AppPanel}/>
            <${VisitUs}/>
            <${BasketPill} class="on-narrow"/>
        </div>`
}

openPage(Home, { offerApp: true })
