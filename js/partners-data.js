/** Vetted Gulf Coast partners shown in the public directory.
 *  Add a partner here only after they’ve applied and been approved.
 *  Applications still land in localStorage / future admin — this list is curated.
 */
export const PARTNER_CATEGORIES = {
  inspector: 'Property Inspection',
  windows: 'Windows & Doors',
  painter: 'Painting',
  landscaping: 'Landscaping',
  contractor: 'Contractor / AC',
  pest: 'Pest / Termite',
  moving: 'Moving',
  photographer: 'Photography',
  'credit-repair': 'Credit Repair',
  warranty: 'Home Warranty',
  lender: 'Lending',
  other: 'Other Services',
};

/** @typedef {{ id: string, businessName: string, category: keyof typeof PARTNER_CATEGORIES, city: string, blurb: string, website?: string, phone?: string }} VettedPartner */

/** @type {VettedPartner[]} */
export const VETTED_PARTNERS = [
  // Example entries — replace with real vetted partners as you approve them.
  // {
  //   id: 'bayshore-inspect',
  //   businessName: 'Bayshore Home Inspections',
  //   category: 'inspector',
  //   city: 'Clearwater',
  //   blurb: 'Licensed inspectors serving Pinellas sellers and buyers before listing and at closing.',
  //   website: 'https://example.com',
  //   phone: '(727) 555-0100',
  // },
];
