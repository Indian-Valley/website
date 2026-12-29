import { SERVER } from './settings.js'

// The server can take a minute to wake up when nobody has used it for a while. By the time of an order it has.
const LONGEST_WAIT = { asking: 60_000, sending: 30_000 } // ms

/** What the server gives as its reason for saying no. It's written for customers. */
export class Refusal extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

/**
 * Asks the server for something, or sends it `body`. Fails with a Refusal if it says no. Any other error
 * means there was no answer, so whether it did anything isn't known.
 */
export async function ask(path, body) {
    const response = await fetch(SERVER + path, {
        ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
        signal: AbortSignal.timeout?.(body? LONGEST_WAIT.sending : LONGEST_WAIT.asking) // Safari has this from version 16
    })
    const answer = await response.json()
    if (!answer.success) throw new Refusal(answer.error, response.status)
    return answer
}
