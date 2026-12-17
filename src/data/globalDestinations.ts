import {
  ChecklistItem,
  DestinationProfile,
  MarketplaceListing,
  BudgetItem,
  GuestEntry,
} from '../types/wedding';

export const VENUE_IMAGES = {
  amalfi: '/src/assets/images/venue_amalfi_villa_1797538360636.jpg',
  kyoto: '/src/assets/images/venue_kyoto_garden_1797538363532.jpg',
  paris: '/src/assets/images/venue_paris_orangerie_1797538360963.jpg',
  tulum: '/src/assets/images/venue_tulum_cenote_1797538363940.jpg',
  napa: '/src/assets/images/venue_napa_vineyard_1797538361703.jpg',
  flatlay: '/src/assets/images/hero_wedding_flatlay_1797538363730.jpg',
};

export const GLOBAL_DESTINATIONS: DestinationProfile[] = [
  {
    id: 'amalfi-italy',
    city: 'Ravello & Amalfi Coast',
    country: 'Italy',
    region: 'Mediterranean Europe',
    coordinates: { lat: 40.6489, lng: 14.6128 },
    currencyCode: 'EUR',
    currencySymbol: '€',
    usdToLocalRate: 0.92,
    peakSeasons: ['May–June', 'September–October'],
    avgCostPerGuestUsd: 460,
    ceremonyStyle: 'Cliffside Villa Terrace & Lemon Grove Reception',
    summary:
      'Dramatic sea-view stone terraces, heritage ceramic styling, and long alfresco dinners under pergola lights.',
    heroImage: VENUE_IMAGES.amalfi,
    legalResidencyDays: 3,
    legalRequirements: [
      {
        title: 'Nulla Osta (Certificate of No Impediment)',
        leadTime: '3–6 months before',
        details:
          'Obtained from your home country consulate in Italy, legalized by the local Prefettura with a €16 marca da bollo revenue stamp.',
      },
      {
        title: 'Atto Notorio & Sworn Declaration',
        leadTime: '4–8 weeks before',
        details:
          'Signed declaration at an Italian Consulate abroad or local Tribunale with two witnesses prior to the Comune appointment.',
      },
      {
        title: 'Sworn Translator for Civil Ceremony',
        leadTime: '2 months before',
        details:
          'Required by Italian law at the town hall (Comune) if either partner does not speak fluent Italian.',
      },
    ],
    culturalTraditions: [
      {
        title: 'La Serenata',
        timing: 'Evening before',
        description:
          'Acoustic mandolin and guitar serenade beneath the balcony accompanied by local limoncello.',
      },
      {
        title: 'Confetti (Sugared Almonds)',
        timing: 'Reception favors',
        description:
          'Five Jordan almonds symbolizing health, wealth, happiness, fertility, and longevity.',
      },
      {
        title: 'Millefoglie Live Cake Assembly',
        timing: 'Late evening',
        description:
          'Pastry chefs assemble crisp puff pastry and Chantilly cream live in front of guests.',
      },
    ],
  },
  {
    id: 'kyoto-japan',
    city: 'Kyoto',
    country: 'Japan',
    region: 'East Asia',
    coordinates: { lat: 35.0116, lng: 135.7681 },
    currencyCode: 'JPY',
    currencySymbol: '¥',
    usdToLocalRate: 152,
    peakSeasons: ['March–April', 'October–November'],
    avgCostPerGuestUsd: 390,
    ceremonyStyle: 'Historic Garden Pavilion & Kaiseki Banquet',
    summary:
      'Tranquil moss courtyards, cedar pavilions, seasonal kaiseki courses, and refined minimalist floral artistry.',
    heroImage: VENUE_IMAGES.kyoto,
    legalResidencyDays: 0,
    legalRequirements: [
      {
        title: 'Kon-in Todoke (Marriage Registration)',
        leadTime: '1–2 weeks before',
        details:
          'Submitted at the Kyoto ward office (Kuyakusho) with two adult witnesses; no residency period required for visitors.',
      },
      {
        title: 'Affidavit of Competency to Marry',
        leadTime: '6–8 weeks before',
        details:
          'Notarized at your embassy in Tokyo or consulate in Osaka/Kyoto with certified Japanese translation.',
      },
      {
        title: 'Apostille & Home Registration',
        leadTime: '2 weeks after',
        details:
          'Request the Juri Shomeisho certificate and obtain a Ministry of Foreign Affairs apostille before flying home.',
      },
    ],
    culturalTraditions: [
      {
        title: 'San-San-Kudo (Three Sake Sips)',
        timing: 'Ceremony',
        description:
          'Both partners take three sips from three nested lacquered sake cups to seal the union of families.',
      },
      {
        title: 'Kagami Biraki (Sake Barrel Opening)',
        timing: 'Reception toast',
        description:
          'Breaking open a cedar sake barrel lid with wooden mallets for shared prosperity.',
      },
      {
        title: 'Hikidemono Curated Gifts',
        timing: 'Departure',
        description:
          'Thoughtfully wrapped local craft keepsakes and sweets presented to every household.',
      },
    ],
  },
  {
    id: 'paris-france',
    city: 'Paris & Île-de-France',
    country: 'France',
    region: 'Western Europe',
    coordinates: { lat: 48.8566, lng: 2.3522 },
    currencyCode: 'EUR',
    currencySymbol: '€',
    usdToLocalRate: 0.92,
    peakSeasons: ['May–July', 'September'],
    avgCostPerGuestUsd: 520,
    ceremonyStyle: 'Limestone Orangerie & Château Courtyard',
    summary:
      'Sunlit glasshouse orangeries, champagne towers, Michelin-trained catering, and classic French courtyard elegance.',
    heroImage: VENUE_IMAGES.paris,
    legalResidencyDays: 40,
    legalRequirements: [
      {
        title: '40-Day Residency Rule (Civil Marriage)',
        leadTime: '4–6 months before',
        details:
          'French civil law requires one partner (or a parent) to reside in the commune for 40 days prior to publishing banns. Most international couples do a symbolic ceremony in Paris after legal paperwork at home.',
      },
      {
        title: 'Certificat de Coutume & Célibat',
        leadTime: '3 months before',
        details:
          'Required for civil Mairie weddings alongside apostilled birth certificates translated by a traducteur assermenté.',
      },
      {
        title: 'SACEM Music Licensing',
        leadTime: '1 month before',
        details:
          'Public music royalty clearance often handled by your venue or DJ for late-night amplified receptions.',
      },
    ],
    culturalTraditions: [
      {
        title: 'Vin d’Honneur Cocktail Hour',
        timing: 'Late afternoon',
        description:
          'Extended garden champagne and canapé reception bridging the ceremony and seated dinner.',
      },
      {
        title: 'Pièce Montée (Croquembouche)',
        timing: 'Dessert showcase',
        description:
          'Tower of caramelized choux pastries cut ceremonially with a champagne saber or cake knife.',
      },
      {
        title: 'Cortège Processional',
        timing: 'Ceremony entrance',
        description:
          'Both partners walk down the aisle accompanied by their parents before the bridal party.',
      },
    ],
  },
  {
    id: 'tulum-mexico',
    city: 'Tulum & Riviera Maya',
    country: 'Mexico',
    region: 'Latin America & Caribbean',
    coordinates: { lat: 20.2114, lng: -87.4654 },
    currencyCode: 'MXN',
    currencySymbol: 'MX$',
    usdToLocalRate: 17.4,
    peakSeasons: ['November–April'],
    avgCostPerGuestUsd: 310,
    ceremonyStyle: 'Limestone Jungle Courtyard & Lantern Canopy',
    summary:
      'Open-air Yucatan limestone walls, candlelit cenote breezes, mezcal bars, and vibrant artisanal textures.',
    heroImage: VENUE_IMAGES.tulum,
    legalResidencyDays: 3,
    legalRequirements: [
      {
        title: 'Quintana Roo Medical & Blood Tests',
        leadTime: '3–5 days before',
        details:
          'For legal civil weddings in Mexico, local blood tests and chest X-rays must be completed locally within 15 days of the ceremony.',
      },
      {
        title: 'Four Witnesses & Tourist Cards (FMM)',
        leadTime: '1 month before',
        details:
          'Valid passports, FMM entry permits, and 4 adult witnesses with IDs; apostilled birth certificates translated into Spanish.',
      },
      {
        title: 'SEMARNAT Coastal Lighting Permit',
        leadTime: '2 months before',
        details:
          'Beachfront properties enforce turtle-nesting warm amber lighting curfews from May to October.',
      },
    ],
    culturalTraditions: [
      {
        title: 'El Lazo (Unity Cord)',
        timing: 'Vows',
        description:
          'A woven floral or silk figure-eight loop draped over the couple’s shoulders to symbolize lifelong unity.',
      },
      {
        title: 'Las Arras (13 Gold Coins)',
        timing: 'Ceremony',
        description:
          'Exchange of 13 coins representing mutual trust and shared stewardship of the home.',
      },
      {
        title: 'Callejoneada & Mezcal Welcome',
        timing: 'Cocktail hour',
        description:
          'Live mariachi or acoustic trio leading guests from ceremony to dinner with artisanal mezcal tastings.',
      },
    ],
  },
  {
    id: 'napa-usa',
    city: 'Napa Valley, California',
    country: 'United States',
    region: 'North America',
    coordinates: { lat: 38.5025, lng: -122.2654 },
    currencyCode: 'USD',
    currencySymbol: '$',
    usdToLocalRate: 1,
    peakSeasons: ['May–June', 'September–October'],
    avgCostPerGuestUsd: 495,
    ceremonyStyle: 'Oak Grove Winery Estate & Vineyard Dinner',
    summary:
      'Golden-hour hillside vineyards, heritage stone cellars, farm-to-table tasting menus, and estate cabernet pairings.',
    heroImage: VENUE_IMAGES.napa,
    legalResidencyDays: 0,
    legalRequirements: [
      {
        title: 'California Marriage License',
        leadTime: '1–90 days before',
        details:
          'Both partners appear in person at any California County Clerk office with government photo ID; valid immediately with no waiting period.',
      },
      {
        title: 'Napa County Noise Ordinance',
        leadTime: '3 months before',
        details:
          'Outdoor amplified music must conclude by 10:00 PM at most agricultural estates before moving indoors or to silent disco.',
      },
      {
        title: 'Event Liability & Liquor Endorsement',
        leadTime: '30 days before',
        details:
          'Standard $1M–$2M host liquor liability certificate naming the estate as additional insured.',
      },
    ],
    culturalTraditions: [
      {
        title: 'Wine Box Time Capsule',
        timing: 'Ceremony',
        description:
          'Sealing handwritten vows and an estate vintage bottle in cedar to open on a milestone anniversary.',
      },
      {
        title: 'Harvest Long-Table Supper',
        timing: 'Dinner',
        description:
          'Family-style seasonal courses paired with local vineyard pours beneath century-old valley oaks.',
      },
      {
        title: 'First Look Among the Vines',
        timing: 'Golden hour',
        description:
          'Private vow reading and portrait session in the vineyard rows prior to guest arrival.',
      },
    ],
  },
];

