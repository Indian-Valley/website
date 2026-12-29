import { itemCount, itemsText, subtotalOf, useLines } from '../basket.js'
import { AllergyNotice, BasketLines, BasketPill, Dish, PausedNotice } from '../dishes.js'
import { openPage } from '../frame.js'
import { html, useEffect, useLayoutEffect, useMemo, useRef, useState } from '../lib/preact.js'
import { money, searchMenu } from '../menu.js'
import { NeedsShop } from '../needsShop.js'
import { RESTAURANT } from '../settings.js'
import { shop } from '../shop.js'
import { canRemember } from '../storage.js'
import { useMedia, useStore } from '../store.js'
import { SurpriseMe } from '../surpriseMe.js'
import { searchJoke } from '../surprises.js'
import { Button, classes, Empty, Field, Icon, IconTile, Notice } from '../ui.js'

const dishCount = dishes => `${dishes.length} ${dishes.length === 1? 'dish' : 'dishes'}`

const MenuPage = () => html`<${NeedsShop}>${({ menu }) => html`<${Menu} menu=${menu}/>`}<//>`

function Menu({ menu }) {
    const wide = useMedia('(min-width: 700px)') // room for the categories down the side
    const roomForBasket = useMedia('(min-width: 1080px)')

    // The category is in the address, so that it's still open after going back or refreshing.
    const [category, setCategory] = useState(() => menu.find(({ slug }) => `#${slug}` === location.hash) ?? null)
    const [search, setSearch] = useState('')

    const choose = chosen => {
        setCategory(chosen)
        history.replaceState(null, '', chosen? `#${chosen.slug}` : location.pathname + location.search)
    }

    // The menu may have been downloaded again since.
    const current = category && menu.find(({ id }) => id === category.id)

    const query = search.trim()
    const results = useMemo(() => query? searchMenu(menu, query) : null, [menu, query])

    const searchBox = html`
        <${Field} icon="magnify" type="search" aria-label="Search the menu" placeholder="Search the menu" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck=${false}
                  value=${search} onText=${setSearch} onClear=${() => setSearch('')}/>`

    const view = { menu, category: current, choose, searchBox, searching: query !== '', results: results && html`<${Results} results=${results} query=${query} setSearch=${setSearch}/>` }

    return html`
        <div class=${classes('menu page', wide && 'menu-wide', roomForBasket && 'menu-with-basket')}>
            <h1 class="hidden">Menu</h1>
            ${wide? html`<${WideMenu} ...${view}/>` : html`<${PhoneMenu} ...${view}/>`}
            ${roomForBasket? html`<${BasketPanel}/>` : html`<${BasketPill}/>`}
        </div>`
}

/** Whatever would stop them from ordering. It's better to know that before filling a basket. */
const Trouble = () => html`
    ${!useStore(shop).accepting && html`<${PausedNotice}/>`}
    ${!canRemember && html`
        <${Notice} icon="basket-outline" tone="danger" title="Your browser won’t let us keep your basket">
            Please allow cookies for this website, or call us on ${RESTAURANT.phone} to order.
        <//>`}`

const Banner = ({ title, text, menu }) => html`
    <div class="banner">
        <h2 class="display">${title}</h2>
        <div class="banner-row">
            <p>${text}</p>
            <${SurpriseMe} menu=${menu}/>
        </div>
    </div>`

/** The categories as cards that open one at a time. */
function PhoneMenu({ menu, category, choose, searchBox, searching, results }) {
    const cards = useRef(null)

    // Opening one category closes another, which moves everything below it. So this waits for the new
    // positions before it scrolls the chosen one to the top.
    const first = useRef(true)
    useLayoutEffect(() => {
        const opened = category && cards.current?.querySelector(`#${category.slug}`)
        opened?.scrollIntoView({ behavior: first.current? 'auto' : 'smooth' })
        first.current = false
    }, [category?.id])

    const chosen = picked => {
        document.activeElement?.blur() // the keyboard would cover most of the dishes
        choose(picked)
    }

    return html`
        <div class="menu-tools">
            ${searchBox}
            ${!searching && html`<${Chips} menu=${menu} category=${category} choose=${chosen}/>`}
        </div>
        ${results ?? html`
            <div class="menu-cards" ref=${cards}>
                <${Banner} title="Our menu" text=${`${menu.reduce((total, { dishes }) => total + dishes.length, 0)} dishes to try`} menu=${menu}/>
                <${Trouble}/>
                <${AllergyNotice}/>
                ${menu.map(item => html`<${Category} key=${item.id} category=${item} open=${item === category} onToggle=${() => choose(item === category? null : item)}/>`)}
            </div>`}`
}

