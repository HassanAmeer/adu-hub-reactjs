// ADU Navi Local Persistent Database Service
// Provides CRUD capabilities for Super Admin and User dashboards
// Falls back to localStorage and loads default mock data if not initialized.

import { aduRules as initialRules, buildSteps as initialBuildSteps } from '../data/mockData';
import { ALL_50_STATES } from '../data/statesData';
import { doc, updateDoc, setDoc, deleteDoc, getDocs, collection } from 'firebase/firestore';
import { auth, db } from './firebase';
import { COLLECTIONS } from '../config';
import { SEED_RESOURCES } from '../seed/seedData';

const getDateXDaysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
};

const DEFAULT_USERS = [
  {
    id: 'admin-id',
    name: 'Super Admin',
    email: 'admin@adunavi.com',
    role: 'admin',
    status: 'active',
    subscription: 'pro',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(120),
    subscriptionActivatedDate: getDateXDaysAgo(30),
    subscriptionExpiresDate: getDateXDaysAgo(-30)
  },
  {
    id: 'user-homeowner-id',
    name: 'Jane Doe',
    email: 'jane@example.com',
    role: 'homeowner',
    status: 'active',
    subscription: 'free',
    savedProperties: [
      { id: 'prop-1', address: '123 Main St, San Diego, CA 92101', status: 'Feasible', img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop', tags: ['Detached', 'Solar'] },
      { id: 'prop-2', address: '456 Oak Ln, Austin, TX 78701', status: 'In Review', img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=400&auto=format&fit=crop', tags: ['Garage Conversion'] }
    ],
    savedPros: [1],
    joinedDate: getDateXDaysAgo(0) // Today
  },
  {
    id: 'user-pro-id',
    name: 'Alex Rivera',
    email: 'alex@coastaldesign.com',
    role: 'professional',
    status: 'active',
    subscription: 'pro',
    savedProperties: [],
    savedPros: [],
    proListingId: 1,
    leads: [
      { id: 'lead-1', name: 'Mark Smith', email: 'mark@gmail.com', phone: '619-555-0129', property: '789 Pine Rd, San Diego, CA', message: 'Interested in building a detached 800 sq ft ADU.', date: getDateXDaysAgo(2) },
      { id: 'lead-2', name: 'Sarah Connor', email: 'sarah@hotmail.com', phone: '858-555-0982', property: '456 Hill Ave, La Jolla, CA', message: 'Looking for a general estimate for garage conversion.', date: getDateXDaysAgo(1) }
    ],
    joinedDate: getDateXDaysAgo(2), // Last 7 days
    subscriptionActivatedDate: getDateXDaysAgo(2),
    subscriptionExpiresDate: getDateXDaysAgo(-28)
  },
  {
    id: 'user-investor-id',
    name: 'Marcus Vance',
    email: 'marcus@vancecapital.com',
    role: 'investor',
    status: 'active',
    subscription: 'pro',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(5) // Last 7 days
  },
  {
    id: 'user-homeowner-2',
    name: 'Emily Watson',
    email: 'emily.watson@gmail.com',
    role: 'homeowner',
    status: 'active',
    subscription: 'free',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(15) // Last 30 days
  },
  {
    id: 'user-pro-2',
    name: 'David Chen',
    email: 'dchen@bayarchitecture.com',
    role: 'professional',
    status: 'active',
    subscription: 'pro',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(25) // Last 30 days
  },
  {
    id: 'user-investor-2',
    name: 'Sophia Patel',
    email: 'spatel@equityadu.com',
    role: 'investor',
    status: 'active',
    subscription: 'free',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(45) // Last 60 days
  },
  {
    id: 'user-homeowner-3',
    name: 'Robert Garcia',
    email: 'rgarcia@yahoo.com',
    role: 'homeowner',
    status: 'suspended',
    subscription: 'free',
    savedProperties: [],
    savedPros: [],
    joinedDate: getDateXDaysAgo(75) // Last 90 days
  }
];

const DEFAULT_DIRECTORY = [
  // --- SAN DIEGO, CA (5 Verified Companies) ---
  {
    id: 1,
    name: 'Coastal Design Studio',
    role: 'Architect',
    rating: 4.9,
    reviews: 124,
    reviewSource: 'Google Reviews',
    location: 'San Diego, CA',
    tags: ['Detached', 'Conversion', 'Modern'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 28,
    websiteClickCount: 64,
    email: 'contact@coastaldesign.com',
    phone: '619-555-1234',
    website: 'https://coastaldesign.com',
    description: 'Top Google-reviewed architecture studio specializing in modern and eco-friendly ADUs in San Diego.'
  },
  {
    id: 2,
    name: 'Pacific ADU Builders',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 96,
    reviewSource: 'Yelp 4.5+',
    location: 'San Diego, CA',
    tags: ['Garage Conversion', 'Turnkey', 'Permitted'],
    images: [
      'https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 19,
    websiteClickCount: 42,
    email: 'build@pacificadu.com',
    phone: '619-555-9876',
    website: 'https://pacificadu.com',
    description: 'Yelp 4.8-star rated contractor delivering turn-key attached and detached ADUs across San Diego County.'
  },
  {
    id: 3,
    name: 'SnapADU San Diego',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 180,
    reviewSource: 'Google Reviews',
    location: 'San Diego, CA',
    tags: ['Turnkey', 'Detached', 'Prefab Ready'],
    images: [
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$45 / lead',
    leadClickCount: 38,
    websiteClickCount: 82,
    email: 'hello@snapadu.com',
    phone: '619-555-2244',
    website: 'https://snapadu.com',
    description: 'Premier turnkey ADU builder in Greater San Diego specializing in seamless permits and end-to-end design-build.'
  },
  {
    id: 4,
    name: 'San Diego Modular Units',
    role: 'ADU Consultant',
    rating: 4.7,
    reviews: 68,
    reviewSource: 'Angi Approved',
    location: 'San Diego, CA',
    tags: ['Modular', 'Prefab', 'Fast Permit'],
    images: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$25 / lead',
    leadClickCount: 14,
    websiteClickCount: 31,
    email: 'info@sdmodular.com',
    phone: '619-555-4321',
    website: 'https://sdmodular.com',
    description: 'Angi-certified prefab ADU specialist reducing site construction timelines by 50%.'
  },
  {
    id: 5,
    name: 'Crest Backyard Homes',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 112,
    reviewSource: 'Google Reviews',
    location: 'San Diego, CA',
    tags: ['Manufactured', 'Custom Casita', 'Affordable'],
    images: [
      'https://images.unsplash.com/photo-1600585154526-990dced4ea0d?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 20,
    websiteClickCount: 47,
    email: 'info@crestbackyardhomes.com',
    phone: '619-555-7711',
    website: 'https://crestbackyardhomes.com',
    description: 'San Diego family-owned modular builder providing turnkey casitas, foundations, and utility installations.'
  },

  // --- LOS ANGELES, CA (5 Verified Companies) ---
  {
    id: 6,
    name: 'Precision Build ADU',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 189,
    reviewSource: 'Yelp 4.5+',
    location: 'Los Angeles, CA',
    tags: ['Modular', 'Eco-Friendly', 'Hillside Compliant'],
    images: [
      'https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$50 / lead',
    leadClickCount: 35,
    websiteClickCount: 88,
    email: 'info@precisionbuildadu.com',
    phone: '213-555-7890',
    website: 'https://precisionbuildadu.com',
    description: 'Top Yelp 4.8-star rated construction firm for detached and garage conversion ADUs in Los Angeles.'
  },
  {
    id: 7,
    name: 'LA Urban Dwelling Studio',
    role: 'Architect',
    rating: 4.9,
    reviews: 142,
    reviewSource: 'Google Reviews',
    location: 'Los Angeles, CA',
    tags: ['Modern Architectural', 'JADU Specialist'],
    images: [
      'https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$45 / lead',
    leadClickCount: 22,
    websiteClickCount: 51,
    email: 'hello@laurbandwelling.com',
    phone: '310-555-0199',
    website: 'https://laurbandwelling.com',
    description: 'Google 4.9-star architectural group navigating LA City planning and SB 9 multi-unit provisions.'
  },
  {
    id: 8,
    name: 'Otto ADU Los Angeles',
    role: 'Architect',
    rating: 4.9,
    reviews: 74,
    reviewSource: 'Google Reviews',
    location: 'Los Angeles, CA',
    tags: ['Standard Plans', 'Architectural', 'Sustainable'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 26,
    websiteClickCount: 60,
    email: 'hello@ottoadu.com',
    phone: '213-555-6677',
    website: 'https://ottoadu.com',
    description: 'Architect-led design and build studio delivering customizable high-end ADUs with LADBS pre-approved plans.'
  },
  {
    id: 9,
    name: 'United ADU Los Angeles',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 115,
    reviewSource: 'Yelp 4.5+',
    location: 'Los Angeles, CA',
    tags: ['Garage Conversion', 'Stick Built', 'Full Turnkey'],
    images: [
      'https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$45 / lead',
    leadClickCount: 30,
    websiteClickCount: 68,
    email: 'contact@unitedadu.com',
    phone: '818-555-3434',
    website: 'https://unitedadu.com',
    description: 'General contractor team specializing in Valley and Central LA garage conversions with fixed-price agreements.'
  },
  {
    id: 10,
    name: 'Abodu Southern California',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 165,
    reviewSource: 'Google Reviews',
    location: 'Los Angeles, CA',
    tags: ['Prefab', 'LADBS Approved', 'Fast Installation'],
    images: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$60 / lead',
    leadClickCount: 41,
    websiteClickCount: 95,
    email: 'hello@abodu.com',
    phone: '323-555-8900',
    website: 'https://abodu.com',
    description: 'Factory-built premium ADUs craned into backyards in days with guaranteed permitting schedules.'
  },

  // --- SAN FRANCISCO, CA (5 Verified Companies) ---
  {
    id: 11,
    name: 'Urban Dwelling Co.',
    role: 'ADU Consultant',
    rating: 5.0,
    reviews: 82,
    reviewSource: 'Google Reviews',
    location: 'San Francisco, CA',
    tags: ['Feasibility', 'Permitting', 'Historical'],
    images: [
      'https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$30 / lead',
    leadClickCount: 16,
    websiteClickCount: 39,
    email: 'hello@urbandwelling.co',
    phone: '415-555-4567',
    website: 'https://urbandwelling.co',
    description: 'Google 5.0-star consulting firm aiding SF homeowners through slope feasibility and seismic codes.'
  },
  {
    id: 12,
    name: 'Acton ADU Bay Area',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 210,
    reviewSource: 'Google Reviews',
    location: 'San Francisco, CA',
    tags: ['Design-Build', 'Detached', 'Full Service'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$55 / lead',
    leadClickCount: 39,
    websiteClickCount: 89,
    email: 'info@actonadu.com',
    phone: '408-555-2233',
    website: 'https://actonadu.com',
    description: 'Over 30 years building custom ADUs in Northern California with dedicated municipal permit liaisons.'
  },
  {
    id: 13,
    name: 'Villa Homes Bay Area',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 195,
    reviewSource: 'Yelp 4.5+',
    location: 'San Francisco, CA',
    tags: ['Prefab', 'Turnkey', 'Modern Living'],
    images: [
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$50 / lead',
    leadClickCount: 34,
    websiteClickCount: 76,
    email: 'hello@villahomes.com',
    phone: '415-555-9011',
    website: 'https://villahomes.com',
    description: 'Design-forward prefab home builder delivering beautiful, energy-efficient backyard homes in the Bay Area.'
  },
  {
    id: 14,
    name: 'Modern Empathy ADU',
    role: 'Architect',
    rating: 4.9,
    reviews: 68,
    reviewSource: 'Google Reviews',
    location: 'San Francisco, CA',
    tags: ['Accessibility', 'Universal Design', 'Aging in Place'],
    images: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 18,
    websiteClickCount: 45,
    email: 'team@modernempathy.com',
    phone: '650-555-7812',
    website: 'https://modernempathy.com',
    description: 'Bay Area architects focused on zero-step, universally accessible ADUs designed for multigenerational families.'
  },
  {
    id: 15,
    name: 'Bay Area Modular Solutions',
    role: 'ADU Consultant',
    rating: 4.8,
    reviews: 84,
    reviewSource: 'Angi Approved',
    location: 'San Francisco, CA',
    tags: ['Site Feasibility', 'Crane Logistics', 'Foundation'],
    images: [
      'https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$30 / lead',
    leadClickCount: 15,
    websiteClickCount: 38,
    email: 'info@bayareamodular.com',
    phone: '415-555-6600',
    website: 'https://bayareamodular.com',
    description: 'Expert consultants navigating San Francisco Planning, fire department access, and PG&E utility separation.'
  },

  // --- SACRAMENTO, CA (5 Verified Companies) ---
  {
    id: 16,
    name: 'Golden State Architects',
    role: 'Architect',
    rating: 4.8,
    reviews: 215,
    reviewSource: 'Google Reviews',
    location: 'Sacramento, CA',
    tags: ['Luxury', 'Historical', 'Custom'],
    images: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 31,
    websiteClickCount: 72,
    email: 'info@goldenstatearch.com',
    phone: '916-555-8833',
    website: 'https://goldenstatearch.com',
    description: 'Award-winning Sacramento architects with 200+ Google 5-star reviews for custom ADU structures.'
  },
  {
    id: 17,
    name: 'Anchored Tiny Homes Sacramento',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 320,
    reviewSource: 'Google Reviews',
    location: 'Sacramento, CA',
    tags: ['Custom Built', 'Turnkey', 'Rapid Permitting'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$50 / lead',
    leadClickCount: 46,
    websiteClickCount: 104,
    email: 'info@anchoredtinyhomes.com',
    phone: '916-555-3200',
    website: 'https://anchoredtinyhomes.com',
    description: 'Sacramento-based nationwide builder delivering custom stick-built ADUs from concept to keys.'
  },
  {
    id: 18,
    name: 'California Modulars Sacramento',
    role: 'General Contractor',
    rating: 4.7,
    reviews: 92,
    reviewSource: 'Yelp 4.5+',
    location: 'Sacramento, CA',
    tags: ['Modular', 'Budget Friendly', 'Energy Efficient'],
    images: [
      'https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 21,
    websiteClickCount: 52,
    email: 'sales@californiamodulars.com',
    phone: '916-555-7640',
    website: 'https://californiamodulars.com',
    description: 'Yelp 4.7-star contractor building code-compliant modular ADUs across Sacramento and Placer County.'
  },
  {
    id: 19,
    name: 'AVP Drafting & ADU Solutions',
    role: 'ADU Consultant',
    rating: 4.9,
    reviews: 78,
    reviewSource: 'Google Reviews',
    location: 'Sacramento, CA',
    tags: ['Garage Conversions', 'Utility Coordination', 'Plan Check'],
    images: [
      'https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 29,
    websiteClickCount: 65,
    email: 'plans@avpdrafting.com',
    phone: '916-555-1920',
    website: 'https://avpdrafting.com',
    description: 'Expert Sacramento drafting & permit team with practical garage conversion and plan-check experience.'
  },
  {
    id: 20,
    name: 'Capital City ADU Builders',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 86,
    reviewSource: 'Angi Approved',
    location: 'Sacramento, CA',
    tags: ['Detached', 'Addition', 'City Compliant'],
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=400&auto=format&fit=crop'
    ],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 19,
    websiteClickCount: 43,
    email: 'info@capitalcityadubuilders.com',
    phone: '916-555-4422',
    website: 'https://capitalcityadubuilders.com',
    description: 'Locally owned Sacramento builder focused on ADUs under 750 sq ft to leverage complete fee waivers.'
  },

  // --- SEATTLE, WA (5 Verified Companies) ---
  {
    id: 21,
    name: 'Emerald City ADUs',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 145,
    reviewSource: 'Google Reviews',
    location: 'Seattle, WA',
    tags: ['DADU Specialist', 'Rainier Insulation', 'Eco-Friendly'],
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$45 / lead',
    leadClickCount: 26,
    websiteClickCount: 58,
    email: 'info@emeraldcityadus.com',
    phone: '206-555-7788',
    website: 'https://emeraldcityadus.com',
    description: 'Google 4.9-star Seattle DADU builder maximizing lot efficiency under Seattle land use code.'
  },
  {
    id: 22,
    name: 'Sound ADU Specialists',
    role: 'Architect',
    rating: 4.9,
    reviews: 94,
    reviewSource: 'Google Reviews',
    location: 'Seattle, WA',
    tags: ['Pre-Approved DADU', 'Architectural Design', 'Urban Infill'],
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 22,
    websiteClickCount: 50,
    email: 'info@soundadu.com',
    phone: '206-555-4300',
    website: 'https://soundadu.com',
    description: 'Architect studio featuring City of Seattle pre-approved standard plans to fast-track permits.'
  },
  {
    id: 23,
    name: 'Seattle DADU Pros',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 110,
    reviewSource: 'Yelp 4.5+',
    location: 'Seattle, WA',
    tags: ['Detached Backyard Homes', 'Passive Solar'],
    images: ['https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 25,
    websiteClickCount: 56,
    email: 'build@seattledadu.com',
    phone: '206-555-9080',
    website: 'https://seattledadu.com',
    description: 'Full-service builders specializing in detached ADUs across King County and Central Seattle.'
  },
  {
    id: 24,
    name: 'Ballard ADU Studio',
    role: 'Architect',
    rating: 4.8,
    reviews: 76,
    reviewSource: 'Angi Approved',
    location: 'Seattle, WA',
    tags: ['Modern Nordic', 'Small Space Innovation'],
    images: ['https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 17,
    websiteClickCount: 42,
    email: 'contact@ballardadustudio.com',
    phone: '206-555-6712',
    website: 'https://ballardadustudio.com',
    description: 'Design-forward studio crafting sustainable Nordic-inspired accessory cottages in Seattle.'
  },
  {
    id: 25,
    name: 'Method Homes Pacific Northwest',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 130,
    reviewSource: 'Google Reviews',
    location: 'Seattle, WA',
    tags: ['Modular Prefab', 'LEED Certified', 'Net Zero'],
    images: ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=400&auto=format&fit=crop'],
    price: '$$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$50 / lead',
    leadClickCount: 33,
    websiteClickCount: 75,
    email: 'info@methodhomes.net',
    phone: '206-555-8822',
    website: 'https://methodhomes.net',
    description: 'Custom manufacturer of precision-engineered, architect-designed modular homes and DADUs.'
  },

  // --- AUSTIN, TX (5 Verified Companies) ---
  {
    id: 26,
    name: 'Top Tier Builders Austin',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 310,
    reviewSource: 'Yelp 4.5+',
    location: 'Austin, TX',
    tags: ['Yelp 4.5+', 'Top Rated', 'Detached Suite'],
    images: ['https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$50 / lead',
    leadClickCount: 44,
    websiteClickCount: 110,
    email: 'contact@toptier.com',
    phone: '512-555-0000',
    website: 'https://toptier.com',
    description: 'Top-rated Yelp contractor in Austin building detached granny flats and rental suites.'
  },
  {
    id: 27,
    name: 'Hill Country ADU Co.',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 88,
    reviewSource: 'Google Reviews',
    location: 'Austin, TX',
    tags: ['HOME Initiative', 'Detached Casita', 'Turnkey'],
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 24,
    websiteClickCount: 55,
    email: 'info@hillcountryadu.com',
    phone: '512-555-4320',
    website: 'https://hillcountryadu.com',
    description: 'Specialists in Austin HOME initiative zoning, building 2nd and 3rd units on residential lots.'
  },
  {
    id: 28,
    name: 'Kanga Room Systems Austin',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 145,
    reviewSource: 'Google Reviews',
    location: 'Austin, TX',
    tags: ['Prefab Cabins', 'Modern Dwellings', 'Fast Assembly'],
    images: ['https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 31,
    websiteClickCount: 70,
    email: 'info@kangaroomsystems.com',
    phone: '512-555-8911',
    website: 'https://kangaroomsystems.com',
    description: 'Austin-engineered prefabricated modern dwellings installed in weeks across Central Texas.'
  },
  {
    id: 29,
    name: 'Sett Studio Austin',
    role: 'Architect',
    rating: 4.9,
    reviews: 62,
    reviewSource: 'Google Reviews',
    location: 'Austin, TX',
    tags: ['Architectural', 'Energy Positive', 'Minimalist'],
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$45 / lead',
    leadClickCount: 19,
    websiteClickCount: 46,
    email: 'inquiries@settstudio.com',
    phone: '512-555-2270',
    website: 'https://settstudio.com',
    description: 'Boutique architectural team designing energy-positive, high-end guest homes in Austin.'
  },
  {
    id: 30,
    name: 'Austin Backyard Living',
    role: 'ADU Consultant',
    rating: 4.8,
    reviews: 79,
    reviewSource: 'Angi Approved',
    location: 'Austin, TX',
    tags: ['Feasibility', 'Rental ROI', 'City Permit Desk'],
    images: ['https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'],
    price: '$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$25 / lead',
    leadClickCount: 15,
    websiteClickCount: 34,
    email: 'info@austinbackyardliving.com',
    phone: '512-555-9099',
    website: 'https://austinbackyardliving.com',
    description: 'Consultants guiding Austin property owners through site plan reviews, tap fees, and tree ordinances.'
  },

  // --- PORTLAND, OR (5 Verified Companies) ---
  {
    id: 31,
    name: 'Rose City Backyard Homes',
    role: 'ADU Consultant',
    rating: 4.8,
    reviews: 116,
    reviewSource: 'Google Reviews',
    location: 'Portland, OR',
    tags: ['Cottage Cluster', 'Sustainable Wood', 'Permit Ready'],
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 18,
    websiteClickCount: 45,
    email: 'hello@rosecityadus.com',
    phone: '503-555-3344',
    website: 'https://rosecityadus.com',
    description: 'Portland premier advisory and design firm for backyard homes and cottage clusters.'
  },
  {
    id: 32,
    name: 'Propel Studio ADU',
    role: 'Architect',
    rating: 4.9,
    reviews: 112,
    reviewSource: 'Google Reviews',
    location: 'Portland, OR',
    tags: ['Sustainable Architecture', 'Custom Cottage'],
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 27,
    websiteClickCount: 61,
    email: 'info@propelstudio.com',
    phone: '503-555-8930',
    website: 'https://propelstudio.com',
    description: 'Award-winning Portland architects specializing in thoughtfully designed custom accessory dwellings.'
  },
  {
    id: 33,
    name: 'Shelter Solutions ADU',
    role: 'General Contractor',
    rating: 4.8,
    reviews: 96,
    reviewSource: 'Yelp 4.5+',
    location: 'Portland, OR',
    tags: ['Garage Conversion', 'Stick-Built', 'Turnkey'],
    images: ['https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 21,
    websiteClickCount: 52,
    email: 'info@sheltersolutionsllc.com',
    phone: '503-555-1177',
    website: 'https://sheltersolutionsllc.com',
    description: 'Turnkey builder helping Portland homeowners create detached and basement conversion living units.'
  },
  {
    id: 34,
    name: 'Polyphon Architecture Portland',
    role: 'Architect',
    rating: 4.8,
    reviews: 64,
    reviewSource: 'Google Reviews',
    location: 'Portland, OR',
    tags: ['Urban Infill', 'Modern Timber', 'Eco Certified'],
    images: ['https://images.unsplash.com/photo-1574067769351-34440c836935?q=80&w=400&auto=format&fit=crop'],
    price: '$$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$35 / lead',
    leadClickCount: 16,
    websiteClickCount: 40,
    email: 'info@polyphon.biz',
    phone: '503-555-6610',
    website: 'https://polyphon.biz',
    description: 'Expert residential architecture group designing harmonious backyard cottages in the Pacific Northwest.'
  },
  {
    id: 35,
    name: 'Modern Shed Pacific',
    role: 'General Contractor',
    rating: 4.9,
    reviews: 140,
    reviewSource: 'Google Reviews',
    location: 'Portland, OR',
    tags: ['Prefabricated', 'Studio Dwellings', 'Rapid Build'],
    images: ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=400&auto=format&fit=crop'],
    price: '$$',
    verified: true,
    isReferralEligible: true,
    incentiveRate: '$40 / lead',
    leadClickCount: 30,
    websiteClickCount: 68,
    email: 'info@modern-shed.com',
    phone: '503-555-9002',
    website: 'https://modern-shed.com',
    description: 'Architect-designed panelized prefab sheds, home offices, and permitted ADU living spaces.'
  }
];

const DEFAULT_ALERTS = [
  {
    id: 'ticket-1',
    date: '2026-07-20',
    state: 'California',
    title: 'Map Loading Error in Property Checker',
    status: 'critical alert',
    impact: 'Critical High',
    desc: 'Users reporting Google Maps JavaScript API key rate limit error when launching Property Checker for San Diego parcel searches.',
    timeline: [
      { status: 'pending', date: '2026-07-20T09:00:00Z', note: 'Issue reported by 4 homeowners in San Diego.' },
      { status: 'critical alert', date: '2026-07-20T09:30:00Z', note: 'System alert dispatched to lead admin & engineering team.' }
    ]
  },
  {
    id: 'ticket-2',
    date: '2026-07-19',
    state: 'Texas',
    title: 'Pending Verification of Austin SB 9 Zoning Ordinance',
    status: 'pending',
    impact: 'Medium',
    desc: 'Awaiting updated municipal zoning PDF confirmation for Austin multi-family residential lot setbacks.',
    timeline: [
      { status: 'pending', date: '2026-07-19T11:15:00Z', note: 'Zoning ticket registered and queued for verification.' }
    ]
  },
  {
    id: 'ticket-3',
    date: '2026-07-18',
    state: 'Washington',
    title: 'Update Zoning Codes for Seattle DADU Height Limits',
    status: 'in progress',
    impact: 'Medium',
    desc: 'Seattle updated maximum ridge heights for detached ADUs from 18ft to 22ft near urban centers. Syncing rules engine.',
    timeline: [
      { status: 'pending', date: '2026-07-18T10:00:00Z', note: 'City ordinance update logged.' },
      { status: 'in progress', date: '2026-07-18T14:20:00Z', note: 'Engineering team currently updating database rulesets.' }
    ]
  },
  {
    id: 'ticket-4',
    date: '2026-07-15',
    state: 'Oregon',
    title: 'Fix Subscription Zelle Transfer Receipt Modal Typo',
    status: 'fixed',
    impact: 'Low',
    desc: 'Resolved routing number label typo on Zelle Bank Wire payment modal during deposit checkout.',
    timeline: [
      { status: 'pending', date: '2026-07-15T08:30:00Z', note: 'Typo reported by admin team.' },
      { status: 'in progress', date: '2026-07-15T09:00:00Z', note: 'Correction pushed to staging.' },
      { status: 'fixed', date: '2026-07-15T10:45:00Z', note: 'Verified fix on production live server.' }
    ]
  }
];

const DEFAULT_COSTS = [
  { id: 'cost-1', state: 'California', type: 'Detached', minSize: 500, maxSize: 800, avgCost: 245000, pricePerSqFt: 385, designCost: 18000, permitCost: 8000, constructionCost: 219000, utilityCost: 7500, impactCost: 4500 },
  { id: 'cost-2', state: 'Washington', type: 'Detached', minSize: 500, maxSize: 800, avgCost: 220000, pricePerSqFt: 340, designCost: 15000, permitCost: 6000, constructionCost: 199000, utilityCost: 6000, impactCost: 3500 },
  { id: 'cost-3', state: 'Texas', type: 'Garage Conversion', minSize: 300, maxSize: 500, avgCost: 120000, pricePerSqFt: 280, designCost: 8000, permitCost: 3000, constructionCost: 109000, utilityCost: 4000, impactCost: 2000 },
  { id: 'cost-4', state: 'Oregon', type: 'Attached', minSize: 400, maxSize: 700, avgCost: 175000, pricePerSqFt: 310, designCost: 12000, permitCost: 5000, constructionCost: 158000, utilityCost: 5000, impactCost: 2500 }
];

const DEFAULT_SETTINGS = {
  notificationEmailTemplate: 'Hello {{name}},\n\nWe would like to notify you that there has been an update to the ADU laws in {{location}}.\n\nUpdate Details:\n{{details}}\n\nBest regards,\nADU Navi Team',
  notificationSmsTemplate: 'ADU Navi Law Change Alert: Laws in {{location}} have changed. Details: {{details}}',
  siteTitle: 'ADU Navi - All-in-One ADU Platform',
  metaDescription: 'Find state-by-state ADU laws, property checkers, cost estimation libraries, and professional directory lists for building ADUs.',
  enableEmailAlerts: true,
  enableSmsAlerts: false,
  backupSchedule: 'weekly',
  paymentTitle: 'Zelle & Bank Wire Transfer Details',
  paymentAddress: 'Zelle: pay@adunavi.com | Bank: Wells Fargo A/C 987654321, Routing: 122000247',
  paymentDescription: 'Please transfer the exact plan pricing amount to the address coordinates above. Once completed, upload a screenshot of your transaction confirmation. Our administrators will review the deposit and activate your subscription.'
};

const DEFAULT_DEPOSITS = [
  {
    id: 'dep-101',
    userId: 'user1@gmail.com',
    userName: 'Jane Smith',
    userEmail: 'user1@gmail.com',
    planId: 'pro',
    planName: 'Standard Pro Tier',
    price: '$49',
    status: 'approved',
    screenshot: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?q=80&w=400&auto=format&fit=crop',
    timestamp: '2026-05-20T14:35:00Z'
  },
  {
    id: 'dep-102',
    userId: 'user2@gmail.com',
    userName: 'Robert Davis',
    userEmail: 'user2@gmail.com',
    planId: 'expert',
    planName: 'Expert Builder Tier',
    price: '$99',
    status: 'pending',
    screenshot: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?q=80&w=400&auto=format&fit=crop',
    timestamp: '2026-05-25T09:15:00Z'
  }
];

const DEFAULT_LOGS = [
  { id: 'log-1', admin: 'Super Admin', action: 'Created California ADU Law ruleset', timestamp: '2026-05-19T09:30:00Z' },
  { id: 'log-2', admin: 'Super Admin', action: 'Approved listing "Coastal Design Studio"', timestamp: '2026-05-19T10:15:00Z' },
  { id: 'log-3', admin: 'Super Admin', action: 'Updated SMS delivery template settings', timestamp: '2026-05-19T11:00:00Z' }
];

const DEFAULT_PLANS = [
  { id: 'free', name: 'Free Basic Tier', price: '$0', desc: 'Allows basic setback checking and laws queries for homeowners.', features: ['3 Property Checker run limit', 'Access to State level laws', 'Read directory reviews'] },
  { id: 'pro', name: 'Standard Pro Tier', price: '$49', desc: 'Designed for professional contractors, consultants, and builders.', features: ['Direct lead acquisition queries', 'Featured directory placement badge', 'Comprehensive municipal details access'] }
];

// Helper to load/save JSON from local storage
const loadCollection = (key, defaultValue) => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  return JSON.parse(data);
};

const saveCollection = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const dbService = {
  // --- USERS ---
  getUsers: () => loadCollection('adu-db-users', DEFAULT_USERS),
  syncUsersFromFirestore: async () => {
    try {
      const querySnapshot = await getDocs(collection(db, COLLECTIONS.USERS));
      const firestoreUsers = [];
      querySnapshot.forEach((docSnap) => {
        firestoreUsers.push({ id: docSnap.id, ...docSnap.data() });
      });
      
      const localUsers = loadCollection('adu-db-users', DEFAULT_USERS);
      firestoreUsers.forEach(fUser => {
        const idx = localUsers.findIndex(u => u.id === fUser.id);
        if (idx !== -1) {
          localUsers[idx] = { ...localUsers[idx], ...fUser };
        } else {
          localUsers.push(fUser);
        }
      });
      saveCollection('adu-db-users', localUsers);
      return localUsers;
    } catch (err) {
      console.error("Error syncing users from Firestore:", err);
      return null;
    }
  },
  saveUsers: (users) => saveCollection('adu-db-users', users),
  updateUser: (userId, updatedFields) => {
    const users = dbService.getUsers();
    const index = users.findIndex(u => u.id === userId);
    let fieldsToUpdate = { ...updatedFields };

    const oldSubscription = index !== -1 ? users[index].subscription : 'free';

    // Calculate activation and expiration dates if subscription tier changes
    if (updatedFields.subscription && updatedFields.subscription !== oldSubscription) {
      if (updatedFields.subscription === 'free') {
        fieldsToUpdate.subscriptionActivatedDate = null;
        fieldsToUpdate.subscriptionExpiresDate = null;
      } else {
        const activatedDate = new Date().toISOString().split('T')[0];
        const expires = new Date();
        expires.setDate(expires.getDate() + 30);
        const expiresDate = expires.toISOString().split('T')[0];
        fieldsToUpdate.subscriptionActivatedDate = activatedDate;
        fieldsToUpdate.subscriptionExpiresDate = expiresDate;
      }
    }

    if (index !== -1) {
      users[index] = { ...users[index], ...fieldsToUpdate };
    } else {
      // Syncing new user locally
      users.push({
        id: userId,
        email: userId,
        name: userId.split('@')[0],
        subscription: 'free',
        savedProperties: [],
        savedPros: [],
        joinedDate: new Date().toISOString().split('T')[0],
        ...fieldsToUpdate
      });
    }
    dbService.saveUsers(users);

    // Persist changes to Firestore user document
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      updateDoc(userRef, fieldsToUpdate);
    } catch (err) {
      console.error("Firestore sync failed:", err);
    }

    const updatedUsers = dbService.getUsers();
    return updatedUsers.find(u => u.id === userId) || null;
  },
  deleteUser: (userId) => {
    const users = dbService.getUsers().filter(u => u.id !== userId);
    dbService.saveUsers(users);
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      deleteDoc(userRef);
    } catch (err) {
      console.error("Firestore user delete error:", err);
    }
  },
  addUser: (user) => {
    const users = dbService.getUsers();
    const newUser = {
      id: user.id || 'user-' + Date.now(),
      name: user.name || 'Anonymous User',
      email: user.email,
      role: user.role || 'homeowner',
      status: user.status || 'active',
      subscription: user.subscription || 'free',
      savedProperties: user.savedProperties || [],
      savedPros: user.savedPros || [],
      joinedDate: new Date().toISOString().split('T')[0]
    };
    users.push(newUser);
    dbService.saveUsers(users);
    try {
      const userRef = doc(db, COLLECTIONS.USERS, newUser.id);
      setDoc(userRef, newUser);
    } catch (err) {
      console.error("Firestore user add error:", err);
    }
    return newUser;
  },

  // --- STATES & CITIES ---
  getStates: () => {
    const rawStates = loadCollection('adu-db-states', ALL_50_STATES.map(s => ({
      avgCost: '$180,000 - $250,000',
      typicalRoi: '8% - 12%',
      permitTime: '2 - 6 Months',
      pdfUrl: '',
      timeline: [
        { year: '2024', title: 'Statewide ADU Legislation Updates', desc: 'Various laws introduced to ease ADU construction.' },
        { year: '2023', title: 'Local Zoning Revisions', desc: 'Many municipalities updating codes to reflect state law.' },
        { year: '2020', title: 'The ADU Revolution', desc: 'Major changes removing strict parking and owner-occupancy requirements.' }
      ],
      ...s,
      rules: s.rules || initialRules,
      grants: s.grants && s.grants.length > 0 ? s.grants : [
        { id: 'grant-1', name: s.name + ' ADU Development Grant', value: '$35,000', status: 'Active', desc: 'Financial support for qualifying middle-income and low-income homeowners to cover pre-development plans.' }
      ],
      cityDetails: s.cityDetails || {}
    })));

    // Strictly deduplicate by name to guarantee no duplicate entries (e.g. California)
    const seenNames = new Set();
    const deduped = [];
    for (const s of rawStates) {
      const nameKey = (s.name || '').trim().toLowerCase();
      if (!nameKey || seenNames.has(nameKey)) continue;
      seenNames.add(nameKey);
      deduped.push(s);
    }

    let modified = false;
    const verified = deduped.map(s => {
      if (!s.cityDetails) {
        s.cityDetails = {};
        modified = true;
      }
      const isCalifornia = s.id === 'ca' || s.id === 'california' || (s.name && s.name.toLowerCase() === 'california');
      if (isCalifornia) {
        if (!s.cities || s.cities.length === 0) {
          s.cities = ['San Diego', 'Los Angeles', 'San Francisco', 'Sacramento'];
          modified = true;
        }
        if (Object.keys(s.cityDetails).length === 0) {
          s.cityDetails = {
            'san-diego': {
              name: 'San Diego',
              permitTime: '60-90 Days',
              impactFees: '$0 - $5k',
              alerts: [
                { title: 'Coastal & Historic Overlays', desc: 'Properties within 1,000 yards of the coast or in designated historic districts require additional permits, adding 4-6 months to timelines.', type: 'amber' },
                { title: 'Fee Waiver Active', desc: 'San Diego is currently waiving development impact fees for ADUs under 750 sq ft until December 2024.', type: 'emerald' },
                { title: 'HOA Overlays', desc: 'State law restricts HOAs from banning ADUs, but they can impose "reasonable" aesthetic guidelines in San Diego.', type: 'blue' }
              ],
              amendments: [
                { title: 'Height Increases', desc: 'Allows up to 18 ft (instead of 16 ft) for detached ADUs near transit.', type: 'success' },
                { title: 'Front Yard ADUs', desc: 'Permitted only if rear yard is completely constrained.', type: 'success' },
                { title: 'Owner Occupancy', desc: 'Suspended until 2025, but may be reinstated locally afterwards.', type: 'warning' }
              ],
              zoningStandards: [
                { category: 'Setbacks', standard: '4 ft Side / Rear', notes: 'Reduced from standard 15ft' },
                { category: 'Lot Coverage', standard: 'No maximum', notes: 'State law overrides local limit' },
                { category: 'Min Lot Size', standard: 'None', notes: 'Any residentially zoned lot' },
                { category: 'Fire Sprinklers', standard: 'Required', notes: 'Only if primary has them' },
                { category: 'Architecture', standard: 'Must match primary', notes: 'Roof pitch and siding' }
              ],
              permitTimeline: [
                { step: 'Intake', time: '1-2 Weeks' },
                { step: 'Plan Review', time: '4-6 Weeks' },
                { step: 'Corrections', time: '2-4 Weeks' }
              ],
              zoningChips: ['Single Family', 'Multi-Family', 'Transit Priority', 'Historic District', 'Wildfire Zone', 'HOA Zones']
            },
            'los-angeles': {
              name: 'Los Angeles',
              permitTime: '30-60 Days',
              impactFees: '$1k - $8k',
              alerts: [
                { title: 'Hillside Regulations', desc: 'ADUs in Hillside areas have stricter height and grading limits.', type: 'amber' }
              ],
              amendments: [
                { title: 'Size Exemptions', desc: 'Allows up to 1,200 sq ft regardless of primary home size.', type: 'success' }
              ],
              zoningStandards: [
                { category: 'Setbacks', standard: '4 ft Side / Rear', notes: 'Standard for detached' }
              ],
              permitTimeline: [
                { step: 'Intake', time: '1 Week' },
                { step: 'Review', time: '3-5 Weeks' }
              ],
              zoningChips: ['Single Family', 'Multi-Family', 'Hillside Area']
            },
            'sacramento': {
              name: 'Sacramento',
              permitTime: '30-45 Days',
              impactFees: '$0 (Under 750 sq ft)',
              alerts: [
                { title: 'Streamlined Approval', desc: 'Sacramento offers rapid 30-45 day ministerial review for standard detached ADU submittals.', type: 'emerald' }
              ],
              amendments: [
                { title: 'Height Allowance', desc: 'Standard 16 ft detached; up to 18 ft within 0.5 miles of major transit stop.', type: 'success' }
              ],
              zoningStandards: [
                { category: 'Setbacks', standard: '4 ft Side / Rear', notes: 'Statewide preemption standard' },
                { category: 'Height', standard: '16 ft (18 ft near transit)', notes: 'Attached ADUs permitted up to 25 ft' }
              ],
              permitTimeline: [
                { step: 'Submittal Check', time: '1 Week' },
                { step: 'Plan Review', time: '3-4 Weeks' }
              ],
              zoningChips: ['Single Family (R-1)', 'Multi-Family', 'Transit Priority Area']
            }
          };
          modified = true;
        }
      }
      return s;
    });

    if (modified || deduped.length !== rawStates.length) {
      saveCollection('adu-db-states', verified);
    }
    return verified;
  },
  saveStates: (states) => saveCollection('adu-db-states', states),
  addState: (state) => {
    const states = dbService.getStates();
    const newState = {
      id: state.name.toLowerCase().substring(0, 2),
      name: state.name,
      status: state.status || 'Allowed',
      cities: state.cities || [],
      rules: state.rules || initialRules,
      avgCost: state.avgCost || '$180,000 - $250,000',
      typicalRoi: state.typicalRoi || '8% - 12%',
      permitTime: state.permitTime || '2 - 6 Months',
      pdfUrl: state.pdfUrl || '',
      grants: state.grants || [
        { id: 'grant-custom', name: state.name + ' Local Incentive Program', value: '$20,000', status: 'Active', desc: 'Direct cost incentives or development fee waivers.' }
      ],
      timeline: state.timeline || [
        { year: new Date().getFullYear().toString(), title: 'Ordinance Created', desc: 'Baseline local ADU ordinance finalized.' }
      ],
      cityDetails: state.cityDetails || {}
    };
    states.push(newState);
    dbService.saveStates(states);
    try {
      const stateRef = doc(db, COLLECTIONS.STATES, newState.id);
      setDoc(stateRef, newState);
    } catch (err) {
      console.error("Firestore state add error:", err);
    }
    return newState;
  },
  updateState: (stateId, updatedState) => {
    const states = dbService.getStates();
    const idx = states.findIndex(s => s.id === stateId);
    if (idx !== -1) {
      states[idx] = { ...states[idx], ...updatedState };
      dbService.saveStates(states);
      try {
        const stateRef = doc(db, COLLECTIONS.STATES, stateId);
        setDoc(stateRef, updatedState, { merge: true });
      } catch (err) {
        console.error("Firestore state update error:", err);
      }
      return states[idx];
    }
    return null;
  },
  deleteState: (stateId) => {
    const states = dbService.getStates().filter(s => s.id !== stateId);
    dbService.saveStates(states);
    try {
      const stateRef = doc(db, COLLECTIONS.STATES, stateId);
      deleteDoc(stateRef);
    } catch (err) {
      console.error("Firestore state delete error:", err);
    }
  },

  // --- PROFESSIONAL DIRECTORY ---
  getDirectory: () => {
    const list = loadCollection('adu-db-directory-v3', DEFAULT_DIRECTORY);
    if (!list || list.length < DEFAULT_DIRECTORY.length) {
      saveCollection('adu-db-directory-v3', DEFAULT_DIRECTORY);
      return DEFAULT_DIRECTORY;
    }
    return list;
  },
  saveDirectory: (dir) => saveCollection('adu-db-directory-v3', dir),
  addPro: (pro) => {
    const dir = dbService.getDirectory();
    const newPro = {
      id: Date.now(),
      name: pro.name,
      role: pro.role,
      rating: 5.0,
      reviews: 0,
      location: pro.location,
      tags: pro.tags || ['ADU Builder'],
      images: pro.images || ['https://images.unsplash.com/photo-1541913007727-4dd01126ac03?q=80&w=400&auto=format&fit=crop'],
      price: pro.price || '$$',
      verified: pro.verified || false,
      email: pro.email || '',
      phone: pro.phone || '',
      website: pro.website || '',
      description: pro.description || ''
    };
    dir.push(newPro);
    dbService.saveDirectory(dir);
    try {
      const proRef = doc(db, COLLECTIONS.PROFESSIONALS, String(newPro.id));
      setDoc(proRef, newPro);
    } catch (err) {
      console.error("Firestore pro add error:", err);
    }
    return newPro;
  },
  updatePro: (proId, updatedFields) => {
    const dir = dbService.getDirectory();
    const idx = dir.findIndex(p => String(p.id) === String(proId));
    if (idx !== -1) {
      dir[idx] = { ...dir[idx], ...updatedFields };
      dbService.saveDirectory(dir);
      try {
        const proRef = doc(db, COLLECTIONS.PROFESSIONALS, String(proId));
        setDoc(proRef, updatedFields, { merge: true });
      } catch (err) {
        console.error("Firestore pro update error:", err);
      }
      return dir[idx];
    }
    return null;
  },
  deletePro: (proId) => {
    const dir = dbService.getDirectory().filter(p => String(p.id) !== String(proId));
    dbService.saveDirectory(dir);
    try {
      const proRef = doc(db, COLLECTIONS.PROFESSIONALS, String(proId));
      deleteDoc(proRef);
    } catch (err) {
      console.error("Firestore pro delete error:", err);
    }
  },
  trackProInteraction: (proId, type) => {
    const dir = dbService.getDirectory();
    const idx = dir.findIndex(p => String(p.id) === String(proId));
    if (idx !== -1) {
      if (type === 'lead' || type === 'message' || type === 'phone') {
        dir[idx].leadClickCount = (dir[idx].leadClickCount || 0) + 1;
      } else if (type === 'website') {
        dir[idx].websiteClickCount = (dir[idx].websiteClickCount || 0) + 1;
      }
      dbService.saveDirectory(dir);
      return dir[idx];
    }
    return null;
  },
  getReferralStats: () => {
    const dir = dbService.getDirectory();
    const referralPartners = dir.filter(p => p.isReferralEligible);
    const totalLeads = dir.reduce((acc, p) => acc + (p.leadClickCount || 0), 0);
    const totalWebClicks = dir.reduce((acc, p) => acc + (p.websiteClickCount || 0), 0);
    const estimatedIncentives = (totalLeads * 35) + (totalWebClicks * 5);

    return {
      partnerCount: referralPartners.length,
      totalLeads,
      totalWebClicks,
      estimatedIncentives
    };
  },

  // --- LAW TRACKER & ALERTS ---
  getAlerts: () => loadCollection('adu-db-alerts-v2', DEFAULT_ALERTS),
  saveAlerts: (alerts) => saveCollection('adu-db-alerts-v2', alerts),
  addAlert: (alert) => {
    const alerts = dbService.getAlerts();
    const newAlert = {
      id: 'alert-' + Date.now(),
      date: new Date().toISOString().split('T')[0],
      state: alert.state || 'System',
      title: alert.title,
      status: alert.status || 'pending',
      impact: alert.impact || 'Medium',
      desc: alert.desc,
      timeline: [
        { status: alert.status || 'pending', date: new Date().toISOString(), note: 'Ticket logged by administrator.' }
      ]
    };
    alerts.push(newAlert);
    dbService.saveAlerts(alerts);
    dbService.addLog(`Created system ticket alert: "${alert.title}"`);
    return newAlert;
  },
  updateAlert: (alertId, updatedFields) => {
    const alerts = dbService.getAlerts();
    const idx = alerts.findIndex(a => a.id === alertId);
    if (idx !== -1) {
      alerts[idx] = { ...alerts[idx], ...updatedFields };
      dbService.saveAlerts(alerts);
      return alerts[idx];
    }
    return null;
  },
  updateAlertStatus: (alertId, newStatus, note = '') => {
    const alerts = dbService.getAlerts();
    const idx = alerts.findIndex(a => a.id === alertId);
    if (idx !== -1) {
      alerts[idx].status = newStatus;
      if (!alerts[idx].timeline) {
        alerts[idx].timeline = [];
      }
      alerts[idx].timeline.push({
        status: newStatus,
        date: new Date().toISOString(),
        note: note || `Status updated to ${newStatus}`
      });
      dbService.saveAlerts(alerts);
      dbService.addLog(`Updated system ticket "${alerts[idx].title}" status to "${newStatus}"`);
      return alerts[idx];
    }
    return null;
  },
  deleteAlert: (alertId) => {
    const alerts = dbService.getAlerts().filter(a => a.id !== alertId);
    dbService.saveAlerts(alerts);
  },

  // --- COST LIBRARY ---
  getCosts: () => loadCollection('adu-db-costs', DEFAULT_COSTS),
  saveCosts: (costs) => saveCollection('adu-db-costs', costs),
  addCost: (cost) => {
    const costs = dbService.getCosts();
    const newCost = {
      id: 'cost-' + Date.now(),
      state: cost.state,
      type: cost.type || 'Detached',
      minSize: Number(cost.minSize) || 400,
      maxSize: Number(cost.maxSize) || 800,
      avgCost: Number(cost.avgCost) || 200000,
      pricePerSqFt: Number(cost.pricePerSqFt) || 300,
      designCost: Number(cost.designCost) || 12000,
      permitCost: Number(cost.permitCost) || 5000,
      constructionCost: Number(cost.constructionCost) || 183000,
      utilityCost: Number(cost.utilityCost) || 5000,
      impactCost: Number(cost.impactCost) || 2500
    };
    costs.push(newCost);
    dbService.saveCosts(costs);
    try {
      const costRef = doc(db, COLLECTIONS.COSTS, newCost.id);
      setDoc(costRef, newCost);
    } catch (err) {
      console.error("Firestore cost add error:", err);
    }
    return newCost;
  },
  updateCost: (costId, updatedFields) => {
    const costs = dbService.getCosts();
    const idx = costs.findIndex(c => c.id === costId);
    if (idx !== -1) {
      costs[idx] = { ...costs[idx], ...updatedFields };
      dbService.saveCosts(costs);
      try {
        const costRef = doc(db, COLLECTIONS.COSTS, costId);
        setDoc(costRef, updatedFields, { merge: true });
      } catch (err) {
        console.error("Firestore cost update error:", err);
      }
      return costs[idx];
    }
    return null;
  },
  deleteCost: (costId) => {
    const costs = dbService.getCosts().filter(c => c.id !== costId);
    dbService.saveCosts(costs);
    try {
      const costRef = doc(db, COLLECTIONS.COSTS, costId);
      deleteDoc(costRef);
    } catch (err) {
      console.error("Firestore cost delete error:", err);
    }
  },

  // --- SETTINGS ---
  getSettings: () => loadCollection('adu-db-settings', DEFAULT_SETTINGS),
  saveSettings: (settings) => {
    saveCollection('adu-db-settings', settings);
    try {
      const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'global');
      setDoc(settingsRef, settings, { merge: true });
    } catch (err) {
      console.error("Firestore settings sync error:", err);
    }
  },

  // --- ACTIVITY LOGS ---
  getLogs: () => loadCollection('adu-db-logs', DEFAULT_LOGS),
  addLog: (action) => {
    const logs = dbService.getLogs();
    const newLog = {
      id: 'log-' + Date.now(),
      admin: 'Super Admin',
      action,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog);
    // limit to 100 logs
    saveCollection('adu-db-logs', logs.slice(0, 100));
    return newLog;
  },
  clearLogs: () => {
    saveCollection('adu-db-logs', []);
  },
  getPlans: () => {
    const plans = loadCollection('adu-db-plans', DEFAULT_PLANS);
    // Limit to Free and Pro plans only, filtering out legacy expert tiers
    const filtered = plans.filter(p => p.id === 'free' || p.id === 'pro');
    if (filtered.length !== plans.length) {
      dbService.savePlans(filtered);
      return filtered;
    }
    return plans;
  },
  savePlans: (plans) => {
    saveCollection('adu-db-plans', plans);
    plans.forEach(async (plan) => {
      try {
        const planRef = doc(db, COLLECTIONS.SUBSCRIPTIONS, plan.id);
        await setDoc(planRef, plan, { merge: true });
      } catch (err) {
        console.error(`Firestore plans sync failed for ${plan.id}:`, err);
      }
    });
  },
  getDeposits: () => loadCollection('adu-db-deposits', DEFAULT_DEPOSITS),
  saveDeposits: (deposits) => {
    saveCollection('adu-db-deposits', deposits);
    deposits.forEach(async (dep) => {
      try {
        const depRef = doc(db, COLLECTIONS.DEPOSITS, dep.id);
        await setDoc(depRef, dep, { merge: true });
      } catch (err) {
        console.error(`Firestore deposits sync failed for ${dep.id}:`, err);
      }
    });
  },
  addDeposit: (deposit) => {
    const deposits = dbService.getDeposits();
    const newDep = {
      id: deposit.id || 'dep-' + Date.now(),
      userId: deposit.userId,
      userName: deposit.userName || 'User',
      userEmail: deposit.userEmail,
      planId: deposit.planId,
      planName: deposit.planName,
      price: deposit.price,
      screenshot: deposit.screenshot || '',
      status: deposit.status || 'pending',
      timestamp: deposit.timestamp || new Date().toISOString(),
      paymentType: deposit.paymentType || 'manual',
      cardBrand: deposit.cardBrand || '',
      cardLast4: deposit.cardLast4 || '',
      paymentMethodId: deposit.paymentMethodId || '',
      ...deposit
    };
    deposits.unshift(newDep);
    dbService.saveDeposits(deposits);
    dbService.addLog(`Payment deposit of ${newDep.price} for plan ${newDep.planName || newDep.planId} recorded for ${newDep.userEmail} (${newDep.paymentType === 'stripe' ? 'Stripe Online' : 'Manual Transfer'})`);
    return newDep;
  },
  updateDeposit: (depositId, updatedFields) => {
    const deposits = dbService.getDeposits();
    const idx = deposits.findIndex(d => d.id === depositId);
    if (idx !== -1) {
      const oldDeposit = deposits[idx];
      const updatedDeposit = { ...oldDeposit, ...updatedFields };
      deposits[idx] = updatedDeposit;
      dbService.saveDeposits(deposits);

      // Status transition logic to automatically activate subscriptions
      if (updatedFields.status === 'approved' && oldDeposit.status !== 'approved') {
        dbService.updateUser(oldDeposit.userId, { subscription: oldDeposit.planId });
        dbService.addLog(`Approved payment deposit for user ${oldDeposit.userEmail}. Subscription set to ${oldDeposit.planId.toUpperCase()}.`);
      } else if (updatedFields.status === 'rejected' && oldDeposit.status === 'approved') {
        dbService.updateUser(oldDeposit.userId, { subscription: 'free' });
        dbService.addLog(`Reverted/Rejected payment deposit for user ${oldDeposit.userEmail}. Subscription reset to FREE.`);
      } else if (updatedFields.status === 'pending' && oldDeposit.status === 'approved') {
        dbService.updateUser(oldDeposit.userId, { subscription: 'free' });
        dbService.addLog(`Set payment deposit for user ${oldDeposit.userEmail} back to pending. Subscription reset to FREE.`);
      } else if (updatedFields.status === 'rejected' && oldDeposit.status !== 'rejected') {
        dbService.updateUser(oldDeposit.userId, { subscription: 'free' });
        dbService.addLog(`Rejected payment deposit for user ${oldDeposit.userEmail}. Subscription reset/kept as FREE.`);
      }
      return updatedDeposit;
    }
    return null;
  },
  deleteDeposit: (depositId) => {
    const deposits = dbService.getDeposits();
    const depositToDelete = deposits.find(d => d.id === depositId);
    const filtered = deposits.filter(d => d.id !== depositId);
    dbService.saveDeposits(filtered);
    
    // Delete from Firestore
    try {
      const depRef = doc(db, COLLECTIONS.DEPOSITS, depositId);
      deleteDoc(depRef);
    } catch (err) {
      console.error("Firestore deposit delete error:", err);
    }

    if (depositToDelete) {
      dbService.addLog(`Deleted deposit transaction receipt for user ${depositToDelete.userEmail}`);
    }
  },
  // --- BUILD STEPS ---
  getBuildSteps: () => {
    const steps = loadCollection('adu-db-steps', initialBuildSteps);
    // Auto-migrate old data: if steps don't match current default titles, reset
    if (steps.length > 0 && steps[0].title === 'Feasibility') {
      saveCollection('adu-db-steps', initialBuildSteps);
      return initialBuildSteps;
    }
    return steps;
  },
  saveBuildSteps: (steps) => saveCollection('adu-db-steps', steps),
  addBuildStep: (step) => {
    const steps = dbService.getBuildSteps();
    const newStep = {
      id: step.id || Date.now(),
      title: step.title,
      description: step.description || '',
      typicalTimeline: step.typicalTimeline || '',
      checklist: step.checklist || [],
      commonRejectionReasons: step.commonRejectionReasons || []
    };
    steps.push(newStep);
    dbService.saveBuildSteps(steps);
    dbService.addLog(`Created build step: "${newStep.title}"`);
    return newStep;
  },
  updateBuildStep: (stepId, updatedFields) => {
    const steps = dbService.getBuildSteps();
    const idx = steps.findIndex(s => s.id === Number(stepId));
    if (idx !== -1) {
      const updated = { ...steps[idx], ...updatedFields };
      steps[idx] = updated;
      dbService.saveBuildSteps(steps);
      dbService.addLog(`Updated build step: "${updated.title}"`);
      return updated;
    }
    return null;
  },
  deleteBuildStep: (stepId) => {
    const steps = dbService.getBuildSteps();
    const stepToDelete = steps.find(s => s.id === Number(stepId));
    const filtered = steps.filter(s => s.id !== Number(stepId));
    dbService.saveBuildSteps(filtered);
    if (stepToDelete) {
      dbService.addLog(`Deleted build step: "${stepToDelete.title}"`);
    }
  },

  // --- RESOURCES ---
  getResources: () => loadCollection('adu-db-resources', SEED_RESOURCES),
  saveResources: (resources) => {
    saveCollection('adu-db-resources', resources);
    resources.forEach(async (res) => {
      try {
        const resRef = doc(db, COLLECTIONS.RESOURCES, res.id);
        await setDoc(resRef, res, { merge: true });
      } catch (err) {
        console.error(`Firestore resources sync failed for ${res.id}:`, err);
      }
    });
  },
  addResource: (res) => {
    const resources = dbService.getResources();
    const newRes = {
      id: res.id || 'res-' + Date.now(),
      title: res.title,
      type: res.type || 'PDF Document',
      size: res.size || '1.0 MB',
      desc: res.desc || '',
      fileUrl: res.fileUrl || '',
      access: res.access || 'all'
    };
    resources.unshift(newRes);
    dbService.saveResources(resources);
    dbService.addLog(`Created new download resource: "${newRes.title}"`);
    return newRes;
  },
  updateResource: (resId, updatedFields) => {
    const resources = dbService.getResources();
    const idx = resources.findIndex(r => r.id === resId);
    if (idx !== -1) {
      const updated = { ...resources[idx], ...updatedFields };
      resources[idx] = updated;
      dbService.saveResources(resources);
      dbService.addLog(`Updated download resource: "${updated.title}"`);
      return updated;
    }
    return null;
  },
  deleteResource: (resId) => {
    const resources = dbService.getResources();
    const resToDelete = resources.find(r => r.id === resId);
    const filtered = resources.filter(r => r.id !== resId);
    dbService.saveResources(filtered);
    
    // Delete from Firestore
    try {
      const resRef = doc(db, COLLECTIONS.RESOURCES, resId);
      deleteDoc(resRef);
    } catch (err) {
      console.error("Firestore resource delete error:", err);
    }

    if (resToDelete) {
      dbService.addLog(`Deleted download resource: "${resToDelete.title}"`);
    }
  },

  // --- ZONING QUERY VOLUME ANALYTICS ---
  getZoningQueryStats: (timeline = '30days', locationFilter = 'all') => {
    const mockQueries = [
      { id: 'q-101', address: '1240 Grand Ave', city: 'San Diego', state: 'California', date: '2026-07-21', status: 'Feasible - 1,200 sq ft Allowed', score: 94 },
      { id: 'q-102', address: '4820 Sunset Blvd', city: 'Los Angeles', state: 'California', date: '2026-07-21', status: 'Feasible - Garage Conversion', score: 88 },
      { id: 'q-103', address: '710 Congress Ave', city: 'Austin', state: 'Texas', date: '2026-07-20', status: 'Feasible - JADU Allowed', score: 91 },
      { id: 'q-104', address: '320 Pine St', city: 'Seattle', state: 'Washington', date: '2026-07-20', status: 'Feasible - DADU Height 22ft', score: 96 },
      { id: 'q-105', address: '1500 Market St', city: 'San Francisco', state: 'California', date: '2026-07-19', status: 'Conditional - Historic Overlay', score: 72 },
      { id: 'q-106', address: '850 NW 23rd Ave', city: 'Portland', state: 'Oregon', date: '2026-07-19', status: 'Feasible - Cottage Cluster', score: 95 },
      { id: 'q-107', address: '240 N Central Ave', city: 'Phoenix', state: 'Arizona', date: '2026-07-18', status: 'Feasible - Detached Casita', score: 90 },
      { id: 'q-108', address: '1700 Broadway', city: 'Denver', state: 'Colorado', date: '2026-07-17', status: 'Feasible - 1,000 sq ft Max', score: 89 },
      { id: 'q-109', address: '950 Ocean Drive', city: 'Miami', state: 'Florida', date: '2026-07-16', status: 'Feasible - Secondary Unit', score: 87 },
      { id: 'q-110', address: '500 Capitol Mall', city: 'Sacramento', state: 'California', date: '2026-07-15', status: 'Feasible - Streamlined Permit', score: 98 }
    ];

    const cityBreakdown = [
      { name: 'San Diego, CA', count: 420, percent: 28 },
      { name: 'Los Angeles, CA', count: 350, percent: 23 },
      { name: 'Austin, TX', count: 240, percent: 16 },
      { name: 'Seattle, WA', count: 190, percent: 13 },
      { name: 'San Francisco, CA', count: 160, percent: 11 },
      { name: 'Portland, OR', count: 140, percent: 9 }
    ];

    const stateBreakdown = [
      { name: 'California', count: 930, percent: 62 },
      { name: 'Texas', count: 240, percent: 16 },
      { name: 'Washington', count: 190, percent: 13 },
      { name: 'Oregon', count: 140, percent: 9 }
    ];

    let totalCount = 1500;
    if (timeline === '60days') totalCount = 2850;
    if (timeline === '90days') totalCount = 4200;
    if (timeline === '1year') totalCount = 16800;
    if (timeline === '2years') totalCount = 31200;

    let filteredQueries = mockQueries;
    if (locationFilter !== 'all' && locationFilter !== 'top_cities' && locationFilter !== 'top_states') {
      const target = locationFilter.toLowerCase();
      filteredQueries = mockQueries.filter(q => 
        q.city.toLowerCase().includes(target) || 
        q.state.toLowerCase().includes(target)
      );
    }

    return {
      totalCount,
      topCity: 'San Diego, CA',
      topState: 'California',
      passRate: '94.2% Feasible',
      cityBreakdown,
      stateBreakdown,
      recentQueries: filteredQueries
    };
  }
};
