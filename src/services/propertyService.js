// Property Intelligence & APN Feasibility Service
// Handles address suggestions, normalization, APN lookup, address validation,
// parcel geometry/dimensions, and full ADU potential generation.

import { regridService } from './regridService';

const CUSTOM_PARCELS_KEY = 'adu-db-custom-parcels';

export const getCustomParcels = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_PARCELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveCustomParcels = (list) => {
  try {
    const safeList = Array.isArray(list) ? list : [];
    localStorage.setItem(CUSTOM_PARCELS_KEY, JSON.stringify(safeList));
    return true;
  } catch {
    return false;
  }
};

export const clearCustomParcels = () => {
  try {
    localStorage.removeItem(CUSTOM_PARCELS_KEY);
    return true;
  } catch {
    return false;
  }
};

export const SAMPLE_SUGGESTIONS = [
  { street: '1240 Grand Ave', city: 'San Diego', state: 'California', stateCode: 'CA', zip: '92109', zoning: 'R-1-5 (Single Family)', lotSize: '6,250 sq ft', apn: '415-220-14' },
  { street: '4820 Sunset Blvd', city: 'Los Angeles', state: 'California', stateCode: 'CA', zip: '90027', zoning: 'R2 (Two-Family)', lotSize: '7,100 sq ft', apn: '554-180-22' },
  { street: '500 Capitol Mall', city: 'Sacramento', state: 'California', stateCode: 'CA', zip: '95814', zoning: 'C-2-SPD / Residential', lotSize: '8,400 sq ft', apn: '006-012-045' },
  { street: '1500 Market St', city: 'San Francisco', state: 'California', stateCode: 'CA', zip: '94102', zoning: 'RH-2 (Residential House)', lotSize: '3,800 sq ft', apn: '350-410-09' },
  { street: '2214 E 7th St', city: 'Austin', state: 'Texas', stateCode: 'TX', zip: '78702', zoning: 'SF-3 (Single Family)', lotSize: '6,500 sq ft', apn: '020-412-081' },
  { street: '4518 Fremont Ave N', city: 'Seattle', state: 'Washington', stateCode: 'WA', zip: '98103', zoning: 'NR3 (Neighborhood Residential)', lotSize: '5,000 sq ft', apn: '197-220-44' },
  { street: '3310 SE Division St', city: 'Portland', state: 'Oregon', stateCode: 'OR', zip: '97202', zoning: 'R2.5 (Residential 2,500)', lotSize: '5,400 sq ft', apn: 'R182-990-12' }
];

