import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Layers, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight, 
  Building2, 
  DollarSign, 
  TrendingUp, 
  HelpCircle,
  FileText,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { propertyService, SAMPLE_SUGGESTIONS } from '../../services/propertyService';
import { ROUTES } from '../../config';
import InteractiveParcelMap from '../shared/InteractiveParcelMap';

export const PropertyCapabilityPanel = () => {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('address'); // 'address' | 'apn'
  const [streetAddress, setStreetAddress] = useState('');
  const [selectedState, setSelectedState] = useState('California');
  const [apnInput, setApnInput] = useState('');
  
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);
  const [report, setReport] = useState(null);

  const streetInputRef = useRef(null);

  // Address & APN suggestions on change
  useEffect(() => {
    const query = searchMode === 'address' ? streetAddress : apnInput;
    let cancelled = false;
    if (query.trim().length < 2) {
      const clearTimer = setTimeout(() => {
        if (!cancelled) setSuggestions([]);
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(clearTimer);
      };
    }

    const timer = setTimeout(async () => {
      try {
        const list = await propertyService.getLiveSuggestions(query, selectedState, searchMode);
        if (!cancelled) {
          setSuggestions(list || []);
        }
      } catch {
        if (!cancelled) {
          setSuggestions([]);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [streetAddress, apnInput, selectedState, searchMode]);

  const handleSelectSuggestion = (item) => {
    setStreetAddress(item.street);
    if (item.state) setSelectedState(item.state);
    setShowSuggestions(false);
    const coords = item.lat && item.lng ? { lat: item.lat, lng: item.lng } : undefined;
    triggerAddressLookup(item.street, item.state, coords);
  };

  const handleSelectApnSuggestion = (item) => {
    setApnInput(item.apn);
    if (item.state) setSelectedState(item.state);
    setShowSuggestions(false);
    triggerAPNLookup(item.apn, item.state);
  };

  const triggerAddressLookup = async (addressToLookUp, stateToUse, coords) => {
    const addr = addressToLookUp || streetAddress;
    const st = stateToUse || selectedState;
    if (!addr.trim()) return;

    setLoading(true);
    setErrorInfo(null);
    setReport(null);

    const res = await propertyService.evaluateAddress(addr, st, coords);
    setLoading(false);

    if (!res.success) {
      setErrorInfo(res);
    } else {
      setReport(res);
    }
  };

  const triggerAPNLookup = async (apnToLookUp, stateToUse) => {
    const apnVal = apnToLookUp || apnInput;
    const st = stateToUse || selectedState;
    if (!apnVal.trim()) return;

    setLoading(true);
    setErrorInfo(null);
    setReport(null);

    const res = await propertyService.evaluateAPN(apnVal, st);
    setLoading(false);

    if (!res.success) {
      setErrorInfo(res);
    } else {
      setReport(res);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (searchMode === 'address') {
      triggerAddressLookup();
    } else {
      triggerAPNLookup();
    }
  };

  const handleCityFallback = (cityWithState) => {
    const [c, s] = cityWithState.split(', ');
    setSearchMode('address');
    setStreetAddress(`Sample Property, ${c}`);
    setSelectedState(s === 'CA' ? 'California' : s === 'WA' ? 'Washington' : 'Texas');
    triggerAddressLookup(`100 Main St, ${c}`, s === 'CA' ? 'California' : 'Texas');
  };

  return (
    <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-[32px] p-6 sm:p-8 shadow-2xl relative z-20 text-white">
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-white/10 pb-5">
        <div>
          <span className="text-secondary text-xs font-bold uppercase tracking-wider block mb-1">
            Property Capability
          </span>
          <h3 className="text-xl sm:text-2xl font-black">
            Property &amp; ADU Feasibility
          </h3>
        </div>
        
        {/* Toggle Mode: Address vs APN */}
        <div className="flex p-1 bg-black/20 rounded-xl border border-white/10 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setSearchMode('address'); setErrorInfo(null); setShowSuggestions(false); }}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              searchMode === 'address' ? 'bg-secondary text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            Street Address
          </button>
          <button
            type="button"
            onClick={() => { setSearchMode('apn'); setErrorInfo(null); setShowSuggestions(false); }}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              searchMode === 'apn' ? 'bg-secondary text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            Parcel / APN
          </button>
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleFormSubmit} className="space-y-4 mb-6">
        {searchMode === 'address' ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Street Address First */}
            <div className="sm:col-span-8 relative">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Street Address First
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={streetInputRef}
                  type="text"
                  value={streetAddress}
                  onChange={(e) => {
                    setStreetAddress(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  placeholder="e.g. 500 Capitol Mall or 1240 Grand Ave"
                  className="w-full pl-10 pr-4 py-3 bg-white/15 border border-white/20 rounded-xl text-white placeholder-slate-400 text-sm font-medium outline-none focus:border-secondary transition-all"
                  autoComplete="off"
                />
              </div>

              {/* Autocomplete Dropdown */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-800"
                  >
                    {suggestions.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => handleSelectSuggestion(item)}
                        className="w-full text-left px-4 py-3 hover:bg-slate-800/80 transition-colors flex items-start gap-3"
                      >
                        <MapPin className="w-4 h-4 text-secondary mt-0.5 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-white truncate">
                              {item.street}
                            </p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                item.isRegrid
                                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {item.isRegrid ? 'Regrid Live' : 'Verified'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 truncate">
                            {item.context || `${item.city}, ${item.stateCode} ${item.zip}`}
                            {item.zoning ? <> • <span className="text-emerald-400">{item.zoning}</span></> : null}
                          </p>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* State Second */}
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                State Second
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full px-3 py-3 bg-white/15 border border-white/20 rounded-xl text-white text-sm font-medium outline-none focus:border-secondary transition-all"
              >
                <option value="California" className="text-slate-900">California</option>
                <option value="Washington" className="text-slate-900">Washington</option>
                <option value="Texas" className="text-slate-900">Texas</option>
                <option value="Oregon" className="text-slate-900">Oregon</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Parcel APN Input (accepts with or without dashes) */}
            <div className="sm:col-span-8 relative">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Parcel / APN (With or without dashes)
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={apnInput}
                  onChange={(e) => {
                    setApnInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  placeholder="e.g. 006-012-045 or 006012045"
                  className="w-full pl-10 pr-4 py-3 bg-white/15 border border-white/20 rounded-xl text-white placeholder-slate-400 text-sm font-medium outline-none focus:border-secondary transition-all"
                  autoComplete="off"
                />
              </div>

              {/* APN Autocomplete Dropdown */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-800"
                  >
                    {suggestions.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => handleSelectApnSuggestion(item)}
                        className="w-full text-left px-4 py-3 hover:bg-slate-800/80 transition-colors flex items-start gap-3"
                      >
                        <FileText className="w-4 h-4 text-secondary mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-white">
                            APN {item.apn}
                          </p>
                          <p className="text-xs text-slate-400">
                            {item.street}, {item.city}, {item.stateCode} • <span className="text-emerald-400">{item.zoning}</span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Jurisdiction State
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full px-3 py-3 bg-white/15 border border-white/20 rounded-xl text-white text-sm font-medium outline-none focus:border-secondary transition-all"
              >
                <option value="California" className="text-slate-900">California</option>
                <option value="Washington" className="text-slate-900">Washington</option>
                <option value="Texas" className="text-slate-900">Texas</option>
                <option value="Oregon" className="text-slate-900">Oregon</option>
              </select>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-secondary hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 text-sm"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Validating Property &amp; Zoning…
            </span>
          ) : (
            <>
              Check Property Potential
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Invalid Address Validation Notice */}
      {errorInfo && errorInfo.notFound && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-xs space-y-3"
        >
          <div className="flex items-start gap-2.5 text-red-300 font-semibold">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-200">{errorInfo.message}</p>
              <p className="text-slate-300 mt-1">
                Please verify street number and spelling, or explore by major city:
              </p>
            </div>
          </div>

          {errorInfo.suggestedCities && (
            <div className="flex flex-wrap gap-2 pt-1">
              {errorInfo.suggestedCities.map((city, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCityFallback(city)}
                  className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors"
                >
                  Search {city}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Full Feasibility Report View */}
      {report && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4 pt-2"
        >
          {/* Property Snapshot */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs text-slate-300 font-semibold">
                APN: {report.property.apn}
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  {report.property.dataSource || 'ADUNavi Verified'}
                </span>
                <span className="badge badge-allowed !bg-emerald-500/20 !text-emerald-300 !border-emerald-500/30 text-[11px]">
                  Allowed (By-Right)
                </span>
              </div>
            </div>
            <p className="text-base font-bold text-white leading-tight">
              {report.property.address}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
              <span>Zoning: <strong className="text-white">{report.property.zoning}</strong></span>
              <span>Lot: <strong className="text-white">{report.property.lotSize}</strong></span>
            </div>
          </div>

          {/* Interactive Parcel Map View */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-secondary" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Parcel Map View
                </span>
              </div>
              <span className="text-[11px] text-slate-300 font-medium">
                APN {report.property.apn}
              </span>
            </div>
            <InteractiveParcelMap property={report.property} compact={true} />
          </div>

          {/* Development Options Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {report.developmentOptions.slice(0, 2).map((opt, idx) => (
              <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-white text-xs">{opt.type}</span>
                  <span className="text-[10px] text-secondary font-semibold">{opt.badge}</span>
                </div>
                <p className="text-slate-300 text-[11px]">Max Size: <strong className="text-white">{opt.maxSize}</strong></p>
                <p className="text-emerald-400 font-bold mt-1 text-[11px]">Est. Rent: {opt.estRent}</p>
              </div>
            ))}
          </div>

          {/* Estimated Cost & Financials */}
          <div className="bg-secondary/20 border border-secondary/30 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-slate-300">Est. Total Turnkey Budget</p>
              <p className="text-base font-black text-white">{report.financials.formattedCostRange}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-300">Projected Cap Rate</p>
              <p className="text-sm font-bold text-emerald-300">{report.financials.projectedCapRate}</p>
            </div>
          </div>

          {/* Explicit Verification Flags (as requested by client) */}
          <div className="space-y-1.5 text-[11px]">
            <p className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
              Zoning Verification Status:
            </p>
            {report.verifiedDetails.slice(0, 2).map((v, i) => (
              <p key={i} className="text-emerald-300 flex items-start gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-emerald-400" />
                <span>{v}</span>
              </p>
            ))}
            {report.unverifiedFlags.slice(0, 2).map((u, i) => (
              <p key={i} className="text-amber-300 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-amber-400" />
                <span>{u}</span>
              </p>
            ))}
          </div>

          {/* Deep Report Link */}
          <div className="flex items-stretch gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                const baseQuery = `address=${encodeURIComponent(report.property.street)}&state=${encodeURIComponent(report.property.state)}`;
                const apnQuery = searchMode === 'apn' && report.property.apn
                  ? `&apn=${encodeURIComponent(report.property.apn)}&mode=${searchMode}`
                  : '';
                const coordsQuery = report.property.lat && report.property.lng
                  ? `&lat=${encodeURIComponent(report.property.lat)}&lng=${encodeURIComponent(report.property.lng)}`
                  : '';
                navigate(`${ROUTES.PROPERTY_CHECKER}?${baseQuery}${apnQuery}${coordsQuery}`);
              }}
              className="flex-1 bg-white hover:bg-slate-100 text-primary font-extrabold py-4 px-6 rounded-xl text-base shadow-xl transition-all flex items-center justify-center gap-2"
            >
              Open More Details
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => { setReport(null); setStreetAddress(''); setApnInput(''); }}
              className="px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center"
              title="Reset search"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Default placeholder snapshot when no search is active yet */}
      {!report && !errorInfo && (
        <div className="space-y-3 pt-2">
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex justify-between items-center text-xs">
            <span className="text-slate-300">Default Baseline</span>
            <span className="badge badge-allowed !bg-emerald-500/20 !text-emerald-300 !border-emerald-500/30 text-[10px]">
              By-Right Allowed
            </span>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex justify-between items-center text-xs">
            <span className="text-slate-300">Detached Max Size</span>
            <span className="text-white font-bold">1,200 sq ft</span>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex justify-between items-center text-xs">
            <span className="text-slate-300">Standard Setbacks</span>
            <span className="text-white font-bold">4 ft Rear &amp; Side</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyCapabilityPanel;