export const MARKETPLACE_LISTINGS: MarketplaceListing[] = [
  // Amalfi
  {
    id: 'ven-amalfi-1',
    destinationId: 'amalfi-italy',
    kind: 'venue',
    name: 'Villa Cimbrone Belvedere Terrace',
    neighborhood: 'Ravello Cliffside',
    rating: 4.96,
    reviewCount: 84,
    basePriceUsd: 14500,
    pricingUnit: 'event',
    maxCapacity: 110,
    image: VENUE_IMAGES.amalfi,
    highlights: ['Panoramic Tyrrhenian views', 'Private 11th-century cloister', 'Rain-plan vaulted crypt'],
    availableDates: ['2027-05-22', '2027-06-12', '2027-09-18', '2027-10-02'],
    description:
      'Iconic cliffside gardens and limestone terrace perched above the Amalfi shoreline with full exclusive buyout.',
    responseTime: 'Replies within 3h',
  },
  {
    id: 'vnd-amalfi-2',
    destinationId: 'amalfi-italy',
    kind: 'catering',
    name: 'Tavola Costiera Gastronomia',
    neighborhood: 'Amalfi & Positano',
    rating: 4.92,
    reviewCount: 61,
    basePriceUsd: 215,
    pricingUnit: 'per_guest',
    highlights: ['4-course coastal menu', 'Live mozzarella & aperitivo', 'Sommelier wine pairing'],
    availableDates: ['2027-05-22', '2027-06-12', '2027-09-18', '2027-10-02'],
    description:
      'Michelin-pedigree seasonal coastal catering featuring handmade scialatielli, local catch, and Sfusato lemon pastries.',
    responseTime: 'Replies within 2h',
  },
  {
    id: 'vnd-amalfi-3',
    destinationId: 'amalfi-italy',
    kind: 'floral',
    name: 'Botanica Sorrentina Studio',
    neighborhood: 'Sorrento Peninsula',
    rating: 4.89,
    reviewCount: 47,
    basePriceUsd: 4200,
    pricingUnit: 'package',
    highlights: ['Olive branch & garden rose arches', 'Hand-painted ceramic vessels', 'Zero floral foam'],
    availableDates: ['2027-05-22', '2027-06-12', '2027-09-18'],
    description:
      'Architectural floral installations rooted in Mediterranean olive foliage, white ranunculus, and local citrus.',
    responseTime: 'Replies within 4h',
  },
  {
    id: 'vnd-amalfi-4',
    destinationId: 'amalfi-italy',
    kind: 'officiant',
    name: 'Studio Legale Costiera & Translators',
    neighborhood: 'Salerno & Ravello',
    rating: 4.98,
    reviewCount: 112,
    basePriceUsd: 1650,
    pricingUnit: 'package',
    highlights: ['Prefettura & Comune filings', 'Sworn court interpreter', 'Apostille courier'],
    availableDates: ['2027-05-22', '2027-06-12', '2027-09-18', '2027-10-02'],
    description:
      'Complete Italian legal marriage administration, Nulla Osta accompaniment, and bilingual ceremony translation.',
    responseTime: 'Replies within 1h',
  },
  // Kyoto
  {
    id: 'ven-kyoto-1',
    destinationId: 'kyoto-japan',
    kind: 'venue',
    name: 'Sodoh Higashiyama Sanctuary',
    neighborhood: 'Higashiyama Ward',
    rating: 4.95,
    reviewCount: 73,
    basePriceUsd: 11800,
    pricingUnit: 'event',
    maxCapacity: 90,
    image: VENUE_IMAGES.kyoto,
    highlights: ['1,700 sqm private moss garden', 'Hinoki cypress pavilion', 'Yasaka Pagoda views'],
    availableDates: ['2027-04-10', '2027-05-08', '2027-10-23', '2027-11-13'],
    description:
      'Former Nihonga painter estate offering serene pond views, cedar architecture, and indoor-outdoor garden flow.',
    responseTime: 'Replies within 4h',
  },
  {
    id: 'vnd-kyoto-2',
    destinationId: 'kyoto-japan',
    kind: 'catering',
    name: 'Kyo-Kaiseki Haru Culinary',
    neighborhood: 'Nakagyo Ward',
    rating: 4.94,
    reviewCount: 58,
    basePriceUsd: 185,
    pricingUnit: 'per_guest',
    highlights: ['8-course seasonal kaiseki', 'Dietary vegan shojin option', 'Fushimi sake flight'],
    availableDates: ['2027-04-10', '2027-05-08', '2027-10-23', '2027-11-13'],
    description:
      'Traditional Kyoto seasonal tasting menus adapted seamlessly for international palates and dietary needs.',
    responseTime: 'Replies within 3h',
  },
  {
    id: 'vnd-kyoto-3',
    destinationId: 'kyoto-japan',
    kind: 'photography',
    name: 'Kamo River Film & Digital',
    neighborhood: 'Arashiyama & Gion',
    rating: 4.97,
    reviewCount: 91,
    basePriceUsd: 3800,
    pricingUnit: 'package',
    highlights: ['35mm film + full digital gallery', 'Bilingual art direction', 'Sunrise shrine portraits'],
    availableDates: ['2027-04-10', '2027-10-23', '2027-11-13'],
    description:
      'Editorial documentary photography blending quiet natural light with intimate Japanese architectural framing.',
    responseTime: 'Replies within 5h',
  },
  // Paris
  {
    id: 'ven-paris-1',
    destinationId: 'paris-france',
    kind: 'venue',
    name: 'Orangerie de la Cour Saint-Germain',
    neighborhood: '7th Arrondissement',
    rating: 4.93,
    reviewCount: 66,
    basePriceUsd: 16900,
    pricingUnit: 'event',
    maxCapacity: 140,
    image: VENUE_IMAGES.paris,
    highlights: ['18th-century glasshouse', 'Private cobbled courtyard', '2:00 AM sound curfew'],
    availableDates: ['2027-05-29', '2027-06-19', '2027-07-10', '2027-09-11'],
    description:
      'Sunlit limestone orangerie steps from the Seine with manicured boxwood planters and vaulted dining salon.',
    responseTime: 'Replies within 2h',
  },
  {
    id: 'vnd-paris-2',
    destinationId: 'paris-france',
    kind: 'catering',
    name: 'Maison Lévêque Traiteur',
    neighborhood: 'Paris & Chantilly',
    rating: 4.91,
    reviewCount: 79,
    basePriceUsd: 245,
    pricingUnit: 'per_guest',
    highlights: ['Vin d’honneur canapés', '3-course seated dinner', 'Artisanal croquembouche'],
    availableDates: ['2027-05-29', '2027-06-19', '2027-09-11'],
    description:
      'Contemporary French gastronomy paired with grower champagnes and theatrical late-evening dessert service.',
    responseTime: 'Replies within 3h',
  },
  {
    id: 'vnd-paris-3',
    destinationId: 'paris-france',
    kind: 'music',
    name: 'Quatuor Montmartre & Vinyl DJ',
    neighborhood: 'Paris',
    rating: 4.88,
    reviewCount: 52,
    basePriceUsd: 3100,
    pricingUnit: 'package',
    highlights: ['String quartet ceremony', 'Jazz cocktail trio', 'Late-night French touch DJ'],
    availableDates: ['2027-05-29', '2027-06-19', '2027-07-10', '2027-09-11'],
    description:
      'Seamless acoustic-to-dancefloor music curation tailored for Parisian courtyards and châteaux.',
    responseTime: 'Replies within 2h',
  },
  // Tulum
  {
    id: 'ven-tulum-1',
    destinationId: 'tulum-mexico',
    kind: 'venue',
    name: 'Casa Piedra & Cenote Courtyard',
    neighborhood: 'Aldea Zama / Jungle Edge',
    rating: 4.91,
    reviewCount: 64,
    basePriceUsd: 9200,
    pricingUnit: 'event',
    maxCapacity: 120,
    image: VENUE_IMAGES.tulum,
    highlights: ['Open-air limestone patio', 'Private freshwater cenote', '12 suite buyout'],
    availableDates: ['2027-01-23', '2027-02-20', '2027-03-13', '2027-11-20'],
    description:
      'Warm Yucatan limestone walls framed by royal palms, handwoven lanterns, and acoustic jungle serenity.',
    responseTime: 'Replies within 2h',
  },
  {
    id: 'vnd-tulum-2',
    destinationId: 'tulum-mexico',
    kind: 'catering',
    name: 'Brasa Maya Open-Fire Kitchen',
    neighborhood: 'Tulum & Akumal',
    rating: 4.9,
    reviewCount: 49,
    basePriceUsd: 145,
    pricingUnit: 'per_guest',
    highlights: ['Wood-fired Yucatecan menu', 'Artisanal mezcal & hibiscus bar', 'Late-night taco cart'],
    availableDates: ['2027-01-23', '2027-02-20', '2027-03-13', '2027-11-20'],
    description:
      'Hyper-local coastal catch, heirloom masa, and botanical craft cocktails prepared live over wood embers.',
    responseTime: 'Replies within 3h',
  },
  // Napa
  {
    id: 'ven-napa-1',
    destinationId: 'napa-usa',
    kind: 'venue',
    name: 'Oakstone Heritage Vineyard Estate',
    neighborhood: 'St. Helena, Napa Valley',
    rating: 4.94,
    reviewCount: 95,
    basePriceUsd: 15800,
    pricingUnit: 'event',
    maxCapacity: 150,
    image: VENUE_IMAGES.napa,
    highlights: ['200-year heritage oak lawn', 'Stone wine cave reception', 'Sunset vineyard terrace'],
    availableDates: ['2027-05-15', '2027-06-26', '2027-09-25', '2027-10-16'],
    description:
      'Historic stone winery surrounded by organic cabernet vines and a candlelit underground tasting cave.',
    responseTime: 'Replies within 1h',
  },
  {
    id: 'vnd-napa-2',
    destinationId: 'napa-usa',
    kind: 'catering',
    name: 'Sonoma & Napa Harvest Table',
    neighborhood: 'Napa Valley',
    rating: 4.95,
    reviewCount: 77,
    basePriceUsd: 225,
    pricingUnit: 'per_guest',
    highlights: ['Farm-to-table 3-course menu', 'Estate reserve wine service', 'Artisanal cheese grazing'],
    availableDates: ['2027-05-15', '2027-06-26', '2027-09-25', '2027-10-16'],
    description:
      'Seasonal Northern California culinary program sourced within 40 miles of your reception lawn.',
    responseTime: 'Replies within 2h',
  },
  {
    id: 'vnd-napa-3',
    destinationId: 'napa-usa',
    kind: 'floral',
    name: 'Meadow & Vines Botanical',
    neighborhood: 'Yountville',
    rating: 4.91,
    reviewCount: 41,
    basePriceUsd: 4800,
    pricingUnit: 'package',
    highlights: ['Garden rose & olive installations', 'Silk-dyed table runners', 'Taper candle styling'],
    availableDates: ['2027-05-15', '2027-09-25', '2027-10-16'],
    description:
      'Organic, asymmetrical floral styling designed around golden-hour vineyard light and oak tables.',
    responseTime: 'Replies within 4h',
  },
];

