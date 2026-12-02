import React, { useState, useRef } from 'react';
import { ArrowRight, Play, CheckCircle, Search, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../config';
import PropertyCapabilityPanel from './PropertyCapabilityPanel';
import AskAduModal, { POPULAR_QUESTIONS } from './AskAduModal';

const SEARCH_THEMES = [
  'ADU Feasibility',
  'Property Information',
  'ADU Costs',
  'Rental Income',
  'Development Potential'
];

const Hero = () => {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [activeAiQuery, setActiveAiQuery] = useState('');
  
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setActiveAiQuery(query.trim());
    setIsAiModalOpen(true);
  };

  const handleSuggestionClick = (questionText) => {
    setQuery(questionText);
    setShowSuggestions(false);
    setActiveAiQuery(questionText);
    setIsAiModalOpen(true);
  };

  return (
    <div className="relative overflow-hidden bg-primary pt-32 pb-20 sm:pt-36 sm:pb-28 lg:pb-36">
      {/* Background patterns & ambient lighting */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px]"></div>
      </div>
      <div className="absolute top-1/4 right-0 w-1/2 h-1/2 bg-secondary/30 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-10 w-1/3 h-1/3 bg-accent/20 rounded-full blur-[100px] pointer-events-none"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="lg:grid lg:grid-cols-12 lg:gap-12 items-center">
          
          {/* Left Content */}
          <motion.div 
            className="lg:col-span-6 text-center lg:text-left mb-12 lg:mb-0"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            {/* Top pill leading with ADU & Property Insights */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold mb-6 backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-secondary" />
              <span>ADU &amp; Property Insights</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
              Discover Your Property’s <span className="text-secondary">ADU Potential</span>
            </h1>
            
            <p className="text-base sm:text-lg text-slate-300 mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Find out what you can build, explore property details, estimate costs, and evaluate rental income. All in one place.
            </p>

            {/* ── Search Bar: Ask Anything About ADUs ────────────────────────── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative mb-6"
            >
              <form onSubmit={handleSearchSubmit}>
                <div className="flex items-center bg-white/95 backdrop-blur-xl border-2 border-white/20 rounded-2xl shadow-2xl shadow-black/30 overflow-hidden focus-within:border-secondary transition-colors duration-200">
                  <Search className="w-5 h-5 text-slate-400 ml-4 sm:ml-5 flex-shrink-0" />
                  <input
                    ref={inputRef}
                    id="hero-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    placeholder="Ask anything about ADUs (e.g. Sacramento height limit)…"
                    className="flex-1 px-3 sm:px-4 py-3.5 sm:py-4 text-slate-800 text-sm sm:text-base bg-transparent outline-none placeholder-slate-400 font-medium"
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    className="m-1.5 sm:m-2 bg-secondary hover:bg-emerald-500 text-white font-bold px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl transition-all duration-200 flex items-center gap-1.5 sm:gap-2 shadow-md text-xs sm:text-sm whitespace-nowrap"
                  >
                    <span>Search</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Clickable Suggestion Dropdown */}
              <AnimatePresence>
                {showSuggestions && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 text-left"
                  >
                    <div className="p-2">
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider px-3 py-2 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-secondary" />
                        Click any question for instant Google-backed answer:
                      </p>
                      {POPULAR_QUESTIONS.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => handleSuggestionClick(s)}
                          className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs sm:text-sm transition-colors"
                        >
                          <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{s}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Homepage Search Themes (as requested by client) */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-8 text-xs font-semibold text-slate-300">
              <span className="text-slate-400">Themes:</span>
              {SEARCH_THEMES.map((theme, i) => (
                <span 
                  key={i} 
                  className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  {theme}
                </span>
              ))}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link to={ROUTES.PROPERTY_CHECKER} className="btn-primary flex items-center justify-center gap-2 text-sm !py-3.5">
                Launch Property Checker
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/build-process" className="btn-ghost border border-white/20 flex items-center justify-center gap-2 hover:bg-white/5 text-sm !py-3.5">
                <Play className="w-4 h-4" />
                Build Process
              </Link>
            </div>
          </motion.div>

          {/* Right Content - Full Property Capability Panel */}
          <motion.div 
            className="lg:col-span-6 relative"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
          >
            <PropertyCapabilityPanel />
          </motion.div>
          
        </div>
      </div>

      {/* Google-Backed Ask Anything Modal */}
      <AskAduModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        initialQuery={activeAiQuery}
      />
    </div>
  );
};

export default Hero;
