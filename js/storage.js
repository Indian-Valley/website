// What the browser remembers for us. People can turn this off, and then it forgets everything.

const box = kind => ({
    get(name) {
        try {
            return JSON.parse(window[kind].getItem(name))
        } catch {
            return null
        }
    },
    set(name, value) {
        try {
            window[kind].setItem(name, JSON.stringify(value))
        } catch {
            // It's off, or full.
        }
    },
    forget(name) {
        try {
            window[kind].removeItem(name)
        } catch {
            // There was nothing to forget.
        }
    }
})

/** Kept until the customer clears their browser. */
export const device = box('localStorage')

/** Kept until they close the tab. */
export const visit = box('sessionStorage')

device.set('works', true)
export const canRemember = device.get('works') === true
device.forget('works')
