// Google-backed AI Search & ADU Knowledge Service
// Connects to Google Gemini API with Google Search Grounding when VITE_GEMINI_API_KEY is available,
// with a deep, conversational municipal zoning & development intelligence engine fallback.

const GEMINI_API_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) || '';

// Verified statutory & municipal sources for citation
const OFFICIAL_SOURCES = {
  sacramento: [
    { title: 'City of Sacramento Planning & ADU Guidelines', url: 'https://www.cityofsacramento.gov/community-development/planning/accessory-dwelling-units' },
    { title: 'Sacramento County Zoning Code (Title III)', url: 'https://planning.saccounty.gov/' },
    { title: 'California HCD ADU Handbook 2024–2026', url: 'https://www.hcd.ca.gov/policy-and-research/accessory-dwelling-units' }
  ],
  'san diego': [
    { title: 'City of San Diego Information Bulletin 400 (ADUs)', url: 'https://www.sandiego.gov/development-services/news-programs/accessory-dwelling-units' },
    { title: 'San Diego Municipal Code §141.0302', url: 'https://docs.sandiego.gov/municode/MuniCodeChapter14/Ch14Art01Division03.pdf' },
    { title: 'California HCD Statewide Mandate (Gov Code § 65852.2)', url: 'https://www.hcd.ca.gov/policy-and-research/accessory-dwelling-units' }
  ],
  'los angeles': [
    { title: 'LADBS ADU Standard Plan Program', url: 'https://www.ladbs.org/adu' },
    { title: 'LA City Planning ADU Ordinance Guide', url: 'https://planning.lacity.gov/' },
    { title: 'California Department of Housing & Community Development', url: 'https://www.hcd.ca.gov/policy-and-research/accessory-dwelling-units' }
  ],
  'san francisco': [
    { title: 'SF Planning Department ADU Handbook', url: 'https://sfplanning.org/accessory-dwelling-units' },
    { title: 'San Francisco Department of Building Inspection (DBI)', url: 'https://sf.gov/topics/accessory-dwelling-units-adus' }
  ],
  california: [
    { title: 'California HCD Official ADU Handbook', url: 'https://www.hcd.ca.gov/policy-and-research/accessory-dwelling-units' },
    { title: 'California Gov Code § 66310–66342 (ADU & JADU Law)', url: 'https://leginfo.legislature.ca.gov/' },
    { title: 'California Assembly Bill 1033, AB 976 & AB 2533', url: 'https://leginfo.legislature.ca.gov/' }
  ],
  washington: [
    { title: 'Washington State Commerce Middle Housing & ADU Bill HB 1337', url: 'https://www.commerce.wa.gov/serving-communities/growth-management/' },
    { title: 'Seattle Department of Construction & Inspections (SDCI) DADU Guide', url: 'https://www.seattle.gov/sdci/permits/permits-we-issue-(a-z)/accessory-dwelling-units' }
  ],
  texas: [
    { title: 'Austin City Land Development Code (HOME Initiative Phase 1 & 2)', url: 'https://www.austintexas.gov/department/home-initiative' },
    { title: 'Texas Association of Builders ADU Standards', url: 'https://www.texasbuilders.org/' }
  ],
  oregon: [
    { title: 'Oregon DLCD Middle Housing & ADU Guide (HB 2001)', url: 'https://www.oregon.gov/lcd/UP/Pages/Housing-Choices.aspx' },
    { title: 'City of Portland ADU Permitting & SDC Waivers', url: 'https://www.portland.gov/bds/residential-permitting/residential-project-types/accessory-dwelling-units' }
  ],
  florida: [
    { title: 'Florida Statutes § 163.31771 (Accessory Dwelling Units)', url: 'https://www.leg.state.fl.us/statutes/' },
    { title: 'Florida Housing Coalition ADU Policy Guide', url: 'https://www.flhousing.org/' }
  ],
  'new york': [
    { title: 'NYC Department of Buildings (DOB) ADU & Basement Conversion Guide', url: 'https://www.nyc.gov/site/buildings/index.page' },
    { title: 'NY State Homes and Community Renewal (HCR) Plus One ADU Program', url: 'https://hcr.ny.gov/plus-one-adu' }
  ],
  arizona: [
    { title: 'Arizona HB 2720 Statewide ADU Mandate', url: 'https://www.azleg.gov/' },
    { title: 'City of Phoenix Planning & Development ADU Guidelines', url: 'https://www.phoenix.gov/pdd' }
  ],
  colorado: [
    { title: 'Colorado HB 24-1152 Statewide ADU Law', url: 'https://leg.colorado.gov/' },
    { title: 'City of Denver Community Planning & Development ADU Guide', url: 'https://denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Community-Planning-and-Development/Zoning/Accessory-Dwelling-Units' }
  ],
  general: [
    { title: 'California Department of Housing and Community Development (HCD)', url: 'https://www.hcd.ca.gov/policy-and-research/accessory-dwelling-units' },
    { title: 'International Code Council (ICC) 2024 Building Standards', url: 'https://www.iccsafe.org/' },
    { title: 'AARP & APA ABCs of ADUs National Guide', url: 'https://www.aarp.org/livable-communities/housing/info-2019/accessory-dwelling-units-adus.html' }
  ]
};

