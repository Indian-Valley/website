// What shows up over a page: messages, questions, and the odd shower of naan. <Popups/> draws them.
import { html, useEffect, useMemo, useRef } from './lib/preact.js'
import { createStore, useReducedMotion, useStore } from './store.js'
import { Button, Icon, IconTile } from './ui.js'

const TOAST_TIME = 4000 // ms

let count = 0
const toast = createStore(null), dialog = createStore(null), shower = createStore(null)

/** A message that drops in from the top for a moment. */
export const showToast = message => toast.set({ key: ++count, ...message })

/** A message that waits for an answer. `actions`: what each Button needs, and it closes after any of them. */
export const showDialog = message => dialog.set({ key: ++count, ...message })

/** Drops things down the page for a moment: 'food', 'naan', 'chilli' or 'confetti'. */
export const startShower = kind => shower.set({ key: ++count, kind })

export function Popups() {
    const question = useStore(dialog), falling = useStore(shower)
    const reducedMotion = useReducedMotion()
    return html`
        <${Toast}/>
        ${question && html`<${Dialog} ...${question} key=${question.key}/>`}
        ${falling && !reducedMotion && html`<${Shower} ...${falling} key=${falling.key}/>`}`
}

function Toast() {
    const message = useStore(toast)

    useEffect(() => {
        if (!message) return
        const timer = setTimeout(() => toast.set(null), TOAST_TIME)
        return () => clearTimeout(timer)
    }, [message])

    // Always there, so that a screen reader notices when something appears in it.
    return html`
        <div class="toasts" role="status">
            ${message && html`
                <div class="toast" key=${message.key}>
                    <${IconTile} name=${message.icon ?? 'check'} tone=${message.tone}/>
                    <div class="fill">
                        <p class="heading">${message.title}</p>
                        ${message.text && html`<p class="small">${message.text}</p>`}
                    </div>
                </div>`}
        </div>`
}

function Dialog({ icon, tone, title, text, actions = [{ title: 'OK' }] }) {
    const element = useRef(null)
    useEffect(() => { element.current.showModal() }, [])
    const close = () => element.current.close()

    return html`
        <dialog class="sheet" ref=${element} style="--width: 400px" aria-label=${title} onClose=${() => dialog.set(null)}
                onClick=${event => { if (event.target === element.current) close() }}>
            <div class="sheet-panel question">
                <${IconTile} name=${icon} tone=${tone} size=${60}/>
                <div>
                    <h2 class="title">${title}</h2>
                    ${text && html`<p class="muted">${text}</p>`}
                </div>
                <div class="stack">
                    ${actions.map(({ onClick, ...action }) => html`<${Button} key=${action.title} ...${action} onClick=${() => { close(); onClick?.() }}/>`)}
                </div>
            </div>
        </dialog>`
}

const PIECES = 28
const LONGEST_WAIT = 900, LONGEST_FALL = 2600 // ms

const FOOD = ['curry', 'naan', 'rice', 'tandoori', 'masala', 'drink']
const CHILLIES = [['chili-hot', '#D3263C'], ['chili-medium', '#F0562B'], ['chili-mild', '#2C8F45']]
const CONFETTI = ['#0F814E', '#E5A93B', '#1187D1', '#DB1F74', '#7B2FF0', '#F0562B']

const oneOf = list => list[Math.floor(Math.random() * list.length)]
const between = (least, most) => least + Math.random() * (most - least)

const drawing = (name, size) => html`<img src=${`/images/food/${name}.webp`} width=${size} height=${size} alt=""/>`

const DRAW = {
    food: size => drawing(oneOf(FOOD), size),
    naan: size => drawing('naan', size),
    chilli: size => {
        const [name, colour] = oneOf(CHILLIES)
        return html`<span style=${`color: ${colour}`}><${Icon} name=${name} size=${size}/></span>`
    },
    confetti: () => html`<i style=${`width: ${between(7, 11)}px; height: ${between(10, 18)}px; background: ${oneOf(CONFETTI)}`}></i>`
}

function Shower({ kind }) {
    const pieces = useMemo(() => Array.from({ length: kind === 'confetti'? PIECES * 2 : PIECES }, () => ({
        style: `left: ${between(0, 96)}%; --wait: ${between(0, LONGEST_WAIT)}ms; --time: ${between(1700, LONGEST_FALL)}ms; --turn: ${between(-540, 540)}deg; --sway: ${between(-26, 26)}px`,
        content: DRAW[kind](Math.round(between(30, 54)))
    })), [])

    useEffect(() => {
        const timer = setTimeout(() => shower.set(null), LONGEST_WAIT + LONGEST_FALL)
        return () => clearTimeout(timer)
    }, [])

    return html`<div class="shower" aria-hidden="true">${pieces.map(({ style, content }) => html`<span style=${style}>${content}</span>`)}</div>`
}
