import React from 'react';

// Recognizable SVG silhouettes of US states
// Scaled to standard viewBox "0 0 100 100" or custom viewBox
export const STATE_SVGS = {
  // California: iconic tall curved Pacific coastline, slanted eastern border, flat south border
  california: {
    viewBox: '0 0 100 100',
    path: 'M22,12 L35,12 L52,48 L80,82 L76,88 L60,86 L42,75 L28,58 L20,38 Z',
    // Detailed outline of CA
    d: 'M 24,10 L 40,10 L 41,25 L 56,53 L 78,84 L 70,89 L 58,85 L 43,76 L 35,67 L 26,52 L 20,36 L 22,23 Z'
  },
  ca: {
    viewBox: '0 0 100 100',
    d: 'M 24,10 L 40,10 L 41,25 L 56,53 L 78,84 L 70,89 L 58,85 L 43,76 L 35,67 L 26,52 L 20,36 L 22,23 Z'
  },
  // Texas: iconic panhandle, Rio Grande border, Gulf coast curve
  texas: {
    viewBox: '0 0 100 100',
    d: 'M 35,10 L 52,10 L 52,28 L 74,28 L 78,42 L 88,54 L 78,74 L 66,88 L 56,86 L 46,72 L 32,70 L 22,58 L 35,46 L 35,28 Z'
  },
  tx: {
    viewBox: '0 0 100 100',
    d: 'M 35,10 L 52,10 L 52,28 L 74,28 L 78,42 L 88,54 L 78,74 L 66,88 L 56,86 L 46,72 L 32,70 L 22,58 L 35,46 L 35,28 Z'
  },
  // Washington: Olympic Peninsula, Puget Sound notch, straight south & east
  washington: {
    viewBox: '0 0 100 100',
    d: 'M 18,25 L 32,25 L 36,32 L 40,25 L 85,25 L 82,72 L 42,72 L 30,76 L 20,70 L 16,42 L 24,36 Z'
  },
  wa: {
    viewBox: '0 0 100 100',
    d: 'M 18,25 L 32,25 L 36,32 L 40,25 L 85,25 L 82,72 L 42,72 L 30,76 L 20,70 L 16,42 L 24,36 Z'
  },
  // Oregon: Pacific coast, Columbia river north border, straight south
  oregon: {
    viewBox: '0 0 100 100',
    d: 'M 18,28 L 32,24 L 56,24 L 84,36 L 82,74 L 20,74 L 18,48 Z'
  },
  or: {
    viewBox: '0 0 100 100',
    d: 'M 18,28 L 32,24 L 56,24 L 84,36 L 82,74 L 20,74 L 18,48 Z'
  },
  // Florida: panhandle on left, elongated peninsula pointing southeast, keys
  florida: {
    viewBox: '0 0 100 100',
    d: 'M 12,38 L 48,38 L 56,45 L 68,54 L 74,72 L 72,84 L 62,84 L 56,66 L 50,52 L 34,50 L 12,46 Z'
  },
  fl: {
    viewBox: '0 0 100 100',
    d: 'M 12,38 L 48,38 L 56,45 L 68,54 L 74,72 L 72,84 L 62,84 L 56,66 L 50,52 L 34,50 L 12,46 Z'
  },
  // New York: Long Island handle + upstate triangle/niagara
  'new york': {
    viewBox: '0 0 100 100',
    d: 'M 35,24 L 68,24 L 76,46 L 72,68 L 86,72 L 86,76 L 68,76 L 62,68 L 42,68 L 32,54 Z'
  },
  ny: {
    viewBox: '0 0 100 100',
    d: 'M 35,24 L 68,24 L 76,46 L 72,68 L 86,72 L 86,76 L 68,76 L 62,68 L 42,68 L 32,54 Z'
  },
  // Arizona: notched southwest border along Colorado river
  arizona: {
    viewBox: '0 0 100 100',
    d: 'M 26,18 L 74,18 L 74,80 L 38,80 L 30,70 L 22,54 L 26,38 Z'
  },
  az: {
    viewBox: '0 0 100 100',
    d: 'M 26,18 L 74,18 L 74,80 L 38,80 L 30,70 L 22,54 L 26,38 Z'
  },
  // Colorado: clean rectangular geometry with subtle borders
  colorado: {
    viewBox: '0 0 100 100',
    d: 'M 20,26 L 80,26 L 80,74 L 20,74 Z'
  },
  co: {
    viewBox: '0 0 100 100',
    d: 'M 20,26 L 80,26 L 80,74 L 20,74 Z'
  },
  // Nevada: diagonal southwest border
  nevada: {
    viewBox: '0 0 100 100',
    d: 'M 30,16 L 74,16 L 74,68 L 56,86 L 50,86 L 36,46 Z'
  },
  nv: {
    viewBox: '0 0 100 100',
    d: 'M 30,16 L 74,16 L 74,68 L 56,86 L 50,86 L 36,46 Z'
  },
  // Utah: notched top-right corner
  utah: {
    viewBox: '0 0 100 100',
    d: 'M 28,18 L 62,18 L 62,32 L 76,32 L 76,82 L 28,82 Z'
  },
  ut: {
    viewBox: '0 0 100 100',
    d: 'M 28,18 L 62,18 L 62,32 L 76,32 L 76,82 L 28,82 Z'
  },
  // Georgia
  georgia: {
    viewBox: '0 0 100 100',
    d: 'M 30,20 L 72,22 L 70,52 L 64,74 L 46,78 L 30,54 Z'
  },
  ga: {
    viewBox: '0 0 100 100',
    d: 'M 30,20 L 72,22 L 70,52 L 64,74 L 46,78 L 30,54 Z'
  },
  // North Carolina
  'north carolina': {
    viewBox: '0 0 100 100',
    d: 'M 16,42 L 40,32 L 86,34 L 84,52 L 56,58 L 30,56 Z'
  },
  nc: {
    viewBox: '0 0 100 100',
    d: 'M 16,42 L 40,32 L 86,34 L 84,52 L 56,58 L 30,56 Z'
  },
  // Virginia
  virginia: {
    viewBox: '0 0 100 100',
    d: 'M 18,52 L 44,38 L 72,32 L 82,48 L 74,60 L 42,56 Z'
  },
  va: {
    viewBox: '0 0 100 100',
    d: 'M 18,52 L 44,38 L 72,32 L 82,48 L 74,60 L 42,56 Z'
  },
  // Illinois
  illinois: {
    viewBox: '0 0 100 100',
    d: 'M 34,16 L 58,16 L 64,34 L 56,66 L 46,84 L 38,72 L 32,48 Z'
  },
  il: {
    viewBox: '0 0 100 100',
    d: 'M 34,16 L 58,16 L 64,34 L 56,66 L 46,84 L 38,72 L 32,48 Z'
  },
  // Massachusetts
  massachusetts: {
    viewBox: '0 0 100 100',
    d: 'M 18,44 L 68,44 L 72,36 L 80,48 L 82,58 L 72,56 L 68,48 L 18,50 Z'
  },
  ma: {
    viewBox: '0 0 100 100',
    d: 'M 18,44 L 68,44 L 72,36 L 80,48 L 82,58 L 72,56 L 68,48 L 18,50 Z'
  }
};

/**
 * Renders a crisp vector silhouette of a US State
 */
export const StateSilhouette = ({ 
  stateName = '', 
  stateId = '', 
  className = 'w-10 h-10', 
  color = 'currentColor' 
}) => {
  const key = (stateId || stateName || '').toLowerCase().trim();
  const nameKey = (stateName || '').toLowerCase().trim();
  
  const stateData = STATE_SVGS[key] || STATE_SVGS[nameKey];

  if (stateData) {
    return (
      <svg
        viewBox={stateData.viewBox || '0 0 100 100'}
        preserveAspectRatio="xMidYMid meet"
        className={`block ${className}`}
        fill={color}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d={stateData.d} fillRule="evenodd" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  // Elegant fallback geometric state silhouette marker with state initial
  const initial = (stateName || stateId || 'US').substring(0, 2).toUpperCase();
  return (
    <div className={`relative flex items-center justify-center font-black ${className}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0 opacity-20" fill={color}>
        <polygon points="50,10 88,32 88,78 50,96 12,78 12,32" stroke="currentColor" strokeWidth="6" fill="currentColor" />
      </svg>
      <span className="relative text-xs tracking-tighter" style={{ color }}>{initial}</span>
    </div>
  );
};

export default StateSilhouette;
