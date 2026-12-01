import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Lock, MapPin, Maximize2, Minus, Plus, Ruler, Sparkles } from 'lucide-react';

const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const DEFAULT_PROPERTY = {
  apn: '006-012-045',
  street: '500 Capitol Mall',
  city: 'Sacramento',
  state: 'California',
  ownerName: 'CAPITOL PARCEL HOLDINGS',
  lat: 38.5816,
  lng: -121.4944,
  dimensions: { northFt: 120, eastFt: 164, southFt: 128, westFt: 160 },
  parcelPolygon: [
    [38.58182, -121.49461],
    [38.58182, -121.49419],
    [38.58138, -121.49418],
    [38.58138, -121.49462]
  ],
  neighborPolygons: [
    {
      apn: '006-012-044',
      ownerName: 'SARAH L. JENKINS',
      polygon: [
        [38.58182, -121.49505],
        [38.58182, -121.49464],
        [38.58138, -121.49464],
        [38.58138, -121.49505]
      ]
    },
    {
      apn: '006-012-046',
      ownerName: 'CHEN FAMILY TRUST',
      polygon: [
        [38.58182, -121.49416],
        [38.58182, -121.49375],
        [38.58138, -121.49375],
        [38.58138, -121.49416]
      ]
    }
  ]
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ftToMeters = (ft) => (Number(ft) * 0.3048).toFixed(1);

const getPolygonCenter = (coords) => {
  if (!Array.isArray(coords) || coords.length === 0) return null;
  let latSum = 0;
  let lngSum = 0;
  coords.forEach(([lat, lng]) => {
    latSum += lat;
    lngSum += lng;
  });
  return [latSum / coords.length, lngSum / coords.length];
};

const feetToLat = (ft) => ft / 364000;
const feetToLng = (ft, lat) => ft / (364000 * Math.cos((lat * Math.PI) / 180));

const buildFootprintPolygon = (centerLat, centerLng, footprintFt) => {
  const widthFt = typeof footprintFt === 'object' && footprintFt !== null ? footprintFt.width || 24 : 24;
  const depthFt = typeof footprintFt === 'object' && footprintFt !== null ? footprintFt.depth || 20 : 20;
  const dLat = feetToLat(depthFt / 2);
  const dLng = feetToLng(widthFt / 2, centerLat);
  return [
    [centerLat + dLat, centerLng - dLng],
    [centerLat + dLat, centerLng + dLng],
    [centerLat - dLat, centerLng + dLng],
    [centerLat - dLat, centerLng - dLng]
  ];
};

const formatFootprintLabel = (footprintFt) => {
  if (!footprintFt) return '24 × 20 ft';
  if (typeof footprintFt === 'string') return footprintFt;
  return `${footprintFt.width} × ${footprintFt.depth} ft`;
};

const InteractiveParcelMap = ({
  property,
  interactiveOptions = [],
  isPaid = false,
  compact = false,
  showDimensions = false,
  showLayersPanel = false,
  onUpgradeClick,
  className = ''
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const baseLayerRef = useRef(null);
  const labelsLayerRef = useRef(null);
  const optionsLayerRef = useRef(null);
  const optionMarkersRef = useRef({});

  const resolvedProperty = useMemo(() => {
    const p = property || DEFAULT_PROPERTY;
    const lat = typeof p.lat === 'number' ? p.lat : DEFAULT_PROPERTY.lat;
    const lng = typeof p.lng === 'number' ? p.lng : DEFAULT_PROPERTY.lng;
    const dims = p.dimensions || DEFAULT_PROPERTY.dimensions;
    const parcelPolygon =
      Array.isArray(p.parcelPolygon) && p.parcelPolygon.length >= 3
        ? p.parcelPolygon
        : [
            [lat + feetToLat(dims.northFt / 2), lng - feetToLng(dims.westFt / 2, lat)],
            [lat + feetToLat(dims.northFt / 2), lng + feetToLng(dims.eastFt / 2, lat)],
            [lat - feetToLat(dims.southFt / 2), lng + feetToLng(dims.eastFt / 2, lat)],
            [lat - feetToLat(dims.southFt / 2), lng - feetToLng(dims.westFt / 2, lat)]
          ];
    const neighborPolygons = Array.isArray(p.neighborPolygons) ? p.neighborPolygons : [];
    return {
      ...DEFAULT_PROPERTY,
      ...p,
      lat,
      lng,
      dimensions: dims,
      parcelPolygon,
      neighborPolygons
    };
  }, [property]);

  const [layers, setLayers] = useState({
    ownerNames: false,
    parcelNumbers: compact ? false : true,
    dimensionsFt: null,
    dimensionsM: false
  });
  const [layersOpen, setLayersOpen] = useState(true);
  const [selectedOptionId, setSelectedOptionId] = useState(
    interactiveOptions?.[0]?.id || null
  );

  const effectiveLayers = useMemo(
    () => ({
      ...layers,
      dimensionsFt: layers.dimensionsFt !== null ? layers.dimensionsFt : showDimensions
    }),
    [layers, showDimensions]
  );

  const activeOptionId = useMemo(() => {
    if (!interactiveOptions?.length) return null;
    return interactiveOptions.some((o) => o.id === selectedOptionId)
      ? selectedOptionId
      : interactiveOptions[0].id;
  }, [interactiveOptions, selectedOptionId]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [resolvedProperty.lat, resolvedProperty.lng],
      zoom: compact ? 18 : 19,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: !compact
    });

    L.tileLayer(ESRI_SATELLITE_URL, {
      maxNativeZoom: 19,
      maxZoom: 21
    }).addTo(map);

    baseLayerRef.current = L.layerGroup().addTo(map);
    labelsLayerRef.current = L.layerGroup().addTo(map);
    optionsLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      labelsLayerRef.current = null;
      optionsLayerRef.current = null;
      optionMarkersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render parcel & neighbor polygons when property changes
  useEffect(() => {
    const map = mapRef.current;
    const baseLayer = baseLayerRef.current;
    if (!map || !baseLayer) return;

    baseLayer.clearLayers();

    // Neighboring parcels in yellow (#eab308)
    resolvedProperty.neighborPolygons.forEach((item) => {
      const coords = Array.isArray(item) ? item : item?.polygon;
      if (!Array.isArray(coords) || coords.length < 3) return;
      L.polygon(coords, {
        color: '#eab308',
        weight: 1.75,
        opacity: 0.9,
        fillColor: '#eab308',
        fillOpacity: 0.06
      }).addTo(baseLayer);
    });

    // Selected parcel in pink/red (#f43f5e)
    const mainPoly = L.polygon(resolvedProperty.parcelPolygon, {
      color: '#f43f5e',
      weight: 3,
      opacity: 1,
      fillColor: '#f43f5e',
      fillOpacity: 0.14
    }).addTo(baseLayer);

    if (resolvedProperty.parcelPolygon.length >= 3) {
      map.fitBounds(mainPoly.getBounds(), {
        padding: compact ? [24, 24] : [48, 48],
        maxZoom: compact ? 18 : 19,
        animate: false
      });
    } else {
      map.setView([resolvedProperty.lat, resolvedProperty.lng], compact ? 18 : 19);
    }
  }, [resolvedProperty, compact]);

  // Render labels & dimension overlays when toggles or property change
  useEffect(() => {
    const labelsLayer = labelsLayerRef.current;
    if (!labelsLayer) return;

    labelsLayer.clearLayers();

    const { ownerNames, parcelNumbers, dimensionsFt, dimensionsM } = effectiveLayers;
    const poly = resolvedProperty.parcelPolygon;

    // Parcel center label (Owner Name and/or APN)
    if (ownerNames || parcelNumbers) {
      const center = getPolygonCenter(poly) || [resolvedProperty.lat, resolvedProperty.lng];
      const parts = [];
      if (parcelNumbers && resolvedProperty.apn) {
        parts.push(
          `<div style="font-size:10px;font-weight:800;letter-spacing:0.04em;color:#fda4af;">APN ${escapeHtml(
            resolvedProperty.apn
          )}</div>`
        );
      }
      if (ownerNames && resolvedProperty.ownerName) {
        parts.push(
          `<div style="font-size:10px;font-weight:700;color:#ffffff;margin-top:1px;">${escapeHtml(
            resolvedProperty.ownerName
          )}</div>`
        );
      }

      if (parts.length > 0) {
        L.marker(center, {
          interactive: false,
          icon: L.divIcon({
            className: 'parcel-center-label',
            html: `<div style="transform:translate(-50%,-50%);background:rgba(15,23,42,0.82);backdrop-filter:blur(4px);border:1px solid rgba(244,63,94,0.65);border-radius:6px;padding:3px 7px;white-space:nowrap;text-align:center;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${parts.join(
              ''
            )}</div>`,
            iconSize: [0, 0]
          })
        }).addTo(labelsLayer);
      }

      // Neighbor parcel labels
      resolvedProperty.neighborPolygons.forEach((item) => {
        if (Array.isArray(item) || !item?.polygon) return;
        const nCenter = getPolygonCenter(item.polygon);
        if (!nCenter) return;
        const nParts = [];
        if (parcelNumbers && item.apn) {
          nParts.push(
            `<div style="font-size:9px;font-weight:700;color:#fde047;">${escapeHtml(item.apn)}</div>`
          );
        }
        if (ownerNames && item.ownerName) {
          nParts.push(
            `<div style="font-size:9px;font-weight:600;color:#e2e8f0;">${escapeHtml(
              item.ownerName
            )}</div>`
          );
        }
        if (nParts.length > 0) {
          L.marker(nCenter, {
            interactive: false,
            icon: L.divIcon({
              className: 'neighbor-parcel-label',
              html: `<div style="transform:translate(-50%,-50%);background:rgba(15,23,42,0.68);border:1px solid rgba(234,179,8,0.45);border-radius:5px;padding:2px 5px;white-space:nowrap;text-align:center;">${nParts.join(
                ''
              )}</div>`,
              iconSize: [0, 0]
            })
          }).addTo(labelsLayer);
        }
      });
    }

    // Parcel Edge Dimensions (ft / m)
    if ((dimensionsFt || dimensionsM) && poly.length >= 4) {
      const dims = resolvedProperty.dimensions || {};
      const edges = [
        { p1: poly[0], p2: poly[1], val: dims.northFt ?? 120 },
        { p1: poly[1], p2: poly[2], val: dims.eastFt ?? 164 },
        { p1: poly[2], p2: poly[3], val: dims.southFt ?? 128 },
        { p1: poly[3], p2: poly[0], val: dims.westFt ?? 160 }
      ];

      edges.forEach((edge) => {
        const midLat = (edge.p1[0] + edge.p2[0]) / 2;
        const midLng = (edge.p1[1] + edge.p2[1]) / 2;
        const textParts = [];
        if (dimensionsFt) textParts.push(`${edge.val} ft`);
        if (dimensionsM) textParts.push(`${ftToMeters(edge.val)} m`);

        L.marker([midLat, midLng], {
          interactive: false,
          icon: L.divIcon({
            className: 'parcel-dimension-label',
            html: `<div style="transform:translate(-50%,-50%);background:rgba(15,23,42,0.88);border:1px solid rgba(255,255,255,0.28);color:#f8fafc;font-size:10px;font-weight:800;padding:2px 6px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.4);">${textParts.join(
              ' / '
            )}</div>`,
            iconSize: [0, 0]
          })
        }).addTo(labelsLayer);
      });
    }
  }, [effectiveLayers, resolvedProperty]);

  // Render interactive ADU placement markers & footprints for paid users
  useEffect(() => {
    const optionsLayer = optionsLayerRef.current;
    if (!optionsLayer) return;

    optionsLayer.clearLayers();
    optionMarkersRef.current = {};

    if (!isPaid || compact || !interactiveOptions?.length) return;

    interactiveOptions.forEach((opt, idx) => {
      const optLat = resolvedProperty.lat + (opt.offsetLat || 0);
      const optLng = resolvedProperty.lng + (opt.offsetLng || 0);
      const isSelected = opt.id === activeOptionId;

      const footprintCoords = buildFootprintPolygon(optLat, optLng, opt.footprintFt);
      L.polygon(footprintCoords, {
        color: isSelected ? '#10b981' : '#38bdf8',
        weight: isSelected ? 2.5 : 1.5,
        dashArray: isSelected ? undefined : '4 3',
        fillColor: isSelected ? '#10b981' : '#38bdf8',
        fillOpacity: isSelected ? 0.35 : 0.16
      }).addTo(optionsLayer);

      const marker = L.marker([optLat, optLng], {
        icon: L.divIcon({
          className: 'adu-option-pin',
          html: `<div style="transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;background:${
            isSelected ? '#059669' : '#0f172a'
          };color:#ffffff;border:2px solid ${
            isSelected ? '#a7f3d0' : '#38bdf8'
          };border-radius:9999px;padding:3px 8px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);cursor:pointer;"><span>#${
            idx + 1
          }</span><span>${escapeHtml(opt.title.split(' ')[0])}</span></div>`,
          iconSize: [0, 0]
        })
      }).addTo(optionsLayer);

      const popupHtml = `
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:4px;">${escapeHtml(
            opt.title
          )}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">${escapeHtml(
            opt.size
          )} (${escapeHtml(formatFootprintLabel(opt.footprintFt))})</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;background:#f8fafc;padding:6px;border-radius:6px;border:1px solid #e2e8f0;">
            <div><span style="color:#64748b;display:block;font-size:9px;font-weight:700;">EST. COST</span><strong style="color:#0f172a;">${escapeHtml(
              opt.estCost
            )}</strong></div>
            <div><span style="color:#64748b;display:block;font-size:9px;font-weight:700;">EST. RENT</span><strong style="color:#059669;">${escapeHtml(
              opt.estRent
            )}</strong></div>
          </div>
          <div style="font-size:10px;color:#64748b;margin-top:6px;">Setback: <strong>${escapeHtml(
            opt.setback
          )}</strong></div>
        </div>
      `;

      marker.bindPopup(popupHtml, { closeButton: true, offset: [0, -6] });
      marker.on('click', () => {
        setSelectedOptionId(opt.id);
      });

      optionMarkersRef.current[opt.id] = marker;
    });
  }, [isPaid, compact, interactiveOptions, resolvedProperty, activeOptionId]);

  const handleSelectOption = (opt) => {
    if (!isPaid) {
      onUpgradeClick?.();
      return;
    }
    setSelectedOptionId(opt.id);
    const map = mapRef.current;
    const marker = optionMarkersRef.current[opt.id];
    if (map && marker) {
      map.panTo(marker.getLatLng(), { animate: true });
      marker.openPopup();
    }
  };

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (resolvedProperty.parcelPolygon?.length >= 3) {
      const bounds = L.latLngBounds(resolvedProperty.parcelPolygon);
      map.fitBounds(bounds, { padding: compact ? [24, 24] : [48, 48], maxZoom: compact ? 18 : 19 });
    } else {
      map.setView([resolvedProperty.lat, resolvedProperty.lng], compact ? 18 : 19);
    }
  };

  const toggleLayer = (key) => {
    setLayers((prev) => ({
      ...prev,
      [key]: key === 'dimensionsFt' ? !effectiveLayers.dimensionsFt : !prev[key]
    }));
  };

  const containerHeightClass = compact
    ? 'h-[240px] min-h-[220px]'
    : 'h-[420px] min-h-[360px]';

  return (
    <div className={`w-full flex flex-col gap-3 ${className}`}>
      <div
        className={`relative w-full ${containerHeightClass} bg-slate-900 rounded-2xl overflow-hidden border border-slate-700/80 shadow-lg`}
      >
        {/* Leaflet Map Canvas */}
        <div ref={mapContainerRef} className="w-full h-full z-0 bg-slate-900" />

        {/* Top-Left APN / Parcel Badge */}
        <div className="absolute top-3 left-3 z-[400] flex items-center gap-2 bg-slate-950/85 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-white/15 shadow-md pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-rose-400/40" />
          <div className="text-[11px] leading-tight">
            <span className="font-extrabold tracking-wide text-rose-300">
              APN {resolvedProperty.apn}
            </span>
            {!compact && resolvedProperty.street && (
              <span className="hidden sm:inline text-slate-300 ml-2 font-medium">
                {resolvedProperty.street}
              </span>
            )}
          </div>
        </div>

        {/* Zoom & Recenter Controls */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-8 h-8 bg-slate-950/85 backdrop-blur-md border border-white/15 rounded-lg shadow-md flex items-center justify-center text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-8 h-8 bg-slate-950/85 backdrop-blur-md border border-white/15 rounded-lg shadow-md flex items-center justify-center text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          {!compact && (
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Center on parcel"
              title="Center on parcel"
              className="w-8 h-8 bg-slate-950/85 backdrop-blur-md border border-white/15 rounded-lg shadow-md flex items-center justify-center text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sleek Layers / Labels Overlay Panel */}
        {showLayersPanel && !compact && (
          <div className="absolute bottom-3 right-3 z-[400] w-56 bg-slate-950/90 backdrop-blur-md border border-white/15 rounded-xl shadow-xl text-white overflow-hidden">
            <button
              type="button"
              onClick={() => setLayersOpen((o) => !o)}
              className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold tracking-wide uppercase text-slate-200 hover:bg-white/5 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Layers &amp; Labels
              </span>
              <span className="text-[10px] text-slate-400">{layersOpen ? 'Hide' : 'Show'}</span>
            </button>
            {layersOpen && (
              <div className="px-3 pb-2.5 pt-1 space-y-1.5 border-t border-white/10 text-xs">
                {[
                  { key: 'ownerNames', label: 'Owner Names' },
                  { key: 'parcelNumbers', label: 'Parcel Numbers' },
                  { key: 'dimensionsFt', label: 'Parcel Dimensions (ft)' },
                  { key: 'dimensionsM', label: 'Parcel Dimensions (m)' }
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 py-0.5 cursor-pointer select-none text-slate-200 hover:text-white"
                  >
                    <span className="text-[11px] font-medium">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={effectiveLayers[item.key]}
                      onChange={() => toggleLayer(item.key)}
                      className="accent-emerald-500 w-3.5 h-3.5 rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom-Left Legend */}
        <div className="absolute bottom-3 left-3 z-[400] bg-slate-950/85 backdrop-blur-md px-3 py-2 rounded-xl border border-white/15 shadow-md pointer-events-none">
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-200">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border-2 border-rose-500 bg-rose-500/25" />
              <span>Selected Parcel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border border-yellow-500 bg-yellow-500/15" />
              <span>Neighboring Lots</span>
            </div>
            {isPaid && !compact && interactiveOptions?.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm border border-emerald-400 bg-emerald-500/35" />
                <span>ADU Placement</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive ADU Placement Option Pills (Full Mode) */}
      {!compact && interactiveOptions?.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase tracking-wide">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>
                {isPaid
                  ? 'Interactive ADU Placement Scenarios (Click to Inspect on Map)'
                  : 'Interactive ADU Placement Scenarios'}
              </span>
            </div>
            {resolvedProperty.dimensions && (
              <div className="hidden md:flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <Ruler className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Lot: {resolvedProperty.dimensions.northFt} ft × {resolvedProperty.dimensions.eastFt} ft
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {interactiveOptions.map((opt) => {
              const active = isPaid && opt.id === activeOptionId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 shadow-sm'
                      : isPaid
                        ? 'bg-slate-50 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40'
                        : 'bg-slate-50 border-slate-200 opacity-85 hover:opacity-100 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-slate-900 truncate">{opt.title}</span>
                    {isPaid ? (
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5 truncate">{opt.size}</div>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] font-bold">
                    <span className="text-emerald-700">{opt.estRent}</span>
                    <span className="text-slate-500">{opt.estCost}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractiveParcelMap;
