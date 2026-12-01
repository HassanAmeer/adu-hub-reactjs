// SystemSettings.jsx
// Global platform configuration editor with tabs: General Settings, Appearance, SEO, Emails, and Security.
// Integrates with local dbService settings store and updates Admin Credentials directly in Firestore.

import { useState, useEffect, useRef } from 'react';
import {
  Settings,
  Palette,
  Search,
  Mail,
  ShieldCheck,
  Save,
  CheckCircle2,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Lock,
  User,
  Eye,
  EyeOff,
  Plug,
  Database,
  Key,
  Upload,
  Download,
  Trash2,
  AlertCircle,
  Wifi
} from 'lucide-react';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { COLLECTIONS } from '../../config';
import { dbService } from '../../services/dbService';
import { regridService } from '../../services/regridService';
import { propertyService } from '../../services/propertyService';
import { useAuth } from '../../context/AuthContext';

const SystemSettings = () => {
  const { currentUser, logout, refreshUser } = useAuth();

  // Current active tab state
  const [activeTab, setActiveTab] = useState('general');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // General Settings State
  const [siteName, setSiteName] = useState('ADU Navi');
  const [contactEmail, setContactEmail] = useState('contact@adunavi.com');
  const [contactPhone, setContactPhone] = useState('+1 (800) 555-0142');
  const [logoUrl, setLogoUrl] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [signupAllowed, setSignupAllowed] = useState(true); // Moved to General

  // Appearance State
  const [themeColor, setThemeColor] = useState('#10b981');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarStyle, setSidebarStyle] = useState('solid');

  // SEO State
  const [siteTitle, setSiteTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [robotsTxt, setRobotsTxt] = useState('Index, Follow');

  // Emails State
  const [enableEmailAlerts, setEnableEmailAlerts] = useState(true);
  const [enableSmsAlerts, setEnableSmsAlerts] = useState(false);
  const [emailTemplate, setEmailTemplate] = useState('');
  const [smsTemplate, setSmsTemplate] = useState('');

  // Mail Provider / SMTP Credentials State
  const [mailProvider, setMailProvider] = useState('smtp');
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [fromEmail, setFromEmail] = useState('no-reply@adunavi.com');
  const [fromName, setFromName] = useState('ADU Navi');

  // Security Credentials State
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // API Integrations & Data State
  const [regridEnabled, setRegridEnabled] = useState(true);
  const [regridApiToken, setRegridApiToken] = useState(import.meta.env.VITE_REGRID_API_TOKEN || '');
  const [showRegridToken, setShowRegridToken] = useState(false);
  const [dataSourceMode, setDataSourceMode] = useState('hybrid');
  const [testingRegrid, setTestingRegrid] = useState(false);
  const [regridTestStatus, setRegridTestStatus] = useState(null);

  const [zoneomicsApiKey, setZoneomicsApiKey] = useState('');
  const [rentcastApiKey, setRentcastApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showZoneomicsKey, setShowZoneomicsKey] = useState(false);
  const [showRentcastKey, setShowRentcastKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  const getStoredCustomParcelsCount = () => {
    try {
      if (typeof propertyService?.getCustomParcels === 'function') {
        const list = propertyService.getCustomParcels();
        return Array.isArray(list) ? list.length : 0;
      }
      const raw = localStorage.getItem('adu-db-custom-parcels');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  };

  const [customParcelsCount, setCustomParcelsCount] = useState(() => getStoredCustomParcelsCount());
  const [customUploadStatus, setCustomUploadStatus] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loadSettings = async () => {
      let settings = dbService.getSettings();

      try {
        const settingsRef = doc(db, COLLECTIONS.SETTINGS, 'global');
        const snap = await getDoc(settingsRef);
        if (snap.exists()) {
          settings = snap.data();
          dbService.saveSettings(settings);
        }
      } catch (err) {
        console.error("Failed to load remote settings:", err);
      }

      // General
      setSiteName(settings.siteName || 'ADU Navi');
      setContactEmail(settings.contactEmail || 'contact@adunavi.com');
      setContactPhone(settings.contactPhone || '+1 (800) 555-0142');
      setLogoUrl(settings.logoUrl || '');
      setMaintenanceMode(settings.maintenanceMode !== undefined ? settings.maintenanceMode : false);
      setSignupAllowed(settings.signupAllowed !== undefined ? settings.signupAllowed : true);

      // Appearance
      setThemeColor(settings.themeColor || '#10b981');
      setDarkMode(settings.darkMode !== undefined ? settings.darkMode : false);
      setSidebarStyle(settings.sidebarStyle || 'solid');

      // SEO
      setSiteTitle(settings.siteTitle || 'ADU Navi - All-in-One ADU Platform');
      setMetaDescription(settings.metaDescription || 'Find state-by-state ADU laws, property checkers, cost estimation libraries, and professional directory lists for building ADUs.');
      setMetaKeywords(settings.metaKeywords || 'adu, accessory dwelling unit, zoning, permitting');
      setRobotsTxt(settings.robotsTxt || 'Index, Follow');

      // Emails
      setEmailTemplate(settings.notificationEmailTemplate || '');
      setSmsTemplate(settings.notificationSmsTemplate || '');
      setEnableEmailAlerts(settings.enableEmailAlerts !== undefined ? settings.enableEmailAlerts : true);
      setEnableSmsAlerts(settings.enableSmsAlerts !== undefined ? settings.enableSmsAlerts : false);

      // Mail Settings
      setMailProvider(settings.mailProvider || 'smtp');
      setSmtpHost(settings.smtpHost || '');
      setSmtpPort(settings.smtpPort || '587');
      setSmtpUser(settings.smtpUser || '');
      setSmtpPass(settings.smtpPass || '');
      setFromEmail(settings.fromEmail || 'no-reply@adunavi.com');
      setFromName(settings.fromName || 'ADU Navi');

      // API Integrations & Data
      const envToken = import.meta.env.VITE_REGRID_API_TOKEN || '';
      setRegridEnabled(settings.regridEnabled !== undefined ? settings.regridEnabled : Boolean(settings.regridApiToken || envToken));
      setRegridApiToken(settings.regridApiToken || envToken);
      setDataSourceMode(settings.dataSourceMode || 'hybrid');
      setZoneomicsApiKey(settings.zoneomicsApiKey || '');
      setRentcastApiKey(settings.rentcastApiKey || '');
      setGeminiApiKey(settings.geminiApiKey || '');

      // Credentials prefill
      if (currentUser) {
        setAdminEmail(currentUser.email || '');
        setAdminPassword(currentUser.password || '');
        setAdminConfirmPassword(currentUser.password || '');
      }
    };

    loadSettings();
  }, [currentUser]);

  const handleTestRegridConnection = async () => {
    setTestingRegrid(true);
    setRegridTestStatus(null);
    try {
      const result = await regridService.testConnection(regridApiToken);
      if (result?.ok || result?.success) {
        const count = result.count ?? result.parcelCount ?? (Array.isArray(result.parcels) ? result.parcels.length : 0);
        setRegridTestStatus({
          type: 'success',
          message: result.message || `Connected: ${count} live parcels returned`
        });
      } else {
        setRegridTestStatus({
          type: 'error',
          message: result?.error || result?.message || 'Connection failed. Verify your Regrid API token.'
        });
      }
    } catch (err) {
      setRegridTestStatus({
        type: 'error',
        message: err?.message || 'Failed to test Regrid connection.'
      });
    } finally {
      setTestingRegrid(false);
    }
  };

  const parseCsvLine = (line) => {
    const values = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    values.push(current.trim());
    return values;
  };

  const normalizeParcelRecord = (raw) => {
    const getField = (...keys) => {
      for (const k of keys) {
        if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== '') {
          return raw[k];
        }
      }
      return '';
    };
    const toNumberOrNull = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : null;
    };

    const street = String(getField('street', 'address', 'Street', 'Address')).trim();
    const city = String(getField('city', 'City')).trim();
    const state = String(getField('state', 'State')).trim();
    const zip = String(getField('zip', 'zipcode', 'postalCode', 'Zip')).trim();
    const apn = String(getField('apn', 'parcelId', 'APN', 'ParcelID')).trim();
    const zoning = String(getField('zoning', 'zone', 'Zoning')).trim();
    const lotSize = toNumberOrNull(getField('lotSize', 'lot_size', 'sqft', 'LotSize'));
    const ownerName = String(getField('ownerName', 'owner', 'owner_name', 'OwnerName')).trim();
    const lat = toNumberOrNull(getField('lat', 'latitude', 'Lat'));
    const lng = toNumberOrNull(getField('lng', 'lon', 'longitude', 'Lng'));

    return {
      ...raw,
      street,
      city,
      state,
      zip,
      apn,
      zoning,
      lotSize,
      ownerName,
      lat,
      lng
    };
  };

  const handleParcelFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomUploadStatus(null);

    try {
      const text = await file.text();
      let records = [];

      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        const rawList = Array.isArray(parsed)
          ? parsed
          : (Array.isArray(parsed?.parcels) ? parsed.parcels : (Array.isArray(parsed?.data) ? parsed.data : null));
        if (!rawList) {
          throw new Error('JSON must be an array of parcel objects or contain a "parcels" array.');
        }
        records = rawList.map(normalizeParcelRecord).filter(p => p.street || p.apn);
      } else {
        const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length < 2) {
          throw new Error('CSV must include a header row and at least one parcel row.');
        }
        const headers = parseCsvLine(lines[0]).map(h => h.replace(/^"|"$/g, '').trim());
        for (let i = 1; i < lines.length; i += 1) {
          const cols = parseCsvLine(lines[i]);
          const rowObj = {};
          headers.forEach((header, idx) => {
            if (header) rowObj[header] = cols[idx] ?? '';
          });
          const normalized = normalizeParcelRecord(rowObj);
          if (normalized.street || normalized.apn) {
            records.push(normalized);
          }
        }
      }

      if (records.length === 0) {
        throw new Error('No valid parcel records found (each row needs at least a street or apn).');
      }

      if (typeof propertyService?.saveCustomParcels === 'function') {
        propertyService.saveCustomParcels(records);
      } else {
        localStorage.setItem('adu-db-custom-parcels', JSON.stringify(records));
      }

      setCustomParcelsCount(records.length);
      setCustomUploadStatus({
        type: 'success',
        message: `Imported ${records.length} custom parcel${records.length === 1 ? '' : 's'} from ${file.name}.`
      });
    } catch (err) {
      setCustomUploadStatus({
        type: 'error',
        message: err?.message || 'Failed to parse parcel file.'
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDownloadSampleCsv = () => {
    const csvContent = [
      'street,city,state,zip,apn,zoning,lotSize,ownerName,lat,lng',
      '"742 Evergreen Terrace","Los Angeles","CA","90001","5001-012-034","R1",6500,"Jane Doe",33.9731,-118.2487',
      '"1204 Oak Ridge Ave","Austin","TX","78704","041208-0311","SF-3",7800,"John Smith",30.2458,-97.7685'
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample-parcels.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClearCustomParcels = () => {
    if (typeof propertyService?.clearCustomParcels === 'function') {
      propertyService.clearCustomParcels();
    } else {
      localStorage.removeItem('adu-db-custom-parcels');
    }
    setCustomParcelsCount(0);
    setCustomUploadStatus({
      type: 'success',
      message: 'Cleared all custom uploaded parcel records.'
    });
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // 1. Save all general config to LocalStorage settings DB & Firestore settings/global
      dbService.saveSettings({
        siteName,
        contactEmail,
        contactPhone,
        logoUrl,
        maintenanceMode,
        signupAllowed,
        themeColor,
        darkMode,
        sidebarStyle,
        siteTitle,
        metaDescription,
        metaKeywords,
        robotsTxt,
        notificationEmailTemplate: emailTemplate,
        notificationSmsTemplate: smsTemplate,
        enableEmailAlerts,
        enableSmsAlerts,
        mailProvider,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPass,
        fromEmail,
        fromName,
        regridEnabled,
        regridApiToken,
        dataSourceMode,
        zoneomicsApiKey,
        rentcastApiKey,
        geminiApiKey
      });

      // 2. If credentials changed, update Firestore doc
      if (currentUser && (adminEmail.trim().toLowerCase() !== currentUser.email || adminPassword !== currentUser.password)) {
        const cleanOldEmail = currentUser.email.trim().toLowerCase();
        const cleanNewEmail = adminEmail.trim().toLowerCase();

        if (adminPassword !== adminConfirmPassword) {
          alert("Passwords do not match!");
          setSaving(false);
          return;
        }

        if (adminPassword.length < 6) {
          alert("Password must be at least 6 characters long.");
          setSaving(false);
          return;
        }

        const oldRef = doc(db, COLLECTIONS.USERS, cleanOldEmail);
        const newRef = doc(db, COLLECTIONS.USERS, cleanNewEmail);

        // Fetch current document details
        const oldSnap = await getDoc(oldRef);
        let adminData = oldSnap.exists() ? oldSnap.data() : {};

        // Update fields
        const updatedAdminData = {
          ...adminData,
          email: cleanNewEmail,
          password: adminPassword
        };

        if (cleanOldEmail !== cleanNewEmail) {
          // Confirm if the new target email is available
          const checkNewSnap = await getDoc(newRef);
          if (checkNewSnap.exists()) {
            alert("This email is already in use by another account.");
            setSaving(false);
            return;
          }

          await setDoc(newRef, updatedAdminData);
          await deleteDoc(oldRef);
        } else {
          await setDoc(oldRef, updatedAdminData);
        }

        // Update local database list
        try {
          const users = dbService.getUsers();
          const idxOld = users.findIndex(u => u.id === cleanOldEmail);
          const updatedUserEntry = { id: cleanNewEmail, ...updatedAdminData };
          if (idxOld !== -1) {
            if (cleanOldEmail !== cleanNewEmail) {
              users.splice(idxOld, 1);
              users.push(updatedUserEntry);
            } else {
              users[idxOld] = updatedUserEntry;
            }
          } else {
            users.push(updatedUserEntry);
          }
          dbService.saveUsers(users);
        } catch (err) {
          console.error("Local users db sync failed:", err);
        }

        // Log out admin if email changed
        if (cleanOldEmail !== cleanNewEmail) {
          alert("Admin email has been changed. Please log in again using the new email.");
          setSaving(false);
          logout();
          return;
        } else {
          await refreshUser();
        }
      }

      dbService.addLog('Modified global admin system settings & security parameters');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Save settings failed:", err);
      alert("Failed to save settings: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General Settings', icon: Settings },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'seo', label: 'SEO Metadata', icon: Search },
    { id: 'emails', label: 'Emails & Alerts', icon: Mail },
    { id: 'security', label: 'Admin Credentials', icon: ShieldCheck },
    { id: 'integrations', label: 'API Integrations & Data', icon: Plug }
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">System Control Center</h2>
          <p className="text-xs text-slate-400 mt-1">Configure global preferences, design colors, SEO, notification rules, and security locks.</p>
        </div>
      </div>

      {success && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-100 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Global platform configuration updated successfully!</span>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-xs uppercase tracking-wider whitespace-nowrap transition-all ${isActive
                ? 'border-emerald-600 text-emerald-600 bg-white rounded-t-xl shadow-xs'
                : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Icon className="w-4.5 h-4.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-8">

        {/* TAB 1: General Settings */}
        {activeTab === 'general' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Sliders className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">General Configurations</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Website Name</label>
                <input
                  type="text"
                  className="input-field"
                  value={siteName}
                  onChange={e => setSiteName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Branding Logo URL</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. /assets/logo.png"
                  value={logoUrl}
                  onChange={e => setLogoUrl(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Support Contact Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={contactEmail}
                  onChange={e => setContactEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Support Phone Number</label>
                <input
                  type="text"
                  className="input-field"
                  value={contactPhone}
                  onChange={e => setContactPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="space-y-0.5">
                  <h5 className="text-xs font-bold text-slate-700">Allow New Public Sign-Ups</h5>
                  <p className="text-[10px] text-slate-500 font-medium">Toggling off blocks homeowners and builders registrations.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSignupAllowed(!signupAllowed)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {signupAllowed ? (
                    <ToggleRight className="w-10 h-10 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-slate-300" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-amber-200 bg-amber-500/[0.03]">
                <div className="space-y-0.5">
                  <h5 className="text-xs font-bold text-slate-700">Platform Maintenance Mode</h5>
                  <p className="text-[10px] text-slate-500 font-medium">Restrict public access to site, showing maintenance notice.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMaintenanceMode(!maintenanceMode)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {maintenanceMode ? (
                    <ToggleRight className="w-10 h-10 text-amber-500" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-slate-300" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Appearance */}
        {activeTab === 'appearance' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Palette className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Appearance & Theme Branding</h3>
            </div>

            <div className="max-w-sm space-y-3">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Primary Accent Color Theme</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  className="w-12 h-12 rounded-xl border border-slate-200 cursor-pointer overflow-hidden p-0.5 bg-white shrink-0"
                  value={themeColor}
                  onChange={e => setThemeColor(e.target.value)}
                />
                <input
                  type="text"
                  className="input-field font-mono"
                  placeholder="#10b981"
                  value={themeColor}
                  onChange={e => setThemeColor(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SEO */}
        {activeTab === 'seo' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Search className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Search Engine Optimization (SEO)</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Platform Document Title</label>
                <input
                  type="text"
                  className="input-field"
                  value={siteTitle}
                  onChange={e => setSiteTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Meta Keywords</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. adu, planning, zoning"
                  value={metaKeywords}
                  onChange={e => setMetaKeywords(e.target.value)}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Platform Meta Description</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={metaDescription}
                  onChange={e => setMetaDescription(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Emails */}
        {activeTab === 'emails' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Mail className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Emails & Alerts dispatchers</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Mail Provider Type</label>
                <select
                  className="input-field"
                  value={mailProvider}
                  onChange={e => setMailProvider(e.target.value)}
                >
                  <option value="smtp">Standard SMTP Server</option>
                  <option value="sendgrid">SendGrid API</option>
                  <option value="mailgun">Mailgun API</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">SMTP Host / Server Address</label>
                <input
                  type="text"
                  placeholder="e.g. smtp.sendgrid.net"
                  className="input-field font-mono"
                  value={smtpHost}
                  onChange={e => setSmtpHost(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">SMTP Port</label>
                <input
                  type="text"
                  placeholder="e.g. 587"
                  className="input-field font-mono"
                  value={smtpPort}
                  onChange={e => setSmtpPort(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">SMTP Username / API User</label>
                <input
                  type="text"
                  placeholder="e.g. apikey"
                  className="input-field font-mono"
                  value={smtpUser}
                  onChange={e => setSmtpUser(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">SMTP Password / API Key</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  className="input-field font-mono"
                  value={smtpPass}
                  onChange={e => setSmtpPass(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Sender From Email</label>
                <input
                  type="email"
                  placeholder="no-reply@yourdomain.com"
                  className="input-field"
                  value={fromEmail}
                  onChange={e => setFromEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Sender Name</label>
                <input
                  type="text"
                  placeholder="e.g. ADU Navi Notifications"
                  className="input-field"
                  value={fromName}
                  onChange={e => setFromName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Zoning Alert Email Template (Markdown)</label>
                <textarea
                  rows={4}
                  className="input-field font-mono text-xs"
                  value={emailTemplate}
                  onChange={e => setEmailTemplate(e.target.value)}
                />
                <p className="text-[10px] text-slate-400 mt-2 font-semibold">Available placeholders: {"{{name}}"}, {"{{location}}"}, {"{{details}}"}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">SMS Alert Template</label>
                <input
                  type="text"
                  className="input-field font-mono text-xs"
                  value={smsTemplate}
                  onChange={e => setSmsTemplate(e.target.value)}
                />
                <p className="text-[10px] text-slate-400 mt-2 font-semibold">Available placeholders: {"{{location}}"}, {"{{details}}"}</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Security (Admin Credentials Only) */}
        {activeTab === 'security' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Lock className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Change Admin Credentials</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Administrator Email Address</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    className="input-field !pl-10"
                    value={adminEmail}
                    onChange={e => setAdminEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    className="input-field !pl-10 !pr-10 font-mono"
                    placeholder="••••••••"
                    value={adminPassword}
                    onChange={e => setAdminPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    className="input-field !pl-10 !pr-10 font-mono"
                    placeholder="••••••••"
                    value={adminConfirmPassword}
                    onChange={e => setAdminConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: API Integrations & Data */}
        {activeTab === 'integrations' && (
          <div className="space-y-6">
            {/* Section 1: Regrid Parcel & Live Search API */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Wifi className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Regrid Parcel &amp; Live Search API</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Configure live US parcel lookup, boundaries, APN, and zoning data.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRegridEnabled(!regridEnabled)}
                  className="text-slate-400 hover:text-slate-600 transition-colors shrink-0"
                  aria-label="Toggle Regrid API"
                >
                  {regridEnabled ? (
                    <ToggleRight className="w-10 h-10 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-slate-300" />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                    Regrid API Token
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                      <input
                        type={showRegridToken ? 'text' : 'password'}
                        className="input-field !pl-10 !pr-10 font-mono text-xs"
                        placeholder="Enter Regrid API token..."
                        value={regridApiToken}
                        onChange={e => setRegridApiToken(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegridToken(!showRegridToken)}
                        className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                        aria-label={showRegridToken ? 'Hide Regrid token' : 'Show Regrid token'}
                      >
                        {showRegridToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleTestRegridConnection}
                      disabled={testingRegrid || !regridApiToken.trim()}
                      className="px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shrink-0"
                    >
                      {testingRegrid ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <Plug className="w-4 h-4" />
                          Test Regrid Connection
                        </>
                      )}
                    </button>
                  </div>

                  {regridTestStatus && (
                    <div
                      className={`mt-3 p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                        regridTestStatus.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-rose-50 border-rose-200 text-rose-700'
                      }`}
                    >
                      {regridTestStatus.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{regridTestStatus.message}</span>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                    Data Source Mode
                  </label>
                  <select
                    className="input-field"
                    value={dataSourceMode}
                    onChange={e => setDataSourceMode(e.target.value)}
                  >
                    <option value="hybrid">Hybrid — Regrid Live API + Built-in/Uploaded Fallback (Recommended)</option>
                    <option value="api_only">Live API Only (Regrid / Third-Party)</option>
                    <option value="local_only">Built-in &amp; Custom Uploaded Data Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Third-Party APIs (Optional Stack) */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                <Key className="w-5 h-5 text-emerald-500" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Third-Party APIs (Optional Stack)</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Optional enrichment keys for zoning setbacks, rent estimates, and AI assistance.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                    Zoneomics Zoning &amp; Setbacks API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showZoneomicsKey ? 'text' : 'password'}
                      className="input-field !pr-10 font-mono text-xs"
                      placeholder="Optional Zoneomics key"
                      value={zoneomicsApiKey}
                      onChange={e => setZoneomicsApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowZoneomicsKey(!showZoneomicsKey)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                      aria-label={showZoneomicsKey ? 'Hide Zoneomics key' : 'Show Zoneomics key'}
                    >
                      {showZoneomicsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                    RentCast Property &amp; Rent Estimates API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showRentcastKey ? 'text' : 'password'}
                      className="input-field !pr-10 font-mono text-xs"
                      placeholder="Optional RentCast key"
                      value={rentcastApiKey}
                      onChange={e => setRentcastApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRentcastKey(!showRentcastKey)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                      aria-label={showRentcastKey ? 'Hide RentCast key' : 'Show RentCast key'}
                    >
                      {showRentcastKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                    Google Gemini AI Assistant API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showGeminiKey ? 'text' : 'password'}
                      className="input-field !pr-10 font-mono text-xs"
                      placeholder="Optional Gemini key"
                      value={geminiApiKey}
                      onChange={e => setGeminiApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey(!showGeminiKey)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                      aria-label={showGeminiKey ? 'Hide Gemini key' : 'Show Gemini key'}
                    >
                      {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Custom Property / Parcel Data Upload (CSV / JSON) */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Database className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Custom Property / Parcel Data Upload (CSV / JSON)</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Import custom parcels (<code className="font-mono">street,city,state,zip,apn,zoning,lotSize,ownerName,lat,lng</code>).
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 shrink-0">
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                  {customParcelsCount} Custom Parcel{customParcelsCount === 1 ? '' : 's'} Loaded
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleParcelFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload CSV / JSON
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Sample CSV
                </button>

                <button
                  type="button"
                  onClick={handleClearCustomParcels}
                  disabled={customParcelsCount === 0}
                  className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Custom Data
                </button>
              </div>

              {customUploadStatus && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    customUploadStatus.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {customUploadStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{customUploadStatus.message}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Global Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center gap-2 !py-3 !px-8 font-bold text-xs uppercase tracking-wider disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                Saving Config...
              </>
            ) : (
              <>
                <Save className="w-4.5 h-4.5" />
                Save Site Settings
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};

export default SystemSettings;