const Category = ({ category: { slug, title, description, icon, dishes }, open, onToggle }) => html`
    <section class="card category" id=${slug}>
        <h2>
            <button type="button" class="category-top" aria-expanded=${open} onClick=${onToggle}>
                <${IconTile} name=${icon}/>
                <span class="fill"><span class="heading">${title}</span><span class="small">${dishCount(dishes)}</span></span>
                <${Icon} name=${open? 'chevron-up' : 'chevron-down'} class="muted"/>
            </button>
        </h2>
        ${open && html`
            ${description && html`<p class="small category-about">${description}</p>`}
            <div class="divided category-dishes">${dishes.map(dish => html`<${Dish} key=${dish.id} dish=${dish}/>`)}</div>`}
    </section>`

/** The row of categories under the search box. */
function Chips({ menu, category, choose }) {
    const row = useRef(null)
    useEffect(() => {
        const chip = row.current.querySelector('[aria-pressed=true]')
        if (chip) row.current.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' })
    }, [category?.id])
    return html`
        <div class="chips" ref=${row}>
            ${menu.map(item => html`<button type="button" class="chip" key=${item.id} aria-pressed=${item === category} onClick=${() => choose(item)}>${item.title}</button>`)}
        </div>`
}

/** The categories down the left, and the dishes of the chosen one beside them. */
function WideMenu({ menu, category, choose, searchBox, results }) {
    const shown = category ?? menu[0]
    const next = menu[menu.indexOf(shown) + 1]

    const go = item => {
        choose(item)
        scrollTo(0, 0)
    }

    return html`
        <div class="menu-side">
            ${searchBox}
            <nav aria-label="Menu categories">
                ${menu.map(item => html`
                    <button type="button" key=${item.id} class="side-category label" aria-current=${item === shown && !results? 'true' : undefined} onClick=${() => go(item)}>
                        <${Icon} name=${item.icon} size=${20}/>${item.title}
                    </button>`)}
            </nav>
        </div>
        ${results ?? html`
            <div class="menu-dishes" key=${shown.id}>
                <${Banner} title=${shown.title} text=${shown.description} menu=${menu}/>
                <${Trouble}/>
                <${AllergyNotice}/>
                <${Columns}>${shown.dishes.map(dish => html`<div class="card" key=${dish.id}><${Dish} dish=${dish}/></div>`)}<//>
                ${next && html`<${Button} variant="soft" class="next" title=${`Next: ${next.title}`} iconRight="arrow-right" onClick=${() => go(next)}/>`}
            </div>`}`
}

/** Two columns that each pack their own cards, so one opening doesn't leave a hole beside it. */
function Columns({ children }) {
    const two = useMedia('(min-width: 920px)')
    const cards = [children].flat()
    if (!two) return html`<div class="column">${cards}</div>`
    return html`<div class="columns">${[0, 1].map(side => html`<div class="column" key=${side}>${cards.filter((_, i) => i % 2 === side)}</div>`)}</div>`
}

/** What a search found, under the category each dish is in. */
function Results({ results, query, setSearch }) {
    const joke = results.length === 0 && searchJoke(query)

    return html`
        <div class="results" aria-live="polite">
            ${joke? html`
                <${Empty} icon="emoticon-wink-outline" title=${joke.title} text=${joke.text}
                          action=${{ title: `Show me ${joke.instead.toLowerCase()}`, variant: 'soft', onClick: () => setSearch(joke.instead) }}/>` :
            results.length === 0? html`
                <${Empty} icon="magnify-close" title=${`Nothing found for “${query}”`} text="Try a different word, or browse the menu instead."
                          action=${{ title: 'Clear search', variant: 'soft', onClick: () => setSearch('') }}/>` :
            results.map(({ id, title, dishes }) => html`
                <section key=${id}>
                    <div class="result-top"><h2 class="heading">${title}</h2><span class="small">${dishCount(dishes)}</span></div>
                    <div class="card divided">${dishes.map(dish => html`<${Dish} key=${dish.id} dish=${dish}/>`)}</div>
                </section>`)}
        </div>`
}

/** The basket down the side of the menu, where there's room for it. */
function BasketPanel() {
    const lines = useLines()
    const count = itemCount(lines)
    return html`
        <aside class="card basket-panel" aria-label="Your basket">
            <div class="basket-top"><h2 class="title fill">Your basket</h2>${count > 0 && html`<span class="small">${itemsText(count)}</span>`}</div>
            ${count === 0? html`<${Empty} icon="basket-outline" title="Nothing here yet" text="Add a dish and it will show up here."/>` : html`
                <div class="basket-lines"><${BasketLines}/></div>
                <div class="basket-end">
                    <div class="basket-subtotal"><span class="muted">Subtotal</span><span class="heading amount">${money(subtotalOf(lines))}</span></div>
                    <${Button} title="Checkout" iconRight="arrow-right" href="checkout.html"/>
                </div>`}
        </aside>`
}

openPage(MenuPage, { offerApp: true })
