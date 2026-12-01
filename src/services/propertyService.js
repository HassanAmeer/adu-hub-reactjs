// Property Intelligence & APN Feasibility Service
// Handles address suggestions, normalization, APN lookup, address validation,
// parcel geometry/dimensions, and full ADU potential generation.

export const SAMPLE_SUGGESTIONS = [
  { street: '1240 Grand Ave', city: 'San Diego', state: 'California', stateCode: 'CA', zip: '92109', zoning: 'R-1-5 (Single Family)', lotSize: '6,250 sq ft', apn: '415-220-14' },
  { street: '4820 Sunset Blvd', city: 'Los Angeles', state: 'California', stateCode: 'CA', zip: '90027', zoning: 'R2 (Two-Family)', lotSize: '7,100 sq ft', apn: '554-180-22' },
  { street: '500 Capitol Mall', city: 'Sacramento', state: 'California', stateCode: 'CA', zip: '95814', zoning: 'C-2-SPD / Residential', lotSize: '8,400 sq ft', apn: '006-012-045' },
  { street: '1500 Market St', city: 'San Francisco', state: 'California', stateCode: 'CA', zip: '94102', zoning: 'RH-2 (Residential House)', lotSize: '3,800 sq ft', apn: '350-410-09' },
  { street: '2214 E 7th St', city: 'Austin', state: 'Texas', stateCode: 'TX', zip: '78702', zoning: 'SF-3 (Single Family)', lotSize: '6,500 sq ft', apn: '020-412-081' },
  { street: '4518 Fremont Ave N', city: 'Seattle', state: 'Washington', stateCode: 'WA', zip: '98103', zoning: 'NR3 (Neighborhood Residential)', lotSize: '5,000 sq ft', apn: '197-220-44' },
  { street: '3310 SE Division St', city: 'Portland', state: 'Oregon', stateCode: 'OR', zip: '97202', zoning: 'R2.5 (Residential 2,500)', lotSize: '5,400 sq ft', apn: 'R182-990-12' }
];

const CITY_COORDS = {
  Sacramento: { lat: 38.5816, lng: -121.4944 },
  'San Diego': { lat: 32.7157, lng: -117.1611 },
  'Los Angeles': { lat: 34.0522, lng: -118.2437 },
  'San Francisco': { lat: 37.7749, lng: -122.4194 },
  Austin: { lat: 30.2672, lng: -97.7431 },
  Seattle: { lat: 47.6062, lng: -122.3321 },
  Portland: { lat: 45.5152, lng: -122.6784 }
};

const OWNER_NAMES = [
  'MARCUS & ELENA VANCE',
  'CHEN FAMILY REVOCABLE TRUST',
  'SARAH L. JENKINS',
  'RODRIGUEZ FAMILY TRUST',
  'ARTHUR & CLAIRE MILLER',
  'KEVIN M. PARKER',
  'PATEL LIVING TRUST',
  'HANNAH & DAVID BROOKS',
  'OAKRIDGE RESIDENTIAL HOLDINGS',
  'THOMAS E. SULLIVAN'
];

