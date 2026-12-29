// The pages that are mostly words have those in their HTML. This adds what the other pages have around them.
import { Footer, Header } from '../frame.js'
import { html, render } from '../lib/preact.js'
import { Popups } from '../popups.js'

render(html`<${Header} quiet/>`, document.getElementById('header'))
render(html`<${Footer}/><${Popups}/>`, document.getElementById('footer'))