export function formatLocalCurrency(
  amountUsd: number,
  destination: DestinationProfile,
  showUsdIfDifferent = true
): string {
  const localVal = Math.round(amountUsd * destination.usdToLocalRate);
  const formattedLocal = `${destination.currencySymbol}${localVal.toLocaleString()}`;
  if (!showUsdIfDifferent || destination.currencyCode === 'USD') {
    return formattedLocal;
  }
  return `${formattedLocal} (~$${Math.round(amountUsd).toLocaleString()})`;
}

export function formatShortLocalCurrency(
  amountUsd: number,
  destination: DestinationProfile
): string {
  const localVal = Math.round(amountUsd * destination.usdToLocalRate);
  return `${destination.currencySymbol}${localVal.toLocaleString()}`;
}

export function buildDestinationChecklist(
  destination: DestinationProfile,
  guestCount: number
): ChecklistItem[] {
  const legalFirst = destination.legalRequirements[0];
  const traditionFirst = destination.culturalTraditions[0];

  return [
    {
      id: `chk-${destination.id}-1`,
      title: `Confirm wedding season & lock ${destination.city} venue date`,
      timeline: '12+ Months',
      category: 'Venue & Catering',
      completed: true,
      estimatedDaysOut: 365,
      notes: `Peak seasons: ${destination.peakSeasons.join(', ')}. Target capacity: ${guestCount} guests.`,
    },
    {
      id: `chk-${destination.id}-2`,
      title: `Begin ${legalFirst?.title ?? 'local marriage license'} paperwork`,
      timeline: '12+ Months',
      category: 'Legal & Paperwork',
      completed: false,
      isRegionalSpecific: true,
      estimatedDaysOut: 270,
      notes: legalFirst?.details,
    },
    {
      id: `chk-${destination.id}-3`,
      title: `Book regional caterer & tasting for ${guestCount} guests`,
      timeline: '6–9 Months',
      category: 'Venue & Catering',
      completed: false,
      estimatedDaysOut: 220,
      notes: `Estimated regional benchmark: ${formatShortLocalCurrency(
        destination.avgCostPerGuestUsd * 0.42 * guestCount,
        destination
      )}.`,
    },
    {
      id: `chk-${destination.id}-4`,
      title: 'Reserve documentary photographer & acoustic/reception music',
      timeline: '6–9 Months',
      category: 'Photography & Music',
      completed: false,
      estimatedDaysOut: 200,
    },
    {
      id: `chk-${destination.id}-5`,
      title: `Plan cultural tradition: ${traditionFirst?.title ?? 'Ceremony Ritual'}`,
      timeline: '6–9 Months',
      category: 'Decor & Florals',
      completed: false,
      isRegionalSpecific: true,
      estimatedDaysOut: 185,
      notes: traditionFirst?.description,
    },
    {
      id: `chk-${destination.id}-6`,
      title: 'Coordinate guest travel blocks, airport transfers & hotel holds',
      timeline: '3–6 Months',
      category: 'Guest Logistics',
      completed: false,
      estimatedDaysOut: 150,
    },
    {
      id: `chk-${destination.id}-7`,
      title: 'Attire fittings suited to local climate & ceremony terrain',
      timeline: '3–6 Months',
      category: 'Attire & Beauty',
      completed: false,
      estimatedDaysOut: 120,
    },
    {
      id: `chk-${destination.id}-8`,
      title: 'Finalize 3D reception table layout & dietary seating cards',
      timeline: '1 Month',
      category: 'Guest Logistics',
      completed: false,
      estimatedDaysOut: 30,
    },
    {
      id: `chk-${destination.id}-9`,
      title: `Complete ${destination.legalResidencyDays > 0 ? `${destination.legalResidencyDays}-day residency arrival` : 'final local license pickup'} & translator check`,
      timeline: 'Wedding Week',
      category: 'Legal & Paperwork',
      completed: false,
      isRegionalSpecific: true,
      estimatedDaysOut: 5,
    },
  ];
}

