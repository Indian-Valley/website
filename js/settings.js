// The settings for the whole website.

/**
 * Where to get the app. Phones with a store where it's `launched` are taken there. The others are told that it's
 * coming soon. Android's app is on Google Play already, but it's off too until the restaurant can print orders.
 */
export const STORES = {
    android: {
        name: 'Google Play',
        icon: 'google-play',
        url: 'https://play.google.com/store/apps/details?id=com.nexacommerceapps.indianvalley',
        launched: false
    },
    ios: {
        name: 'App Store',
        icon: 'apple',
        url: 'https://apps.apple.com/app/id6749822015',
        launched: false
    }
}

/** The same server as the apps use. */
export const SERVER = 'https://indian-valley-server.onrender.com'

export const RESTAURANT = {
    name: 'Indian Valley',
    about: 'Indian cuisine in the heart of Orpington, with an unrivalled range of flavourful, authentic and imaginative dishes.',
    hours: 'Every day, 5pm to 10:30pm',

    // The spaces that don't break keep a number or a postcode on one line.
    phone: '020\u00a08300\u00a09099',
    street: '59 Cotmandene Crescent',
    town: 'Orpington',
    postcode: 'BR5\u00a02RA',

    email: 'indianvalleyorpington@gmail.com',
    map: 'https://maps.app.goo.gl/68qeKajTyyPKs5Fw9',
    facebook: 'https://www.facebook.com/IndianValleyOrpington/'
}

export const PHONE_LINK = `tel:${RESTAURANT.phone.replace(/\s/g, '')}`