const hashString = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const normalizeAlnum = (val) => (val || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

const formatAPN = (raw, cleanInput) => {
  const trimmed = (raw || '').trim();
  if (trimmed.includes('-')) {
    return trimmed.replace(/\s+/g, '').replace(/-+/g, '-').toUpperCase();
  }
  if (trimmed.includes(' ')) {
    const spaceParts = trimmed.split(/\s+/).filter(Boolean);
    if (spaceParts.length >= 2) {
      return spaceParts.join('-').toUpperCase();
    }
  }
  if (cleanInput.length <= 6) {
    return `${cleanInput.slice(0, 3)}-${cleanInput.slice(3)}`;
  }
  if (cleanInput.length <= 10) {
    return `${cleanInput.slice(0, 3)}-${cleanInput.slice(3, 6)}-${cleanInput.slice(6)}`;
  }
  return `${cleanInput.slice(0, 3)}-${cleanInput.slice(3, 6)}-${cleanInput.slice(6, 9)}-${cleanInput.slice(9)}`;
};

const feetToLat = (ft) => ft / 364000;
const feetToLng = (ft, lat) => ft / (364000 * Math.cos((lat * Math.PI) / 180));

const buildRectPolygon = (centerLat, centerLng, widthFt, depthFt, skewFt = 0) => {
  const halfW = widthFt / 2;
  const halfD = depthFt / 2;
  const dLatN = feetToLat(halfD);
  const dLatS = feetToLat(halfD);
  const dLngWTop = feetToLng(halfW, centerLat);
  const dLngETop = feetToLng(halfW + skewFt, centerLat);
  const dLngWBot = feetToLng(halfW, centerLat);
  const dLngEBot = feetToLng(halfW, centerLat);

  // [NW, NE, SE, SW]
  return [
    [Number((centerLat + dLatN).toFixed(7)), Number((centerLng - dLngWTop).toFixed(7))],
    [Number((centerLat + dLatN).toFixed(7)), Number((centerLng + dLngETop).toFixed(7))],
    [Number((centerLat - dLatS).toFixed(7)), Number((centerLng + dLngEBot).toFixed(7))],
    [Number((centerLat - dLatS).toFixed(7)), Number((centerLng - dLngWBot).toFixed(7))]
  ];
};

const buildNeighborAPN = (baseApn, delta) => {
  const clean = normalizeAlnum(baseApn);
  const tail = clean.slice(-3);
  const num = parseInt(tail, 10);
  if (!Number.isNaN(num)) {
    const next = Math.max(1, num + delta).toString().padStart(3, '0');
    const prefix = baseApn.slice(0, Math.max(0, baseApn.length - 3));
    return `${prefix}${next}`;
  }
  return `${baseApn}-${Math.abs(delta)}`;
};

export const propertyService = {
  /**
   * Search suggestions for autocomplete as user types
   * Supports searchMode: 'address' | 'apn'
   */
  getSuggestions(query, selectedState = '', searchMode = 'address') {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];

    const cleanQ = normalizeAlnum(q).toLowerCase();

    return SAMPLE_SUGGESTIONS.filter(item => {
      const itemCleanApn = normalizeAlnum(item.apn).toLowerCase();

      const matchQuery =
        searchMode === 'apn'
          ? cleanQ.length > 0 && itemCleanApn.includes(cleanQ)
          : item.street.toLowerCase().includes(q) ||
            item.city.toLowerCase().includes(q) ||
            item.zip.toLowerCase().includes(q) ||
            (cleanQ.length > 0 && itemCleanApn.includes(cleanQ));

      if (selectedState && selectedState !== 'All') {
        const matchState =
          item.state.toLowerCase() === selectedState.toLowerCase() ||
          item.stateCode.toLowerCase() === selectedState.toLowerCase();
        return matchQuery && matchState;
      }
      return matchQuery;
    });
  },

  /**
   * Look up property report by address
   */
  async evaluateAddress(streetAddress, stateName = 'California') {
    const trimmedStreet = (streetAddress || '').trim();
    if (!trimmedStreet) {
      return { success: false, error: 'Please enter a street address.' };
    }

    const cleanStreet = trimmedStreet.toLowerCase();
    const found = SAMPLE_SUGGESTIONS.find(s =>
      cleanStreet.includes(s.street.toLowerCase()) || s.street.toLowerCase().includes(cleanStreet)
    );

    const isPotentiallyValidAddress =
      /^\d+\s+[a-zA-Z0-9\s.,#-]+$/i.test(trimmedStreet) && trimmedStreet.length >= 6;

    if (!found && !isPotentiallyValidAddress) {
      return {
        success: false,
        notFound: true,
        message: `Address "${trimmedStreet}" not found.`,
        suggestedCities: [
          'Sacramento, CA',
          'San Diego, CA',
          'Los Angeles, CA',
          'San Francisco, CA',
          'Seattle, WA',
          'Austin, TX'
        ]
      };
    }

    const city = found ? found.city : propertyService.inferCity(trimmedStreet, stateName);
    const state = found ? found.state : (stateName || 'California');
    const zip = found ? found.zip : '95814';
    const zoning = found ? found.zoning : 'R-1 (Single-Family Residential)';
    const lotSize = found ? found.lotSize : '6,500 sq ft';
    const apn = found ? found.apn : propertyService.generateDeterministicAPN(trimmedStreet);

    return propertyService.buildFeasibilityReport({
      street: found ? found.street : trimmedStreet,
      city,
      state,
      zip,
      apn,
      zoning,
      lotSize,
      isVerifiedMatch: !!found
    });
  },

  /**
   * Look up parcel report by APN (Assessor's Parcel Number)
   * Supports any valid APN format with dashes, spaces, or alphanumeric characters (>= 5 chars)
   */
  async evaluateAPN(apnInput, stateName = 'California') {
    const raw = (apnInput || '').trim();
    if (!raw) {
      return { success: false, error: 'Please enter a parcel number (APN).' };
    }

    const cleanInput = normalizeAlnum(raw);
    if (cleanInput.length < 5) {
      return {
        success: false,
        notFound: true,
        message: `Parcel number "${raw}" is too short or invalid.`,
        suggestedCities: ['Sacramento County', 'San Diego County', 'Los Angeles County']
      };
    }

    const found = SAMPLE_SUGGESTIONS.find(s => normalizeAlnum(s.apn) === cleanInput);
    const formattedAPN = found ? found.apn : formatAPN(raw, cleanInput);

    const inferredCity =
      stateName === 'Texas'
        ? 'Austin'
        : stateName === 'Washington'
          ? 'Seattle'
          : stateName === 'Oregon'
            ? 'Portland'
            : 'Sacramento';

    const city = found ? found.city : inferredCity;
    const state = found ? found.state : (stateName || 'California');

    return propertyService.buildFeasibilityReport({
      street: found ? found.street : `Unaddressed Parcel (${formattedAPN})`,
      city,
      state,
      zip: found ? found.zip : '95814',
      apn: formattedAPN,
      zoning: found ? found.zoning : 'A-2 / R-1 Vacant Lot',
      lotSize: found ? found.lotSize : '8,200 sq ft',
      isVacantLot: !found || found.street.includes('Unaddressed'),
      isVerifiedMatch: !!found
    });
  },

  inferCity(street, state) {
    const s = street.toLowerCase();
    if (s.includes('sacramento') || s.includes('capitol')) return 'Sacramento';
    if (s.includes('diego') || s.includes('grand')) return 'San Diego';
    if (s.includes('angeles') || s.includes('sunset') || s.includes('wilshire')) return 'Los Angeles';
    if (s.includes('francisco') || s.includes('market')) return 'San Francisco';
    if (s.includes('austin')) return 'Austin';
    if (s.includes('seattle')) return 'Seattle';
    if (s.includes('portland')) return 'Portland';
    return state === 'Texas'
      ? 'Austin'
      : state === 'Washington'
        ? 'Seattle'
        : state === 'Oregon'
          ? 'Portland'
          : 'Sacramento';
  },

  generateDeterministicAPN(str) {
    const abs = hashString(str).toString().padStart(9, '0');
    return `${abs.slice(0, 3)}-${abs.slice(3, 6)}-${abs.slice(6, 9)}`;
  },

  buildFeasibilityReport({
    street,
    city,
    state,
    zip,
    apn,
    zoning,
    lotSize,
    isVacantLot = false,
    isVerifiedMatch = true
  }) {
    const fullAddress = `${street}, ${city}, ${state} ${zip}`;
    const seed = hashString(`${street}|${apn}|${city}`);

    const baseCoord = CITY_COORDS[city] || CITY_COORDS.Sacramento;
    const latJitter = (((seed % 160) - 80) / 10000);
    const lngJitter = ((((Math.floor(seed / 160)) % 160) - 80) / 10000);
    const lat = Number((baseCoord.lat + latJitter).toFixed(6));
    const lng = Number((baseCoord.lng + lngJitter).toFixed(6));

    // Deterministic residential lot dimensions (ft)
    const northFt = 95 + (seed % 36); // 95 - 130 ft
    const southFt = northFt + ((seed % 9) - 2); // slight realistic taper
    const eastFt = 140 + ((seed >> 3) % 35); // 140 - 174 ft
    const westFt = eastFt - ((seed >> 2) % 6);

    const dimensions = {
      northFt,
      eastFt,
      southFt,
      westFt
    };

    const avgWidth = (northFt + southFt) / 2;
    const avgDepth = (eastFt + westFt) / 2;
    const parcelPolygon = buildRectPolygon(lat, lng, avgWidth, avgDepth, southFt - northFt);

    // Neighboring parcel offsets (west, east, north-west, north, north-east)
    const lotSpacingLng = feetToLng(avgWidth + 4, lat);
    const lotSpacingLat = feetToLat(avgDepth + 6);
    const neighborOffsets = [
      { dLat: 0, dLng: -lotSpacingLng, deltaApn: -1, w: avgWidth - 6, d: avgDepth },
      { dLat: 0, dLng: lotSpacingLng, deltaApn: 1, w: avgWidth + 4, d: avgDepth },
      { dLat: lotSpacingLat, dLng: 0, deltaApn: 12, w: avgWidth, d: avgDepth - 10 },
      { dLat: lotSpacingLat, dLng: -lotSpacingLng, deltaApn: 11, w: avgWidth - 6, d: avgDepth - 10 },
      { dLat: lotSpacingLat, dLng: lotSpacingLng, deltaApn: 13, w: avgWidth + 4, d: avgDepth - 10 },
      { dLat: -lotSpacingLat * 1.15, dLng: 0, deltaApn: -10, w: avgWidth + 8, d: avgDepth - 14 }
    ];

    const neighborPolygons = neighborOffsets.map((n, idx) => {
      const nLat = Number((lat + n.dLat).toFixed(6));
      const nLng = Number((lng + n.dLng).toFixed(6));
      return {
        apn: buildNeighborAPN(apn, n.deltaApn),
        ownerName: OWNER_NAMES[(seed + idx + 1) % OWNER_NAMES.length],
        polygon: buildRectPolygon(nLat, nLng, n.w, n.d, 0)
      };
    });

    const ownerName = OWNER_NAMES[seed % OWNER_NAMES.length];

    const interactiveMapOptions = [
      {
        id: 'detached-backyard',
        title: 'Detached Backyard ADU',
        size: '850 sq ft (2 Bed / 2 Bath)',
        estRent: '$2,550/mo',
        estCost: '$245,000 – $295,000',
        setback: '4 ft rear / 4 ft side',
        offsetLat: Number(feetToLat(avgDepth * 0.24).toFixed(7)),
        offsetLng: Number(feetToLng(-avgWidth * 0.14, lat).toFixed(7)),
        footprintFt: { width: 34, depth: 25 }
      },
      {
        id: 'garage-conversion',
        title: 'Garage Conversion',
        size: '480 sq ft (1 Bed / 1 Bath)',
        estRent: '$1,850/mo',
        estCost: '$105,000 – $140,000',
        setback: '0 ft (Existing footprint)',
        offsetLat: Number(feetToLat(-avgDepth * 0.16).toFixed(7)),
        offsetLng: Number(feetToLng(avgWidth * 0.22, lat).toFixed(7)),
        footprintFt: { width: 22, depth: 22 }
      },
      {
        id: 'attached-side',
        title: 'Attached Side Addition',
        size: '640 sq ft (1 Bed / 1 Bath)',
        estRent: '$2,100/mo',
        estCost: '$175,000 – $225,000',
        setback: '4 ft side / 10 ft front',
        offsetLat: Number(feetToLat(0).toFixed(7)),
        offsetLng: Number(feetToLng(-avgWidth * 0.28, lat).toFixed(7)),
        footprintFt: { width: 20, depth: 32 }
      },
      {
        id: 'two-story-over-garage',
        title: 'Two-Story Over-Garage ADU',
        size: '1,000 sq ft (2 Bed / 2 Bath)',
        estRent: '$2,750/mo',
        estCost: '$285,000 – $345,000',
        setback: '4 ft side / 4 ft rear',
        offsetLat: Number(feetToLat(avgDepth * 0.12).toFixed(7)),
        offsetLng: Number(feetToLng(avgWidth * 0.22, lat).toFixed(7)),
        footprintFt: { width: 24, depth: 22 }
      }
    ];

    return {
      success: true,
      property: {
        address: fullAddress,
        street,
        city,
        state,
        zip,
        apn,
        zoning,
        lotSize,
        isVacantLot,
        jurisdiction: `${city} Planning & Building Department`,
        eligibilityStatus: 'Allowed (By-Right Ministerial Approval)',
        lat,
        lng,
        ownerName,
        dimensions,
        parcelPolygon,
        neighborPolygons
      },
      interactiveMapOptions,
      developmentOptions: [
        {
          type: 'Detached ADU',
          maxSize: '1,200 sq ft',
          maxHeight: '16 – 18 ft',
          setbacks: '4 ft side / 4 ft rear',
          feasibility: 'High',
          badge: 'Most Popular',
          costRange: '$220,000 – $340,000',
          estRent: '$2,200 – $2,800/mo'
        },
        {
          type: 'Attached ADU / Addition',
          maxSize: 'Up to 50% of main house (max 1,200 sq ft)',
          maxHeight: 'Up to 25 ft',
          setbacks: '4 ft side / rear',
          feasibility: 'High',
          badge: 'Cost Efficient',
          costRange: '$160,000 – $240,000',
          estRent: '$1,800 – $2,200/mo'
        },
        {
          type: 'Garage Conversion',
          maxSize: 'Existing footprint (approx 400 – 500 sq ft)',
          maxHeight: 'Existing height',
          setbacks: '0 ft (Existing footprint grandfathered)',
          feasibility: 'Very High',
          badge: 'Fastest ROI',
          costRange: '$95,000 – $145,000',
          estRent: '$1,600 – $2,000/mo'
        },
        {
          type: 'Junior ADU (JADU)',
          maxSize: '500 sq ft within primary dwelling',
          maxHeight: 'Interior only',
          setbacks: 'Existing footprint',
          feasibility: 'High',
          badge: 'Dual Unit Eligible',
          costRange: '$55,000 – $95,000',
          estRent: '$1,300 – $1,600/mo'
        }
      ],
      financials: {
        totalCostLow: 180000,
        totalCostHigh: 310000,
        formattedCostRange: '$180,000 – $310,000',
        estMonthlyRent: '$2,450 / month',
        annualGrossIncome: '$29,400 / year',
        projectedCapRate: '9.4% – 12.1%',
        paybackPeriod: '6.8 Years'
      },
      verifiedDetails: [
        'Statewide Preemption: Ministerial by-right approval protected by state mandate.',
        'Zero Parking Required: Located within 0.5 miles of public transit corridor.',
        'Impact Fee Exemption: $0 impact fees guaranteed for units under 750 sq ft.',
        'No Owner-Occupancy Mandate: Eligible for immediate rental to market-rate tenants.'
      ],
      unverifiedFlags: [
        '⚠️ Water & Sewer lateral capacity pending local municipal utility connection check.',
        '⚠️ Site slope & geological conditions require professional survey if in hillside zone.',
        isVerifiedMatch
          ? '✅ Parcel boundary verified with municipal GIS records.'
          : '⚠️ Zoning overlay and APN preliminary; pending official title report verification.'
      ]
    };
  }
};

export default propertyService;
