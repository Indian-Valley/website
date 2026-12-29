import { dropMissing } from './basket.js'
import { html, useEffect } from './lib/preact.js'
import { displayName } from './menu.js'
import { showToast } from './popups.js'
import { RESTAURANT } from './settings.js'
import { refreshShop, shop, shopProblem } from './shop.js'
import { useStore } from './store.js'
import { Empty, Loading } from './ui.js'

/** Checks for changes to the menu, and takes whatever isn't on it any more out of the basket. */
export async function checkShop(options) {
    await refreshShop(options)
    const gone = shop.get()?.checked? dropMissing() : []
    if (gone.length === 0) return
    showToast({
        icon: 'basket-outline',
        tone: 'gold',
        title: 'Some dishes are off the menu',
        text: `We’ve taken ${gone.map(displayName).join(', ')} out of your basket.`
    })
}

/** For pages that can't do without the menu. `children` gets the shop once it's there. */
export function NeedsShop({ children }) {
    const open = useStore(shop)
    const failed = useStore(shopProblem)

    useEffect(() => { checkShop() }, [])

    return open? children(open) :
           failed? html`
               <${Empty} icon="wifi-off" title="We can’t reach the restaurant" text=${`Check your connection and try again, or call us on ${RESTAURANT.phone}.`}
                         action=${{ title: 'Try again', icon: 'refresh', onClick: () => checkShop() }}/>` :
           html`<${Loading} text="Loading the menu"/>`
}
