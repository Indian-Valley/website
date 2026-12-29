import { addToBasket } from './basket.js'
import { html, useEffect, useMemo, useRef, useState } from './lib/preact.js'
import { displayName, everyMain, money } from './menu.js'
import { photoOf } from './photos.js'
import { showToast } from './popups.js'
import { useReducedMotion } from './store.js'
import { Button, classes, Icon, Sheet } from './ui.js'

const ROLL_TIME = 900, SHUFFLE_EVERY = 75, LATE = 3000 // ms

/** For anyone who can't decide: a button that picks a main course. */
export function SurpriseMe({ menu }) {
    const [open, setOpen] = useState(false)
    const close = () => setOpen(false)
    return html`
        <${Button} small variant="onFill" icon="dice-5" title="Surprise me" onClick=${() => setOpen(true)}/>
        <${Sheet} title="Can’t decide?" open=${open} width=${420} onClose=${close}><${Dice} menu=${menu} onDone=${close}/><//>`
}

const wait = time => new Promise(resolve => setTimeout(resolve, time))

/** Resolves to the photo of a dish once it can be shown, or to nothing if there isn't one or it's too slow. */
function loadPhoto(item) {
    const photo = photoOf(item)
    if (!photo) return null
    const image = new Image()
    image.src = photo
    return Promise.race([image.decode().then(() => photo, () => null), wait(LATE)])
}

function Dice({ menu, onDone }) {
    const reducedMotion = useReducedMotion()
    const mains = useMemo(() => everyMain(menu), [menu])
    const [pick, setPick] = useState(mains[0])
    const [photo, setPhoto] = useState(null)
    const [rolling, setRolling] = useState(true)
    const shuffling = useRef(null)

    const another = last => {
        const others = mains.filter(main => main !== last)
        return others[Math.floor(Math.random() * others.length)] ?? last
    }

    // What it lands on is decided at the start, so that the photo can come while it's rolling.
    const roll = async () => {
        const result = another(pick)
        if (!result) return
        setRolling(true)
        setPick(result)
        if (!reducedMotion) shuffling.current = setInterval(() => setPick(another), SHUFFLE_EVERY)

        const [photo] = await Promise.all([loadPhoto(result.item), wait(ROLL_TIME)])
        clearInterval(shuffling.current)
        setPick(result)
        setPhoto(photo)
        setRolling(false)
    }

    useEffect(() => {
        roll()
        return () => clearInterval(shuffling.current)
    }, [])

    const add = () => {
        addToBasket(pick.item)
        showToast({ icon: pick.icon, title: 'Good choice!', text: `${displayName(pick.item.name)} is in your basket.` })
        onDone()
    }

    if (!pick) return null

    return html`
        <div class="dice">
            <div class="dice-top">
                ${photo && !rolling?
                    html`<img class="dish-photo landed" src=${photo} alt=""/>` :
                    html`<span class=${classes('die', rolling? 'die-rolling' : 'landed')}><${Icon} name=${rolling? 'dice-5' : pick.icon} size=${56}/></span>`}
            </div>
            <div class=${classes('dice-words', rolling && 'faded')} aria-live="polite" aria-busy=${rolling}>
                <p class="title">${displayName(pick.item.name)}</p>
                <p class="label price">${money(pick.item.price)}</p>
                <p class="small">${pick.description ?? pick.category}</p>
            </div>
            <div class="stack">
                <${Button} title="Add to basket" icon="basket-plus-outline" disabled=${rolling} onClick=${add}/>
                <${Button} title="Roll again" icon="dice-5-outline" variant="soft" disabled=${rolling} onClick=${roll}/>
            </div>
        </div>`
}