export function buildDestinationBudget(
  destination: DestinationProfile,
  guestCount: number
): BudgetItem[] {
  const baseTotal = destination.avgCostPerGuestUsd * guestCount;
  return [
    {
      id: 'b-venue',
      category: 'Venue & Catering',
      label: `${destination.city} Venue & Reception Catering`,
      allocatedUsd: Math.round(baseTotal * 0.44),
      spentUsd: Math.round(baseTotal * 0.15),
      status: 'Deposit Paid',
      vendorName: 'Venue & Culinary Deposit',
    },
    {
      id: 'b-floral',
      category: 'Decor & Florals',
      label: 'Ceremony Arch, Linens & Table Florals',
      allocatedUsd: Math.round(baseTotal * 0.15),
      spentUsd: Math.round(baseTotal * 0.05),
      status: 'Deposit Paid',
    },
    {
      id: 'b-photo',
      category: 'Photography & Music',
      label: 'Photography, Film & Ceremony Ensemble',
      allocatedUsd: Math.round(baseTotal * 0.14),
      spentUsd: Math.round(baseTotal * 0.04),
      status: 'Planned',
    },
    {
      id: 'b-attire',
      category: 'Attire & Beauty',
      label: 'Wedding Attire, Tailoring & Styling',
      allocatedUsd: Math.round(baseTotal * 0.1),
      spentUsd: Math.round(baseTotal * 0.06),
      status: 'Paid',
    },
    {
      id: 'b-legal',
      category: 'Legal & Paperwork',
      label: `${destination.country} Apostilles, Translator & Licensing`,
      allocatedUsd: Math.round(Math.max(1200, baseTotal * 0.05)),
      spentUsd: 450,
      status: 'Deposit Paid',
    },
    {
      id: 'b-guest',
      category: 'Guest Logistics',
      label: 'Welcome Event, Shuttles & Printed Suite',
      allocatedUsd: Math.round(baseTotal * 0.12),
      spentUsd: 0,
      status: 'Planned',
    },
  ];
}