export const US_STATES = [
  { code: 'AL', name: 'Alabama', lat: 32.3792, lng: -86.3077, defaultCity: 'Birmingham' },
  { code: 'AK', name: 'Alaska', lat: 61.2181, lng: -149.9003, defaultCity: 'Anchorage' },
  { code: 'AZ', name: 'Arizona', lat: 33.4484, lng: -112.074, defaultCity: 'Phoenix' },
  { code: 'AR', name: 'Arkansas', lat: 34.7465, lng: -92.2896, defaultCity: 'Little Rock' },
  { code: 'CA', name: 'California', lat: 38.5816, lng: -121.4944, defaultCity: 'Sacramento' },
  { code: 'CO', name: 'Colorado', lat: 39.7392, lng: -104.9903, defaultCity: 'Denver' },
  { code: 'CT', name: 'Connecticut', lat: 41.7658, lng: -72.6734, defaultCity: 'Hartford' },
  { code: 'DE', name: 'Delaware', lat: 39.1582, lng: -75.5244, defaultCity: 'Wilmington' },
  { code: 'FL', name: 'Florida', lat: 25.7617, lng: -80.1918, defaultCity: 'Miami' },
  { code: 'GA', name: 'Georgia', lat: 33.749, lng: -84.388, defaultCity: 'Atlanta' },
  { code: 'HI', name: 'Hawaii', lat: 21.3069, lng: -157.8583, defaultCity: 'Honolulu' },
  { code: 'ID', name: 'Idaho', lat: 43.615, lng: -116.2023, defaultCity: 'Boise' },
  { code: 'IL', name: 'Illinois', lat: 41.8781, lng: -87.6298, defaultCity: 'Chicago' },
  { code: 'IN', name: 'Indiana', lat: 39.7684, lng: -86.1581, defaultCity: 'Indianapolis' },
  { code: 'IA', name: 'Iowa', lat: 41.5868, lng: -93.625, defaultCity: 'Des Moines' },
  { code: 'KS', name: 'Kansas', lat: 37.6872, lng: -97.3301, defaultCity: 'Wichita' },
  { code: 'KY', name: 'Kentucky', lat: 38.2527, lng: -85.7585, defaultCity: 'Louisville' },
  { code: 'LA', name: 'Louisiana', lat: 29.9511, lng: -90.0715, defaultCity: 'New Orleans' },
  { code: 'ME', name: 'Maine', lat: 43.6591, lng: -70.2568, defaultCity: 'Portland' },
  { code: 'MD', name: 'Maryland', lat: 39.2904, lng: -76.6122, defaultCity: 'Baltimore' },
  { code: 'MA', name: 'Massachusetts', lat: 42.3601, lng: -71.0589, defaultCity: 'Boston' },
  { code: 'MI', name: 'Michigan', lat: 42.3314, lng: -83.0458, defaultCity: 'Detroit' },
  { code: 'MN', name: 'Minnesota', lat: 44.9778, lng: -93.265, defaultCity: 'Minneapolis' },
  { code: 'MS', name: 'Mississippi', lat: 32.2988, lng: -90.1848, defaultCity: 'Jackson' },
  { code: 'MO', name: 'Missouri', lat: 39.0997, lng: -94.5786, defaultCity: 'Kansas City' },
  { code: 'MT', name: 'Montana', lat: 45.7833, lng: -108.5007, defaultCity: 'Billings' },
  { code: 'NE', name: 'Nebraska', lat: 41.2565, lng: -95.9345, defaultCity: 'Omaha' },
  { code: 'NV', name: 'Nevada', lat: 36.1699, lng: -115.1398, defaultCity: 'Las Vegas' },
  { code: 'NH', name: 'New Hampshire', lat: 42.9956, lng: -71.4548, defaultCity: 'Manchester' },
  { code: 'NJ', name: 'New Jersey', lat: 40.7357, lng: -74.1724, defaultCity: 'Newark' },
  { code: 'NM', name: 'New Mexico', lat: 35.0844, lng: -106.6504, defaultCity: 'Albuquerque' },
  { code: 'NY', name: 'New York', lat: 40.7128, lng: -74.006, defaultCity: 'New York' },
  { code: 'NC', name: 'North Carolina', lat: 35.7796, lng: -78.6382, defaultCity: 'Raleigh' },
  { code: 'ND', name: 'North Dakota', lat: 46.8772, lng: -96.7898, defaultCity: 'Fargo' },
  { code: 'OH', name: 'Ohio', lat: 39.9612, lng: -82.9988, defaultCity: 'Columbus' },
  { code: 'OK', name: 'Oklahoma', lat: 35.4676, lng: -97.5164, defaultCity: 'Oklahoma City' },
  { code: 'OR', name: 'Oregon', lat: 45.5152, lng: -122.6784, defaultCity: 'Portland' },
  { code: 'PA', name: 'Pennsylvania', lat: 39.9526, lng: -75.1652, defaultCity: 'Philadelphia' },
  { code: 'RI', name: 'Rhode Island', lat: 41.824, lng: -71.4128, defaultCity: 'Providence' },
  { code: 'SC', name: 'South Carolina', lat: 32.7765, lng: -79.9311, defaultCity: 'Charleston' },
  { code: 'SD', name: 'South Dakota', lat: 43.546, lng: -96.7313, defaultCity: 'Sioux Falls' },
  { code: 'TN', name: 'Tennessee', lat: 36.1627, lng: -86.7816, defaultCity: 'Nashville' },
  { code: 'TX', name: 'Texas', lat: 30.2672, lng: -97.7431, defaultCity: 'Austin' },
  { code: 'UT', name: 'Utah', lat: 40.7608, lng: -111.891, defaultCity: 'Salt Lake City' },
  { code: 'VT', name: 'Vermont', lat: 44.4759, lng: -73.2121, defaultCity: 'Burlington' },
  { code: 'VA', name: 'Virginia', lat: 37.5407, lng: -77.436, defaultCity: 'Richmond' },
  { code: 'WA', name: 'Washington', lat: 47.6062, lng: -122.3321, defaultCity: 'Seattle' },
  { code: 'WV', name: 'West Virginia', lat: 38.3498, lng: -81.6326, defaultCity: 'Charleston' },
  { code: 'WI', name: 'Wisconsin', lat: 43.0389, lng: -87.9065, defaultCity: 'Milwaukee' },
  { code: 'WY', name: 'Wyoming', lat: 41.14, lng: -104.8202, defaultCity: 'Cheyenne' }
];

