import type { LanguageCode } from '../types/ruvyqo.ts';

export interface TranslationBundle {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  navHome: string;
  navSearch: string;
  navPublish: string;
  navBookings: string;
  navProfile: string;
  navAdmin: string;
  signIn: string;
  searchRides: string;
  fromPlaceholder: string;
  toPlaceholder: string;
  seatsLabel: string;
  popularRoutes: string;
  recentSearches: string;
  passengerMode: string;
  driverMode: string;
  publishRideCta: string;
  bookSeatsCta: string;
  noRidesTitle: string;
  noRidesDesc: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    tagline: 'YOUR RIDE. YOUR WAY.',
    heroTitle: 'Share planned journeys across Maharashtra.',
    heroSubtitle:
      'Connect with verified drivers travelling your route between Pune, Mumbai, Nashik, Nagpur, and city tech corridors. Transparent per-seat cost sharing—never surge-priced.',
    navHome: 'Home',
    navSearch: 'Search',
    navPublish: 'Publish',
    navBookings: 'Bookings',
    navProfile: 'Profile',
    navAdmin: 'Admin',
    signIn: 'Sign In',
    searchRides: 'Search Rides',
    fromPlaceholder: 'From city or hub',
    toPlaceholder: 'To city or hub',
    seatsLabel: 'Seats',
    popularRoutes: 'Popular Maharashtra Corridors',
    recentSearches: 'Recent Searches',
    passengerMode: 'Passenger Mode',
    driverMode: 'Driver Mode',
    publishRideCta: 'Publish a Ride',
    bookSeatsCta: 'Review & Request Seats',
    noRidesTitle: 'No matching rides on this route yet',
    noRidesDesc: 'Try adjusting your date, clearing the city filter, or publishing your own planned journey.',
  },
  mr: {
    tagline: 'तुमचा प्रवास. तुमच्या पद्धतीने.',
    heroTitle: 'महाराष्ट्रातील नियोजित प्रवास एकत्र शेअर करा.',
    heroSubtitle:
      'पुणे, मुंबई, नाशिक, नागपूर आणि शहरांतील आयटी मार्गांवर प्रवास करणाऱ्या पडताळलेल्या चालकांशी जोडा. प्रति सीट पारदर्शक खर्च विभागणी.',
    navHome: 'मुख्यपृष्ठ',
    navSearch: 'शोध',
    navPublish: 'प्रवास जोडा',
    navBookings: 'बुकिंग्ज',
    navProfile: 'प्रोफाइल',
    navAdmin: 'प्रशासन',
    signIn: 'साइन इन',
    searchRides: 'प्रवास शोधा',
    fromPlaceholder: 'प्रारंभ शहर / ठिकाण',
    toPlaceholder: 'गंतव्य शहर / ठिकाण',
    seatsLabel: 'सीट्स',
    popularRoutes: 'महाराष्ट्रातील लोकप्रिय मार्ग',
    recentSearches: 'अलीकडील शोध',
    passengerMode: 'प्रवासी मोड',
    driverMode: 'चालक मोड',
    publishRideCta: 'प्रवास प्रकाशित करा',
    bookSeatsCta: 'सीट बुक करा',
    noRidesTitle: 'या मार्गावर सध्या प्रवास उपलब्ध नाहीत',
    noRidesDesc: 'तारीख किंवा शहर फिल्टर बदलून पहा किंवा तुमचा प्रवास प्रकाशित करा.',
  },
  hi: {
    tagline: 'आपकी सवारी. आपका तरीका.',
    heroTitle: 'महाराष्ट्र में नियोजित यात्राएं साझा करें।',
    heroSubtitle:
      'पुणे, मुंबई, नासिक, नागपुर और प्रमुख शहरी मार्गों पर जाने वाले सत्यापित चालकों से जुड़ें। प्रति सीट पारदर्शी लागत साझाकरण।',
    navHome: 'होम',
    navSearch: 'खोजें',
    navPublish: 'यात्रा जोड़ें',
    navBookings: 'बुकिंग',
    navProfile: 'प्रोफ़ाइल',
    navAdmin: 'एडमिन',
    signIn: 'साइन इन',
    searchRides: 'सवारी खोजें',
    fromPlaceholder: 'प्रस्थान शहर या स्थान',
    toPlaceholder: 'गंतव्य शहर या स्थान',
    seatsLabel: 'सीटें',
    popularRoutes: 'महाराष्ट्र के प्रमुख मार्ग',
    recentSearches: 'हाल की खोजें',
    passengerMode: 'यात्री मोड',
    driverMode: 'चालक मोड',
    publishRideCta: 'यात्रा प्रकाशित करें',
    bookSeatsCta: 'सीट बुक करें',
    noRidesTitle: 'इस मार्ग पर अभी कोई यात्रा नहीं मिली',
    noRidesDesc: 'तारीख बदलें, फ़िल्टर साफ़ करें, या अपनी यात्रा प्रकाशित करें।',
  },
};
