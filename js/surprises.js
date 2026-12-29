// Little things to stumble upon, the same as in the app. None of them gets in the way of ordering.
import { useRef } from './lib/preact.js'
import { showDialog, showToast, startShower } from './popups.js'
import { SEARCH_JOKES, SECRETS } from './words.js'

// Once is funny. These don't come back until the page is opened again.
const seen = new Set()
const once = (name, surprise) => {
    if (seen.has(name)) return
    seen.add(name)
    surprise()
}

/** Tapping the logo a few times. */
export function rainFood() {
    startShower('food')
    showToast({ icon: 'weather-pouring', title: 'It\'s raining naan!', text: 'Hallelujah.' })
}

const FEW = 5, LOTS = 10

/** After putting a dish in the basket, when there are `count` of it. */
export function dishAdded({ name }, count) {
    if (/PHALL|NAGA|VINDALOO/i.test(name)) {
        once('hot', () => {
            startShower('chilli')
            showToast({ icon: 'chili-hot', title: 'Somebody likes it hot!', text: 'Keep something cold within reach.' })
        })
    } else if (/NAAN/i.test(name) && count === FEW) {
        once('naan', () => {
            startShower('naan')
            showToast({ icon: 'bread-slice', title: 'That\'s a lot of naan', text: 'But that\'s naan of our business.' })
        })
    } else if (count === LOTS) {
        once('party', () => {
            startShower('confetti')
            showToast({ icon: 'party-popper', title: 'Somebody\'s having a party!', text: 'Save us a plate.' })
        })
    }
}

let secret = Math.floor(Math.random() * SECRETS.length)

/** Tapping the © at the bottom of a page a few times. */
export function tellSecret() {
    startShower('food')
    secret = (secret + 1) % SECRETS.length
    showDialog({ icon: 'chef-hat', tone: 'gold', title: 'You\'ve found the chef\'s secrets', text: SECRETS[secret], actions: [{ title: 'My lips are sealed' }] })
}

/** What to say to a search for pizza. Nothing for most searches. */
export function searchJoke(search) {
    const words = search.toUpperCase()
    return SEARCH_JOKES.find(joke => joke.words.some(word => words === word || words.split(/\s+/).includes(word)))
}

const IN_A_ROW = 700 // ms between taps

/** For something that does nothing at first, but does after a few quick taps. Returns what to do on each tap. */
export function useSecretTaps(onFound, times = 5) {
    const taps = useRef({ count: 0, last: 0 })
    return () => {
        const now = Date.now()
        const { count, last } = taps.current
        taps.current = { count: now - last < IN_A_ROW? count + 1 : 1, last: now }
        if (taps.current.count === times) {
            taps.current.count = 0
            onFound()
        }
    }
}
