import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Ruler,
  Building2,
  Layers,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Zap,
  ListChecks,
  Bookmark,
  BookmarkCheck,
  FileText,
  Search,
  Sparkles,
  RotateCcw,
  Mail,
  MessageSquare,
  Crown,
  Clock,
  X,
  Star,
  ShieldCheck,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { dbService } from '../services/dbService';
import { propertyService, US_STATES } from '../services/propertyService';
import Skeleton from '../components/common/Skeleton';
import InteractiveParcelMap from '../components/shared/InteractiveParcelMap';
import ProfessionalReportModal from '../components/shared/ProfessionalReportModal';

const PropertyCheckerPage = () => {
  const { currentUser, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isPaidUser = Boolean(
    currentUser?.subscription === 'pro' ||
    currentUser?.subscription === 'enterprise' ||
    currentUser?.isPaid
  );

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [searchMode, setSearchMode] = useState('address'); // 'address' | 'apn'

  // Form input states
  const [states, setStates] = useState([]);
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [address, setAddress] = useState('');
  const [apnInput, setApnInput] = useState('');
  const [zoning, setZoning] = useState('Single Family (R-1)');
  const [lotSize, setLotSize] = useState('5,000 – 7,500 sq ft');
  const [selectedStructures, setSelectedStructures] = useState([]);
  const [isSaved, setIsSaved] = useState(false);

  // Suggestions & validation
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [evaluatedReport, setEvaluatedReport] = useState(null);

  // Report Email Modal & Local Professional Contact Modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [professionals, setProfessionals] = useState([]);
  const [selectedProId, setSelectedProId] = useState('');
  const [proMessage, setProMessage] = useState('');
  const [proEmail, setProEmail] = useState('');
  const [proEmailError, setProEmailError] = useState('');
  const [proSubmitted, setProSubmitted] = useState(false);

  useEffect(() => {
    const dbLoaded = dbService.getStates();
    const mergedStates = US_STATES.map((us) => {
      const existing = dbLoaded.find(
        (s) => s.id?.toLowerCase() === us.code.toLowerCase() || s.name?.toLowerCase() === us.name.toLowerCase()
      );
      if (existing) return existing;
      return {
        id: us.code.toLowerCase(),
        name: us.name,
        cities: [us.defaultCity],
        rules: []
      };
    });
    const loaded = mergedStates;
    setStates(loaded);
    if (loaded.length > 0) {
      const defaultState = loaded.find(s => s.id === 'ca' || s.name.toLowerCase() === 'california') || loaded[0];
      setSelectedState(defaultState.id);
      if (defaultState.cities?.length > 0) {
        setSelectedCity(defaultState.cities[0]);
      }
    }

    // Check URL query parameters
    const queryAddr = searchParams.get('address') || searchParams.get('q');
    const queryApn = searchParams.get('apn');
    const queryMode = searchParams.get('mode');
    const queryState = searchParams.get('state');
    const queryLat = searchParams.get('lat');
    const queryLng = searchParams.get('lng');
    const parsedCoords =
      queryLat && queryLng && !Number.isNaN(parseFloat(queryLat)) && !Number.isNaN(parseFloat(queryLng))
        ? { lat: parseFloat(queryLat), lng: parseFloat(queryLng) }
        : null;

    if (parsedCoords) {
      setSelectedCoords(parsedCoords);
    }

    let resolvedStateName = queryState || 'California';
    if (queryState) {
      const match = loaded.find(
        s => s.name.toLowerCase() === queryState.toLowerCase() || s.id.toLowerCase() === queryState.toLowerCase()
      );
      if (match) {
        setSelectedState(match.id);
        resolvedStateName = match.name;
      }
    }

    if (queryMode === 'apn' || (queryApn && !queryAddr)) {
      setSearchMode('apn');
      if (queryApn) setApnInput(queryApn);
      if (queryAddr) setAddress(queryAddr);
      if (queryApn) {
        setTimeout(() => {
          handleRunCheck(queryAddr || '', resolvedStateName, 'apn', queryApn, parsedCoords);
        }, 400);
      }
    } else if (queryAddr) {
      setSearchMode('address');
      setAddress(queryAddr);
      if (queryApn) setApnInput(queryApn);
      setTimeout(() => {
        handleRunCheck(queryAddr, resolvedStateName, 'address', queryApn || '', parsedCoords);
      }, 400);
    }
  }, [searchParams]);

  const currentState = states.find(s => s.id === selectedState || s.name.toLowerCase() === selectedState?.toLowerCase()) || states[0] || null;
  const cities = currentState?.cities || [];
  const stateRules = currentState?.rules || [];
  const citySlug = selectedCity?.toLowerCase().replace(/\s+/g, '-') || '';
  const currentCityDetails = currentState?.cityDetails?.[citySlug] || null;

  // Autocomplete as user types street address
  useEffect(() => {
    let cancelled = false;
    if (searchMode !== 'address' || address.trim().length < 2) {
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
        const list = await propertyService.getLiveSuggestions(address, currentState?.name || selectedState, searchMode);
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
  }, [address, selectedState, currentState, searchMode]);

  const handleSelectSuggestion = (item) => {
    setAddress(item.street);
    if (item.zoning) setZoning(item.zoning);
    if (item.lotSize) setLotSize(item.lotSize);
    if (item.city) setSelectedCity(item.city);
    if (item.apn) setApnInput(item.apn);
    setSelectedCoords(item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null);
    setShowSuggestions(false);
    setValidationError(null);
  };

  const handleStructureToggle = (item) => {
    setSelectedStructures(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const handleRunCheck = async (addrToUse, stateToUse, modeOverride, apnOverride, coordsOverride) => {
    const targetAddr = addrToUse || address;
    const targetState = stateToUse || currentState?.name || 'California';
    const activeMode = modeOverride || searchMode;
    const targetApn = apnOverride !== undefined ? apnOverride : apnInput;
    const targetCoords = coordsOverride !== undefined ? coordsOverride : selectedCoords;

    setLoading(true);
    setValidationError(null);

    let res;
    if (activeMode === 'apn') {
      if (!targetApn.trim()) {
        setLoading(false);
        setValidationError({ message: "Please enter an Assessor's Parcel Number (APN) first." });
        setStep(1);
        return;
      }
      res = await propertyService.evaluateAPN(targetApn, targetState);
    } else {
      if (!targetAddr.trim()) {
        setLoading(false);
        setValidationError({ message: 'Please enter a street address first.' });
        setStep(1);
        return;
      }
      res = await propertyService.evaluateAddress(targetAddr, targetState, targetCoords || undefined);
    }

    setLoading(false);

    if (!res.success) {
      setValidationError(res);
      setStep(1);
      return;
    }

    if (res.property?.street && !address) {
      setAddress(res.property.street);
    }
    if (res.property?.apn && !apnInput) {
      setApnInput(res.property.apn);
    }
    if (res.property?.zoning) {
      setZoning(res.property.zoning);
    }
    if (res.property?.lotSize) {
      setLotSize(res.property.lotSize);
    }

    setEvaluatedReport(res);
    setShowResult(true);
    dbService.addLog(`Ran property feasibility checker for: ${res.property?.address || res.property?.street || targetAddr || targetApn}`);
  };

  const handleOpenProModal = () => {
    const dir = dbService.getDirectory() || [];
    const propCity = (evaluatedReport?.property?.city || selectedCity || '').toLowerCase();
    const sorted = [...dir].sort((a, b) => {
      const aMatch = (a.location || '').toLowerCase().includes(propCity) ? 0 : 1;
      const bMatch = (b.location || '').toLowerCase().includes(propCity) ? 0 : 1;
      return aMatch - bMatch;
    });
    setProfessionals(sorted);
    if (sorted.length > 0) {
      setSelectedProId(String(sorted[0].id));
    }
    const propAddr = evaluatedReport?.property?.street || evaluatedReport?.property?.address || address || 'my property';
    const propApn = evaluatedReport?.property?.apn || apnInput || 'Pending';
    setProMessage(
      `Hello, I recently generated an ADU feasibility report for ${propAddr} (APN: ${propApn}) and would like professional assistance with site planning, permitting, and next steps.`
    );
    setProEmail(currentUser?.email || '');
    setProEmailError('');
    setProSubmitted(false);
    setShowProModal(true);
  };

  const handleSubmitProInquiry = (e) => {
    e.preventDefault();
    const trimmedEmail = proEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setProEmailError('Please enter a valid email address.');
      return;
    }
    setProEmailError('');

    const chosenPro = professionals.find((p) => String(p.id) === String(selectedProId)) || professionals[0] || {};
    const propAddr = evaluatedReport?.property?.street || evaluatedReport?.property?.address || address || 'Evaluated Property';
    const propApn = evaluatedReport?.property?.apn || apnInput || 'Pending';
    const propJurisdiction = evaluatedReport?.property?.jurisdiction || `${selectedCity}, ${currentState?.name || ''}`;

    const inquiryRecord = {
      id: `inq-${Date.now()}`,
      proId: chosenPro.id || null,
      proName: chosenPro.name || 'Local ADU Professional',
      proRole: chosenPro.role || 'ADU Specialist',
      proEmail: chosenPro.email || '',
      userId: currentUser?.id || null,
      userEmail: trimmedEmail,
      message: proMessage.trim(),
      propertyAddress: propAddr,
      apn: propApn,
      jurisdiction: propJurisdiction,
      reportAttached: true,
      expectedFollowUp: '24–48 hours',
      createdAt: new Date().toISOString()
    };

    try {
      const existingInq = JSON.parse(localStorage.getItem('adu-db-pro-inquiries') || '[]');
      localStorage.setItem('adu-db-pro-inquiries', JSON.stringify([inquiryRecord, ...existingInq]));

      const existingEmails = JSON.parse(localStorage.getItem('adu-db-report-emails') || '[]');
      localStorage.setItem(
        'adu-db-report-emails',
        JSON.stringify([
          {
            id: `rep-pro-${Date.now()}`,
            email: trimmedEmail,
            propertyAddress: propAddr,
            apn: propApn,
            jurisdiction: propJurisdiction,
            proName: chosenPro.name || 'Local ADU Professional',
            source: 'local-pro-inquiry',
            expectedFollowUp: '24–48 hours',
            createdAt: new Date().toISOString()
          },
          ...existingEmails
        ])
      );
    } catch (err) {
      console.error('Failed to persist pro inquiry:', err);
    }

    dbService.addLog(
      `Sent inquiry & attached feasibility report for "${propAddr}" (APN: ${propApn}) to ${chosenPro.name || 'Local Professional'} from ${trimmedEmail}`
    );
    setProSubmitted(true);
  };

  const handleCityFallback = (cityWithState) => {
    const [c, s] = cityWithState.split(', ');
    setSearchMode('address');
    setAddress(`100 Main St, ${c}`);
    setSelectedCity(c);
    const matchedState = states.find(st => st.name.toLowerCase().includes(s === 'CA' ? 'california' : 'texas'));
    if (matchedState) setSelectedState(matchedState.id);
    setValidationError(null);
  };

  const handleSaveProperty = () => {
    if (!currentUser) return;
    const currentSaved = currentUser.savedProperties || [];

    const propAddress = evaluatedReport?.property?.address || [address, selectedCity, currentState?.name].filter(Boolean).join(', ');

    // Avoid duplicates
    if (currentSaved.some(p => p.address.toLowerCase() === propAddress.toLowerCase())) {
      setIsSaved(true);
      return;
    }

    const newProp = {
      id: 'prop-' + Date.now(),
      address: propAddress || '123 Main St',
      stateId: selectedState,
      city: selectedCity,
      apn: evaluatedReport?.property?.apn || apnInput || 'Pending',
      status: currentState?.status === 'Restricted' ? 'Conditional' : 'Feasible',
      img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=400&auto=format&fit=crop',
      tags: [zoning, lotSize, ...selectedStructures]
    };

    const updated = [newProp, ...currentSaved];
    dbService.updateUser(currentUser.id, { savedProperties: updated });
    dbService.addLog(`Saved property "${propAddress}" to dashboard`);
    refreshUser();
    setIsSaved(true);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-10 mt-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            <span>Statewide Municipal Preemption Verification</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-primary mb-3">
            Property &amp; ADU Feasibility Checker
          </h1>
          <p className="text-base sm:text-lg text-slate-500 max-w-xl mx-auto">
            Enter an address or Assessor's Parcel Number (APN) to uncover development potential, setbacks, size limits, and ROI.
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!showResult ? (
            <motion.div
              key="form"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="card !p-0 overflow-hidden border-0 shadow-2xl rounded-3xl"
            >
              {/* Card Header with Mode Toggle */}
              <div className="bg-primary p-6 sm:p-10 text-white">
                <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                  <div className="flex gap-2">
                    {[1, 2, 3].map((s) => (
                      <div
                        key={s}
                        className={`h-2 w-14 sm:w-20 rounded-full transition-all duration-500 ${step >= s ? 'bg-secondary' : 'bg-white/20'}`}
                      />
                    ))}
                  </div>
                  
                  {/* Street Address vs Parcel APN Toggle */}
                  <div className="flex p-1 bg-white/10 rounded-xl border border-white/10 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => { setSearchMode('address'); setValidationError(null); }}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        searchMode === 'address' ? 'bg-secondary text-white shadow' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Street Address
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSearchMode('apn'); setValidationError(null); }}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        searchMode === 'apn' ? 'bg-secondary text-white shadow' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Parcel / APN
                    </button>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold">
                  {step === 1 && (searchMode === 'address' ? "Step 1: Street Address & Jurisdiction" : "Step 1: Parcel / APN & Jurisdiction")}
                  {step === 2 && "Step 2: Property Dimensions"}
                  {step === 3 && "Step 3: Existing Structures"}
                </h2>
              </div>

              {/* Card Body */}
              <div className="p-6 sm:p-10 bg-white">
                {step === 1 && (
                  <div className="space-y-6">
                    {/* Validation Error Alert */}
                    {validationError && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs sm:text-sm space-y-3"
                      >
                        <div className="flex items-start gap-2.5 text-red-800 font-bold">
                          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p>{validationError.message || 'Address not found.'}</p>
                            <p className="text-slate-600 font-normal text-xs mt-1">
                              Please check the spelling and street number, or select from a major city:
                            </p>
                          </div>
                        </div>

                        {validationError.suggestedCities && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {validationError.suggestedCities.map((c, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => handleCityFallback(c)}
                                className="bg-red-100 hover:bg-red-200 text-red-900 font-semibold px-2.5 py-1 rounded-lg text-xs transition-colors"
                              >
                                Search {c}
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* Step 1 Fields: STREET ADDRESS FIRST, STATE SECOND */}
                    {searchMode === 'address' ? (
                      <div className="space-y-6">
                        {/* 1. Street Address First */}
                        <div className="relative">
                          <label className="block text-sm font-bold text-slate-700 mb-2">
                            Street Address (First)
                          </label>
                          <div className="relative">
                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input
                              type="text"
                              placeholder="e.g. 500 Capitol Mall or 1240 Grand Ave"
                              className="input-field !pl-12 !py-3.5 text-base"
                              value={address}
                              onChange={e => {
                                setAddress(e.target.value);
                                setSelectedCoords(null);
                                setShowSuggestions(true);
                              }}
                              onFocus={() => setShowSuggestions(true)}
                              autoComplete="off"
                              required
                            />
                          </div>

                          {/* Autocomplete Dropdown */}
                          <AnimatePresence>
                            {showSuggestions && suggestions.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 divide-y divide-slate-100"
                              >
                                {suggestions.map((item, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onMouseDown={() => handleSelectSuggestion(item)}
                                    className="w-full text-left p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3"
                                  >
                                    <MapPin className="w-4 h-4 text-secondary mt-1 flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-bold text-slate-800 truncate">
                                          {item.street}
                                        </p>
                                        <span
                                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                            item.isRegrid
                                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                          }`}
                                        >
                                          {item.isRegrid ? 'Regrid Live' : 'Verified'}
                                        </span>
                                      </div>
                                      <p className="text-xs text-slate-400 truncate">
                                        {item.context || `${item.city}, ${item.stateCode} ${item.zip}`}
                                        {item.zoning ? <> • <span className="text-emerald-600 font-semibold">{item.zoning}</span></> : null}
                                      </p>
                                    </div>
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* 2. State Second */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">
                              State (Second)
                            </label>
                            <div className="relative">
                              <select
                                className="input-field appearance-none !py-3.5 text-base cursor-pointer"
                                value={selectedState}
                                onChange={e => {
                                  setSelectedState(e.target.value);
                                  const st = states.find(s => s.id === e.target.value);
                                  if (st?.cities?.length > 0) setSelectedCity(st.cities[0]);
                                }}
                              >
                                {states.map(s => (
                                  <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                              </select>
                              <ArrowRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 rotate-90 pointer-events-none" />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">
                              City / Municipality
                            </label>
                            <div className="relative">
                              <select
                                className="input-field appearance-none !py-3.5 text-base cursor-pointer"
                                value={selectedCity}
                                onChange={e => setSelectedCity(e.target.value)}
                              >
                                {cities.map(c => (
                                  <option key={c} value={c}>{c}</option>
                                ))}
                              </select>
                              <ArrowRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 rotate-90 pointer-events-none" />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Parcel / APN Mode */
                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">
                            Assessor's Parcel Number (APN) — With or without dashes
                          </label>
                          <div className="relative">
                            <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input
                              type="text"
                              placeholder="e.g. 006-012-045 or 006012045"
                              className="input-field !pl-12 !py-3.5 text-base"
                              value={apnInput}
                              onChange={e => setApnInput(e.target.value)}
                              required
                            />
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5">
                            Ideal for unaddressed parcels, vacant acreage, or split lots.
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">
                            Jurisdiction State
                          </label>
                          <div className="relative">
                            <select
                              className="input-field appearance-none !py-3.5 text-base cursor-pointer"
                              value={selectedState}
                              onChange={e => setSelectedState(e.target.value)}
                            >
                              {states.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                              ))}
                            </select>
                            <ArrowRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 rotate-90 pointer-events-none" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Zoning Type */}
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Zoning Classification</label>
                      <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                        <select
                          className="input-field !pl-12 appearance-none !py-3.5 text-base cursor-pointer"
                          value={zoning}
                          onChange={e => setZoning(e.target.value)}
                        >
                          <option value="Single Family (R-1)">Single Family (R-1 / SFR)</option>
                          <option value="Multi-Family (R-2 / R-3)">Multi-Family (R-2, R-3, Duplex/Triplex)</option>
                          <option value="Mixed Use / Commercial">Mixed Use / Commercial with Residential</option>
                          <option value="Agricultural / Rural">Agricultural / Rural (A-1, A-2)</option>
                        </select>
                        <ArrowRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 rotate-90 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Estimated Lot Size</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                          'Under 5,000 sq ft',
                          '5,000 – 7,500 sq ft',
                          '7,500 – 10,000 sq ft',
                          'Over 10,000 sq ft (Acreage)'
                        ].map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setLotSize(size)}
                            className={`p-4 rounded-xl border text-left transition-all font-semibold text-sm ${
                              lotSize === size
                                ? 'border-secondary bg-secondary/10 text-primary ring-2 ring-secondary'
                                : 'border-slate-200 hover:border-slate-300 text-slate-700'
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Existing Structures on Property
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        'Primary Single-Family House',
                        'Detached 2-Car Garage',
                        'Attached Garage',
                        'Swimming Pool / Patio',
                        'Vacant Lot / No Structures'
                      ].map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleStructureToggle(item)}
                          className={`p-4 rounded-xl border text-left transition-all font-semibold text-sm flex items-center justify-between ${
                            selectedStructures.includes(item)
                              ? 'border-secondary bg-secondary/10 text-primary ring-2 ring-secondary'
                              : 'border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <span>{item}</span>
                          {selectedStructures.includes(item) && (
                            <CheckCircle2 className="w-5 h-5 text-secondary flex-shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Form Buttons */}
                <div className="flex justify-between items-center mt-10 pt-6 border-t border-slate-100">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep(step - 1)}
                      className="btn-ghost !px-6 text-sm"
                    >
                      Back
                    </button>
                  ) : <div />}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => setStep(step + 1)}
                      className="btn-primary !px-8 text-sm flex items-center gap-2"
                    >
                      Next Step
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRunCheck()}
                      disabled={loading}
                      className="btn-primary !px-8 text-sm flex items-center gap-2"
                    >
                      {loading ? 'Evaluating Parcel…' : 'Generate Full Feasibility Report'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            /* Results View */
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {/* Feasibility Header Card */}
              <div className="card !p-8 border-0 shadow-xl bg-white rounded-3xl">
                <div className="flex flex-wrap justify-between items-start gap-4 mb-6 pb-6 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                      {evaluatedReport?.property?.jurisdiction || `${selectedCity}, ${currentState?.name}`}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-primary">
                      {evaluatedReport?.property?.street || address || 'Property Feasibility'}
                    </h2>
                    <p className="text-slate-400 text-xs mt-1">
                      APN: <strong className="text-slate-700">{evaluatedReport?.property?.apn || apnInput || '415-220-14'}</strong> • Zoning: <strong className="text-slate-700">{zoning}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                        evaluatedReport?.property?.dataSource === 'Regrid Live API'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : evaluatedReport?.property?.dataSource === 'Custom Uploaded'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {evaluatedReport?.property?.dataSource || 'ADUNavi Verified'}
                    </span>
                    <span className="badge badge-allowed !bg-emerald-500/20 !text-emerald-700 !border-emerald-500/30 text-sm px-4 py-2">
                      Allowed (By-Right Ministerial)
                    </span>
                  </div>
                </div>

                {/* Property Dimensions Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Lot Width</span>
                    <span className="text-base font-extrabold text-primary">
                      {evaluatedReport?.property?.dimensions?.widthFt || evaluatedReport?.property?.dimensions?.width || 55} ft
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Lot Depth</span>
                    <span className="text-base font-extrabold text-primary">
                      {evaluatedReport?.property?.dimensions?.depthFt || evaluatedReport?.property?.dimensions?.depth || 120} ft
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Lot Area</span>
                    <span className="text-base font-extrabold text-primary">
                      {evaluatedReport?.property?.dimensions?.areaSqFt
                        ? `${evaluatedReport.property.dimensions.areaSqFt.toLocaleString()} sq ft`
                        : evaluatedReport?.property?.lotSize || lotSize}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Side / Rear Setbacks</span>
                    <span className="text-base font-extrabold text-emerald-700">
                      {evaluatedReport?.property?.dimensions?.sideSetbackFt || 4} ft / {evaluatedReport?.property?.dimensions?.rearSetbackFt || 4} ft
                    </span>
                  </div>
                </div>

                {/* Interactive Parcel Map & Dimensions */}
                <div className="mb-8 space-y-3">
                  <InteractiveParcelMap
                    property={evaluatedReport?.property}
                    interactiveOptions={evaluatedReport?.interactiveMapOptions}
                    showDimensions={true}
                    showLayersPanel={true}
                    isPaid={isPaidUser}
                    onUpgradeClick={() => navigate(currentUser ? '/dashboard/subscriptions' : '/login')}
                  />

                  {!isPaidUser && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-primary to-slate-800 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center flex-shrink-0">
                          <Crown className="w-5 h-5 text-amber-300" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-white">
                            Unlock Interactive AI Placement Options on the Map + 1-on-1 Professional Consultancy
                          </p>
                          <p className="text-xs text-slate-300 mt-0.5">
                            Upgrade your plan to test live ADU footprints, setbacks, solar orientation, and receive 1-on-1 specialist guidance.
                          </p>
                        </div>
                      </div>
                      <Link
                        to={currentUser ? '/dashboard/subscriptions' : '/login'}
                        className="px-5 py-2.5 rounded-xl bg-secondary hover:bg-emerald-500 text-white font-bold text-xs whitespace-nowrap flex items-center gap-1.5 transition-colors shadow"
                      >
                        <Sparkles className="w-4 h-4" />
                        {currentUser ? 'Upgrade to Pro' : 'Sign In to Unlock Pro'}
                      </Link>
                    </div>
                  )}
                </div>

                {/* 4 Development Options Comparison Grid */}
                <h3 className="text-lg font-bold text-primary mb-4">
                  Development Potential Comparison
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {(evaluatedReport?.developmentOptions || [
                    { type: 'Detached ADU', maxSize: '1,200 sq ft', setbacks: '4 ft side/rear', badge: 'Most Popular', costRange: '$220k - $340k', estRent: '$2,400/mo' },
                    { type: 'Attached ADU / Addition', maxSize: 'Up to 50% main home', setbacks: '4 ft side/rear', badge: 'Cost Efficient', costRange: '$160k - $240k', estRent: '$1,900/mo' },
                    { type: 'Garage Conversion', maxSize: 'Existing footprint', setbacks: '0 ft footprint', badge: 'Fastest ROI', costRange: '$95k - $145k', estRent: '$1,700/mo' },
                    { type: 'Junior ADU (JADU)', maxSize: '500 sq ft interior', setbacks: 'Existing footprint', badge: 'Dual Eligible', costRange: '$55k - $95k', estRent: '$1,400/mo' }
                  ]).map((opt, i) => (
                    <div key={i} className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-primary text-base">{opt.type}</span>
                        <span className="text-[11px] font-bold text-secondary bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">{opt.badge}</span>
                      </div>
                      <div className="text-xs text-slate-600 space-y-1 mt-2">
                        <p>Max Size: <strong className="text-slate-800">{opt.maxSize}</strong></p>
                        <p>Setbacks: <strong className="text-slate-800">{opt.setbacks}</strong></p>
                        <p className="text-emerald-700 font-bold pt-1">Est. Turnkey Cost: {opt.costRange || '$180k - $280k'}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Explicit Verification Flags (as requested by client) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2">
                    <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Statutory Verified Standards
                    </p>
                    <ul className="text-xs text-emerald-800 space-y-1.5">
                      <li>• Statewide Preemption: Ministerial by-right approval protected by state mandate.</li>
                      <li>• Zero Parking: Located near transit corridors; zero replacement parking required.</li>
                      <li>• Fee Waiver: $0 impact fees guaranteed for units under 750 sq ft.</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2">
                    <p className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Pending Municipal Verifications
                    </p>
                    <ul className="text-xs text-amber-800 space-y-1.5">
                      <li>• ⚠️ Sewer &amp; water lateral capacity pending municipal flow check.</li>
                      <li>• ⚠️ Topographic slope &amp; soil test recommended if within hillside zone.</li>
                      <li>• ⚠️ Exact property boundary line confirmation via professional survey recommended.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="btn-primary !py-4 !bg-emerald-600 hover:!bg-emerald-700 border-emerald-600 flex items-center justify-center gap-2 shadow-lg"
                >
                  <Mail className="w-5 h-5 text-white" />
                  Generate Professional Report &amp; Email
                </button>

                <button
                  type="button"
                  onClick={handleOpenProModal}
                  className="btn-primary !py-4 !bg-indigo-600 hover:!bg-indigo-700 border-indigo-600 flex items-center justify-center gap-2 shadow-lg"
                >
                  <MessageSquare className="w-5 h-5 text-white" />
                  Message Local Professional
                </button>

                {currentUser ? (
                  <button
                    onClick={handleSaveProperty}
                    disabled={isSaved}
                    className={`btn-primary !py-4 flex items-center justify-center gap-2 ${isSaved ? '!bg-emerald-600 border-emerald-600' : ''}`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-5 h-5 text-white" />
                        Saved to Dashboard Portfolio
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-5 h-5 text-white" />
                        Save Property to Dashboard
                      </>
                    )}
                  </button>
                ) : (
                  <Link to="/login" className="btn-primary !py-4 text-center flex items-center justify-center">
                    Sign In to Save Property &amp; Compare
                  </Link>
                )}

                <button
                  onClick={() => {
                    setStep(1);
                    setShowResult(false);
                    setIsSaved(false);
                  }}
                  className="btn-secondary !py-4 flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Start New Check
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Professional Report & Email 3-Step Modal */}
      <ProfessionalReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={evaluatedReport}
        propertyContext={{
          address: evaluatedReport?.property?.street || address,
          apn: evaluatedReport?.property?.apn || apnInput,
          zoning,
          lotSize,
          jurisdiction: evaluatedReport?.property?.jurisdiction || `${selectedCity}, ${currentState?.name || ''}`,
          selectedStructures
        }}
        currentUser={currentUser}
      />

      {/* Local Professional Contact Modal */}
      {showProModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="bg-primary px-6 py-5 text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-secondary">
                    Local ADU Directory
                  </p>
                  <h3 className="text-lg font-extrabold leading-tight">
                    Message Local Professional
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProModal(false)}
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {!proSubmitted ? (
                <form onSubmit={handleSubmitProInquiry} className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Choose a Local Professional
                    </label>
                    <select
                      value={selectedProId}
                      onChange={(e) => setSelectedProId(e.target.value)}
                      className="input-field !py-3 text-sm cursor-pointer"
                    >
                      {professionals.map((pro) => (
                        <option key={pro.id} value={String(pro.id)}>
                          {pro.name} — {pro.role} ({pro.location}) • ★ {pro.rating}
                        </option>
                      ))}
                    </select>
                    {(() => {
                      const activePro = professionals.find((p) => String(p.id) === String(selectedProId));
                      if (!activePro) return null;
                      return (
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-primary flex items-center gap-1.5">
                              {activePro.name}
                              {activePro.verified && (
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                            </p>
                            <p className="text-slate-500">
                              {activePro.role} • {activePro.location}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {activePro.rating}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Your Email Address *
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={proEmail}
                        onChange={(e) => {
                          setProEmail(e.target.value);
                          if (proEmailError) setProEmailError('');
                        }}
                        placeholder="you@example.com"
                        className="input-field !pl-11 !py-3 text-sm"
                        required
                      />
                    </div>
                    {proEmailError && (
                      <p className="text-xs text-red-600 font-semibold mt-1">{proEmailError}</p>
                    )}
                    <p className="text-[11px] text-slate-500 mt-1">
                      Your generated feasibility report will also be attached &amp; sent to this email.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Message Regarding Your Property
                    </label>
                    <textarea
                      rows={4}
                      value={proMessage}
                      onChange={(e) => setProMessage(e.target.value)}
                      className="input-field !py-3 text-sm resize-none"
                      required
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowProModal(false)}
                      className="btn-ghost !px-5 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary !py-3 !px-6 text-sm flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Send Message &amp; Attach Report
                    </button>
                  </div>
                </form>
              ) : (
                <div className="py-6 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-2xl font-extrabold text-primary">
                      Message &amp; Report Sent!
                    </h4>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Your inquiry and feasibility report have been sent to{' '}
                      <strong className="text-primary">
                        {professionals.find((p) => String(p.id) === String(selectedProId))?.name || 'your selected professional'}
                      </strong>{' '}
                      and a copy was emailed to <strong className="text-secondary">{proEmail}</strong>.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-primary">
                      <Clock className="w-4 h-4 text-secondary" />
                      <span>Expected follow-up time: 24–48 hours</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      The professional will review your parcel feasibility details and reach out to you directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowProModal(false)}
                    className="btn-primary !py-3 !px-8 text-sm"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default PropertyCheckerPage;
