// Regrid API v2 Parcel Intelligence Service
// Provides live parcel typeahead, point/address/APN lookup, and GeoJSON-to-Leaflet parsing.

import { dbService } from './dbService';

const REGRID_BASE_URL = 'https://app.regrid.com/api/v2/parcels';

const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'District of Columbia'
};

const toTitleCase = (str) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const parseContextLocation = (context) => {
  if (!context || typeof context !== 'string') {
    return { city: '', stateCode: '', state: '' };
  }
  const parts = context.split(',').map((p) => p.trim()).filter(Boolean);
  const city = parts[0] || '';
  const stateCode = (parts[1] || '').toUpperCase().slice(0, 2);
  const state = STATE_NAMES[stateCode] || stateCode;
  return { city, stateCode, state };
};

const extractOuterRing = (geometry) => {
  if (!geometry || !geometry.coordinates) return [];
  let ring = [];
  if (geometry.type === 'Polygon') {
    ring = geometry.coordinates[0] || [];
  } else if (geometry.type === 'MultiPolygon') {
    ring = geometry.coordinates[0]?.[0] || [];
  }
  return ring
    .filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
    .map(([lon, lat]) => [Number(lat.toFixed(7)), Number(lon.toFixed(7))]);
};

const computeDimensionsFromPolygon = (polygon) => {
  if (!polygon || polygon.length < 3) {
    return {
      dimensions: { northFt: 100, eastFt: 140, southFt: 100, westFt: 140 },
      centerLat: null,
      centerLng: null
    };
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const [lat, lng] of polygon) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const centerLat = Number(((minLat + maxLat) / 2).toFixed(6));
  const centerLng = Number(((minLng + maxLng) / 2).toFixed(6));

  const cosLat = Math.cos((centerLat * Math.PI) / 180) || 1;
  const widthFt = Math.max(10, Math.round((maxLng - minLng) * 364000 * cosLat));
  const depthFt = Math.max(10, Math.round((maxLat - minLat) * 364000));

  return {
    dimensions: {
      northFt: widthFt,
      eastFt: depthFt,
      southFt: widthFt,
      westFt: depthFt
    },
    centerLat,
    centerLng
  };
};