// Comprehensive Local Knowledge Base for instant, authoritative, multi-topic responses
const LOCAL_KNOWLEDGE = [
  {
    id: 'sacramento-height',
    keywords: ['sacramento', 'height', 'tall', 'story', 'stories'],
    mustIncludeAny: ['sacramento'],
    title: 'Sacramento ADU Height Limit Regulations',
    jurisdiction: 'Sacramento, CA',
    answer: `In the City of Sacramento, ADU height limits depend on whether the unit is detached or attached:
• **Detached ADUs:** The standard maximum height is **16 feet**. However, detached ADUs within 0.5 miles walking distance of a major transit stop can reach **18 feet** (plus 2 extra feet to match the primary roof pitch). If built as a second story over an existing detached garage, height is allowed up to **24–25 feet**.
• **Attached ADUs:** Permitted up to **25 feet** or the maximum height of the primary dwelling in the underlying zone (whichever is lower).
• **Setbacks:** Side and rear setbacks are **4 feet** from property lines.`,
    keyFacts: [
      { label: 'Detached Standard', value: '16 ft' },
      { label: 'Near Transit / 2-Story', value: '18 ft – 25 ft' },
      { label: 'Attached ADU', value: 'Up to 25 ft' },
      { label: 'Side & Rear Setback', value: '4 ft minimum' }
    ],
    sourcesKey: 'sacramento'
  },
  {
    id: 'san-diego',
    keywords: ['san diego', 'bonus', 'tpa', 'ordinance', 'rules'],
    mustIncludeAny: ['san diego'],
    title: 'San Diego ADU Regulations & Bonus Program',
    jurisdiction: 'San Diego, CA',
    answer: `San Diego is one of the most ADU-friendly jurisdictions in the country:
• **Standard Allowance:** Single-family lots can build at least one detached or attached ADU (up to 1,200 sq ft) plus one JADU (up to 500 sq ft).
• **San Diego ADU Bonus Program:** In Transit Priority Areas (TPAs), deed-restricting an ADU as affordable housing unlocks a bonus market-rate ADU, allowing multi-unit density on single-family parcels.
• **Setbacks:** 4 feet for interior side and rear; 0 feet for conversions of existing permitted structures.
• **Parking:** Zero parking spaces required within 0.5 miles of public transit or for conversions.`,
    keyFacts: [
      { label: 'Max Size', value: '1,200 sq ft' },
      { label: 'Bonus Program', value: 'Available in TPAs' },
      { label: 'Parking Minimums', value: '0 near transit' },
      { label: 'Permit Timeline', value: '60 – 90 days' }
    ],
    sourcesKey: 'san diego'
  },
  {
    id: 'los-angeles',
    keywords: ['los angeles', 'la ', 'ladbs', 'bho', 'hillside'],
    mustIncludeAny: ['los angeles', 'ladbs'],
    title: 'Los Angeles ADU Regulations & Standard Plans',
    jurisdiction: 'Los Angeles, CA',
    answer: `In the City of Los Angeles (LADBS):
• **Size Limits:** Detached ADUs can be built up to **1,200 sq ft**. Attached ADUs are allowed up to 50% of the primary home's floor area or 800 sq ft (whichever is greater).
• **LADBS Standard Plan Program:** Pre-approved architectural plans from vetted firms cut plan-check review from months down to **1–2 weeks**.
• **Hillside / BHO Zones:** Lots in Baseline Hillside Ordinance or Very High Fire Hazard Severity Zones have extra grading, sprinkler, and street-width access rules.
• **Owner-Occupancy:** Not required for ADUs in Los Angeles or statewide in California.`,
    keyFacts: [
      { label: 'Max Detached Size', value: '1,200 sq ft' },
      { label: 'Pre-Approved Plans', value: 'LADBS Standard Plans' },
      { label: 'Owner Occupancy', value: 'Not required' },
      { label: 'Permit Timeline', value: '30 – 60 days' }
    ],
    sourcesKey: 'los angeles'
  },
  {
    id: 'san-francisco',
    keywords: ['san francisco', 'sf ', 'dbi'],
    mustIncludeAny: ['san francisco'],
    title: 'San Francisco ADU Rules & DBI Process',
    jurisdiction: 'San Francisco, CA',
    answer: `In San Francisco, ADUs are governed by both State Law and local DBI/Planning programs:
• **Local vs State Program:** The State ADU program allows ministerial 60-day review for standard detached/attached units, while the Local program allows additional flexibility for multi-family soft-story buildings.
• **Ground-Floor / Basement Conversions:** Very common in SF; requires meeting ceiling height (typically 7'6") and egress window/sprinkler standards.
• **Impact Fees:** Waived for ADUs under 750 sq ft; proportional for larger units.`,
    keyFacts: [
      { label: 'Review Path', value: 'State or Local Program' },
      { label: 'Impact Fees (<750 sf)', value: '$0' },
      { label: 'Setbacks', value: '4 ft side / rear' }
    ],
    sourcesKey: 'san francisco'
  },
  {
    id: 'costs',
    keywords: ['cost', 'how much', 'price', 'budget', 'expensive', 'estimate', 'square foot', 'sq ft'],
    title: 'ADU Construction Cost Breakdown',
    jurisdiction: 'US / California Benchmarks',
    answer: `ADU costs depend heavily on build type, site slope, and utility trenching distance:
• **Garage Conversion (300–500 sq ft):** **$95,000 – $145,000** (~$280–$340/sq ft). Most economical since the slab and framing already exist.
• **Attached ADU (400–750 sq ft):** **$150,000 – $240,000** (~$320–$380/sq ft). Shares a wall and taps directly into existing plumbing/electrical.
• **Detached Stick-Built (500–1,200 sq ft):** **$220,000 – $380,000+** (~$350–$450/sq ft). Includes new foundation, utility trenching, roof, and Title 24 energy compliance.
• **Prefab / Modular:** **$180,000 – $320,000** all-in (factory unit + site prep + crane + hookups).
• **Soft Costs & Fees:** Architecture/structural engineering runs **$8,000 – $18,000**; city permit fees run **$3,000 – $9,000** (impact fees are waived in CA under 750 sq ft).`,
    keyFacts: [
      { label: 'Garage Conversion', value: '$95k – $145k' },
      { label: 'Attached ADU', value: '$150k – $240k' },
      { label: 'Detached New Build', value: '$220k – $380k+' },
      { label: 'Impact Fees (<750 sf)', value: '$0 in CA' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'setbacks',
    keywords: ['setback', 'setbacks', 'property line', 'fence', 'distance', 'separation'],
    title: 'ADU Setback & Building Separation Rules',
    jurisdiction: 'Statewide Standards',
    answer: `Under state ADU preemption laws (such as California Gov Code § 66314):
• **Side & Rear Setbacks:** Maximum required setback is **4 feet** from side and rear property lines—cities cannot demand larger setbacks for units up to 800 sq ft.
• **Existing Structure Conversions:** Converting a permitted garage or shed requires **0 feet** of additional setback, even if it sits directly on the property line.
• **Front Setbacks:** Local front-yard setbacks apply unless they would prevent building at least an 800 sq ft ADU with 4-ft side/rear setbacks.
• **Distance from Main House:** Fire/building codes typically require **5 to 10 feet** of separation between detached structures (or 1-hour fire-rated wall construction if closer).`,
    keyFacts: [
      { label: 'Side & Rear Setback', value: '4 ft max' },
      { label: 'Garage Conversion', value: '0 ft (existing footprint)' },
      { label: 'Main Home Separation', value: '5 – 10 ft typical' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'legislation',
    keywords: ['law', '2024', '2025', '2026', 'ab 1033', 'ab 976', 'ab 2533', 'legislation', 'new rules'],
    title: 'Recent ADU Legislation (AB 1033, AB 976, AB 2533)',
    jurisdiction: 'California Statewide',
    answer: `Key recent statutory updates shaping ADU development:
• **AB 1033 (Condo Sales):** Authorizes participating cities to let homeowners sell an ADU separately from the primary residence as a condominium.
• **AB 976 (No Owner-Occupancy):** Permanently eliminates owner-occupancy mandates for newly permitted ADUs (note: JADUs still require owner-occupancy of either the main home or JADU).
• **AB 2533 (Unpermitted ADU Amnesty):** Prohibits cities from denying permits to legalize unpermitted ADUs/JADUs built before January 1, 2020, unless they pose a substandard health/safety hazard.
• **Pre-Approved Plans (AB 1332):** Cities must offer a pre-approved ADU plan program with expedited review (30 days or less).`,
    keyFacts: [
      { label: 'AB 1033', value: 'Separate condo sales (opt-in)' },
      { label: 'AB 976', value: 'No owner-occupancy for ADUs' },
      { label: 'AB 2533', value: 'Pre-2020 amnesty path' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'financing',
    keywords: ['finance', 'financing', 'loan', 'heloc', 'mortgage', 'grant', 'calhfa', 'equity', 'pay for'],
    title: 'ADU Financing Options, HELOCs & Grants',
    jurisdiction: 'US / California',
    answer: `Homeowners typically fund ADU construction through one of four paths:
• **HELOC / Home Equity Loan:** Draw against existing equity (often 80–85% CLTV). Interest-only during draw period; fastest to close (2–4 weeks).
• **Construction / Renovation Loans (FHA 203k, Fannie Mae HomeStyle, RenoFi):** Underwrite based on the **After-Repair Value (ARV)** including the completed ADU—ideal if you have lower current equity.
• **Cash-Out Refinance:** Replaces your primary mortgage; makes sense only if your existing rate isn't far below current market rates.
• **CalHFA ADU Grant & Local Programs:** The California Housing Finance Agency periodically offers up to **$40,000** in pre-development/closing cost grants for eligible income-qualified homeowners, alongside local city forgivable loans.`,
    keyFacts: [
      { label: 'HELOC', value: 'Fastest (2–4 wks), uses equity' },
      { label: 'RenoFi / HomeStyle', value: 'Borrows against future ARV' },
      { label: 'CalHFA Grant', value: 'Up to $40k (when funded)' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'hoa',
    keywords: ['hoa', 'cc&r', 'ccr', 'homeowners association', 'covenant', 'architectural committee'],
    title: 'HOA & CC&R Restrictions on ADUs',
    jurisdiction: 'California & State Overrides',
    answer: `In California and several other states, **state law overrides HOA bans on ADUs**:
• **CA Civil Code § 4751 (AB 670):** Any HOA rule or CC&R that prohibits or unreasonably restricts the construction or use of an ADU or JADU on a single-family lot is **void and unenforceable**.
• **Reasonable Aesthetic Review:** An HOA may still require reasonable design compatibility (e.g., matching exterior siding, roof pitch, or paint colors), provided those rules don't unreasonably increase cost or delay approval.
• **Outside California:** States like Washington (HB 1337) and Oregon also limit HOA ability to block ADUs, though older CC&Rs in states like Texas or Florida may still require careful legal review.`,
    keyFacts: [
      { label: 'CA Civil Code § 4751', value: 'HOA ADU bans are void' },
      { label: 'Design Review', value: 'Reasonable aesthetics only' },
      { label: 'Rental Restrictions', value: 'Cannot ban 30+ day rentals' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'airbnb-str',
    keywords: ['airbnb', 'vrbo', 'short term', 'short-term', 'vacation rental', 'str', 'nightly'],
    title: 'Airbnb & Short-Term Rental (STR) Rules for ADUs',
    jurisdiction: 'Statewide & Municipal Rules',
    answer: `Short-term rental rules for ADUs are strictly regulated in most jurisdictions:
• **California 30-Day Minimum:** Under CA Gov Code § 66315 / AB 976, ADUs permitted under state law **cannot be rented for less than 30 consecutive days** (no Airbnb/VRBO weekend stays).
• **Exceptions:** Some cities allow STRs in *pre-existing* legal units or specific coastal/resort zones if you obtain a dedicated STR permit and pay Transient Occupancy Tax (TOT).
• **Other States:** Austin, TX, Seattle, WA, and Denver, CO have separate STR licensing caps—many require the homeowner to live on-site for Type 1 STR permits. Always verify municipal STR ordinances before underwriting Airbnb income.`,
    keyFacts: [
      { label: 'CA ADU Rental Min', value: '30+ days (no Airbnb)' },
      { label: 'Long-Term Lease', value: 'Fully permitted statewide' },
      { label: 'STR Penalties', value: 'Fines / permit revocation' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'utilities-septic',
    keywords: ['utility', 'utilities', 'septic', 'well', 'sewer', 'water meter', 'electric', 'panel', 'gas', 'split', 'submeter'],
    title: 'Utilities, Sewer, Septic & Splitting Meters',
    jurisdiction: 'Technical & Code Standards',
    answer: `How you connect and split utilities has a major impact on budget and monthly billing:
• **Electric:** Most ADUs share the main home's **200A+ electrical panel** with a dedicated sub-panel (saving $4,000–$10,000 in utility fees). You can install a **private sub-meter** to bill tenants accurately, or request a separate utility meter.
• **Water & Sewer:** Under CA law, cities cannot require a separate water/sewer connection for conversions or ADUs under 750 sq ft unless built with the primary home. You can tap into the main sewer lateral if slope and pipe capacity allow.
• **Septic & Well:** Rural/unincorporated lots on septic require a **perc test & septic capacity verification** from County Environmental Health. Adding bedrooms may require upgrading the tank or leach field ($10k–$25k).
• **All-Electric Trend:** Many jurisdictions (e.g., Title 24 reach codes) favor heat-pump HVAC and heat-pump water heaters, eliminating gas trenching.`,
    keyFacts: [
      { label: 'Separate Meter (<750 sf)', value: 'Not required in CA' },
      { label: 'Panel Requirement', value: 'Usually 200A main + subpanel' },
      { label: 'Septic Lots', value: 'Perc & capacity check needed' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'solar-title24',
    keywords: ['solar', 'title 24', 'energy', 'pv', 'panel', 'insulation', 'heat pump', 'ev'],
    title: 'Solar Mandate & Title 24 Energy Compliance',
    jurisdiction: 'California Energy Code',
    answer: `California's Title 24 Building Energy Efficiency Standards apply to all new ADUs:
• **Solar Mandate:** **Newly constructed detached ADUs** generally require a solar PV system sized to offset the unit's estimated annual electricity usage (often 1.5–3 kW).
• **Exemptions from Solar:** **Garage conversions, attached ADUs, and JADUs** are exempt from the solar PV requirement. Detached units shaded by trees/buildings (>70% shading) or too small for 4+ panels may also qualify for exemptions.
• **Energy Features:** Expect high-efficiency glazing (low-E), R-20/R-38 insulation, cool-roof requirements in hot zones, and heat-pump water heating/HVAC.`,
    keyFacts: [
      { label: 'New Detached ADU', value: 'Solar PV required' },
      { label: 'Conversions / Attached', value: 'Solar exempt' },
      { label: 'Title 24 Report', value: 'Required at permit submittal' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'property-tax',
    keywords: ['tax', 'taxes', 'prop 13', 'reassess', 'reassessment', 'assessor', 'property tax'],
    title: 'Property Tax Reassessment (Prop 13) for ADUs',
    jurisdiction: 'California Tax Law',
    answer: `Building an ADU **does NOT trigger a full reassessment** of your existing home:
• **Blended Assessment (Prop 13):** Under California Proposition 13, your primary residence retains its existing protected tax base. The county assessor **only adds the fair market value of the new ADU construction** to your tax roll.
• **Example:** If your home is assessed at $400,000 and you spend $200,000 building an ADU, your new assessed value becomes roughly $600,000—meaning an additional ~$2,000–$2,400/year in property taxes (at a ~1.1%–1.2% rate), not a reassessment of the whole property at current market value.`,
    keyFacts: [
      { label: 'Main Home Base', value: 'Protected (No full reassessment)' },
      { label: 'Added Tax Value', value: 'New ADU construction cost only' },
      { label: 'Typical Rate', value: '~1.1% – 1.25% of ADU value' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'insurance',
    keywords: ['insurance', 'homeowners', 'landlord', 'liability', 'fire', 'policy'],
    title: 'ADU Homeowners & Landlord Insurance',
    jurisdiction: 'Insurance Guidelines',
    answer: `You must update your insurance before construction and again before renting:
• **During Construction:** Notify your carrier and ensure your contractor carries active **General Liability ($1M+)** and **Workers' Compensation**; you may need a Course of Construction (Builder's Risk) endorsement.
• **After Completion:** Increase your Dwelling Coverage (Coverage A) or Other Structures (Coverage B) to reflect the replacement cost of the ADU.
• **If Renting:** Add a **Landlord / Dwelling Fire endorsement** and consider a **$1M Umbrella Liability policy**; require tenants to carry Renter's Insurance.`,
    keyFacts: [
      { label: 'During Build', value: 'Builder’s Risk / GL coverage' },
      { label: 'Post-Build', value: 'Update Coverage A / B limits' },
      { label: 'If Rented', value: 'Landlord endorsement + Umbrella' }
    ],
    sourcesKey: 'general'
  },
  {
    id: 'prefab-modular',
    keywords: ['prefab', 'modular', 'manufactured', 'tiny home', 'container', 'stick built', 'stick-built'],
    title: 'Prefab / Modular vs. Stick-Built ADUs',
    jurisdiction: 'Construction Methods',
    answer: `Choosing between prefab/modular and custom stick-built comes down to site access, customization, and timeline:
• **Modular / Factory-Built (HCD Insignia):** Built off-site to California Building Code (CBC) standards, craned onto a permanent foundation in 1–3 days. Cuts on-site noise and build time by **30–40%**, though crane access (overhead power lines, street width) must be verified.
• **Stick-Built Custom:** Built on-site from scratch. Best for tight urban lots, awkward slopes, irregular setbacks, or matching complex historic architecture.
• **Tiny Homes on Wheels:** Generally **do NOT qualify** as legal ADUs because they lack a permanent foundation (though some cities like LA/San Jose allow movable tiny homes under special rules).`,
    keyFacts: [
      { label: 'Prefab Timeline', value: '3 – 6 months total' },
      { label: 'Stick-Built Timeline', value: '6 – 12 months total' },
      { label: 'Tiny Homes on Wheels', value: 'Usually not legal ADUs' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'garage-conversion',
    keywords: ['garage', 'convert', 'conversion', 'carport', 'parking'],
    title: 'Garage Conversion ADU Requirements',
    jurisdiction: 'Code & Zoning',
    answer: `Garage conversions are the fastest, lowest-cost way to add an ADU:
• **No Replacement Parking Required:** Under California state law (and most progressive cities), when you convert a garage into an ADU, you **do not** have to replace the lost covered parking spaces.
• **Zero Setbacks:** Existing permitted garages can be converted in place with **0-ft setbacks**, even if they sit on the property line.
• **Key Structural Upgrades:** Typical upgrades include adding a **moisture vapor barrier** and raised/insulated subfloor over the garage slab, upgrading wall/ceiling insulation to Title 24, replacing the garage door with an insulated framed wall, and adding fire-rated drywall if attached to the main house.`,
    keyFacts: [
      { label: 'Replacement Parking', value: 'Not required (exempt)' },
      { label: 'Setbacks', value: '0 ft (existing structure)' },
      { label: 'Typical Budget', value: '$95,000 – $145,000' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'jadu',
    keywords: ['jadu', 'junior', '500 sq ft', 'efficiency kitchen'],
    title: 'Junior ADU (JADU) Rules & Differences',
    jurisdiction: 'California Gov Code § 66333',
    answer: `A Junior ADU (JADU) is a smaller, ultra-cost-effective unit carved out of your existing home:
• **Size & Location:** Up to **500 sq ft**, built entirely within the walls of an existing or proposed single-family home (including an attached garage).
• **Kitchen & Bath:** Requires an **efficiency kitchen** (sink, cooking appliance, food prep counter, cabinets) and may share a bathroom with the main house or have its own.
• **Key Catch — Owner Occupancy:** Unlike standard ADUs, **JADUs require the property owner to live in either the main house or the JADU**.
• **Combo Potential:** You can build **both** a 1,200 sq ft detached ADU *and* a 500 sq ft JADU on the same single-family lot.`,
    keyFacts: [
      { label: 'Max Size', value: '500 sq ft' },
      { label: 'Location', value: 'Inside main home / attached garage' },
      { label: 'Owner Occupancy', value: 'Required for JADUs' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'multigen-pets',
    keywords: ['mother-in-law', 'mother in law', 'parents', 'elderly', 'aging', 'senior', 'dog', 'dogs', 'pet', 'pets', 'ada', 'wheelchair', 'family', 'grandma', 'relative'],
    title: 'Multi-Generational Living, Accessibility & Pets in an ADU',
    jurisdiction: 'Design & Occupancy Guide',
    answer: `ADUs are ideal for multi-generational family living—and you have full flexibility when hosting family and pets:
• **Family Occupancy:** Yes—parents, in-laws, adult children, or caregivers can live in an ADU rent-free or under a family lease. There are no restrictions against family members living there.
• **Pets (Dogs/Cats):** Municipal ADU zoning codes **do not restrict household pets** in an ADU (standard local animal-control limits—typically 3–4 dogs per parcel—and any reasonable HOA pet rules apply). For dogs, consider **luxury vinyl plank (LVP) flooring**, a fenced side-yard dog run within the 4-ft setback area, and a Dutch door or pet-friendly screen.
• **Aging-in-Place / Accessibility:** Design with **zero-step entries**, **36-inch wide doorways**, curbless walk-in showers, blocking in bathroom walls for future grab bars, and lever-style door handles.`,
    keyFacts: [
      { label: 'Family Living', value: '100% Permitted' },
      { label: 'Pets / Dogs', value: 'Allowed (local parcel limits apply)' },
      { label: 'Universal Design', value: '36" doors & zero-step entry' }
    ],
    sourcesKey: 'general'
  },
  {
    id: 'lot-coverage',
    keywords: ['lot coverage', 'far', 'floor area ratio', 'open space', '800 sq ft', 'too small', 'lot size'],
    title: 'Lot Coverage, FAR & Minimum Guaranteed 800 sq ft Rule',
    jurisdiction: 'California Statewide Override',
    answer: `Even on tight urban lots, state law protects your right to build:
• **800 sq ft Statewide Guarantee:** Under California Gov Code § 66321, local rules on **lot coverage, Floor Area Ratio (FAR), open space, or minimum lot size** CANNOT be used to deny an ADU of at least **800 sq ft** with 4-ft side/rear setbacks and up to 16–18 ft height.
• **Larger Units (801–1,200 sq ft):** Local lot coverage and FAR limits *can* apply to the portion above 800 sq ft, depending on your zoning district.`,
    keyFacts: [
      { label: 'Guaranteed Minimum', value: '800 sq ft regardless of FAR' },
      { label: 'Standard Max', value: 'Up to 1,200 sq ft' },
      { label: 'Setback Override', value: '4 ft side / rear' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'easements-slopes-trees',
    keywords: ['easement', 'slope', 'hill', 'steep', 'tree', 'trees', 'power line', 'powerline', 'overhead', 'retaining wall', 'grading', 'flood'],
    title: 'Slopes, Easements, Protected Trees & Power Lines',
    jurisdiction: 'Site Constraints & Engineering',
    answer: `Physical site constraints require early due diligence before finalizing your ADU footprint:
• **Steep Hills / Slopes:** Slopes over 15% typically require a **geotechnical (soils) report**, engineered piers/caissons, or retaining walls—which can add **$15,000 – $50,000+** to foundation costs.
• **Utility & Access Easements:** You **cannot build** permanent structures over a recorded utility, sewer, or drainage easement. Always pull your parcel's title report / plat map first.
• **Power Lines:** Overhead high-voltage or drop lines require **California CPUC GO-95 / NEC clearances** (typically 8–10+ ft vertical/horizontal clearance from rooflines). Undergrounding a drop line costs ~$3,000–$8,000.
• **Protected / Heritage Trees:** Cities often require an **arborist report** and root-protection zones for native oaks or street trees; removing a protected tree can require mitigation fees or replacement plantings.`,
    keyFacts: [
      { label: 'Easements', value: 'No permanent build allowed over' },
      { label: 'Steep Slopes', value: 'Geotech report + pier foundation' },
      { label: 'Power Lines', value: 'Must meet NEC / GO-95 clearance' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'permitting-timeline',
    keywords: ['timeline', 'how long', 'permit', 'permits', 'approval', '60 days', 'process', 'steps'],
    title: 'ADU Permitting & Construction Timeline',
    jurisdiction: 'Ministerial Review Process',
    answer: `A typical ADU project takes **7 to 14 months** from feasibility to move-in:
• **1. Feasibility & Design (4–8 weeks):** Site survey, zoning check, floor plan, structural & Title 24 engineering.
• **2. City Plan Check (60 days statutory):** Under state law, cities must approve or issue a complete correction list within **60 days** of a complete submittal (ministerial/by-right—no public hearings). Using **pre-approved plans** can cut this to 2–4 weeks.
• **3. Construction (4–8 months):** Garage conversions take ~3–4 months; detached new builds take ~6–8 months depending on inspections and utility hookups.`,
    keyFacts: [
      { label: 'Statutory Plan Check', value: '60 days max (CA)' },
      { label: 'Approval Type', value: 'Ministerial (No hearings)' },
      { label: 'Total End-to-End', value: '7 – 14 months' }
    ],
    sourcesKey: 'california'
  },
  {
    id: 'contractor-vetting',
    keywords: ['contractor', 'builder', 'vet', 'vetting', 'license', 'bid', 'quote', 'contract'],
    title: 'How to Vet & Hire an ADU Contractor',
    jurisdiction: 'Owner Protection Best Practices',
    answer: `Protect your budget and timeline by vetting contractors rigorously:
• **Verify Active License:** Check the state licensing board (e.g., **CSLB** in California) for an active **B-General Building** license, clean disciplinary record, and active Workers' Comp + General Liability ($1M+).
• **Fixed-Price Contract & Milestone Draws:** Insist on a detailed scope of work with **fixed pricing** and progress payments tied to passed city inspections (never pay >10% or $1,000 down in CA).
• **Lien Waivers:** Collect **Conditional & Unconditional Lien Waivers** from subs/suppliers with every draw so no mechanic's lien can be placed on your home.`,
    keyFacts: [
      { label: 'Max Down Payment (CA)', value: '10% or $1,000 (whichever is less)' },
      { label: 'License Type', value: 'B - General Building' },
      { label: 'Contract Type', value: 'Fixed-price + inspection draws' }
    ],
    sourcesKey: 'general'
  },
  {
    id: 'roi-rental-yield',
    keywords: ['roi', 'return', 'yield', 'rent', 'rental', 'cash flow', 'cap rate', 'income', 'worth it', 'payback'],
    title: 'ADU ROI, Rental Yield & Equity Analysis',
    jurisdiction: 'Financial Benchmarks',
    answer: `ADUs typically deliver strong dual returns through **monthly rental cash flow** and **instant property equity**:
• **Gross Rental Yield:** In metro markets (CA, WA, OR, CO, TX), a 1–2 bed ADU (500–800 sq ft) rents for **$2,000 – $3,400/month** ($24k–$40.8k/yr). On a $220,000 build, that's an **11% – 18% gross yield** (~8%–12% net cap rate after taxes/insurance/maintenance).
• **Property Value Lift:** Appraisers typically value a permitted detached ADU at **$200–$350+ per sq ft** of added market value—often creating immediate equity upon completion.
• **Payback Period:** Typically **6 to 9 years** on a cash build, or immediate positive monthly cash flow above HELOC interest payments.`,
    keyFacts: [
      { label: 'Typical Gross Yield', value: '10% – 18% annually' },
      { label: 'Avg Metro Rent', value: '$2,000 – $3,400 / mo' },
      { label: 'Payback Horizon', value: '6 – 9 years' }
    ],
    sourcesKey: 'general'
  },
  {
    id: 'state-washington',
    keywords: ['washington', 'seattle', 'bellevue', 'tacoma', 'hb 1337', 'dadu'],
    mustIncludeAny: ['washington', 'seattle', 'bellevue', 'tacoma', 'hb 1337', 'dadu'],
    title: 'Washington State & Seattle ADU Laws (HB 1337)',
    jurisdiction: 'Washington State',
    answer: `Washington's **HB 1337** dramatically expanded ADU rights across all GMA-planning cities:
• **2 ADUs Per Lot:** Cities must allow **up to 2 ADUs** per single-family lot (attached, detached, or one of each).
• **Size & Height:** Minimum allowed size is at least **1,000 sq ft** and height at least **24 feet** (Seattle allows up to 1,000 sq ft DADUs).
• **No Owner-Occupancy:** Cities cannot require the owner to live on-site.
• **Condo Sales:** HB 1337 also allows ADUs to be sold separately as condominiums.`,
    keyFacts: [
      { label: 'Max ADUs / Lot', value: '2 ADUs allowed' },
      { label: 'Min Allowed Size', value: '1,000+ sq ft' },
      { label: 'Owner Occupancy', value: 'Not required' }
    ],
    sourcesKey: 'washington'
  },
  {
    id: 'state-texas',
    keywords: ['texas', 'austin', 'dallas', 'houston', 'san antonio', 'home initiative'],
    mustIncludeAny: ['texas', 'austin', 'dallas', 'houston', 'san antonio'],
    title: 'Texas & Austin ADU Regulations',
    jurisdiction: 'Texas',
    answer: `Texas ADU rules are set at the municipal level, with **Austin** leading the state:
• **Austin (HOME Initiative):** Allows up to **3 units** on most single-family lots (e.g., main home + 2 ADUs), removes minimum lot size barriers down to 1,800 sq ft, and eliminates parking minimums citywide.
• **Dallas / Houston / San Antonio:** Vary by zoning district—Houston has no traditional zoning (watch deed restrictions/HOA), while Dallas requires specific zoning or neighborhood overlay checks.`,
    keyFacts: [
      { label: 'Austin HOME', value: 'Up to 3 units / lot' },
      { label: 'Austin Parking', value: '0 spaces required' },
      { label: 'Deed Restrictions', value: 'Check HOA/covenants in TX' }
    ],
    sourcesKey: 'texas'
  },
  {
    id: 'state-oregon',
    keywords: ['oregon', 'portland', 'eugene', 'bend', 'hb 2001'],
    mustIncludeAny: ['oregon', 'portland', 'eugene', 'bend'],
    title: 'Oregon & Portland ADU Rules (HB 2001)',
    jurisdiction: 'Oregon',
    answer: `Oregon was an early national leader in ADU legalization:
• **Statewide Mandate:** Cities over 2,500 residents must allow at least one ADU on every single-family lot with **no owner-occupancy** and **no off-street parking** requirements.
• **Portland:** Allows up to **2 ADUs** per residential lot (or 1 ADU + duplex) and offers **System Development Charge (SDC) waivers** worth $15,000–$25,000+ if the unit is not used as a short-term rental.`,
    keyFacts: [
      { label: 'Portland SDC Waiver', value: '$15k–$25k+ savings' },
      { label: 'Owner Occupancy', value: 'Prohibited statewide' },
      { label: 'Parking', value: '0 required' }
    ],
    sourcesKey: 'oregon'
  },
  {
    id: 'state-florida',
    keywords: ['florida', 'miami', 'orlando', 'tampa', 'st. petersburg', 'jacksonville'],
    mustIncludeAny: ['florida', 'miami', 'orlando', 'tampa', 'jacksonville'],
    title: 'Florida ADU Regulations & Hurricane Code',
    jurisdiction: 'Florida',
    answer: `Florida's ADU rules are governed by local counties/cities under **Fla. Stat. § 163.31771**:
• **Local Variation:** Cities like **St. Petersburg, Orlando, Tampa, and Miami-Dade** actively allow ADUs in residential zones, while others restrict them to larger lots or family-only use.
• **Florida Building Code (HVHZ):** Units must meet strict **wind-load / hurricane impact standards** (impact windows, tie-downs, elevated finished floor in FEMA flood zones).`,
    keyFacts: [
      { label: 'Governing Rule', value: 'Municipal + Fla. Stat. § 163.31771' },
      { label: 'Wind / Flood Code', value: 'Impact glazing & FEMA elevation' }
    ],
    sourcesKey: 'florida'
  },
  {
    id: 'state-new-york',
    keywords: ['new york', 'nyc', 'brooklyn', 'queens', 'long island', 'plus one'],
    mustIncludeAny: ['new york', 'nyc', 'brooklyn', 'queens', 'long island'],
    title: 'New York & NYC ADU / Basement Conversion Rules',
    jurisdiction: 'New York State / NYC',
    answer: `New York has launched major incentives alongside strict fire/egress codes:
• **NY Plus One ADU Program:** Provides grants up to **$125,000** for low- to moderate-income homeowners in participating municipalities to build or legalize an ADU.
• **NYC:** Focuses on **City of Yes for Housing Opportunity**, expanding backyard cottages, garage conversions, and basement/cellar legalization with strict ceiling height, egress, and flood-safety standards.`,
    keyFacts: [
      { label: 'NY Plus One Grant', value: 'Up to $125,000 (eligible areas)' },
      { label: 'NYC Focus', value: 'City of Yes / safe basement ADUs' }
    ],
    sourcesKey: 'new york'
  },
  {
    id: 'state-arizona',
    keywords: ['arizona', 'phoenix', 'tucson', 'scottsdale', 'mesa', 'hb 2720'],
    mustIncludeAny: ['arizona', 'phoenix', 'tucson', 'scottsdale', 'mesa', 'hb 2720'],
    title: 'Arizona Statewide ADU Law (HB 2720)',
    jurisdiction: 'Arizona',
    answer: `Under **Arizona HB 2720** (for cities with 75,000+ population):
• **By-Right Allowance:** Homeowners can build **one attached and one detached ADU** on any single-family lot (plus a third unit on lots over 1 acre if affordable).
• **Size & Setbacks:** Up to **75% of the main home or 1,000 sq ft** (whichever is less), with **5-foot** side/rear setbacks and **no additional parking** or owner-occupancy mandates.`,
    keyFacts: [
      { label: 'Units Allowed', value: '1 attached + 1 detached' },
      { label: 'Max Size', value: '1,000 sq ft (or 75% main)' },
      { label: 'Setbacks', value: '5 ft side / rear' }
    ],
    sourcesKey: 'arizona'
  },
  {
    id: 'state-colorado',
    keywords: ['colorado', 'denver', 'boulder', 'colorado springs', 'hb 24-1152'],
    mustIncludeAny: ['colorado', 'denver', 'boulder', 'colorado springs'],
    title: 'Colorado Statewide ADU Law (HB 24-1152)',
    jurisdiction: 'Colorado',
    answer: `Under **Colorado HB 24-1152**, Front Range and subject jurisdictions must allow ADUs administratively:
• **By-Right Approval:** Cities must permit one ADU (500–750+ sq ft minimum) on single-family lots through an administrative process without public hearings.
• **No Extra Parking / Owner-Occupancy:** Bans mandatory off-street parking for ADUs (except narrow exceptions) and prohibits restrictive owner-occupancy rules.`,
    keyFacts: [
      { label: 'Approval Path', value: 'Administrative / By-right' },
      { label: 'Owner Occupancy', value: 'Prohibited under HB 24-1152' },
      { label: 'Parking', value: 'Generally exempt' }
    ],
    sourcesKey: 'colorado'
  }
];

function detectJurisdiction(text) {
  const q = (text || '').toLowerCase();
  if (q.includes('sacramento')) return { key: 'sacramento', label: 'Sacramento, CA' };
  if (q.includes('san diego')) return { key: 'san diego', label: 'San Diego, CA' };
  if (q.includes('los angeles') || q.includes('ladbs') || /\bla\b/.test(q)) return { key: 'los angeles', label: 'Los Angeles, CA' };
  if (q.includes('san francisco') || /\bsf\b/.test(q)) return { key: 'san francisco', label: 'San Francisco, CA' };
  if (q.includes('seattle') || q.includes('washington') || q.includes('bellevue') || q.includes('tacoma')) return { key: 'washington', label: 'Washington State' };
  if (q.includes('austin') || q.includes('texas') || q.includes('dallas') || q.includes('houston')) return { key: 'texas', label: 'Texas' };
  if (q.includes('portland') || q.includes('oregon') || q.includes('bend')) return { key: 'oregon', label: 'Oregon' };
  if (q.includes('florida') || q.includes('miami') || q.includes('orlando') || q.includes('tampa')) return { key: 'florida', label: 'Florida' };
  if (q.includes('new york') || q.includes('nyc') || q.includes('brooklyn') || q.includes('queens')) return { key: 'new york', label: 'New York' };
  if (q.includes('arizona') || q.includes('phoenix') || q.includes('tucson') || q.includes('scottsdale')) return { key: 'arizona', label: 'Arizona' };
  if (q.includes('colorado') || q.includes('denver') || q.includes('boulder')) return { key: 'colorado', label: 'Colorado' };
  if (q.includes('california') || /\bca\b/.test(q)) return { key: 'california', label: 'California Statewide' };
  return null;
}

function resolveJurisdictionWithHistory(query, history = []) {
  const direct = detectJurisdiction(query);
  if (direct) return direct;
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i];
    const hText = `${h.query || ''} ${h.text || ''} ${h.jurisdiction || ''}`;
    const found = detectJurisdiction(hText);
    if (found) return found;
  }
  return { key: 'california', label: 'Statewide / General ADU Standards' };
}

function buildDynamicMathNote(query) {
  const q = query.toLowerCase();
  const sqFtMatch = q.match(/(\d{3,4})\s*(?:sq\.?\s*ft|square\s*feet|sf)\b/i);
  const rentMatch = q.match(/\$?\s*(\d{3,4}(?:,\d{3})?)\s*(?:\/|\s*per\s*)?\s*(?:mo|month)\b/i);
  const notes = [];

  if (sqFtMatch) {
    const sqft = parseInt(sqFtMatch[1], 10);
    if (sqft >= 200 && sqft <= 1500) {
      const lowEst = Math.round((sqft * 310) / 1000) * 1000;
      const highEst = Math.round((sqft * 420) / 1000) * 1000;
      const impactWaived = sqft < 750;
      notes.push(
        `• **Tailored ${sqft} sq ft Estimate:** At typical build rates ($310–$420/sq ft), a ${sqft} sq ft detached ADU generally budgets around **$${lowEst.toLocaleString()} – $${highEst.toLocaleString()}** (garage conversions run ~25–35% less). ${
          impactWaived
            ? 'Because it is **under 750 sq ft**, municipal impact fees are waived in California!'
            : 'Because it is **750 sq ft or larger**, proportional municipal impact fees apply.'
        }`
      );
    }
  }

  if (rentMatch) {
    const rent = parseInt(rentMatch[1].replace(/,/g, ''), 10);
    if (rent >= 500 && rent <= 10000) {
      const annualGross = rent * 12;
      const estNet = Math.round(annualGross * 0.72);
      notes.push(
        `• **Rental Yield Snapshot ($${rent.toLocaleString()}/mo):** That equals **$${annualGross.toLocaleString()}/year gross** (~**$${estNet.toLocaleString()}/year net** after typical taxes, insurance, and maintenance). On a $225,000 build, that is a **${((estNet / 225000) * 100).toFixed(1)}% net cap rate**.`
      );
    }
  }

  return notes.join('\n');
}

function synthesizeUnexpectedAnswer(query, jurisdictionInfo, history = []) {
  const q = query.trim();
  const lower = q.toLowerCase();

  // 1. Conversational / greeting / meta prompts
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|yo|sup)\b[!.? ]*$/i.test(lower)) {
    return {
      title: 'ADU Intelligence Assistant',
      jurisdiction: jurisdictionInfo.label,
      answer: `Hi there! I'm your ADU & property development assistant. You can ask me **anything**—from city setbacks and permit timelines to real-life scenarios like:
• *"Can my mother-in-law live in my ADU with 2 dogs?"*
• *"What if my backyard has a steep hill, pool, or overhead power line?"*
• *"How do I split utilities or finance a 650 sq ft build?"*

What property or ADU question are you exploring today?`,
      keyFacts: [
        { label: 'Coverage', value: 'All 50 States + Local Codes' },
        { label: 'Topics', value: 'Zoning, Cost, Loans, Site Prep' }
      ]
    };
  }

  if (/^(thanks|thank you|thx|awesome|got it|cool)\b/i.test(lower)) {
    return {
      title: 'Happy to Help!',
      jurisdiction: jurisdictionInfo.label,
      answer: `You're welcome! Whenever you're ready, feel free to ask follow-up questions about your lot, budget, contractor vetting, or specific rules in **${jurisdictionInfo.label}**.`,
      keyFacts: [
        { label: 'Active Context', value: jurisdictionInfo.label },
        { label: 'Next Step', value: 'Ask any follow-up below' }
      ]
    };
  }

  // 2. Contextualize unexpected / specific scenarios using user's exact words
  const isFollowUp = history.length > 0 && q.split(/\s+/).length <= 8;
  const cleanedTopic = q.replace(/[?!.]+$/, '');

  // Check specific practical angles
  const practicalPoints = [];

  if (/pool|spa|jacuzzi|demolish|fill in/i.test(lower)) {
    practicalPoints.push(
      `• **Building Over or Near a Pool:** You can either build around an existing pool (maintaining required safety fencing and 5–10 ft structural setback from the pool shell) or **demolish/fill in the pool** with engineered compacted fill ($12,000–$25,000) to place the ADU foundation there.`
    );
  }
  if (/studio|office|gym|workshop|business|salon|music|recording/i.test(lower)) {
    practicalPoints.push(
      `• **Using an ADU as a Studio / Office / Workspace:** Because an ADU is a legally permitted residential dwelling (with kitchen & bath), you can live/work in it or use it as a quiet home office or studio—just note that **home-occupation rules** usually limit walk-in commercial foot traffic and exterior signage in residential zones.`
    );
  }
  if (/neighbor|privacy|window|fence|complaint|object/i.test(lower)) {
    practicalPoints.push(
      `• **Neighbor Concerns & Privacy:** Standard ADUs are **ministerial (by-right)**—neighbors **cannot veto or appeal** a compliant ADU, and there are no public hearings. For goodwill and privacy, consider clerestory windows on the 4-ft setback side, 6-ft fencing, and thoughtful outdoor lighting.`
    );
  }
  if (/color|paint|design|style|roof|modern|farmhouse|exterior/i.test(lower)) {
    practicalPoints.push(
      `• **Exterior Design & Colors:** Most cities only require basic objective design compatibility (like matching roof pitch or non-reflective siding) if the ADU is visible from the street. If you have an HOA, they may ask for matching paint/materials, but cannot use aesthetics to block the build.`
    );
  }
  if (/shed|shipping container|rv|trailer|camper|prefab/i.test(lower)) {
    practicalPoints.push(
      `• **Alternative Structures:** Converting an existing unpermitted shed or placing an RV/trailer usually won't pass as a legal ADU unless it sits on a **permanent engineered foundation** and meets full residential **building, energy (Title 24), and fire codes**.`
    );
  }

  if (practicalPoints.length === 0) {
    practicalPoints.push(
      `• **Zoning & By-Right Eligibility (${jurisdictionInfo.label}):** Regarding *"${cleanedTopic}"*, most residential lots qualify for a ministerial (by-right) ADU up to **800–1,200 sq ft** with **4-ft side/rear setbacks**, meaning city staff review it against objective building codes rather than subjective hearings.`,
      `• **Code, Safety & Site Considerations:** Every ADU—regardless of how unique the use case or site layout—must satisfy structural engineering, fire separation/egress, utility capacity (water/sewer/electric), and local energy standards.`,
      `• **Practical Next Step:** If *"${cleanedTopic}"* involves a specific parcel constraint (slope, easement, HOA, or custom occupancy), run a quick site feasibility check or share your city and lot details here so I can give you exact numbers.`
    );
  }

  const followUpPrefix = isFollowUp
    ? `Continuing from our ${jurisdictionInfo.label} discussion on **"${cleanedTopic}"**:\n`
    : `Here is how ADU regulations and practical development standards apply to **"${cleanedTopic}"**:\n`;

  return {
    title: `ADU Guidance: ${cleanedTopic.length > 52 ? cleanedTopic.slice(0, 52) + '…' : cleanedTopic}`,
    jurisdiction: jurisdictionInfo.label,
    answer: `${followUpPrefix}${practicalPoints.join('\n')}`,
    keyFacts: [
      { label: 'Jurisdiction', value: jurisdictionInfo.label },
      { label: 'Approval Path', value: 'Ministerial / By-right' },
      { label: 'Standard Setbacks', value: '4 ft side / rear' }
    ]
  };
}

export const geminiSearchService = {
  /**
   * Answers ANY ADU or property development question naturally, supporting multi-turn history.
   * Uses Google Gemini + Search Grounding if VITE_GEMINI_API_KEY is configured;
   * otherwise uses the upgraded conversational & statutory local AI engine.
   */
  async askAduQuestion(userQuery, history = []) {
    const query = (userQuery || '').trim();
    if (!query) {
      return {
        answer: 'Please enter any question about ADU laws, costs, financing, site challenges, or property scenarios.',
        sources: OFFICIAL_SOURCES.general,
        keyFacts: []
      };
    }

    const jurisdictionInfo = resolveJurisdictionWithHistory(query, history);

    // 1. Live Google Gemini API with Search Grounding + Multi-Turn Conversation
    if (GEMINI_API_KEY) {
      try {
        const contents = [];

        // Include recent conversation history for multi-turn context
        const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
        for (const turn of recentHistory) {
          if (turn.query) {
            contents.push({ role: 'user', parts: [{ text: turn.query }] });
          }
          if (turn.answer) {
            contents.push({ role: 'model', parts: [{ text: turn.answer }] });
          }
        }

        contents.push({
          role: 'user',
          parts: [
            {
              text: `You are an expert, friendly, and practical ADU (Accessory Dwelling Unit) & residential property development specialist for ADU Navi.
Answer ANY question the user asks—whether it's about zoning codes, financing, HOA overrides, family/pets, slopes/easements, utilities, ROI, or an unexpected real-world scenario—naturally and directly.
User Question: "${query}"
Guidelines:
- Directly address the user's exact scenario and intent first.
- Format clearly with concise bullet points and bold key numbers (heights, setbacks, sq ft, costs, timelines).
- Cite relevant state/local statutes (e.g., CA Gov Code, WA HB 1337, TX HOME) when applicable.
- Keep it accurate, helpful, and conversational.`
            }
          ]
        });

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents,
              tools: [{ google_search: {} }]
            })
          }
        );

        if (response.ok) {
          const data = await response.json();
          const candidate = data.candidates?.[0];
          const text = candidate?.content?.parts?.map(p => p.text).filter(Boolean).join('\n') || '';

          if (text) {
            const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
            const liveSources = groundingChunks
              .filter(c => c.web?.uri)
              .map(c => ({
                title: c.web.title || new URL(c.web.uri).hostname,
                url: c.web.uri
              }));

            const sources = liveSources.length > 0 ? liveSources : geminiSearchService.resolveSources(query, history);

            return {
              query,
              title: query.length > 60 ? `${query.slice(0, 60)}…` : query,
              jurisdiction: jurisdictionInfo.label,
              answer: text,
              sources,
              keyFacts: geminiSearchService.extractKeyFacts(text),
              isLiveGoogle: true
            };
          }
        }
      } catch (err) {
        console.warn('Google Gemini API call failed, falling back to local AI engine:', err);
      }
    }

    // 2. Upgraded Local Conversational & Statutory AI Engine
    const lower = query.toLowerCase();
    const dynamicMath = buildDynamicMathNote(query);

    // Score every knowledge topic so multi-topic & partial queries match accurately
    const scoredMatches = LOCAL_KNOWLEDGE.map(item => {
      if (item.mustIncludeAny && !item.mustIncludeAny.some(req => lower.includes(req))) {
        return { item, score: 0 };
      }
      let score = 0;
      for (const kw of item.keywords) {
        if (lower.includes(kw)) {
          score += kw.length > 5 ? 3 : 2;
        }
      }
      return { item, score };
    })
      .filter(m => m.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scoredMatches.length > 0) {
      const primary = scoredMatches[0].item;
      const secondary = scoredMatches.length > 1 && scoredMatches[1].score >= 3 ? scoredMatches[1].item : null;

      let combinedAnswer = primary.answer;
      if (secondary && secondary.id !== primary.id) {
        combinedAnswer += `\n\n**Related — ${secondary.title}:**\n${secondary.answer}`;
      }
      if (dynamicMath) {
        combinedAnswer += `\n\n${dynamicMath}`;
      }

      const sources = OFFICIAL_SOURCES[primary.sourcesKey] || OFFICIAL_SOURCES[jurisdictionInfo.key] || OFFICIAL_SOURCES.general;
      return {
        query,
        title: secondary ? `${primary.title} & ${secondary.title}` : primary.title,
        jurisdiction: primary.jurisdiction || jurisdictionInfo.label,
        answer: combinedAnswer,
        keyFacts: primary.keyFacts,
        sources,
        isLiveGoogle: false
      };
    }

    // 3. Natural, Context-Aware Synthesis for ANY Unexpected / Unusual / Conversational Question
    const synthesized = synthesizeUnexpectedAnswer(query, jurisdictionInfo, history);
    const fullAnswer = dynamicMath ? `${synthesized.answer}\n\n${dynamicMath}` : synthesized.answer;

    return {
      query,
      title: synthesized.title,
      jurisdiction: synthesized.jurisdiction,
      answer: fullAnswer,
      keyFacts: synthesized.keyFacts,
      sources: geminiSearchService.resolveSources(query, history),
      isLiveGoogle: false
    };
  },

  resolveSources(query, history = []) {
    const info = resolveJurisdictionWithHistory(query, history);
    return OFFICIAL_SOURCES[info.key] || OFFICIAL_SOURCES.general;
  },

  extractKeyFacts(text) {
    const facts = [];
    if (/16|18|24|25\s*(?:ft|feet)/i.test(text)) {
      const m = text.match(/(?:max(?:imum)?\s+)?height[:\s]+([^\n.,;]+)/i);
      facts.push({ label: 'Height Limit', value: m ? m[1].trim() : '16 – 25 ft' });
    }
    if (/4\s*(?:ft|foot|feet)\s*setback/i.test(text) || /setback/i.test(text)) {
      facts.push({ label: 'Setbacks', value: '4 ft side / rear' });
    }
    if (/1,?200|1,?000|800\s*(?:sq|square)\s*f(?:ee)?t/i.test(text)) {
      facts.push({ label: 'Max Size', value: 'Up to 1,200 sq ft' });
    }
    if (/parking/i.test(text)) {
      facts.push({ label: 'Parking', value: 'Exempt near transit (0.5 mi)' });
    }
    if (/\$[\d,]+/i.test(text)) {
      const costMatch = text.match(/\$[\d,]+(?:\s*[–-]\s*\$[\d,]+)?/);
      if (costMatch) {
        facts.push({ label: 'Estimated Range', value: costMatch[0] });
      }
    }
    return facts.length > 0 ? facts.slice(0, 4) : [
      { label: 'Zoning Approval', value: 'Ministerial / By-right' },
      { label: 'Standard Setbacks', value: '4 ft side / rear' }
    ];
  }
};

export default geminiSearchService;
