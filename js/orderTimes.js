// All in minutes since midnight, by the clock in the restaurant.
const OPENS = 17 * 60
const LAST_ORDER = 22 * 60
const PREPARATION = 40

const clock = minutes => [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, '0')).join(':')

export const OPENING_TIME = clock(OPENS)
export const LAST_ORDER_TIME = clock(LAST_ORDER)

const restaurantClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

function minutesOf(time) {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}

/** Whether nothing is being cooked at that time. */
function isClosed(date) {
    const now = minutesOf(restaurantClock.format(date))
    return now < OPENS || now >= LAST_ORDER
}

/**
 * When an order placed at `date` could be ready: as soon as possible (the next 5 minute mark plus
 * preparation), or every quarter of an hour after that until closing. `tomorrow` is set once
 * tonight's last orders have gone.
 */
export function orderTimes(date = new Date()) {
    const now = minutesOf(restaurantClock.format(date))
    const tomorrow = now >= LAST_ORDER
    const earliest = (Math.floor(now / 5) + 1) * 5 + PREPARATION
    const asap = tomorrow? OPENS : Math.max(earliest, OPENS)

    const later = []
    for (let time = (Math.floor(asap / 15) + 1) * 15; time <= LAST_ORDER; time += 15) later.push(clock(time))

    return { asap: clock(asap), later, tomorrow, closed: isClosed(date) }
}

/** When an order that's been placed will be ready, "Around 17:40" or "17:00 tomorrow", and if the kitchen was closed. */
export function dueTime({ created_at, target_time, is_asap }) {
    const placed = new Date(created_at)
    const time = target_time.slice(0, 5)
    const tomorrow = minutesOf(time) < minutesOf(restaurantClock.format(placed))
    return { text: `${is_asap? 'Around ' : ''}${time}${tomorrow? ' tomorrow' : ''}`, closed: isClosed(placed) }
}
