import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  ExternalLink,
  X,
  CheckCircle,
  ArrowRight,
  BookOpen,
  MessageSquare,
  RotateCcw
} from 'lucide-react';
import { geminiSearchService } from '../../services/geminiSearchService';

const renderInlineBold = (text) => {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-primary">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part.replace(/\*\*/g, '')}</React.Fragment>;
  });
};

const renderFormattedAnswer = (answer) => {
  const lines = String(answer || '').split('\n');
  return (
    <div className="space-y-2.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        const bulletMatch = line.match(/^[•\-*]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 flex-shrink-0" />
              <p className="text-slate-700 leading-relaxed">{renderInlineBold(bulletMatch[1])}</p>
            </div>
          );
        }

        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-bold text-secondary flex-shrink-0">{numMatch[1]}</span>
              <p className="text-slate-700 leading-relaxed">{renderInlineBold(numMatch[2])}</p>
            </div>
          );
        }

        return (
          <p key={idx} className="text-slate-700 leading-relaxed">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
};

export const POPULAR_QUESTIONS = [
  'What is the ADU height limit in Sacramento?',
  'Can my mother-in-law live there with 2 dogs?',
  'How much does a 650 sq ft ADU cost?',
  'What if my backyard has a steep hill or power line?',
  'Can my HOA block me from building an ADU?',
  'How do I split utilities & what about Prop 13 taxes?'
];

export const AskAduModal = ({ isOpen, onClose, initialQuery = '' }) => {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState([]);
  const scrollEndRef = useRef(null);

  useEffect(() => {
    if (initialQuery && isOpen) {
      setQuery(initialQuery);
      handleSearch(initialQuery);
    }
  }, [initialQuery, isOpen]);

  useEffect(() => {
    if (scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [qaHistory, loading]);

  const handleSearch = async (searchQuery) => {
    const q = (searchQuery !== undefined ? searchQuery : query).trim();
    if (!q || loading) return;

    setLoading(true);
    setQuery('');

    const historyPayload = qaHistory.map((item) => ({
      query: item.query,
      answer: item.result?.answer || '',
      jurisdiction: item.result?.jurisdiction || ''
    }));

    try {
      const res = await geminiSearchService.askAduQuestion(q, historyPayload);
      setQaHistory((prev) => [...prev, { id: Date.now(), query: q, result: res }]);
    } catch (err) {
      console.error('Error querying ADU intelligence:', err);
      setQaHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          query: q,
          result: {
            title: 'Unable to Reach Service',
            jurisdiction: 'ADU Intelligence',
            answer: 'Something went wrong while processing your question. Please try asking again.',
            keyFacts: [],
            sources: [],
            isLiveGoogle: false
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleResetChat = () => {
    setQaHistory([]);
    setQuery('');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-[28px] w-full max-w-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-slate-900 p-6 sm:p-8 text-white relative flex-shrink-0">
            <div className="absolute top-5 right-5 flex items-center gap-2">
              {qaHistory.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Start new conversation"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Chat</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI ADU &amp; Property Advisor</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Ask Anything About ADUs
            </h2>
            <p className="text-slate-300 text-sm">
              Type any custom question or follow-up—zoning, HOA rules, financing, slopes, utilities, family living, or ROI.
            </p>

            {/* Input Bar */}
            <form onSubmit={handleFormSubmit} className="mt-5">
              <div className="flex items-center bg-white rounded-2xl p-2 shadow-xl">
                <Search className="w-5 h-5 text-slate-400 ml-3 flex-shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    qaHistory.length > 0
                      ? 'Ask a follow-up question or a new topic…'
                      : "Ask any question (e.g. 'Can I build on a steep slope with an HOA?')"
                  }
                  className="flex-1 px-4 py-2.5 text-slate-800 text-sm sm:text-base outline-none font-medium placeholder-slate-400"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="bg-secondary hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Thinking…' : qaHistory.length > 0 ? 'Send' : 'Ask'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Quick Suggestions Tags */}
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Try asking:
            </span>
            {POPULAR_QUESTIONS.map((item, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => handleSearch(item)}
                className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-all font-semibold bg-white border border-slate-200 text-slate-600 hover:border-secondary hover:text-secondary cursor-pointer disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>

          {/* Content Body */}
          <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-8">
            {qaHistory.length === 0 && !loading && (
              <div className="py-10 text-center max-w-lg mx-auto space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center mx-auto">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-primary">
                  Ask Any Question — Big, Small, or Unusual
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  You&apos;re not limited to preset topics. Ask about specific cities (CA, WA, TX, OR, FL, NY, AZ, CO), financing &amp; HELOCs, septic/utilities, Airbnb rules, or your exact backyard scenario, and continue with follow-up questions.
                </p>
              </div>
            )}

            {qaHistory.map((turn, turnIdx) => {
              const res = turn.result;
              return (
                <div
                  key={turn.id}
                  className={`space-y-5 ${turnIdx > 0 ? 'pt-6 border-t border-slate-200' : ''}`}
                >
                  {/* User Question Bubble */}
                  <div className="flex justify-end">
                    <div className="bg-primary text-white px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm font-semibold max-w-[85%] shadow-sm">
                      {turn.query}
                    </div>
                  </div>

                  {/* AI Response Card */}
                  {res && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                            {res.jurisdiction || 'Verified Law Database'}
                          </span>
                          <h3 className="text-lg sm:text-xl font-bold text-primary">
                            {res.title || turn.query}
                          </h3>
                        </div>
                        {res.isLiveGoogle ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
                            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                            Google AI Grounded
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                            ADU Intelligence
                          </span>
                        )}
                      </div>

                      {/* Key Facts Highlights */}
                      {res.keyFacts && res.keyFacts.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {res.keyFacts.map((fact, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5"
                            >
                              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                {fact.label}
                              </p>
                              <p className="text-sm font-extrabold text-primary">{fact.value}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Detailed Answer */}
                      <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-5 sm:p-6 text-slate-700 text-sm sm:text-base leading-relaxed">
                        {renderFormattedAnswer(res.answer)}
                      </div>

                      {/* Official Source Citations */}
                      {res.sources && res.sources.length > 0 && (
                        <div className="pt-1">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-secondary" />
                            Official &amp; Verified Sources
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {res.sources.map((src, idx) => (
                              <a
                                key={idx}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 hover:border-secondary hover:shadow-sm text-xs sm:text-sm text-slate-700 font-semibold group transition-all"
                              >
                                <span className="flex items-center gap-2 group-hover:text-secondary truncate pr-2">
                                  <span className="w-2 h-2 rounded-full bg-secondary flex-shrink-0"></span>
                                  <span className="truncate">{src.title}</span>
                                </span>
                                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-secondary transition-colors flex-shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="py-8 text-center space-y-3">
                <div className="inline-block w-9 h-9 border-4 border-secondary/30 border-t-secondary rounded-full animate-spin"></div>
                <p className="text-sm font-semibold text-slate-500">
                  Analyzing zoning rules, site factors, and ADU benchmarks…
                </p>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Footer note */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
            <span>Multi-turn ADU Advisor • Compliant with CA HCD &amp; nationwide state codes.</span>
            <button onClick={onClose} className="text-primary font-bold hover:underline cursor-pointer">
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AskAduModal;
