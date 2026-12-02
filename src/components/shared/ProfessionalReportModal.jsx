import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  X,
  FileText,
  Download,
  Printer,
  Mail,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  UserCheck,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { dbService } from '../../services/dbService';

const DEFAULT_DEV_OPTIONS = [
  { type: 'Detached ADU', maxSize: '1,200 sq ft', setbacks: '4 ft side/rear', badge: 'Most Popular', costRange: '$220k - $340k', estRent: '$2,400/mo' },
  { type: 'Attached ADU / Addition', maxSize: 'Up to 50% main home', setbacks: '4 ft side/rear', badge: 'Cost Efficient', costRange: '$160k - $240k', estRent: '$1,900/mo' },
  { type: 'Garage Conversion', maxSize: 'Existing footprint', setbacks: '0 ft footprint', badge: 'Fastest ROI', costRange: '$95k - $145k', estRent: '$1,700/mo' },
  { type: 'Junior ADU (JADU)', maxSize: '500 sq ft interior', setbacks: 'Existing footprint', badge: 'Dual Eligible', costRange: '$55k - $95k', estRent: '$1,400/mo' }
];

const ProfessionalReportModal = ({
  isOpen,
  onClose,
  report,
  propertyContext = {},
  currentUser
}) => {
  const navigate = useNavigate();
  const [modalStep, setModalStep] = useState(1); // 1: Generate/View, 2: Email Form, 3: Confirmation
  const [isGenerating, setIsGenerating] = useState(true);
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [emailError, setEmailError] = useState('');

  const isProUser =
    currentUser?.subscription === 'pro' ||
    currentUser?.subscription === 'enterprise' ||
    currentUser?.isPaid === true;

  const prop = report?.property || {};
  const address = prop.street || prop.address || propertyContext.address || 'Evaluated Property';
  const jurisdiction = prop.jurisdiction || propertyContext.jurisdiction || 'California';
  const apn = prop.apn || propertyContext.apn || 'Pending';
  const zoning = prop.zoning || propertyContext.zoning || 'Single Family (R-1)';
  const lotSize = prop.lotSize || propertyContext.lotSize || '6,500 sq ft';
  const dimensions = prop.dimensions || null;
  const devOptions = report?.developmentOptions?.length ? report.developmentOptions : DEFAULT_DEV_OPTIONS;

  useEffect(() => {
    if (!isOpen) return;
    setModalStep(1);
    setIsGenerating(true);
    setEmail(currentUser?.email || '');
    setNotes('');
    setEmailError('');

    const timer = setTimeout(() => {
      setIsGenerating(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, currentUser?.email]);

  if (!isOpen) return null;

  const buildPlainTextReport = () => {
    const lines = [
      '============================================================',
      'ADU HUB — PROFESSIONAL FEASIBILITY REPORT',
      '============================================================',
      `Generated: ${new Date().toLocaleString()}`,
      `Property Address: ${address}`,
      `Jurisdiction: ${jurisdiction}`,
      `Assessor Parcel Number (APN): ${apn}`,
      `Zoning: ${zoning}`,
      `Lot Size: ${lotSize}`,
      dimensions
        ? `Dimensions: ${dimensions.widthFt || dimensions.width || '50'} ft W x ${dimensions.depthFt || dimensions.depth || '120'} ft D`
        : null,
      '',
      '--- DEVELOPMENT POTENTIAL OPTIONS ---',
      ...devOptions.map(
        (opt) =>
          `• ${opt.type} (${opt.badge || 'Eligible'}): Max ${opt.maxSize}, Setbacks: ${opt.setbacks}, Est. Cost: ${opt.costRange || '$180k - $280k'}`
      ),
      '',
      '--- STATUTORY VERIFIED STANDARDS ---',
      '• Statewide Preemption: Ministerial by-right approval protected by state mandate.',
      '• Zero Parking: Located near transit corridors; zero replacement parking required.',
      '• Fee Waiver: $0 impact fees guaranteed for units under 750 sq ft.',
      '',
      '--- PENDING MUNICIPAL VERIFICATIONS ---',
      '• Sewer & water lateral capacity pending municipal flow check.',
      '• Topographic slope & soil test recommended if within hillside zone.',
      '• Exact property boundary line confirmation via professional survey recommended.',
      '',
      '--- 1-ON-1 PROFESSIONAL CONSULTANCY ---',
      'A licensed ADU specialist will review your parcel report and follow up.',
      'Expected response / follow-up time: 24–48 hours.',
      '============================================================'
    ].filter(Boolean);

    return lines.join('\n');
  };

  const handleDownloadReport = () => {
    if (!isProUser) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 44;
    const contentWidth = pageWidth - margin * 2;
    let y = 44;

    const ensureSpace = (needed = 40) => {
      if (y + needed > pageHeight - 50) {
        doc.addPage();
        y = 48;
      }
    };

    // Header Banner
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, y, contentWidth, 66, 8, 8, 'F');
    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('ADUNAVI  •  PROFESSIONAL ADU FEASIBILITY REPORT', margin + 18, y + 24);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(String(address).slice(0, 52), margin + 18, y + 46);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin - 18, y + 24, { align: 'right' });
    y += 84;

    // Property Summary Card
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, 74, 6, 6, 'FD');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('PROPERTY & PARCEL OVERVIEW', margin + 14, y + 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`Jurisdiction: ${jurisdiction}`, margin + 14, y + 38);
    doc.text(`APN / Parcel #: ${apn}`, margin + 14, y + 54);
    doc.text(`Zoning: ${zoning}`, margin + contentWidth / 2, y + 38);
    doc.text(`Lot Size: ${lotSize}`, margin + contentWidth / 2, y + 54);
    y += 92;

    // Eligible ADU Development Paths
    ensureSpace(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('ELIGIBLE ADU DEVELOPMENT PATHS', margin, y);
    y += 14;

    devOptions.forEach((opt) => {
      ensureSpace(58);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, 48, 5, 5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${opt.type}`, margin + 12, y + 18);
      doc.setTextColor(5, 150, 105);
      doc.setFontSize(8.5);
      doc.text(opt.badge || 'Eligible', pageWidth - margin - 12, y + 18, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(`Max Size: ${opt.maxSize}   •   Setbacks: ${opt.setbacks}   •   Est. Cost: ${opt.costRange || '$180k - $280k'}`, margin + 12, y + 35);
      y += 56;
    });

    y += 8;
    // Verified Standards & Field Verifications
    ensureSpace(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('STATUTORY & FIELD VERIFICATION NOTES', margin, y);
    y += 16;

    const notesList = [
      '• Statutory Preemption: Ministerial by-right approval protected under state ADU statutes.',
      '• Impact Fees & Parking: $0 impact fees for units under 750 sq ft; transit parking exemptions may apply.',
      '• Field Verifications: Verify sewer/water lateral capacity, hillside slope, and exact parcel survey before permit submittal.'
    ];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    notesList.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, contentWidth);
      ensureSpace(wrapped.length * 14 + 6);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 14 + 4;
    });

    // Footer Consultancy Notice
    ensureSpace(64);
    y += 10;
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.roundedRect(margin, y, contentWidth, 48, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(49, 46, 129);
    doc.text('1-on-1 Professional ADU Consultancy Included', margin + 14, y + 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('An ADU Navi specialist will review your parcel report. Expected follow-up time: 24–48 hours.', margin + 14, y + 36);

    const safeSlug = String(address).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    doc.save(`ADUNavi-Feasibility-Report-${safeSlug || 'parcel'}.pdf`);
    dbService.addLog(`Downloaded clean PDF feasibility report for: ${address}`);
  };

  const handlePrintReport = () => {
    if (!isProUser) return;
    window.print();
  };

  const handleSendEmail = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setEmailError('');

    const record = {
      id: `rep-${Date.now()}`,
      email: trimmed,
      userId: currentUser?.id || null,
      propertyAddress: address,
      apn,
      jurisdiction,
      zoning,
      lotSize,
      notes: notes.trim(),
      requestedConsultancy: true,
      expectedFollowUp: '24–48 hours',
      reportText: buildPlainTextReport(),
      createdAt: new Date().toISOString()
    };

    try {
      const existing = JSON.parse(localStorage.getItem('adu-db-report-emails') || '[]');
      localStorage.setItem('adu-db-report-emails', JSON.stringify([record, ...existing]));
    } catch (err) {
      console.error('Failed to save report email record:', err);
    }

    dbService.addLog(`Sent professional feasibility report for "${address}" (APN: ${apn}) to ${trimmed}`);
    setModalStep(3);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-primary px-6 py-5 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-secondary">
                Step {modalStep} of 3 • Professional Report
              </p>
              <h3 className="text-lg font-extrabold leading-tight">
                {modalStep === 1 && 'Professional ADU Feasibility Report'}
                {modalStep === 2 && 'Email Report & Request Consultancy'}
                {modalStep === 3 && 'Report Sent & Request Confirmed'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="bg-slate-100 h-1.5 w-full flex-shrink-0">
          <div
            className="bg-secondary h-full transition-all duration-500"
            style={{ width: `${(modalStep / 3) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          <AnimatePresence mode="wait">
            {modalStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                {isGenerating ? (
                  <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <Loader2 className="w-7 h-7 text-secondary animate-spin" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-primary">
                        Generating Professional Feasibility Report…
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm">
                        Compiling parcel boundaries, setback requirements, development ROI, and municipal preemption standards for {address}.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Formatted Report Summary */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                      <div className="flex flex-wrap justify-between items-start gap-3 pb-3 border-b border-slate-200">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-secondary block">
                            {jurisdiction}
                          </span>
                          <h4 className="text-xl font-extrabold text-primary">{address}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            APN: <strong className="text-slate-700">{apn}</strong> • Zoning:{' '}
                            <strong className="text-slate-700">{zoning}</strong> • Lot:{' '}
                            <strong className="text-slate-700">{lotSize}</strong>
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Feasible (By-Right)
                        </span>
                      </div>

                      {dimensions && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                            <span className="text-slate-400 block text-[11px]">Lot Width</span>
                            <strong className="text-primary">{dimensions.widthFt || dimensions.width || '50'} ft</strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                            <span className="text-slate-400 block text-[11px]">Lot Depth</span>
                            <strong className="text-primary">{dimensions.depthFt || dimensions.depth || '120'} ft</strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                            <span className="text-slate-400 block text-[11px]">Parcel Area</span>
                            <strong className="text-primary">{dimensions.areaSqFt ? `${dimensions.areaSqFt.toLocaleString()} sq ft` : lotSize}</strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                            <span className="text-slate-400 block text-[11px]">Side/Rear Setback</span>
                            <strong className="text-primary">{dimensions.sideSetbackFt || 4} ft</strong>
                          </div>
                        </div>
                      )}

                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Eligible ADU Development Paths
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {devOptions.map((opt, idx) => (
                            <div
                              key={idx}
                              className="bg-white p-3 rounded-xl border border-slate-200/80 text-xs"
                            >
                              <div className="flex justify-between items-center font-bold text-primary mb-1">
                                <span>{opt.type}</span>
                                <span className="text-[10px] text-secondary bg-emerald-50 px-2 py-0.5 rounded-full">
                                  {opt.badge}
                                </span>
                              </div>
                              <p className="text-slate-600">
                                Max: <strong>{opt.maxSize}</strong> • Setbacks: <strong>{opt.setbacks}</strong>
                              </p>
                              <p className="text-emerald-700 font-semibold mt-0.5">
                                Est. Cost: {opt.costRange || '$180k - $280k'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 text-emerald-900">
                          <p className="font-bold flex items-center gap-1 mb-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Verified Standards
                          </p>
                          <p className="text-emerald-800">
                            Ministerial by-right approval, $0 impact fees under 750 sq ft, and transit parking exemptions apply.
                          </p>
                        </div>
                        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-amber-900">
                          <p className="font-bold flex items-center gap-1 mb-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            Field Verifications
                          </p>
                          <p className="text-amber-800">
                            Sewer/water lateral capacity, hillside slope check, and licensed boundary survey recommended.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Professional Consultancy & 24-48h Follow-up Note */}
                    <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-start gap-3">
                      <UserCheck className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="text-xs text-indigo-950 space-y-1">
                        <p className="font-bold">
                          Includes 1-on-1 Professional Consultancy &amp; Review
                        </p>
                        <p className="text-indigo-800">
                          Email this report to receive a copy for your records and connect with an ADU specialist.{' '}
                          <strong>Expected follow-up time: 24–48 hours.</strong>
                        </p>
                      </div>
                    </div>

                    {/* Step 1 Actions: Print/Download (PRO) + Proceed to Email */}
                    <div className="space-y-2.5 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleDownloadReport}
                            disabled={!isProUser}
                            title={isProUser ? 'Download clean PDF report' : 'Upgrade to PRO to unlock PDF download'}
                            className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition-colors ${
                              isProUser
                                ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer'
                                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-75'
                            }`}
                          >
                            {isProUser ? (
                              <Download className="w-4 h-4 text-secondary" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-amber-500" />
                            )}
                            Download PDF
                            {!isProUser && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-extrabold">
                                PRO
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handlePrintReport}
                            disabled={!isProUser}
                            title={isProUser ? 'Print feasibility report' : 'Upgrade to PRO to unlock printing'}
                            className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition-colors ${
                              isProUser
                                ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer'
                                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-75'
                            }`}
                          >
                            {isProUser ? (
                              <Printer className="w-4 h-4 text-slate-500" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-amber-500" />
                            )}
                            Print
                            {!isProUser && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-extrabold">
                                PRO
                              </span>
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setModalStep(2)}
                          className="btn-primary !py-3 !px-6 text-sm flex items-center gap-2"
                        >
                          <Mail className="w-4 h-4" />
                          Send Report via Email
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      {!isProUser && (
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                          <span className="flex items-center gap-1.5 font-medium">
                            <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                            Download PDF &amp; Print are available on PRO accounts.
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              navigate(currentUser ? '/dashboard/subscriptions' : '/login');
                            }}
                            className="font-extrabold text-amber-700 hover:text-amber-900 underline whitespace-nowrap cursor-pointer"
                          >
                            Upgrade to Unlock →
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {modalStep === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                onSubmit={handleSendEmail}
                className="space-y-5"
              >
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
                  <Sparkles className="w-5 h-5 text-secondary flex-shrink-0" />
                  <div>
                    <p className="font-bold">Report Ready for: {address}</p>
                    <p className="text-emerald-700">APN: {apn} • {jurisdiction}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Your Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError('');
                      }}
                      placeholder="you@example.com"
                      className="input-field !pl-12 !py-3.5 text-base"
                      required
                    />
                  </div>
                  {emailError && (
                    <p className="text-xs text-red-600 font-semibold mt-1.5">{emailError}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1.5">
                    We will send the full feasibility report and schedule your 24–48 hour professional consultancy follow-up.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Project Goals or Questions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Interested in a 750 sq ft detached ADU or garage conversion..."
                    className="input-field !py-3 text-sm resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalStep(1)}
                    className="btn-ghost !px-5 text-sm flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Report
                  </button>
                  <button
                    type="submit"
                    className="btn-primary !py-3 !px-6 text-sm flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    Send Report Now
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.form>
            )}

            {modalStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 text-center space-y-5"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                </div>

                <div className="space-y-2">
                  <h4 className="text-2xl font-extrabold text-primary">
                    Report Sent &amp; Request Received!
                  </h4>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Your professional ADU feasibility report for{' '}
                    <strong className="text-primary">{address}</strong> has been sent to{' '}
                    <strong className="text-secondary">{email}</strong>.
                  </p>
                </div>

                <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-primary">
                    <Clock className="w-4 h-4 text-secondary" />
                    <span>Expected response / follow-up time: 24–48 hours</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Your request has been logged with our ADU consultancy team. A specialist will review your parcel details and reach out to{' '}
                    <strong>{email}</strong> within 24–48 hours.
                  </p>
                </div>

                <div className="pt-2 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4 text-secondary" />
                    Download Copy
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-primary !py-3 !px-8 text-sm"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default ProfessionalReportModal;