export const INITIAL_GUESTS: GuestEntry[] = [
  { id: 'g1', name: 'Elena & Marco Rossi', email: 'elena.rossi@example.com', partySize: 2, rsvp: 'Confirmed', dietary: 'None', tableNumber: 1, side: 'Partner A' },
  { id: 'g2', name: 'Claire Beaumont', email: 'claire.b@example.com', partySize: 1, rsvp: 'Confirmed', dietary: 'Gluten-Free', tableNumber: 1, side: 'Partner B' },
  { id: 'g3', name: 'Kenji & Hana Sato', email: 'kenji.sato@example.com', partySize: 2, rsvp: 'Confirmed', dietary: 'Pescatarian', tableNumber: 2, side: 'Mutual' },
  { id: 'g4', name: 'David & Priya Patel', email: 'priya.p@example.com', partySize: 2, rsvp: 'Confirmed', dietary: 'Vegetarian', tableNumber: 2, side: 'Mutual' },
  { id: 'g5', name: 'Sofia Morales', email: 'sofia.m@example.com', partySize: 2, rsvp: 'Pending', dietary: 'Nut Allergy', tableNumber: 3, side: 'Partner A' },
  { id: 'g6', name: 'Liam & Hannah Brooks', email: 'liam.brooks@example.com', partySize: 2, rsvp: 'Confirmed', dietary: 'Vegan', tableNumber: 3, side: 'Partner B' },
  { id: 'g7', name: 'Arthur Vance', email: 'arthur.v@example.com', partySize: 1, rsvp: 'Declined', dietary: 'None', tableNumber: null, side: 'Partner A' },
  { id: 'g8', name: 'Nadia Al-Mansoor', email: 'nadia.am@example.com', partySize: 2, rsvp: 'Confirmed', dietary: 'Halal', tableNumber: 4, side: 'Mutual' },
];

