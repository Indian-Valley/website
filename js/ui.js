// The pieces that every page is made of. They look and behave like the ones in the app (components/ui).
import ICONS from './lib/icons.js'
import { html, useEffect, useId, useRef } from './lib/preact.js'
import { money } from './menu.js'

/** Joins class names, leaving out the ones that don't apply. */
export const classes = (...names) => names.filter(Boolean).join(' ')

export const Icon = ({ name, size = 22, class: extra }) => html`
    <svg class=${classes('icon', extra)} width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><path d=${ICONS[name]}/></svg>`

/** An icon on a soft rounded tile. `tone`: accent, gold, danger or plain. */
export const IconTile = ({ name, tone = 'accent', size = 40 }) => html`
    <span class=${`tile tone-${tone}`} style=${`--size: ${size}px`}><${Icon} name=${name} size=${Math.round(size * 0.52)}/></span>`

/** A big round icon for pages about one thing. `busy` makes it pulse. */
export const Badge = ({ icon, tone = 'accent', busy, size = 128 }) => html`
    <span class=${classes('badge', `tone-${tone}`, busy && 'badge-busy')} style=${`--size: ${size}px`}><${Icon} name=${icon} size=${size / 2}/></span>`

/**
 * variant: primary (the main action), soft (secondary), plain (text only), or onFill for one that's on a
 * photo or a coloured card. With an `href` it's a link that looks like a button.
 */
export function Button({ title, icon, iconRight, variant = 'primary', small, loading, disabled, href, class: extra, ...props }) {
    const size = small? 18 : 20
    const look = classes('button', `button-${variant}`, small && 'button-small', extra)
    const content = loading? html`<span class="spinner" role="img" aria-label="Loading"></span>` : html`
        ${icon && html`<${Icon} name=${icon} size=${size}/>`}
        <span>${title}</span>
        ${iconRight && html`<${Icon} name=${iconRight} size=${size}/>`}`

    return href?
        html`<a class=${look} href=${href} ...${props}>${content}</a>` :
        html`<button type="button" class=${look} disabled=${disabled || loading} ...${props}>${content}</button>`
}

/** A round button holding only an icon. `label` is what a screen reader says. */
export function IconButton({ name, label, tone = 'soft', size = 40, href, class: extra, children, ...props }) {
    const look = { class: classes('round', `round-${tone}`, extra), style: `--size: ${size}px`, 'aria-label': label, title: label, ...props }
    const content = html`<${Icon} name=${name} size=${Math.round(size * 0.55)}/>${children}`
    return href? html`<a href=${href} ...${look}>${content}</a>` : html`<button type="button" ...${look}>${content}</button>`
}

/** A rounded surface. Pass `icon` and `title` for a heading row. `flush` lets what's inside reach the sides. */
export const Card = ({ icon, tone, title, subtitle, right, flush, class: extra, children, ...props }) => html`
    <section class=${classes('card', extra)} ...${props}>
        ${title && html`
            <div class="card-top">
                ${icon && html`<${IconTile} name=${icon} tone=${tone}/>`}
                <div class="fill">
                    <h2 class="heading">${title}</h2>
                    ${subtitle && html`<p class="small">${subtitle}</p>`}
                </div>
                ${right}
            </div>`}
        ${flush? children : html`<div class=${classes('card-body', title && 'card-body-under')}>${children}</div>`}
    </section>`

/** One line in a card. With an `href` or `onClick` it gets an arrow, or `external` for what's outside this website. */
export function Row({ icon, tone, title, subtitle, right, external, href, onClick, ...props }) {
    const content = html`
        ${icon && html`<${IconTile} name=${icon} tone=${tone}/>`}
        <span class="fill">
            <span class="label">${title}</span>
            ${subtitle && html`<span class="small">${subtitle}</span>`}
        </span>
        ${right ?? ((href || onClick) && html`<${Icon} name=${external? 'open-in-new' : 'chevron-right'} size=${external? 18 : 22} class="muted"/>`)}`

    return href? html`<a class="row" href=${href} ...${props}>${content}</a>` :
           onClick? html`<button type="button" class="row" onClick=${onClick} ...${props}>${content}</button>` :
           html`<div class="row" ...${props}>${content}</div>`
}

/** A coloured strip for something the customer should know. */
export const Notice = ({ icon = 'information-outline', tone = 'gold', title, children, ...props }) => html`
    <div class=${`notice notice-${tone}`} ...${props}>
        <${IconTile} name=${icon} tone=${tone} size=${36}/>
        <div class="fill">
            ${title && html`<p class="label">${title}</p>`}
            <p class="small">${children}</p>
        </div>
    </div>`

/** What to show when there's nothing to list. `action` is what a Button needs. */
export const Empty = ({ icon, title, text, action }) => html`
    <div class="empty">
        <${IconTile} name=${icon} size=${64}/>
        <div>
            <p class="heading">${title}</p>
            ${text && html`<p class="muted">${text}</p>`}
        </div>
        ${action && html`<${Button} small ...${action}/>`}
    </div>`

/** A whole page about one thing: a big icon, what has happened, and what to do next. */
export function Message({ icon, tone, busy, title, text, children }) {
    // What was here before it has gone, and a screen reader would lose its place.
    const heading = useRef(null)
    useEffect(() => { heading.current.focus({ preventScroll: true }) }, [title])
    return html`
        <div class="message">
            <${Badge} icon=${icon} tone=${tone} busy=${busy}/>
            <div class="message-words">
                <h1 class="title" tabindex="-1" ref=${heading}>${title}</h1>
                <p class="muted" key=${text} role="status">${text}</p>
            </div>
            ${children && html`<div class="stack">${children}</div>`}
        </div>`
}

