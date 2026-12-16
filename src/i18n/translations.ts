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
  dateAnyLabel: string;
  seatsLabel: string;
  passengerSingular: string;
  passengerPlural: string;
  popularRoutes: string;
  recentSearches: string;
  passengerMode: string;
  driverMode: string;
  publishRideCta: string;
  bookSeatsCta: string;
  noRidesTitle: string;
  noRidesDesc: string;
  driverBannerTitle: string;
  driverBannerDesc: string;
  availableRidesTitle: string;
  viewAllRides: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    tagline: 'Your ride. Your way.',
    heroTitle: 'Your pick of planned rides across Maharashtra',
    heroSubtitle:
      'Travel between Pune, Mumbai, Nashik, Nagpur, and city IT hubs with verified drivers at transparent per-seat prices.',
    navHome: 'Home',
    navSearch: 'Search',
    navPublish: 'Publish',
    navBookings: 'Bookings',
    navProfile: 'Profile',
    navAdmin: 'Admin',
    signIn: 'Sign in',
    searchRides: 'Search',
    fromPlaceholder: 'Leaving from',
    toPlaceholder: 'Going to',
    dateAnyLabel: 'Any date',
    seatsLabel: 'Passengers',
    passengerSingular: 'passenger',
    passengerPlural: 'passengers',
    popularRoutes: 'Where do you want to go?',
    recentSearches: 'Recent',
    passengerMode: 'Passenger',
    driverMode: 'Driver',
    publishRideCta: 'Offer a ride',
    bookSeatsCta: 'Select seats',
    noRidesTitle: 'No rides match this route yet',
    noRidesDesc: 'Try a different date, clear a filter, or offer your own planned journey on this route.',
    driverBannerTitle: 'Driving in your car soon?',
    driverBannerDesc:
      'Share your empty seats on intercity highways or daily office runs across Maharashtra and split fuel and toll costs effortlessly.',
    availableRidesTitle: 'Upcoming rides across Maharashtra',
    viewAllRides: 'See all rides',
  },
  mr: {
    tagline: 'तुमचा प्रवास. तुमच्या पद्धतीने.',
    heroTitle: 'महाराष्ट्रातील नियोजित प्रवास, कमी खर्चात',
    heroSubtitle:
      'पुणे, मुंबई, नाशिक, नागपूर आणि आयटी पार्क मार्गांवर पडताळलेल्या चालकांसोबत पारदर्शक प्रति-सीट दरात प्रवास करा.',
    navHome: 'मुख्यपृष्ठ',
    navSearch: 'शोध',
    navPublish: 'प्रवास जोडा',
    navBookings: 'बुकिंग्ज',
    navProfile: 'प्रोफाइल',
    navAdmin: 'प्रशासन',
    signIn: 'साइन इन',
    searchRides: 'शोधा',
    fromPlaceholder: 'कुठून निघायचे',
    toPlaceholder: 'कुठे जायचे',
    dateAnyLabel: 'कोणतीही तारीख',
    seatsLabel: 'प्रवासी',
    passengerSingular: 'प्रवासी',
    passengerPlural: 'प्रवासी',
    popularRoutes: 'तुम्हाला कुठे जायचे आहे?',
    recentSearches: 'अलीकडील',
    passengerMode: 'प्रवासी',
    driverMode: 'चालक',
    publishRideCta: 'प्रवास ऑफर करा',
    bookSeatsCta: 'सीट निवडा',
    noRidesTitle: 'या मार्गावर सध्या प्रवास उपलब्ध नाहीत',
    noRidesDesc: 'तारीख किंवा फिल्टर बदलून पहा किंवा तुमचा प्रवास प्रकाशित करा.',
    driverBannerTitle: 'लवकरच स्वतःच्या कारने निघत आहात का?',
    driverBannerDesc:
      'तुमच्या कारमधील रिकाम्या सीट्स शेअर करा आणि महाराष्ट्रातील हायवे प्रवासातील इंधन व टोल खर्च सहज वाटा.',
    availableRidesTitle: 'महाराष्ट्रातील आगामी प्रवास',
    viewAllRides: 'सर्व प्रवास पहा',
  },
  hi: {
    tagline: 'आपकी सवारी. आपका तरीका.',
    heroTitle: 'महाराष्ट्र में नियोजित यात्राएं, कम खर्च में',
    heroSubtitle:
      'पुणे, मुंबई, नासिक, नागपुर और शहर के आईटी हब के लिए सत्यापित चालकों के साथ पारदर्शी प्रति-सीट किराए पर यात्रा करें।',
    navHome: 'होम',
    navSearch: 'खोजें',
    navPublish: 'यात्रा जोड़ें',
    navBookings: 'बुकिंग',
    navProfile: 'प्रोफ़ाइल',
    navAdmin: 'एडमिन',
    signIn: 'साइन इन',
    searchRides: 'खोजें',
    fromPlaceholder: 'कहाँ से चलना है',
    toPlaceholder: 'कहाँ जाना है',
    dateAnyLabel: 'कोई भी तारीख',
    seatsLabel: 'यात्री',
    passengerSingular: 'यात्री',
    passengerPlural: 'यात्री',
    popularRoutes: 'आप कहाँ जाना चाहते हैं?',
    recentSearches: 'हाल के',
    passengerMode: 'यात्री',
    driverMode: 'चालक',
    publishRideCta: 'यात्रा जोड़ें',
    bookSeatsCta: 'सीट चुनें',
    noRidesTitle: 'इस मार्ग पर अभी कोई यात्रा नहीं मिली',
    noRidesDesc: 'तारीख बदलें, फ़िल्टर साफ़ करें, या अपनी यात्रा प्रकाशित करें।',
    driverBannerTitle: 'क्या आप जल्द अपनी कार से निकल रहे हैं?',
    driverBannerDesc:
      'अपनी खाली सीटें साझा करें और महाराष्ट्र में हाईवे या रोज़ाना ऑफिस यात्रा के ईंधन व टोल खर्च को आसानी से बांटें।',
    availableRidesTitle: 'महाराष्ट्र में आगामी यात्राएं',
    viewAllRides: 'सभी यात्राएं देखें',
  },
};
