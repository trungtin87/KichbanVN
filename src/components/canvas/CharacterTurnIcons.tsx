import React from 'react';
import { HeadTurnValue } from '../../types/storyboard';

/**
 * 4 minimalist SVG silhouettes representing StoryTribe's Body Turn selector.
 */
export const BodyTurnIcon: React.FC<{ angle: 'back' | 'left' | 'front' | 'right'; active?: boolean }> = ({
  angle,
  active,
}) => {
  const stroke = active ? '#121214' : '#E4E4EA';
  if (angle === 'back') {
    return (
      <svg viewBox="0 0 36 44" className="w-7 h-9" fill="none">
        <circle cx="18" cy="8" r="5" stroke={stroke} strokeWidth="2" />
        <rect x="10" y="15" width="16" height="15" rx="5" stroke={stroke} strokeWidth="2" />
        <line x1="14" y1="30" x2="14" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <line x1="22" y1="30" x2="22" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <path d="M13 18 L23 18" stroke={stroke} strokeWidth="1.5" opacity="0.4" />
      </svg>
    );
  }
  if (angle === 'front') {
    return (
      <svg viewBox="0 0 36 44" className="w-7 h-9" fill="none">
        <circle cx="18" cy="8" r="5" stroke={stroke} strokeWidth="2" />
        <circle cx="16.2" cy="7.5" r="0.9" fill={stroke} />
        <circle cx="19.8" cy="7.5" r="0.9" fill={stroke} />
        <rect x="10" y="15" width="16" height="15" rx="5" stroke={stroke} strokeWidth="2" />
        <line x1="14" y1="30" x2="14" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <line x1="22" y1="30" x2="22" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  const dir = angle === 'left' ? -1 : 1;
  return (
    <svg viewBox="0 0 36 44" className="w-7 h-9" fill="none">
      <circle cx={18 + dir * 1} cy="8" r="5" stroke={stroke} strokeWidth="2" />
      <circle cx={18 + dir * 2.6} cy="7.5" r="0.9" fill={stroke} />
      <circle cx={18 + dir * 0.2} cy="7.5" r="0.9" fill={stroke} />
      <rect x="11" y="15" width="14" height="15" rx="4.5" stroke={stroke} strokeWidth="2" />
      <line x1={18 + dir * 3} y1="18" x2={18 + dir * 3} y2="27" stroke={stroke} strokeWidth="1.6" />
      <line x1="15" y1="30" x2="15" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <line x1="21" y1="30" x2="21" y2="40" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

/**
 * 7 minimalist SVG head outlines representing StoryTribe's Head Turn selector.
 */
export const HeadTurnIcon: React.FC<{ turn: HeadTurnValue; active?: boolean }> = ({ turn, active }) => {
  const stroke = active ? '#121214' : '#1B1814';
  const dir = turn < 0 ? -1 : 1;
  const abs = Math.abs(turn);

  if (abs === 3) {
    // Back-side view
    return (
      <svg viewBox="0 0 34 38" className="w-6 h-7" fill="none">
        <ellipse cx="17" cy="18" rx="10" ry="12.5" stroke={stroke} strokeWidth="2" />
        <path
          d={`M ${17 - dir * 5} 8 Q ${17 - dir * 9} 18 ${17 - dir * 4} 28`}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <ellipse cx={17 - dir * 8} cy="19" rx="2" ry="3.2" fill="#FFFFFF" stroke={stroke} strokeWidth="1.7" />
      </svg>
    );
  }
  if (abs === 2) {
    // Side profile
    return (
      <svg viewBox="0 0 34 38" className="w-6 h-7" fill="none">
        <path
          d={`M ${17 - dir * 2} 6
              C ${17 - dir * 11} 6, ${17 - dir * 12} 18, ${17 - dir * 8} 25
              Q ${17} 31 ${17 + dir * 7} 27
              L ${17 + dir * 8} 21
              L ${17 + dir * 12} 19
              L ${17 + dir * 8} 15
              C ${17 + dir * 9} 8, ${17 + dir * 4} 6, ${17 - dir * 2} 6 Z`}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <ellipse cx={17 - dir * 4} cy="19" rx="1.8" ry="3" stroke={stroke} strokeWidth="1.6" />
      </svg>
    );
  }
  if (abs === 1) {
    // 3/4 view
    return (
      <svg viewBox="0 0 34 38" className="w-6 h-7" fill="none">
        <ellipse cx="17" cy="18" rx="10.2" ry="12.2" stroke={stroke} strokeWidth="2" />
        <ellipse cx={17 - dir * 9.5} cy="19" rx="1.8" ry="3" stroke={stroke} strokeWidth="1.6" />
        <path
          d={`M ${17 + dir * 4} 13 L ${17 + dir * 5.2} 19 L ${17 + dir * 3} 20`}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  // Front (0)
  return (
    <svg viewBox="0 0 34 38" className="w-6 h-7" fill="none">
      <ellipse cx="17" cy="18" rx="10.5" ry="12.2" stroke={stroke} strokeWidth="2" />
      <ellipse cx="6.5" cy="19" rx="1.6" ry="2.8" stroke={stroke} strokeWidth="1.6" />
      <ellipse cx="27.5" cy="19" rx="1.6" ry="2.8" stroke={stroke} strokeWidth="1.6" />
    </svg>
  );
};