export function synthesizeCustomDestination(
  city: string,
  country: string,
  lat = 0,
  lng = 0
): DestinationProfile {
  const cleanCity = city.trim() || 'Custom Destination';
  const cleanCountry = country.trim() || 'Global';
  const lowerCountry = cleanCountry.toLowerCase();

  let currencyCode = 'USD';
  let currencySymbol = '$';
  let rate = 1;
  let avgCost = 340;
  let residency = 2;

  if (/(uk|united kingdom|england|scotland|london)/i.test(lowerCountry)) {
    currencyCode = 'GBP';
    currencySymbol = '£';
    rate = 0.79;
    avgCost = 410;
    residency = 7;
  } else if (/(spain|portugal|greece|germany|austria|ireland|netherlands|belgium|switzerland|italy|france)/i.test(lowerCountry)) {
    currencyCode = 'EUR';
    currencySymbol = '€';
    rate = 0.92;
    avgCost = 390;
    residency = 5;
  } else if (/(canada|toronto|vancouver|montreal)/i.test(lowerCountry)) {
    currencyCode = 'CAD';
    currencySymbol = 'C$';
    rate = 1.38;
    avgCost = 350;
    residency = 0;
  } else if (/(australia|sydney|melbourne)/i.test(lowerCountry)) {
    currencyCode = 'AUD';
    currencySymbol = 'A$';
    rate = 1.54;
    avgCost = 380;
    residency = 30;
  } else if (/(india|udaipur|jaipur|mumbai|delhi)/i.test(lowerCountry)) {
    currencyCode = 'INR';
    currencySymbol = '₹';
    rate = 84;
    avgCost = 220;
    residency = 30;
  } else if (/(thailand|bali|indonesia|vietnam)/i.test(lowerCountry)) {
    currencyCode = 'USD';
    currencySymbol = '$';
    rate = 1;
    avgCost = 240;
    residency = 3;
  } else if (/(morocco|marrakech)/i.test(lowerCountry)) {
    currencyCode = 'MAD';
    currencySymbol = 'MAD ';
    rate = 9.9;
    avgCost = 270;
    residency = 10;
  }

  return {
    id: `custom-${cleanCity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    city: cleanCity,
    country: cleanCountry,
    region: 'Localized Global Profile',
    coordinates: { lat, lng },
    currencyCode,
    currencySymbol,
    usdToLocalRate: rate,
    peakSeasons: ['Spring', 'Early Autumn'],
    avgCostPerGuestUsd: avgCost,
    ceremonyStyle: `${cleanCity} Boutique Estate & Regional Celebration`,
    summary: `Tailored planning workspace for ${cleanCity}, ${cleanCountry} with localized ${currencyCode} cost benchmarks, regional legal timeline, and AI concierge guidance.`,
    heroImage: VENUE_IMAGES.flatlay,
    legalResidencyDays: residency,
    legalRequirements: [
      {
        title: `${cleanCountry} Civil Registry & Notice of Marriage`,
        leadTime: '3–6 months before',
        details: `Verify municipal residency (${residency} days estimated) and apostilled birth/single-status certificates for ${cleanCountry}.`,
      },
      {
        title: 'Certified Translations & Witness Identification',
        leadTime: '6–8 weeks before',
        details: `Prepare official translations into the local administrative language of ${cleanCity} with valid passports for witnesses.`,
      },
    ],
    culturalTraditions: [
      {
        title: `${cleanCity} Regional Welcome Gathering`,
        timing: 'Evening prior',
        description: `Host guests with regional seasonal dishes and acoustic local musicians indigenous to ${cleanCountry}.`,
      },
      {
        title: 'Local Artisan Favor Keepsake',
        timing: 'Reception',
        description: `Commission local ceramics, textiles, or botanicals crafted in ${cleanCity} for each table setting.`,
      },
    ],
  };
}