export const Loading = ({ text = 'Loading' }) => html`
    <div class="empty" role="status"><span class="spinner spinner-large"></span><p class="small">${text}</p></div>`

/**
 * A text box with its label above it. `onText` gets what's typed. Takes everything an <input> does, and
 * `multiline` makes it a <textarea>. `onClear` adds a button to empty it.
 */
export function Field({ label, optional, icon, hint, error, multiline, onText, onClear, value, id, class: extra, ...props }) {
    const ownId = useId()
    const about = error || hint
    const box = {
        id: id ?? ownId, value, onInput: event => onText(event.target.value),
        'aria-invalid': error? 'true' : undefined, 'aria-describedby': about? `${ownId}-about` : undefined, ...props
    }
    return html`
        <div class=${classes('field', extra)}>
            ${label && html`<label for=${box.id}>${label}${optional && html` <span class="small">(optional)</span>`}</label>`}
            <div class=${classes('box', error && 'box-wrong')}>
                ${icon && html`<${Icon} name=${icon} size=${20}/>`}
                ${multiline? html`<textarea rows="3" ...${box}></textarea>` : html`<input type="text" ...${box}/>`}
                ${onClear && value !== '' && html`<button type="button" class="clear" aria-label="Clear" onClick=${onClear}><${Icon} name="close-circle" size=${20}/></button>`}
            </div>
            ${about && html`<p id=${`${ownId}-about`} class=${error? 'small danger' : 'small'}>${about}</p>`}
        </div>`
}

const Dot = ({ selected }) => html`<${Icon} name=${selected? 'check-circle' : 'circle-outline'} class=${selected? 'accent' : 'muted'}/>`

/** One option out of a few, as a tile with an icon. The ones that belong together have the same `name`. */
export const ChoiceTile = ({ name, icon, title, subtitle, selected, onSelect }) => html`
    <label class=${classes('choice', 'choice-tile', selected && 'chosen')}>
        <input type="radio" name=${name} checked=${selected} onChange=${onSelect}/>
        <span class="choice-top"><${Icon} name=${icon} size=${28}/><${Dot} selected=${selected}/></span>
        <span class="heading">${title}</span>
        ${subtitle && html`<span class="small">${subtitle}</span>`}
    </label>`

/** One option in a list. */
export const ChoiceRow = ({ name, icon, title, subtitle, selected, onSelect }) => html`
    <label class=${classes('choice', 'choice-row', selected && 'chosen')}>
        <input type="radio" name=${name} checked=${selected} onChange=${onSelect}/>
        <${IconTile} name=${icon} size=${36} tone=${selected? 'accent' : 'plain'}/>
        <span class="fill">
            <span class="label">${title}</span>
            ${subtitle && html`<span class="small">${subtitle}</span>`}
        </span>
        <${Dot} selected=${selected}/>
    </label>`

/** − 2 + for changing how many of something. Shows only the + while the count is 0. */
export function Stepper({ count, name, onAdd, onRemove, size = 34 }) {
    const buttons = useRef(null)
    const remove = () => {
        onRemove()
        // The − is about to go, and someone using a keyboard would lose their place.
        if (count === 1 && buttons.current.contains(document.activeElement)) buttons.current.lastElementChild.focus()
    }
    return html`
        <div class="stepper" ref=${buttons} role="group" aria-label=${name}>
            ${count > 0 && html`
                <${IconButton} name="minus" label=${`Remove one ${name}`} size=${size} onClick=${remove}/>
                <span class="heading" role="status">${count}</span>`}
            <${IconButton} name="plus" tone="solid" label=${`Add ${name}`} size=${size} onClick=${onAdd}/>
        </div>`
}

/** A pop-up panel: slides up from the bottom on phones, and is a window in the middle of wider screens. */
export function Sheet({ title, open, onClose, width = 560, children }) {
    const dialog = useRef(null)

    useEffect(() => {
        if (open) dialog.current.showModal()
        else dialog.current.close()
    }, [open])

    return html`
        <dialog class="sheet" ref=${dialog} style=${`--width: ${width}px`} aria-label=${title} onClose=${onClose}
                onClick=${event => { if (event.target === dialog.current) onClose() }}>
            ${open && html`
                <div class="sheet-panel">
                    <div class="sheet-top">
                        <h2 class="title fill">${title}</h2>
                        <${IconButton} name="close" label="Close" tone="plain" size=${36} onClick=${onClose}/>
                    </div>
                    <div class="sheet-body">${children}</div>
                </div>`}
        </dialog>`
}

/** How an order adds up. `costs` is a list of [label, pence, takenOff]. An amount can be text ("Free"). */
export const Costs = ({ costs, total }) => html`
    <dl class="costs">
        ${costs.map(([label, amount, takenOff]) => html`
            <div key=${label}>
                <dt class="small">${label}</dt>
                <dd class=${classes('amount', (takenOff || typeof amount === 'string') && 'accent')}>${typeof amount === 'string'? amount : (takenOff? '−' : '') + money(amount)}</dd>
            </div>`)}
        <div class="costs-total heading"><dt>Total</dt><dd class="amount">${money(total)}</dd></div>
    </dl>`
