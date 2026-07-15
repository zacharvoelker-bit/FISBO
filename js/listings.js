export const BROWSE_AREAS = [
  { id: 'Clearwater', cities: ['Clearwater', 'Clearwater Beach'] },
  { id: 'Dunedin', cities: ['Dunedin'] },
  { id: 'St. Pete', cities: ['St. Pete Beach'] },
  { id: 'Treasure Island', cities: ['Treasure Island'] },
  { id: 'Madeira Beach', cities: ['Madeira Beach'] },
  { id: 'Indian Rocks Beach', cities: ['Indian Rocks Beach'] },
];

export const COAST_CITIES = BROWSE_AREAS.flatMap((area) => area.cities);

export function getCitiesForArea(areaId) {
  if (!areaId) return null;
  const area = BROWSE_AREAS.find((item) => item.id === areaId);
  return area ? area.cities : null;
}

export function listingMatchesArea(listing, areaId) {
  if (!areaId) return true;
  const cities = getCitiesForArea(areaId);
  return cities ? cities.includes(listing.city) : false;
}

export const LISTINGS = [
  {
    id: 'cw-brennan-425',
    tag: 'New Listing',
    title: 'Updated Pool Home on Quiet Clearwater Street',
    address: '1842 Greenbriar Dr',
    city: 'Clearwater',
    zip: '33763',
    price: 425000,
    beds: 3,
    baths: 2,
    sqft: 1856,
    yearBuilt: 1987,
    lotSqft: 9180,
    propertyType: 'Single Family Residence',
    garage: '2-car attached',
    hoa: null,
    annualTaxes: 3842,
    listedDate: '2026-03-12',
    owner: 'Mike & Linda Brennan',
    lat: 27.9912,
    lng: -82.7486,
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=1200&q=80',
    ],
    description: `We're Mike and Linda - we've lived in this home for 18 years and raised our family here. Our kids are grown and we're downsizing, so it's time for someone new to enjoy the pool parties and Sunday mornings on the lanai.

This is a solid block-home ranch in the Greenbriar neighborhood, five minutes to Countryside Mall and about fifteen minutes to Clearwater Beach. The roof was replaced in 2021, the HVAC is a 2022 Carrier system, and we finished a full kitchen remodel in 2023 with quartz counters, soft-close cabinets, and stainless appliances.

The backyard is the reason we bought the house: screened pool (resurfaced 2024), covered patio, and plenty of room for a grill and outdoor table. The primary suite is on one side of the house with a walk-in closet and updated bath. Two guest bedrooms share a hall bath with a tub/shower combo.

No HOA. Flood Zone X. Public water and sewer. Pinellas County schools - we're zoned for Countryside High. Showings by appointment - call or text us directly. We're happy to answer questions and can provide the seller's disclosure and utility averages.`,
    features: [
      'Screened pool',
      '2021 roof',
      '2023 kitchen remodel',
      'Fenced backyard',
      'No HOA',
      'Flood Zone X',
      'Primary suite split',
      'Indoor laundry',
      'Sprinkler system',
      'Move-in ready',
    ],
  },
  {
    id: 'dun-hayes-689',
    tag: 'Waterfront',
    title: 'Dunedin Canal Home with Dock & Gulf Access',
    address: '245 Palmetto Point Dr',
    city: 'Dunedin',
    zip: '34698',
    price: 689000,
    beds: 3,
    baths: 2.5,
    sqft: 2140,
    yearBuilt: 1998,
    lotSqft: 7840,
    propertyType: 'Single Family Residence',
    garage: '2-car attached',
    hoa: null,
    annualTaxes: 5210,
    listedDate: '2026-02-28',
    owner: 'Robert & Diane Hayes',
    lat: 28.0284,
    lng: -82.7912,
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=80',
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cd2a?w=1200&q=80',
      'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1200&q=80',
      'https://images.unsplash.com/photo-1600047509358-9dc75507daeb?w=1200&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1200&q=80',
    ],
    description: `Robert and Diane Hayes - we've enjoyed eight years on this canal and hate to leave, but work is taking us to Atlanta. If you want a true Florida waterfront lifestyle without a seven-figure price tag, this is worth a look.

The home sits on a deep-water canal with a covered boat lift and about 10 minutes to open Gulf water. Watch manatees from the dock in the morning - we've seen dolphins from the back patio more times than we can count. Impact windows and doors installed in 2020. The open living area has tile throughout, a gas fireplace, and sliding doors that stack open to the water.

Downstairs: two bedrooms, 1.5 baths, formal dining that we use as an office, and a large kitchen with breakfast bar. Upstairs is the primary suite with water views, walk-in closet, and en-suite with dual vanities. Metal roof (2019). Seawall and cap inspected in 2023.

Dunedin downtown is a short bike ride - breweries, the Pinellas Trail, and Sunday market. No HOA fees. Buyer to verify dock and seawall specs with survey. We're selling as-is on cosmetic items but major systems are in good shape. Available for showings evenings and weekends - contact us through Gulf Coast FSBO.`,
    features: [
      'Canal front',
      'Boat lift',
      'Gulf access',
      'Impact windows',
      '2019 metal roof',
      'Gas fireplace',
      'Water views',
      'Seawall',
      'Open floor plan',
      'Bike to downtown Dunedin',
    ],
  },
  {
    id: 'ti-mitchell-550',
    tag: 'New Listing',
    title: 'Treasure Island Beach Bungalow - Blocks to the Sand',
    address: '112 88th Ave',
    city: 'Treasure Island',
    zip: '33706',
    price: 549900,
    beds: 2,
    baths: 2,
    sqft: 1420,
    yearBuilt: 1962,
    lotSqft: 5400,
    propertyType: 'Single Family Residence',
    garage: '1-car carport',
    hoa: null,
    annualTaxes: 4688,
    listedDate: '2026-04-01',
    owner: 'Karen Mitchell',
    lat: 27.7648,
    lng: -82.7718,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80',
    ],
    description: `Hi, I'm Karen. I bought this Treasure Island bungalow in 2019 as a winter home and spent the last two years updating it top to bottom. I'm relocating to be closer to family, and I'd love to pass it to someone who wants beach-town living full-time or as a second home.

You're a 4-minute walk to the Gulf - we timed it with coffee in hand. John's Pass and Madeira Beach are minutes away by car. The house has the classic Florida mid-century charm from the street, but inside it's been brought current: new LVP flooring throughout, remodeled guest bath, refreshed kitchen with butcher-block island, and a new tankless water heater (2025).

Two real bedrooms plus a den we used as a third sleeping space. Both baths updated. The Florida room is screened and catches the Gulf breeze - our favorite spot at sunset. Outside there's room for two cars under the carport plus a storage shed. Low-maintenance landscaping, no lawn to fuss over.

Rental history available on request - we did well during season when we weren't here. Sold furnished negotiable. Flood insurance quote available from our agent. Serious inquiries only - showings Tuesday through Saturday. Reach out through Gulf Coast FSBO and we'll get you in.`,
    features: [
      'Walk to beach',
      'Fully remodeled interior',
      'Screened Florida room',
      'Tankless water heater',
      'LVP flooring',
      'Furnished negotiable',
      'Rental history',
      'No HOA',
      'Outdoor shower',
      'Storage shed',
    ],
  },
];

export function formatPrice(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMeta(listing) {
  return `${listing.beds} bd · ${listing.baths} ba · ${listing.sqft.toLocaleString()} sqft`;
}

export function formatSpecs(listing) {
  const bathLabel = Number.isInteger(listing.baths)
    ? `${listing.baths} Bath${listing.baths === 1 ? '' : 's'}`
    : `${listing.baths} Baths`;
  return `${listing.beds} Bed${listing.beds === 1 ? '' : 's'}  ${bathLabel}  ${listing.sqft.toLocaleString()} SqFt`;
}

export function formatListedDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function listingDetails(listing) {
  const rows = [
    { label: 'Property Type', value: listing.propertyType },
    { label: 'Year Built', value: String(listing.yearBuilt) },
    { label: 'Lot Size', value: `${listing.lotSqft.toLocaleString()} sqft` },
    { label: 'Garage', value: listing.garage },
    { label: 'HOA', value: listing.hoa ? `$${listing.hoa}/mo` : 'None' },
    { label: 'Annual Taxes', value: formatPrice(listing.annualTaxes) },
  ];
  return rows;
}

export function isNewListing(listing) {
  return listing.tag === 'New Listing';
}

export function ownerInitials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}