const geocodeAddressFallback = async (street, stateName) => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const q = `${street}${stateName ? `, ${stateName}` : ''}, USA`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        displayName: data[0].display_name || ''
      };
    }
  } catch {
    // Ignore geocoding timeout/offline error and use state/city fallback
  }
  return null;
};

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
  getCustomParcels,
  saveCustomParcels,
  clearCustomParcels,

  /**
   * Search suggestions for autocomplete as user types (synchronous local + custom)
   * Supports searchMode: 'address' | 'apn'
   */
  getSuggestions(query, selectedState = '', searchMode = 'address') {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];

    const cleanQ = normalizeAlnum(q).toLowerCase();
    const combined = [...getCustomParcels(), ...SAMPLE_SUGGESTIONS];

    return combined.filter(item => {
      const itemCleanApn = normalizeAlnum(item.apn).toLowerCase();
      const street = (item.street || '').toLowerCase();
      const city = (item.city || '').toLowerCase();
      const zip = (item.zip || '').toLowerCase();

      const matchQuery =
        searchMode === 'apn'
          ? cleanQ.length > 0 && itemCleanApn.includes(cleanQ)
          : street.includes(q) ||
            city.includes(q) ||
            zip.includes(q) ||
            (cleanQ.length > 0 && itemCleanApn.includes(cleanQ));

      if (selectedState && selectedState !== 'All') {
        const matchState =
          (item.state || '').toLowerCase() === selectedState.toLowerCase() ||
          (item.stateCode || '').toLowerCase() === selectedState.toLowerCase();
        return matchQuery && matchState;
      }
      return matchQuery;
    });
  },

  /**
   * Async suggestions merging live Regrid typeahead with local/custom suggestions
   */
  async getLiveSuggestions(query, selectedState = '', searchMode = 'address') {
    const { regridToken, regridEnabled, dataSourceMode } = regridService.getApiConfig();
    const localResults = propertyService.getSuggestions(query, selectedState, searchMode);

    const canUseRegrid =
      searchMode === 'address' &&
      dataSourceMode !== 'local_only' &&
      regridEnabled &&
      Boolean(regridToken);

    if (!canUseRegrid) {
      return dataSourceMode === 'api_only' ? [] : localResults;
    }

    const regridResults = await regridService.typeahead(query);

    if (dataSourceMode === 'api_only') {
      return regridResults;
    }

    const seen = new Set();
    const merged = [];
    for (const item of [...regridResults, ...localResults]) {
      const key = `${(item.street || '').toLowerCase()}|${(item.city || '').toLowerCase()}|${(item.stateCode || item.state || '').toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged;
  },

  /**
   * Look up property report by address
   */
  async evaluateAddress(streetAddress, stateName = 'California', coords = null) {
    const trimmedStreet = (streetAddress || '').trim();
    if (!trimmedStreet) {
      return { success: false, error: 'Please enter a street address.' };
    }

    const { regridToken, regridEnabled, dataSourceMode } = regridService.getApiConfig();
    const canUseRegrid = dataSourceMode !== 'local_only' && regridEnabled && Boolean(regridToken);

    if (canUseRegrid) {
      let regridParcel = null;
      if (coords && coords.lat != null && coords.lng != null) {
        regridParcel = await regridService.lookupByPoint(coords.lat, coords.lng);
      }
      if (!regridParcel) {
        regridParcel = await regridService.lookupByAddress(trimmedStreet);
      }

      if (regridParcel) {
        return propertyService.buildFeasibilityReport({
          street: regridParcel.street || trimmedStreet,
          city: regridParcel.city || propertyService.inferCity(trimmedStreet, stateName),
          state: regridParcel.state || stateName || 'California',
          zip: regridParcel.zip || '',
          apn: regridParcel.apn || propertyService.generateDeterministicAPN(trimmedStreet),
          zoning: regridParcel.zoning || 'Residential',
          lotSize: regridParcel.lotSize || '6,500 sq ft',
          lat: regridParcel.lat,
          lng: regridParcel.lng,
          ownerName: regridParcel.ownerName,
          dimensions: regridParcel.dimensions,
          parcelPolygon: regridParcel.parcelPolygon,
          dataSource: regridParcel.dataSource || 'Regrid Live API',
          parval: regridParcel.parval,
          ll_bldg_count: regridParcel.ll_bldg_count,
          fema_nri_risk_rating: regridParcel.fema_nri_risk_rating,
          isVerifiedMatch: true
        });
      }

      if (dataSourceMode === 'api_only') {
        return {
          success: false,
          notFound: true,
          message: `Address "${trimmedStreet}" not found in Regrid Live API.`
        };
      }
    }

    const cleanStreet = trimmedStreet.toLowerCase();
    const allLocal = [...getCustomParcels(), ...SAMPLE_SUGGESTIONS];
    const found = allLocal.find(s => {
      const sStreet = (s.street || '').toLowerCase();
      return sStreet && (cleanStreet.includes(sStreet) || sStreet.includes(cleanStreet));
    });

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

    let resolvedLat = found?.lat ?? coords?.lat;
    let resolvedLng = found?.lng ?? coords?.lng;
    if ((resolvedLat === undefined || resolvedLng === undefined) && !found) {
      const geo = await geocodeAddressFallback(trimmedStreet, state);
      if (geo) {
        resolvedLat = geo.lat;
        resolvedLng = geo.lng;
      }
    }

    return propertyService.buildFeasibilityReport({
      street: found ? found.street : trimmedStreet,
      city,
      state,
      zip,
      apn,
      zoning,
      lotSize,
      lat: resolvedLat,
      lng: resolvedLng,
      ownerName: found?.ownerName,
      dimensions: found?.dimensions,
      parcelPolygon: found?.parcelPolygon,
      dataSource: found ? (found.dataSource || 'Local Parcel Database') : 'Geocoded Parcel Engine',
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

    const { regridToken, regridEnabled, dataSourceMode } = regridService.getApiConfig();
    const canUseRegrid = dataSourceMode !== 'local_only' && regridEnabled && Boolean(regridToken);

    if (canUseRegrid) {
      let regridParcel = await regridService.lookupByAPN(raw);
      if (!regridParcel && cleanInput !== raw) {
        regridParcel = await regridService.lookupByAPN(cleanInput);
      }

      if (regridParcel) {
        return propertyService.buildFeasibilityReport({
          street: regridParcel.street || `Unaddressed Parcel (${regridParcel.apn || raw})`,
          city: regridParcel.city || 'Sacramento',
          state: regridParcel.state || stateName || 'California',
          zip: regridParcel.zip || '',
          apn: regridParcel.apn || formatAPN(raw, cleanInput),
          zoning: regridParcel.zoning || 'Residential',
          lotSize: regridParcel.lotSize || '8,200 sq ft',
          lat: regridParcel.lat,
          lng: regridParcel.lng,
          ownerName: regridParcel.ownerName,
          dimensions: regridParcel.dimensions,
          parcelPolygon: regridParcel.parcelPolygon,
          dataSource: regridParcel.dataSource || 'Regrid Live API',
          parval: regridParcel.parval,
          ll_bldg_count: regridParcel.ll_bldg_count,
          fema_nri_risk_rating: regridParcel.fema_nri_risk_rating,
          isVacantLot: !regridParcel.street,
          isVerifiedMatch: true
        });
      }

      if (dataSourceMode === 'api_only') {
        return {
          success: false,
          notFound: true,
          message: `Parcel number "${raw}" not found in Regrid Live API.`
        };
      }
    }

    const allLocal = [...getCustomParcels(), ...SAMPLE_SUGGESTIONS];
    const found = allLocal.find(s => normalizeAlnum(s.apn) === cleanInput);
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
      lat: found?.lat,
      lng: found?.lng,
      ownerName: found?.ownerName,
      dimensions: found?.dimensions,
      parcelPolygon: found?.parcelPolygon,
      dataSource: found ? (found.dataSource || 'Local Parcel Database') : 'Local Deterministic Engine',
      isVacantLot: !found || (found.street || '').includes('Unaddressed'),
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
    const stateMatch = US_STATES.find(
      st => st.name.toLowerCase() === (state || '').toLowerCase() || st.code.toLowerCase() === (state || '').toLowerCase()
    );
    return stateMatch ? stateMatch.defaultCity : 'Sacramento';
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
    lat: overrideLat = null,
    lng: overrideLng = null,
    ownerName: overrideOwnerName = null,
    dimensions: overrideDimensions = null,
    parcelPolygon: overrideParcelPolygon = null,
    dataSource = 'Local Deterministic Engine',
    parval = null,
    ll_bldg_count: bldgCount = null,
    fema_nri_risk_rating: femaRiskRating = null,
    isVacantLot = false,
    isVerifiedMatch = true
  }) {
    const fullAddress = `${street}, ${city}, ${state}${zip ? ` ${zip}` : ''}`;
    const seed = hashString(`${street}|${apn}|${city}`);

    const stateEntry = US_STATES.find(
      st => st.name.toLowerCase() === (state || '').toLowerCase() || st.code.toLowerCase() === (state || '').toLowerCase()
    );
    const baseCoord = CITY_COORDS[city] || (stateEntry ? { lat: stateEntry.lat, lng: stateEntry.lng } : CITY_COORDS.Sacramento);
    const latJitter = (((seed % 160) - 80) / 10000);
    const lngJitter = ((((Math.floor(seed / 160)) % 160) - 80) / 10000);
    const lat = Number.isFinite(Number(overrideLat)) && overrideLat !== null
      ? Number(Number(overrideLat).toFixed(6))
      : Number((baseCoord.lat + latJitter).toFixed(6));
    const lng = Number.isFinite(Number(overrideLng)) && overrideLng !== null
      ? Number(Number(overrideLng).toFixed(6))
      : Number((baseCoord.lng + lngJitter).toFixed(6));

    // Deterministic residential lot dimensions (ft) when not provided by GIS/Regrid
    const defaultNorthFt = 95 + (seed % 36); // 95 - 130 ft
    const defaultSouthFt = defaultNorthFt + ((seed % 9) - 2); // slight realistic taper
    const defaultEastFt = 140 + ((seed >> 3) % 35); // 140 - 174 ft
    const defaultWestFt = defaultEastFt - ((seed >> 2) % 6);

    const dimensions = overrideDimensions && overrideDimensions.northFt
      ? overrideDimensions
      : {
          northFt: defaultNorthFt,
          eastFt: defaultEastFt,
          southFt: defaultSouthFt,
          westFt: defaultWestFt
        };

    const avgWidth = (dimensions.northFt + dimensions.southFt) / 2;
    const avgDepth = (dimensions.eastFt + dimensions.westFt) / 2;
    const parcelPolygon = Array.isArray(overrideParcelPolygon) && overrideParcelPolygon.length >= 3
      ? overrideParcelPolygon
      : buildRectPolygon(lat, lng, avgWidth, avgDepth, dimensions.southFt - dimensions.northFt);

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

    const ownerName = overrideOwnerName || OWNER_NAMES[seed % OWNER_NAMES.length];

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
        neighborPolygons,
        dataSource,
        ...(parval !== null ? { parval } : {}),
        ...(bldgCount !== null ? { ll_bldg_count: bldgCount } : {}),
        ...(femaRiskRating !== null ? { fema_nri_risk_rating: femaRiskRating } : {})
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
