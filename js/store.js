import { useEffect, useLayoutEffect, useState } from './lib/preact.js'

/** A value that different parts of a page share. They're drawn again when it changes. */
export function createStore(value) {
    const listeners = new Set()
    return {
        get: () => value,
        set(next) {
            value = typeof next === 'function'? next(value) : next
            for (const listener of listeners) listener(value)
        },
        /** Calls `listener` after every change. Returns a function that stops it. */
        listen(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        }
    }
}

export function useStore(store) {
    const [value, setValue] = useState(store.get)
    useLayoutEffect(() => {
        setValue(store.get) // it may have changed since the first drawing
        return store.listen(next => setValue(() => next))
    }, [store])
    return value
}

/** Whether a CSS media query is true, like "(min-width: 700px)". */
export function useMedia(query) {
    const [matches, setMatches] = useState(() => matchMedia(query).matches)
    useEffect(() => {
        const media = matchMedia(query)
        const update = () => setMatches(media.matches)
        update()
        media.addEventListener('change', update)
        return () => media.removeEventListener('change', update)
    }, [query])
    return matches
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