export const regridService = {
  getApiConfig() {
    const settings = dbService.getSettings() || {};
    return {
      regridToken: settings.regridApiToken || import.meta.env.VITE_REGRID_API_TOKEN || '',
      regridEnabled: settings.regridEnabled !== false,
      dataSourceMode: settings.dataSourceMode || 'hybrid',
      zoneomicsApiKey: settings.zoneomicsApiKey || '',
      rentcastApiKey: settings.rentcastApiKey || '',
      geminiApiKey: settings.geminiApiKey || ''
    };
  },

  async typeahead(query, tokenOverride) {
    const trimmed = (query || '').trim();
    if (trimmed.length < 2) return [];

    const token = tokenOverride || regridService.getApiConfig().regridToken;
    if (!token) return [];

    try {
      const url = `${REGRID_BASE_URL}/typeahead?token=${encodeURIComponent(token)}&query=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const features = data?.parcel_centroids?.features || [];

      return features
        .map((f) => {
          const props = f?.properties || {};
          const coords = f?.geometry?.coordinates || [];
          const { city, stateCode, state } = parseContextLocation(props.context);
          return {
            street: props.address || '',
            city,
            state,
            stateCode,
            context: props.context || '',
            path: props.path || '',
            ll_uuid: props.ll_uuid || '',
            lat: typeof coords[1] === 'number' ? coords[1] : undefined,
            lng: typeof coords[0] === 'number' ? coords[0] : undefined,
            isRegrid: true
          };
        })
        .filter((item) => item.street);
    } catch {
      return [];
    }
  },

  parseRegridFeature(feature) {
    if (!feature) return null;

    const props = feature.properties || {};
    const fields = props.fields || {};
    const parcelPolygon = extractOuterRing(feature.geometry);
    const { dimensions, centerLat, centerLng } = computeDimensionsFromPolygon(parcelPolygon);

    const parsedLat = Number(fields.lat);
    const parsedLng = Number(fields.lon);
    const lat = Number.isFinite(parsedLat) ? Number(parsedLat.toFixed(6)) : centerLat;
    const lng = Number.isFinite(parsedLng) ? Number(parsedLng.toFixed(6)) : centerLng;

    const stateCode = (fields.state2 || '').toUpperCase();
    const state = STATE_NAMES[stateCode] || stateCode || 'California';
    const city = toTitleCase(fields.scity || '');
    const rawAddress = fields.address || props.headline || '';
    const street = rawAddress === rawAddress.toUpperCase() ? toTitleCase(rawAddress) : rawAddress;

    const sqFtNum = Number(fields.ll_gissqft);
    const acresNum = Number(fields.ll_gisacre);
    let lotSize = '';
    if (Number.isFinite(sqFtNum) && sqFtNum > 0) {
      lotSize = `${Math.round(sqFtNum).toLocaleString()} sq ft`;
    } else if (Number.isFinite(acresNum) && acresNum > 0) {
      lotSize = `${Math.round(acresNum * 43560).toLocaleString()} sq ft`;
    }

    const zoningCode = (fields.zoning || '').trim();
    const zoningDesc = (fields.zoning_description || '').trim();
    const zoning = zoningCode && zoningDesc
      ? `${zoningCode} (${zoningDesc})`
      : zoningCode || zoningDesc || fields.zoning_type || 'Residential';

    const apn = fields.parcelnumb || fields.parcelnumb_no_formatting || '';
    const ownerName = fields.owner || '';

    return {
      street,
      city,
      state,
      stateCode,
      zip: fields.szip || '',
      county: fields.county || '',
      apn,
      ownerName,
      zoning,
      zoningType: fields.zoning_type || '',
      lotSize,
      lat,
      lng,
      dimensions,
      parcelPolygon,
      parval: fields.parval ?? null,
      improvval: fields.improvval ?? null,
      landval: fields.landval ?? null,
      ll_bldg_count: fields.ll_bldg_count ?? null,
      fema_nri_risk_rating: fields.fema_nri_risk_rating || null,
      highest_parcel_elevation: fields.highest_parcel_elevation ?? null,
      lowest_parcel_elevation: fields.lowest_parcel_elevation ?? null,
      path: props.path || '',
      dataSource: 'Regrid Live API'
    };
  },

  async lookupByPoint(lat, lon, tokenOverride) {
    const token = tokenOverride || regridService.getApiConfig().regridToken;
    if (!token || lat === undefined || lat === null || lon === undefined || lon === null) {
      return null;
    }

    try {
      const url = `${REGRID_BASE_URL}/point?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&token=${encodeURIComponent(token)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const feature = data?.parcels?.features?.[0];
      return regridService.parseRegridFeature(feature);
    } catch {
      return null;
    }
  },

  async lookupByAddress(query, tokenOverride) {
    const trimmed = (query || '').trim();
    const token = tokenOverride || regridService.getApiConfig().regridToken;
    if (!token || !trimmed) return null;

    try {
      const url = `${REGRID_BASE_URL}/address?query=${encodeURIComponent(trimmed)}&token=${encodeURIComponent(token)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const feature = data?.parcels?.features?.[0];
      return regridService.parseRegridFeature(feature);
    } catch {
      return null;
    }
  },

  async lookupByAPN(apn, tokenOverride) {
    const trimmed = (apn || '').trim();
    const token = tokenOverride || regridService.getApiConfig().regridToken;
    if (!token || !trimmed) return null;

    try {
      const url = `${REGRID_BASE_URL}/apn?parcelnumb=${encodeURIComponent(trimmed)}&token=${encodeURIComponent(token)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const feature = data?.parcels?.features?.[0];
      return regridService.parseRegridFeature(feature);
    } catch {
      return null;
    }
  },

  async testConnection(token) {
    const activeToken = token || regridService.getApiConfig().regridToken;
    if (!activeToken) {
      return { ok: false, count: 0, message: 'No Regrid API token provided.' };
    }

    try {
      const url = `${REGRID_BASE_URL}/typeahead?token=${encodeURIComponent(activeToken)}&query=${encodeURIComponent('8100 Hoyle')}`;
      const res = await fetch(url);
      if (!res.ok) {
        return {
          ok: false,
          count: 0,
          message: `Regrid API returned HTTP ${res.status}. Please check your token.`
        };
      }
      const data = await res.json();
      const features = data?.parcel_centroids?.features || [];
      return {
        ok: true,
        count: features.length,
        message: `Connected to Regrid API v2 (${features.length} sample matches found).`
      };
    } catch (err) {
      return {
        ok: false,
        count: 0,
        message: err?.message || 'Failed to connect to Regrid API.'
      };
    }
  }
};

export default regridService;
