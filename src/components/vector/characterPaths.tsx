import React from 'react';
import {
  ArmStyleId,
  CharacterPartTab,
  FaceStyleId,
  FacialHairId,
  GlassesId,
  HairStyleId,
  LegStyleId,
  TopStyleId,
  WrinkleStyleId,
} from '../../types/storyboard';

export interface InkRenderCtx {
  ink: string;
  paper: string;
  headCx: number;
  headCy: number;
  headRx: number;
  headRy: number;
  headOffsetX: number;
  headDir: number;
  isBackHead: boolean;
  isProfileHead: boolean;
  torsoCx: number;
  shoulderY: number;
  waistY: number;
  hipY: number;
  halfShoulder: number;
  halfWaist: number;
  bodyShift: number;
  isBackBody: boolean;
  sleeveFill: string;
  sleeveIsDark: boolean;
  sleeveDetail: string;
  isDressTop: boolean;
  isKid: boolean;
}

/** Crisp sculpted jawline head contour (front, 3/4, or side profile) */
export const renderHeadBase = (ctx: InkRenderCtx) => {
  const { ink, paper, headCx, headCy, headRx, headRy, headDir, isProfileHead, isBackHead } = ctx;

  if (isProfileHead && !isBackHead) {
    // Realistic side-profile silhouette with brow, nose bridge, lips, chin & jaw
    const d = headDir;
    return (
      <g>
        <path
          d={`M ${headCx - d * 10} ${headCy - headRy}
              C ${headCx + d * 12} ${headCy - headRy - 1}, ${headCx + d * (headRx - 1)} ${headCy - 14}, ${headCx + d * (headRx - 2)} ${headCy - 5}
              L ${headCx + d * (headRx + 4)} ${headCy + 5}
              Q ${headCx + d * (headRx + 3)} ${headCy + 8}, ${headCx + d * (headRx - 1)} ${headCy + 9}
              L ${headCx + d * (headRx)} ${headCy + 13}
              Q ${headCx + d * (headRx - 1)} ${headCy + 16}, ${headCx + d * (headRx - 2)} ${headCy + 19}
              Q ${headCx + d * (headRx - 4)} ${headCy + headRy}, ${headCx + d * 6} ${headCy + headRy}
              C ${headCx - d * 12} ${headCy + headRy - 2}, ${headCx - d * headRx} ${headCy + 14}, ${headCx - d * (headRx - 1)} ${headCy - 4}
              C ${headCx - d * (headRx - 2)} ${headCy - 20}, ${headCx - d * 18} ${headCy - headRy}, ${headCx - d * 10} ${headCy - headRy} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Single profile ear */}
        <path
          d={`M ${headCx - d * 9} ${headCy - 3}
              C ${headCx - d * 15} ${headCy - 5}, ${headCx - d * 16} ${headCy + 8}, ${headCx - d * 10} ${headCy + 10}`}
          fill={paper}
          stroke={ink}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d={`M ${headCx - d * 11} ${headCy + 1} Q ${headCx - d * 13} ${headCy + 4} ${headCx - d * 10} ${headCy + 6}`}
          fill="none"
          stroke={ink}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // Sculpted front / 3/4 face with tapered chin & cheekbones
  const chinShift = ctx.headOffsetX * 0.25;
  return (
    <g>
      {/* Ears */}
      {!isBackHead && (
        <>
          {ctx.headOffsetX > -9 && (
            <g>
              <path
                d={`M ${headCx - headRx + 1} ${headCy - 4}
                    C ${headCx - headRx - 5} ${headCy - 6}, ${headCx - headRx - 5} ${headCy + 10}, ${headCx - headRx + 2} ${headCy + 11}`}
                fill={paper}
                stroke={ink}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d={`M ${headCx - headRx - 1} ${headCy + 1} Q ${headCx - headRx - 2.5} ${headCy + 4} ${headCx - headRx} ${headCy + 6.5}`}
                fill="none"
                stroke={ink}
                strokeWidth="1.2"
              />
            </g>
          )}
          {ctx.headOffsetX < 9 && (
            <g>
              <path
                d={`M ${headCx + headRx - 1} ${headCy - 4}
                    C ${headCx + headRx + 5} ${headCy - 6}, ${headCx + headRx + 5} ${headCy + 10}, ${headCx + headRx - 2} ${headCy + 11}`}
                fill={paper}
                stroke={ink}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d={`M ${headCx + headRx + 1} ${headCy + 1} Q ${headCx + headRx + 2.5} ${headCy + 4} ${headCx + headRx} ${headCy + 6.5}`}
                fill="none"
                stroke={ink}
                strokeWidth="1.2"
              />
            </g>
          )}
        </>
      )}

      <path
        d={`M ${headCx - headRx} ${headCy - 6}
            C ${headCx - headRx} ${headCy - headRy - 2}, ${headCx + headRx} ${headCy - headRy - 2}, ${headCx + headRx} ${headCy - 6}
            C ${headCx + headRx} ${headCy + 10}, ${headCx + headRx - 4} ${headCy + 19}, ${headCx + chinShift + 8} ${headCy + headRy - 2}
            Q ${headCx + chinShift} ${headCy + headRy + 2} ${headCx + chinShift - 8} ${headCy + headRy - 2}
            C ${headCx - headRx + 4} ${headCy + 19}, ${headCx - headRx} ${headCy + 10}, ${headCx - headRx} ${headCy - 6} Z`}
        fill={paper}
        stroke={ink}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </g>
  );
};

/** Back hair layer (behind head & shoulders) */
export const renderHairBack = (hair: HairStyleId, ctx: InkRenderCtx) => {
  const { ink, headCx, headCy, headOffsetX, headDir, isBackHead } = ctx;
  const cx = headCx - headOffsetX * 0.2;

  switch (hair) {
    case 'wavyLong':
      return (
        <path
          d={`M ${cx - 26} ${headCy - 14}
              C ${cx - 38} ${headCy + 4}, ${cx - 36} ${headCy + 34}, ${cx - 42} ${headCy + 58}
              Q ${cx - 30} ${headCy + 66} ${cx - 20} ${headCy + 54}
              L ${cx + 20} ${headCy + 54}
              Q ${cx + 30} ${headCy + 66} ${cx + 42} ${headCy + 58}
              C ${cx + 36} ${headCy + 34}, ${cx + 38} ${headCy + 4}, ${cx + 26} ${headCy - 14}
              C ${cx + 22} ${headCy - 38}, ${cx - 22} ${headCy - 38}, ${cx - 26} ${headCy - 14} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'ponytail':
      return (
        <path
          d={`M ${cx - headDir * 16} ${headCy - 16}
              C ${cx - headDir * 42} ${headCy - 20}, ${cx - headDir * 48} ${headCy + 10}, ${cx - headDir * 36} ${headCy + 42}
              Q ${cx - headDir * 30} ${headCy + 34} ${cx - headDir * 29} ${headCy + 20}
              C ${cx - headDir * 34} ${headCy + 2}, ${cx - headDir * 28} ${headCy - 6}, ${cx - headDir * 16} ${headCy - 6} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'bob':
      return (
        <path
          d={`M ${cx - 28} ${headCy - 8}
              C ${cx - 34} ${headCy + 18}, ${cx - 26} ${headCy + 32}, ${cx - 14} ${headCy + 30}
              L ${cx + 14} ${headCy + 30}
              C ${cx + 26} ${headCy + 32}, ${cx + 34} ${headCy + 18}, ${cx + 28} ${headCy - 8}
              C ${cx + 24} ${headCy - 36}, ${cx - 24} ${headCy - 36}, ${cx - 28} ${headCy - 8} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'afro':
      return (
        <path
          d={`M ${cx - 34} ${headCy + 4}
              C ${cx - 44} ${headCy - 14}, ${cx - 36} ${headCy - 38}, ${cx - 16} ${headCy - 42}
              C ${cx - 4} ${headCy - 48}, ${cx + 14} ${headCy - 46}, ${cx + 24} ${headCy - 38}
              C ${cx + 42} ${headCy - 32}, ${cx + 44} ${headCy - 8}, ${cx + 34} ${headCy + 6}
              C ${cx + 24} ${headCy + 12}, ${cx - 24} ${headCy + 12}, ${cx - 34} ${headCy + 4} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="2"
        />
      );
    case 'bun':
      return (
        <g>
          <circle cx={cx - (isBackHead ? 0 : headDir * 4)} cy={headCy - 34} r="13" fill={ink} stroke={ink} strokeWidth="2" />
          <path
            d={`M ${cx - 11} ${headCy - 24} Q ${cx} ${headCy - 20} ${cx + 11} ${headCy - 24}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
        </g>
      );
    case 'trixcyHair':
      // Layered shoulder wolf-cut with airy flicked ends behind head & neck
      return (
        <path
          d={`M ${cx - 27} ${headCy - 14}
              C ${cx - 38} ${headCy - 2}, ${cx - 38} ${headCy + 18}, ${cx - 41} ${headCy + 38}
              Q ${cx - 33} ${headCy + 36} ${cx - 29} ${headCy + 30}
              L ${cx - 33} ${headCy + 48}
              Q ${cx - 21} ${headCy + 44} ${cx - 15} ${headCy + 36}
              L ${cx + 15} ${headCy + 36}
              Q ${cx + 21} ${headCy + 44} ${cx + 33} ${headCy + 48}
              L ${cx + 29} ${headCy + 30}
              Q ${cx + 33} ${headCy + 36} ${cx + 41} ${headCy + 38}
              C ${cx + 38} ${headCy + 18}, ${cx + 38} ${headCy - 2}, ${cx + 27} ${headCy - 14}
              C ${cx + 22} ${headCy - 40}, ${cx - 22} ${headCy - 40}, ${cx - 27} ${headCy - 14} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
};

/** Front hair layer (sculpted bangs, swept ink volume, headwear) */
export const renderHairFront = (hair: HairStyleId, ctx: InkRenderCtx) => {
  const { ink, paper, headCx, headCy, headRx, headOffsetX, isBackHead } = ctx;
  if (hair === 'none') return null;

  if (isBackHead) {
    if (hair === 'receding') {
      return (
        <path
          d={`M ${headCx - headRx} ${headCy + 6}
              C ${headCx - headRx - 2} ${headCy - 8}, ${headCx - 12} ${headCy - 14}, ${headCx} ${headCy - 12}
              C ${headCx + 12} ${headCy - 14}, ${headCx + headRx + 2} ${headCy - 8}, ${headCx + headRx} ${headCy + 6}
              Q ${headCx} ${headCy + 20} ${headCx - headRx} ${headCy + 6} Z`}
          fill={ink}
        />
      );
    }
    if (hair === 'cap') {
      return (
        <path
          d={`M ${headCx - 25} ${headCy - 8} C ${headCx - 26} ${headCy - 36}, ${headCx + 26} ${headCy - 36}, ${headCx + 25} ${headCy - 8} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.3"
        />
      );
    }
    if (hair === 'beanie') {
      return (
        <g>
          <path
            d={`M ${headCx - 25} ${headCy - 6} C ${headCx - 26} ${headCy - 40}, ${headCx + 26} ${headCy - 40}, ${headCx + 25} ${headCy - 6} Z`}
            fill={ink}
          />
          <rect x={headCx - 25} y={headCy - 14} width="50" height="10" rx="4" fill={ink} stroke={paper} strokeWidth="1" />
        </g>
      );
    }
    if (hair === 'trixcyHair') {
      return (
        <g>
          <path
            d={`M ${headCx - headRx - 5} ${headCy + 12}
                C ${headCx - headRx - 9} ${headCy - 32}, ${headCx + headRx + 9} ${headCy - 32}, ${headCx + headRx + 5} ${headCy + 12}
                L ${headCx + 30} ${headCy + 36}
                Q ${headCx + 18} ${headCy + 30} ${headCx + 10} ${headCy + 38}
                Q ${headCx} ${headCy + 32} ${headCx - 10} ${headCy + 38}
                Q ${headCx - 18} ${headCy + 30} ${headCx - 30} ${headCy + 36} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M ${headCx - 14} ${headCy - 14} Q ${headCx} ${headCy - 20} ${headCx + 14} ${headCy - 14}`}
            fill="none"
            stroke={paper}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      );
    }
    return (
      <path
        d={`M ${headCx - headRx - 2} ${headCy + 6}
            C ${headCx - headRx - 6} ${headCy - 34}, ${headCx + headRx + 6} ${headCy - 34}, ${headCx + headRx + 2} ${headCy + 6}
            Q ${headCx} ${headCy + 28} ${headCx - headRx - 2} ${headCy + 6} Z`}
        fill={ink}
        stroke={ink}
        strokeWidth="2"
      />
    );
  }

  const s = headOffsetX * 0.25;

  switch (hair) {
    case 'trixcyHair':
      // Signature airy curtain bangs + feathered cheek-framing strands + top crown shine
      return (
        <g>
          <path
            d={`M ${headCx - 24} ${headCy + 4}
                C ${headCx - 28} ${headCy - 16}, ${headCx - 20} ${headCy - 37}, ${headCx + 1 + s} ${headCy - 36}
                C ${headCx + 22} ${headCy - 37}, ${headCx + 29} ${headCy - 16}, ${headCx + 24} ${headCy + 4}
                C ${headCx + 21} ${headCy - 8}, ${headCx + 16} ${headCy - 15}, ${headCx + 7 + s} ${headCy - 16}
                Q ${headCx + 2 + s} ${headCy - 8} ${headCx - 1 + s} ${headCy - 19}
                Q ${headCx - 8 + s} ${headCy - 11} ${headCx - 16} ${headCy - 14}
                C ${headCx - 20} ${headCy - 11}, ${headCx - 22} ${headCy - 4}, ${headCx - 24} ${headCy + 4} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Cheek-framing feathered strands */}
          <path
            d={`M ${headCx - 23} ${headCy - 2} Q ${headCx - 27} ${headCy + 14} ${headCx - 20} ${headCy + 25} Q ${headCx - 18} ${headCy + 14} ${headCx - 19} ${headCy - 2} Z`}
            fill={ink}
          />
          <path
            d={`M ${headCx + 23} ${headCy - 2} Q ${headCx + 27} ${headCy + 14} ${headCx + 20} ${headCy + 25} Q ${headCx + 18} ${headCy + 14} ${headCx + 19} ${headCy - 2} Z`}
            fill={ink}
          />
          {/* Crisp editorial white ink hair shine */}
          <path
            d={`M ${headCx - 13 + s} ${headCy - 26} Q ${headCx + s} ${headCy - 30} ${headCx + 13 + s} ${headCy - 24}`}
            fill="none"
            stroke={paper}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d={`M ${headCx - 18 + s} ${headCy - 18} Q ${headCx - 9 + s} ${headCy - 24} ${headCx - 2 + s} ${headCy - 21}`}
            fill="none"
            stroke={paper}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      );
    case 'swept':
      // StoryTribe-style sharp swept businessman hair (like screenshot 2!)
      return (
        <g>
          <path
            d={`M ${headCx - 23} ${headCy - 2}
                C ${headCx - 28} ${headCy - 20}, ${headCx - 20} ${headCy - 36}, ${headCx + 2 + s} ${headCy - 35}
                C ${headCx + 22} ${headCy - 36}, ${headCx + 29} ${headCy - 20}, ${headCx + 23} ${headCy - 2}
                C ${headCx + 20} ${headCy - 15}, ${headCx + 15} ${headCy - 20}, ${headCx + 6 + s} ${headCy - 17}
                C ${headCx - 4 + s} ${headCy - 14}, ${headCx - 12} ${headCy - 21}, ${headCx - 18} ${headCy - 14}
                Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d={`M ${headCx - 12 + s} ${headCy - 27} Q ${headCx + 2 + s} ${headCy - 29} ${headCx + 14 + s} ${headCy - 22}`}
            fill="none"
            stroke={paper}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d={`M ${headCx - 18 + s} ${headCy - 19} Q ${headCx - 6 + s} ${headCy - 24} ${headCx + 6 + s} ${headCy - 20}`}
            fill="none"
            stroke={paper}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      );
    case 'undercut':
      return (
        <g>
          <path
            d={`M ${headCx - 22} ${headCy - 3}
                L ${headCx - 24} ${headCy - 22}
                C ${headCx - 16} ${headCy - 36}, ${headCx + 16} ${headCy - 38}, ${headCx + 24} ${headCy - 20}
                L ${headCx + 22} ${headCy - 3}
                L ${headCx + 18} ${headCy - 16}
                C ${headCx + 8} ${headCy - 22}, ${headCx - 4} ${headCy - 18}, ${headCx - 18} ${headCy - 17}
                Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d={`M ${headCx - 14 + s} ${headCy - 27} L ${headCx + 10 + s} ${headCy - 28}`} stroke={paper} strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case 'curly':
      return (
        <path
          d={`M ${headCx - 24} ${headCy - 4}
              C ${headCx - 30} ${headCy - 12}, ${headCx - 26} ${headCy - 24}, ${headCx - 16} ${headCy - 28}
              C ${headCx - 12} ${headCy - 37}, ${headCx + 4} ${headCy - 39}, ${headCx + 12} ${headCy - 32}
              C ${headCx + 22} ${headCy - 34}, ${headCx + 30} ${headCy - 20}, ${headCx + 24} ${headCy - 4}
              C ${headCx + 19} ${headCy - 12}, ${headCx + 14} ${headCy - 10}, ${headCx + 9} ${headCy - 15}
              C ${headCx + 3} ${headCy - 9}, ${headCx - 5} ${headCy - 10}, ${headCx - 11} ${headCy - 16}
              C ${headCx - 17} ${headCy - 11}, ${headCx - 20} ${headCy - 9}, ${headCx - 24} ${headCy - 4} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'afro':
      return (
        <path
          d={`M ${headCx - 22} ${headCy - 8}
              C ${headCx - 14} ${headCy - 22}, ${headCx + 14} ${headCy - 22}, ${headCx + 22} ${headCy - 8}`}
          fill="none"
          stroke={ink}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      );
    case 'wavyLong':
      return (
        <g>
          <path
            d={`M ${headCx - 24} ${headCy - 4}
                C ${headCx - 28} ${headCy - 28}, ${headCx - 10} ${headCy - 34}, ${headCx + s} ${headCy - 33}
                C ${headCx + 18} ${headCy - 35}, ${headCx + 28} ${headCy - 24}, ${headCx + 24} ${headCy - 4}
                C ${headCx + 18} ${headCy - 16}, ${headCx + 8} ${headCy - 22}, ${headCx + s} ${headCy - 14}
                C ${headCx - 8} ${headCy - 22}, ${headCx - 18} ${headCy - 16}, ${headCx - 24} ${headCy - 4} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d={`M ${headCx - 1 + s} ${headCy - 31} Q ${headCx - 12} ${headCy - 24} ${headCx - 18} ${headCy - 14}`} fill="none" stroke={paper} strokeWidth="1.1" />
          <path d={`M ${headCx + 2 + s} ${headCy - 31} Q ${headCx + 12} ${headCy - 24} ${headCx + 18} ${headCy - 14}`} fill="none" stroke={paper} strokeWidth="1.1" />
        </g>
      );
    case 'ponytail':
    case 'bun':
      return (
        <g>
          <path
            d={`M ${headCx - 23} ${headCy - 4}
                C ${headCx - 26} ${headCy - 28}, ${headCx + 26} ${headCy - 30}, ${headCx + 23} ${headCy - 4}
                C ${headCx + 14} ${headCy - 20}, ${headCx - 2 + s} ${headCy - 17}, ${headCx - 23} ${headCy - 4} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d={`M ${headCx - 10 + s} ${headCy - 23} Q ${headCx + 6} ${headCy - 24} ${headCx + 16} ${headCy - 15}`} fill="none" stroke={paper} strokeWidth="1.2" />
        </g>
      );
    case 'bob':
      return (
        <g>
          <path
            d={`M ${headCx - 24} ${headCy + 2}
                C ${headCx - 28} ${headCy - 28}, ${headCx + 28} ${headCy - 30}, ${headCx + 24} ${headCy + 2}
                L ${headCx + 20} ${headCy - 12}
                L ${headCx + 10 + s} ${headCy - 15}
                L ${headCx + 2 + s} ${headCy - 11}
                L ${headCx - 8 + s} ${headCy - 15}
                L ${headCx - 20} ${headCy - 11} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d={`M ${headCx - 14} ${headCy - 21} Q ${headCx} ${headCy - 25} ${headCx + 14} ${headCy - 21}`} fill="none" stroke={paper} strokeWidth="1.2" />
        </g>
      );
    case 'receding':
      return (
        <g fill={ink}>
          <path d={`M ${headCx - 23} ${headCy + 2} C ${headCx - 25} ${headCy - 10}, ${headCx - 20} ${headCy - 16}, ${headCx - 16} ${headCy - 14} L ${headCx - 20} ${headCy + 4} Z`} />
          <path d={`M ${headCx + 23} ${headCy + 2} C ${headCx + 25} ${headCy - 10}, ${headCx + 20} ${headCy - 16}, ${headCx + 16} ${headCy - 14} L ${headCx + 20} ${headCy + 4} Z`} />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path
            d={`M ${headCx - 24} ${headCy - 12}
                C ${headCx - 25} ${headCy - 37}, ${headCx + 25} ${headCy - 37}, ${headCx + 24} ${headCy - 12} Z`}
            fill={paper}
            stroke={ink}
            strokeWidth="2.3"
          />
          <path
            d={`M ${headCx - 24} ${headCy - 12}
                Q ${headCx + 8 + s * 4} ${headCy - 4} ${headCx + 34 * (ctx.headDir >= 0 ? 1 : -1)} ${headCy - 11}
                Q ${headCx + 12} ${headCy - 16} ${headCx - 24} ${headCy - 12} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="2"
          />
          <circle cx={headCx} cy={headCy - 33} r="2.2" fill={ink} />
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path
            d={`M ${headCx - 24} ${headCy - 12}
                C ${headCx - 26} ${headCy - 40}, ${headCx + 26} ${headCy - 40}, ${headCx + 24} ${headCy - 12} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="2"
          />
          <rect
            x={headCx - 25}
            y={headCy - 17}
            width="50"
            height="10"
            rx="4"
            fill={ink}
            stroke={paper}
            strokeWidth="1.2"
          />
          <line x1={headCx - 12} y1={headCy - 16} x2={headCx - 12} y2={headCy - 8} stroke={paper} strokeWidth="1" />
          <line x1={headCx} y1={headCy - 16} x2={headCx} y2={headCy - 8} stroke={paper} strokeWidth="1" />
          <line x1={headCx + 12} y1={headCy - 16} x2={headCx + 12} y2={headCy - 8} stroke={paper} strokeWidth="1" />
        </g>
      );
  }
};

/** StoryTribe-style sharp editorial ink faces */
export const renderFace = (face: FaceStyleId, ctx: InkRenderCtx) => {
  const { ink, paper, headCx, headCy, headOffsetX, headDir, isBackHead, isProfileHead } = ctx;
  if (isBackHead || face === 'none') return null;

  const eyeY = headCy - 1;
  const browY = eyeY - 9;
  const noseY = headCy + 8;
  const mouthY = headCy + 17;

  const lx = isProfileHead ? headCx + headDir * 10 : headCx + headOffsetX * 0.9 - 8.5;
  const rx = isProfileHead ? null : headCx + headOffsetX * 0.9 + 8.5;
  const mouthCx = isProfileHead ? headCx + headDir * 14 : headCx + headOffsetX * 0.88;
  const noseX = isProfileHead ? headCx + headDir * 19 : headCx + headOffsetX * 0.85;
  const nd = isProfileHead ? headDir : headOffsetX < 0 ? -1 : 1;

  const drawEye = (ex: number, isRight: boolean) => {
    if (face === 'wink' && isRight) {
      return <path d={`M ${ex - 4} ${eyeY + 1} Q ${ex} ${eyeY - 3} ${ex + 4} ${eyeY + 1}`} stroke={ink} strokeWidth="2.1" fill="none" strokeLinecap="round" />;
    }
    if (face === 'laugh') {
      return <path d={`M ${ex - 4.2} ${eyeY + 2} Q ${ex} ${eyeY - 4} ${ex + 4.2} ${eyeY + 2}`} stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
    }
    if (face === 'surprised') {
      return (
        <g>
          <circle cx={ex} cy={eyeY} r="3.6" fill={paper} stroke={ink} strokeWidth="1.9" />
          <circle cx={ex} cy={eyeY} r="1.4" fill={ink} />
        </g>
      );
    }
    if (face === 'webtoonSmile' || face === 'webtoonSerious') {
      return (
        <g>
          <path d={`M ${ex - 4.5} ${eyeY - 1.5} Q ${ex} ${eyeY - 4.2} ${ex + 4.5} ${eyeY - 1.5}`} stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <ellipse cx={ex} cy={eyeY + 1.2} rx="1.9" ry="2.5" fill={ink} />
        </g>
      );
    }
    if (face === 'trixcyCheer' || face === 'trixcySmirk') {
      const lashDir = isRight ? 1 : -1;
      return (
        <g>
          <path
            d={`M ${ex - 4.4} ${eyeY - 1.2} Q ${ex} ${eyeY - 4.4} ${ex + 4.4} ${eyeY - 1.2}`}
            stroke={ink}
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <line
            x1={ex + lashDir * 4.2}
            y1={eyeY - 1.4}
            x2={ex + lashDir * 6.2}
            y2={eyeY - 3.6}
            stroke={ink}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <ellipse cx={ex} cy={eyeY + 1} rx="2.1" ry="2.7" fill={ink} />
          <circle cx={ex - 0.8} cy={eyeY} r="0.85" fill={paper} />
        </g>
      );
    }
    return <ellipse cx={ex} cy={eyeY} rx="1.9" ry="2.6" fill={ink} />;
  };

  const drawBrow = (ex: number, isRight: boolean) => {
    const sw = face === 'webtoonSerious' ? 2.6 : 2;
    if (face === 'angry') {
      const s = isRight ? -2.8 : 2.8;
      return <line x1={ex - 5} y1={browY - s} x2={ex + 5} y2={browY + s} stroke={ink} strokeWidth={sw} strokeLinecap="round" />;
    }
    if (face === 'sad') {
      const s = isRight ? 2.2 : -2.2;
      return <line x1={ex - 5} y1={browY - s} x2={ex + 5} y2={browY + s} stroke={ink} strokeWidth={sw} strokeLinecap="round" />;
    }
    if (face === 'surprised') {
      return <path d={`M ${ex - 5} ${browY - 3} Q ${ex} ${browY - 7} ${ex + 5} ${browY - 3}`} stroke={ink} strokeWidth={sw} fill="none" strokeLinecap="round" />;
    }
    if (face === 'smirk' || face === 'think') {
      return (
        <path
          d={`M ${ex - 5} ${isRight ? browY - 2.5 : browY + 0.5} Q ${ex} ${isRight ? browY - 5 : browY - 1} ${ex + 5} ${isRight ? browY - 1 : browY + 0.5}`}
          stroke={ink}
          strokeWidth={sw}
          fill="none"
          strokeLinecap="round"
        />
      );
    }
    if (face === 'webtoonSerious') {
      const s = isRight ? -1.4 : 1.4;
      return <line x1={ex - 5.5} y1={browY - s} x2={ex + 5.5} y2={browY + s} stroke={ink} strokeWidth="2.6" strokeLinecap="round" />;
    }
    if (face === 'trixcyCheer') {
      return <path d={`M ${ex - 5} ${browY - 1.5} Q ${ex} ${browY - 4.8} ${ex + 5} ${browY - 1.5}`} stroke={ink} strokeWidth="1.9" fill="none" strokeLinecap="round" />;
    }
    if (face === 'trixcySmirk') {
      return (
        <path
          d={`M ${ex - 5} ${isRight ? browY - 3 : browY + 0.5} Q ${ex} ${isRight ? browY - 5.2 : browY - 1.2} ${ex + 5} ${isRight ? browY - 1 : browY + 0.5}`}
          stroke={ink}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      );
    }
    return <path d={`M ${ex - 5} ${browY} Q ${ex} ${browY - 2.2} ${ex + 5} ${browY}`} stroke={ink} strokeWidth={sw} fill="none" strokeLinecap="round" />;
  };

  const drawMouth = () => {
    switch (face) {
      case 'smirk':
        return <path d={`M ${mouthCx - 5.5} ${mouthY + 1} Q ${mouthCx + 1} ${mouthY + 2} ${mouthCx + 7.5} ${mouthY - 2.5}`} stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
      case 'happy':
      case 'webtoonSmile':
      case 'wink':
        return <path d={`M ${mouthCx - 6.5} ${mouthY - 1.5} Q ${mouthCx} ${mouthY + 5.5} ${mouthCx + 6.5} ${mouthY - 1.5}`} stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
      case 'laugh':
        return (
          <g>
            <path d={`M ${mouthCx - 7.5} ${mouthY - 2.5} Q ${mouthCx} ${mouthY + 9} ${mouthCx + 7.5} ${mouthY - 2.5} Z`} fill={paper} stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
            <line x1={mouthCx - 6} y1={mouthY} x2={mouthCx + 6} y2={mouthY} stroke={ink} strokeWidth="1.2" />
          </g>
        );
      case 'talk':
        return <ellipse cx={mouthCx} cy={mouthY} rx="4.5" ry="3.2" fill={ink} />;
      case 'surprised':
        return <ellipse cx={mouthCx} cy={mouthY + 1} rx="3.8" ry="5" fill={paper} stroke={ink} strokeWidth="1.9" />;
      case 'think':
        return <line x1={mouthCx - 4.5} y1={mouthY + 1} x2={mouthCx + 4} y2={mouthY - 0.8} stroke={ink} strokeWidth="2" strokeLinecap="round" />;
      case 'sad':
        return <path d={`M ${mouthCx - 6} ${mouthY + 3} Q ${mouthCx} ${mouthY - 2.5} ${mouthCx + 6} ${mouthY + 3}`} stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
      case 'angry':
        return (
          <path d={`M ${mouthCx - 6} ${mouthY + 3} L ${mouthCx - 2} ${mouthY - 0.5} L ${mouthCx + 2} ${mouthY - 0.5} L ${mouthCx + 6} ${mouthY + 3}`} stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        );
      case 'trixcyCheer':
        return (
          <g>
            <path d={`M ${mouthCx - 7} ${mouthY - 2} Q ${mouthCx} ${mouthY + 8} ${mouthCx + 7} ${mouthY - 2} Z`} fill={paper} stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
            <line x1={mouthCx - 5.5} y1={mouthY + 0.5} x2={mouthCx + 5.5} y2={mouthY + 0.5} stroke={ink} strokeWidth="1.1" />
          </g>
        );
      case 'trixcySmirk':
        return <path d={`M ${mouthCx - 5} ${mouthY + 0.8} Q ${mouthCx + 1.5} ${mouthY + 3.2} ${mouthCx + 8} ${mouthY - 2.6}`} stroke={ink} strokeWidth="2.1" fill="none" strokeLinecap="round" />;
      case 'webtoonSerious':
        return <line x1={mouthCx - 5.5} y1={mouthY} x2={mouthCx + 5.5} y2={mouthY} stroke={ink} strokeWidth="2" strokeLinecap="round" />;
      default:
        return <path d={`M ${mouthCx - 4.5} ${mouthY} Q ${mouthCx} ${mouthY + 1.8} ${mouthCx + 4.5} ${mouthY}`} stroke={ink} strokeWidth="1.9" fill="none" strokeLinecap="round" />;
    }
  };

  return (
    <g>
      {drawBrow(lx, false)}
      {rx !== null && drawBrow(rx, true)}
      {drawEye(lx, false)}
      {rx !== null && drawEye(rx, true)}
      {/* Asymmetric StoryTribe ink nose */}
      {!isProfileHead && (
        <path
          d={`M ${noseX + nd * 0.6} ${eyeY - 1} Q ${noseX - nd * 0.8} ${eyeY + 6} ${noseX + nd * 2.8} ${noseY} Q ${noseX + nd * 1} ${noseY + 2} ${noseX - nd * 1.4} ${noseY + 1}`}
          fill="none"
          stroke={ink}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {drawMouth()}
    </g>
  );
};

/** Wrinkles / Age lines */
export const renderWrinkles = (wrinkles: WrinkleStyleId, ctx: InkRenderCtx) => {
  const { ink, headCx, headCy, headOffsetX, isBackHead, isProfileHead } = ctx;
  if (wrinkles === 'none' || isBackHead) return null;

  const ox = headOffsetX * 0.8;
  const cx = headCx + ox;
  const lx = isProfileHead ? headCx + ctx.headDir * 9 : cx - 9;
  const rx = cx + 9;

  return (
    <g fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round" opacity="0.82">
      {(wrinkles === 'forehead' || wrinkles === 'aged') && (
        <>
          <path d={`M ${cx - 8} ${headCy - 17} Q ${cx} ${headCy - 19} ${cx + 8} ${headCy - 17}`} />
          <path d={`M ${cx - 6} ${headCy - 13.5} Q ${cx} ${headCy - 15} ${cx + 6} ${headCy - 13.5}`} />
        </>
      )}
      {(wrinkles === 'smile' || wrinkles === 'aged') && !isProfileHead && (
        <>
          <path d={`M ${cx - 10} ${headCy + 10} Q ${cx - 13} ${headCy + 14} ${cx - 11} ${headCy + 18}`} />
          <path d={`M ${cx + 10} ${headCy + 10} Q ${cx + 13} ${headCy + 14} ${cx + 11} ${headCy + 18}`} />
        </>
      )}
      {(wrinkles === 'underEye' || wrinkles === 'aged') && (
        <>
          <path d={`M ${lx - 3} ${headCy + 4} Q ${lx} ${headCy + 6} ${lx + 3} ${headCy + 4}`} />
          {!isProfileHead && <path d={`M ${rx - 3} ${headCy + 4} Q ${rx} ${headCy + 6} ${rx + 3} ${headCy + 4}`} />}
        </>
      )}
      {wrinkles === 'cheek' && !isProfileHead && (
        <>
          <path d={`M ${lx - 6} ${headCy - 1} L ${lx - 10} ${headCy - 3} M ${lx - 6} ${headCy + 1} L ${lx - 10} ${headCy + 2}`} />
          <path d={`M ${rx + 6} ${headCy - 1} L ${rx + 10} ${headCy - 3} M ${rx + 6} ${headCy + 1} L ${rx + 10} ${headCy + 2}`} />
        </>
      )}
    </g>
  );
};

/** Facial Hair (Mustache, Beard, Goatee, Stubble) */
export const renderFacialHair = (facialHair: FacialHairId, ctx: InkRenderCtx) => {
  const { ink, headCx, headCy, headOffsetX, headDir, isBackHead, isProfileHead } = ctx;
  if (facialHair === 'none' || isBackHead) return null;

  const mx = isProfileHead ? headCx + headDir * 14 : headCx + headOffsetX * 0.88;
  const my = headCy + 13;

  switch (facialHair) {
    case 'mustache':
      return (
        <path
          d={`M ${mx - 9} ${my + 1.5} C ${mx - 5} ${my - 2.5}, ${mx - 1} ${my - 2}, ${mx} ${my} C ${mx + 1} ${my - 2}, ${mx + 5} ${my - 2.5}, ${mx + 9} ${my + 1.5} Q ${mx} ${my + 3.5} ${mx - 9} ${my + 1.5} Z`}
          fill={ink}
        />
      );
    case 'handlebar':
      return (
        <path
          d={`M ${mx - 12} ${my - 1} Q ${mx - 11} ${my + 3.5} ${mx - 5} ${my + 1.5} Q ${mx} ${my + 1} ${mx} ${my} Q ${mx} ${my + 1} ${mx + 5} ${my + 1.5} Q ${mx + 11} ${my + 3.5} ${mx + 12} ${my - 1} Q ${mx + 9} ${my + 1} ${mx + 5} ${my - 1.5} Q ${mx} ${my - 2} ${mx} ${my - 1} Q ${mx} ${my - 2} ${mx - 5} ${my - 1.5} Q ${mx - 9} ${my + 1} ${mx - 12} ${my - 1} Z`}
          fill={ink}
        />
      );
    case 'goatee':
      return (
        <path
          d={`M ${mx - 6} ${my + 6} Q ${mx} ${my + 14} ${mx + 6} ${my + 6} Q ${mx} ${my + 8} ${mx - 6} ${my + 6} Z`}
          fill={ink}
        />
      );
    case 'chinstrap':
      return (
        <path
          d={`M ${headCx - 20} ${headCy + 6} Q ${headCx - 16} ${headCy + 26} ${mx} ${headCy + 27} Q ${headCx + 16} ${headCy + 26} ${headCx + 20} ${headCy + 6}`}
          fill="none"
          stroke={ink}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      );
    case 'beardFull':
      return (
        <path
          d={`M ${headCx - 21} ${headCy + 4}
              C ${headCx - 22} ${headCy + 22}, ${headCx - 10} ${headCy + 30}, ${mx} ${headCy + 30}
              C ${headCx + 10} ${headCy + 30}, ${headCx + 22} ${headCy + 22}, ${headCx + 21} ${headCy + 4}
              L ${headCx + 14} ${headCy + 11}
              Q ${mx} ${headCy + 10} ${headCx - 14} ${headCy + 11} Z`}
          fill={ink}
        />
      );
    case 'stubble':
      return (
        <g fill={ink} opacity="0.65">
          {[-12, -8, -4, 0, 4, 8, 12].map((dx) => (
            <circle key={dx} cx={mx + dx * 0.85} cy={headCy + 23 - Math.abs(dx) * 0.16} r="0.9" />
          ))}
          {[-9, -5, -1, 3, 7, 11].map((dx) => (
            <circle key={`b${dx}`} cx={mx + dx * 0.85} cy={headCy + 20 - Math.abs(dx) * 0.12} r="0.85" />
          ))}
        </g>
      );
  }
};

/** Glasses / Sunglasses */
export const renderGlasses = (glasses: GlassesId, ctx: InkRenderCtx) => {
  const { ink, headCx, headCy, headOffsetX, headDir, isBackHead, isProfileHead } = ctx;
  if (glasses === 'none' || isBackHead) return null;

  const eyeY = headCy - 1;
  const lx = isProfileHead ? headCx + headDir * 10 : headCx + headOffsetX * 0.9 - 8.5;
  const rx = isProfileHead ? null : headCx + headOffsetX * 0.9 + 8.5;

  if (isProfileHead) {
    const filled = glasses === 'sunglassesDark' || glasses === 'aviator';
    return (
      <g stroke={ink} strokeWidth={glasses === 'thickFrame' ? 2.6 : 2} fill={filled ? ink : 'none'}>
        <rect x={lx - 6} y={eyeY - 5.5} width="12" height="9.5" rx={glasses === 'roundWire' ? 5 : 2.2} />
        <line x1={headDir > 0 ? lx - 6 : lx + 6} y1={eyeY - 2} x2={headCx - headDir * 10} y2={eyeY - 2} />
      </g>
    );
  }

  const drawFrame = (cx: number) => {
    switch (glasses) {
      case 'classicRect':
        return <rect x={cx - 7.5} y={eyeY - 5.5} width="15" height="10" rx="2.2" fill="none" stroke={ink} strokeWidth="1.9" />;
      case 'thickFrame':
        return <rect x={cx - 8} y={eyeY - 6} width="16" height="11" rx="2.4" fill="none" stroke={ink} strokeWidth="3.1" />;
      case 'roundWire':
        return <circle cx={cx} cy={eyeY - 0.5} r="6.8" fill="none" stroke={ink} strokeWidth="1.6" />;
      case 'catEye':
        return (
          <path
            d={`M ${cx - 8} ${eyeY - 5.5} L ${cx + 8} ${eyeY - 4.5} Q ${cx + 7.5} ${eyeY + 4.5} ${cx} ${eyeY + 4.5} Q ${cx - 7.5} ${eyeY + 4.5} ${cx - 8} ${eyeY - 5.5} Z`}
            fill="none"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        );
      case 'sunglassesDark':
        return (
          <g>
            <rect x={cx - 8} y={eyeY - 5.5} width="16" height="10.5" rx="3" fill={ink} stroke={ink} strokeWidth="1.6" />
            <line x1={cx - 4.5} y1={eyeY - 3} x2={cx - 1.5} y2={eyeY + 2} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
          </g>
        );
      case 'aviator':
        return (
          <g>
            <path
              d={`M ${cx - 7.5} ${eyeY - 4.5} Q ${cx} ${eyeY - 6} ${cx + 7.5} ${eyeY - 4.5} C ${cx + 8.5} ${eyeY + 3}, ${cx + 4} ${eyeY + 6.5}, ${cx} ${eyeY + 6} C ${cx - 4} ${eyeY + 6.5}, ${cx - 8.5} ${eyeY + 3}, ${cx - 7.5} ${eyeY - 4.5} Z`}
              fill={ink}
              stroke={ink}
              strokeWidth="1.6"
            />
            <line x1={cx - 4} y1={eyeY - 2} x2={cx - 1} y2={eyeY + 2} stroke="#FFFFFF" strokeWidth="1" opacity="0.6" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <g>
      {drawFrame(lx)}
      {rx !== null && drawFrame(rx)}
      {rx !== null && (
        <line
          x1={lx + 7.5}
          y1={eyeY - 2}
          x2={rx - 7.5}
          y2={eyeY - 2}
          stroke={ink}
          strokeWidth={glasses === 'thickFrame' ? 2.8 : 1.8}
        />
      )}
    </g>
  );
};

/** Helper to draw sculpted tapered limb segment (arm or leg) with crisp outline */
const Limb = ({
  d,
  outerW,
  innerW,
  ink,
  fill,
}: {
  d: string;
  outerW: number;
  innerW: number;
  ink: string;
  fill: string;
}) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={d} stroke={ink} strokeWidth={outerW} />
    <path d={d} stroke={fill} strokeWidth={innerW} />
  </g>
);

/** Crisp hand with thumb silhouette (no plain circle hands!) */
const Hand = ({
  x,
  y,
  angle = 0,
  ink,
  paper,
  flip = false,
}: {
  x: number;
  y: number;
  angle?: number;
  ink: string;
  paper: string;
  flip?: boolean;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${flip ? -1 : 1} 1)`}>
    <path
      d="M -4 -5 C -6 0, -5 9, -1 12 C 3 13, 6 9, 6 3 L 7.5 -1 Q 6 -4 3.5 -2 L 3 -5 Z"
      fill={paper}
      stroke={ink}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <line x1="-1.5" y1="6" x2="-1.5" y2="10.5" stroke={ink} strokeWidth="1" strokeLinecap="round" />
    <line x1="1.5" y1="6" x2="1.5" y2="10.5" stroke={ink} strokeWidth="1" strokeLinecap="round" />
  </g>
);

/** Crisp Shoe (loafer / sneaker / flat) */
const Shoe = ({
  x,
  y,
  dir = 1,
  dark = false,
  ink,
  paper,
}: {
  x: number;
  y: number;
  dir?: number;
  dark?: boolean;
  ink: string;
  paper: string;
}) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    <path
      d="M -10 -7 L -11 6 Q -6 10 2 10 L 20 9 Q 25 8 24 4 C 22 0, 12 -1, 6 -7 Z"
      fill={dark ? ink : paper}
      stroke={ink}
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path
      d="M -11 6 L 23 6"
      stroke={dark ? paper : ink}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path d="M 3 -2 L 10 -1" stroke={dark ? paper : ink} strokeWidth="1.1" strokeLinecap="round" />
  </g>
);

/** Helper for tapered closed polygon limb/trouser curves */
const drawSleeveCap = (
  x: number,
  y: number,
  r: number,
  ink: string,
  fill: string,
  sameAsTorso: boolean
) => (
  <circle
    cx={x}
    cy={y}
    r={r}
    fill={fill}
    stroke={sameAsTorso ? 'none' : ink}
    strokeWidth={sameAsTorso ? 0 : 2.1}
  />
);

/** Seamless shoulder/arm joint pass for unified garments (no exposed joint seams!) */
export const renderSeamlessArms = (
  arms: ArmStyleId,
  ctx: InkRenderCtx,
  layer: 'outline' | 'fill' | 'front'
) => {
  const { ink, paper, torsoCx, shoulderY, halfShoulder, sleeveFill, isDressTop } = ctx;
  if (arms === 'none') return null;

  const ls = torsoCx - halfShoulder + 5;
  const rs = torsoCx + halfShoulder - 5;
  const ay = shoulderY + 12;
  const armFill = isDressTop ? paper : sleeveFill;
  const outerW = isDressTop ? 16 : 20.5;
  const innerW = isDressTop ? 11.8 : 16;

  const strokeArm = (d: string) =>
    layer === 'outline' ? (
      <path d={d} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" strokeLinejoin="round" />
    ) : layer === 'fill' ? (
      <path d={d} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" strokeLinejoin="round" />
    ) : null;

  // For white/bare sleeve cuffs on long garments, draw crisp subtle cuff line
  const cuff = (x1: number, y1: number, x2: number, y2: number) =>
    !isDressTop && layer === 'front' ? (
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    ) : null;

  if (arms === 'strut') {
    const ld = `M ${ls} ${ay} Q ${ls - 9} ${ay + 34} ${ls - 12} ${ay + 62} L ${ls - 14} ${ay + 120}`;
    const rd = `M ${rs} ${ay} Q ${rs + 10} ${ay + 32} ${rs + 9} ${ay + 56} L ${rs - 2} ${ay + 110}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            {cuff(ls - 20, ay + 116, ls - 7, ay + 116)}
            {cuff(rs - 9, ay + 106, rs + 5, ay + 106)}
            <Hand x={ls - 14} y={ay + 127} angle={6} ink={ink} paper={paper} />
            <Hand x={rs - 3} y={ay + 117} angle={-10} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'hip') {
    const ld = `M ${ls} ${ay} L ${ls - 26} ${ay + 46} L ${ls - 5} ${ay + 92}`;
    const rd = `M ${rs} ${ay} Q ${rs + 12} ${ay + 34} ${rs + 13} ${ay + 62} L ${rs + 10} ${ay + 118}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <Hand x={ls - 3} y={ay + 96} angle={-28} ink={ink} paper={paper} />
            <Hand x={rs + 10} y={ay + 124} angle={-4} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'crossed') {
    const ld = `M ${ls} ${ay} L ${ls - 11} ${ay + 52} L ${torsoCx + 24} ${ay + 48}`;
    const rd = `M ${rs} ${ay} L ${rs + 11} ${ay + 54} L ${torsoCx - 24} ${ay + 50}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            {/* Crisp forearm overlap shadow lines so crossed arms read sharply */}
            <path d={`M ${ls - 11} ${ay + 52} L ${torsoCx + 24} ${ay + 48}`} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" />
            <path d={`M ${ls - 11} ${ay + 52} L ${torsoCx + 24} ${ay + 48}`} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" />
            <path d={`M ${rs + 11} ${ay + 54} L ${torsoCx - 24} ${ay + 50}`} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" />
            <path d={`M ${rs + 11} ${ay + 54} L ${torsoCx - 24} ${ay + 50}`} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" />
            <Hand x={torsoCx - 28} y={ay + 50} angle={75} ink={ink} paper={paper} />
            <Hand x={torsoCx + 28} y={ay + 48} angle={-75} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'wave') {
    const ld = `M ${ls} ${ay} L ${ls - 12} ${ay + 62} L ${ls - 10} ${ay + 118}`;
    const rd = `M ${rs} ${ay} L ${rs + 32} ${ay - 12} L ${rs + 38} ${ay - 68}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <Hand x={ls - 10} y={ay + 124} angle={4} ink={ink} paper={paper} />
            <g transform={`translate(${rs + 38} ${ay - 76})`}>
              <path d="M -6 8 C -8 2, -9 -8, -6 -10 Q -4 -10 -3 -4 L -1 -12 Q 1 -13 2 -4 L 4 -11 Q 6 -11 6 -3 L 9 -6 Q 11 -5 8 2 C 7 7, 3 10, -6 8 Z" fill={paper} stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
            </g>
          </>
        )}
      </g>
    );
  }

  if (arms === 'point') {
    const ld = `M ${ls} ${ay} L ${ls - 24} ${ay + 44} L ${ls - 4} ${ay + 88}`;
    const rd = `M ${rs} ${ay} L ${rs + 42} ${ay + 4} L ${rs + 76} ${ay - 4}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <Hand x={ls - 2} y={ay + 92} angle={-22} ink={ink} paper={paper} />
            <g transform={`translate(${rs + 82} ${ay - 5})`}>
              <path d="M -4 -5 L 14 -5 Q 17 -3 14 0 L 4 0 L 5 7 Q 0 10 -4 5 Z" fill={paper} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            </g>
          </>
        )}
      </g>
    );
  }

  if (arms === 'explain') {
    const ld = `M ${ls} ${ay} L ${ls - 22} ${ay + 46} L ${ls - 38} ${ay + 18}`;
    const rd = `M ${rs} ${ay} L ${rs + 22} ${ay + 46} L ${rs + 40} ${ay + 22}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <Hand x={ls - 42} y={ay + 10} angle={-150} ink={ink} paper={paper} />
            <Hand x={rs + 44} y={ay + 14} angle={150} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'think') {
    const ld = `M ${ls} ${ay} L ${ls - 10} ${ay + 52} L ${torsoCx + 24} ${ay + 56}`;
    const rd = `M ${rs} ${ay} L ${rs + 16} ${ay + 42} L ${ctx.headCx + 8} ${ctx.headCy + 28}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <path d={`M ${rs + 16} ${ay + 42} L ${ctx.headCx + 8} ${ctx.headCy + 28}`} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" />
            <path d={`M ${rs + 16} ${ay + 42} L ${ctx.headCx + 8} ${ctx.headCy + 28}`} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" />
            <Hand x={ctx.headCx + 8} y={ctx.headCy + 28} angle={-165} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'phone') {
    const ld = `M ${ls} ${ay} L ${ls - 6} ${ay + 48} L ${torsoCx + 18} ${ay + 26}`;
    const rd = `M ${rs} ${ay} L ${rs + 10} ${ay + 44} L ${torsoCx + 26} ${ay + 26}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <path d={`M ${ls - 6} ${ay + 48} L ${torsoCx + 18} ${ay + 26}`} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" />
            <path d={`M ${ls - 6} ${ay + 48} L ${torsoCx + 18} ${ay + 26}`} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" />
            <path d={`M ${rs + 10} ${ay + 44} L ${torsoCx + 26} ${ay + 26}`} fill="none" stroke={ink} strokeWidth={outerW} strokeLinecap="round" />
            <path d={`M ${rs + 10} ${ay + 44} L ${torsoCx + 26} ${ay + 26}`} fill="none" stroke={armFill} strokeWidth={innerW} strokeLinecap="round" />
            <rect x={torsoCx + 18} y={ay + 2} width="16" height="28" rx="3" fill={ink} stroke={ink} strokeWidth="2" transform={`rotate(12 ${torsoCx + 26} ${ay + 16})`} />
            <rect x={torsoCx + 20} y={ay + 5} width="12" height="21" rx="1.5" fill={paper} transform={`rotate(12 ${torsoCx + 26} ${ay + 16})`} />
            <Hand x={torsoCx + 20} y={ay + 26} angle={-120} ink={ink} paper={paper} />
          </>
        )}
      </g>
    );
  }

  if (arms === 'pocket') {
    const ld = `M ${ls} ${ay} L ${ls - 15} ${ay + 52} L ${torsoCx - 22} ${ay + 112}`;
    const rd = `M ${rs} ${ay} L ${rs + 15} ${ay + 52} L ${torsoCx + 22} ${ay + 112}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
      </g>
    );
  }

  if (arms === 'run') {
    const ld = `M ${ls} ${ay} L ${ls - 28} ${ay + 20} L ${ls - 42} ${ay - 20}`;
    const rd = `M ${rs} ${ay} L ${rs + 28} ${ay + 24} L ${rs + 44} ${ay - 16}`;
    return (
      <g>
        {layer === 'outline' && (
          <>
            <path d={ld} fill="none" stroke={ink} strokeWidth={17.5} strokeLinecap="round" strokeLinejoin="round" />
            <path d={rd} fill="none" stroke={ink} strokeWidth={17.5} strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {layer === 'fill' && (
          <>
            <path d={ld} fill="none" stroke={paper} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
            <path d={rd} fill="none" stroke={paper} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {layer === 'front' && (
          <>
            <Hand x={ls - 44} y={ay - 26} angle={-165} ink={ink} paper={paper} />
            <Hand x={rs + 46} y={ay - 22} angle={165} ink={ink} paper={paper} flip />
          </>
        )}
      </g>
    );
  }

  if (arms === 'peace') {
    // Trixcy's signature pose: left hand on hip, right hand flashing a crisp V-sign beside head
    const ld = `M ${ls} ${ay} L ${ls - 25} ${ay + 44} L ${ls - 4} ${ay + 90}`;
    const rd = `M ${rs} ${ay} L ${rs + 28} ${ay + 12} L ${rs + 40} ${ay - 44}`;
    return (
      <g>
        {strokeArm(ld)}
        {strokeArm(rd)}
        {layer === 'front' && (
          <>
            <Hand x={ls - 2} y={ay + 95} angle={-24} ink={ink} paper={paper} />
            <g transform={`translate(${rs + 40} ${ay - 54})`}>
              {/* Crisp Peace / V-sign fingers */}
              <path
                d="M -6 8 C -8 2, -6 -3, -3 -3 L -8 -17 Q -6 -20 -3 -18 L 0 -5 L 3 -18 Q 6 -20 8 -17 L 3 -3 C 7 -2, 9 2, 7 8 C 5 11, -4 11, -6 8 Z"
                fill={paper}
                stroke={ink}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </g>
          </>
        )}
      </g>
    );
  }

  // Relaxed arms
  const ld = `M ${ls} ${ay} Q ${ls - 12} ${ay + 36} ${ls - 11} ${ay + 62} L ${ls - 9} ${ay + 120}`;
  const rd = `M ${rs} ${ay} Q ${rs + 12} ${ay + 36} ${rs + 11} ${ay + 62} L ${rs + 9} ${ay + 120}`;
  return (
    <g>
      {strokeArm(ld)}
      {strokeArm(rd)}
      {layer === 'front' && (
        <>
          <Hand x={ls - 9} y={ay + 126} angle={2} ink={ink} paper={paper} />
          <Hand x={rs + 9} y={ay + 126} angle={-2} ink={ink} paper={paper} flip />
        </>
      )}
    </g>
  );
};

/** Backwards-compatible wrapper for isolated arm thumbnails */
export const renderArms = (arms: ArmStyleId, ctx: InkRenderCtx) => (
  <g>
    {renderSeamlessArms(arms, ctx, 'outline')}
    {renderSeamlessArms(arms, ctx, 'fill')}
    {renderSeamlessArms(arms, ctx, 'front')}
  </g>
);

/** Legs / Bottoms — Unified closed trouser silhouettes (zero exposed hip/waist joints!) */
export const renderLegs = (legs: LegStyleId, ctx: InkRenderCtx) => {
  const { ink, paper, torsoCx, waistY, hipY, isKid } = ctx;
  if (legs === 'none') return null;

  const topY = waistY + 2; // tucks cleanly inside the garment hem!
  const crotchY = hipY + 34;
  const kneeY = isKid ? 395 : 390;
  const ankleY = isKid ? 488 : 494;
  const isDark =
    legs === 'standBlack' || legs === 'strutBlack' || legs === 'walkBlack' || legs === 'sitBlack';
  const pantsFill = isDark ? ink : paper;
  const seamCol = isDark ? paper : ink;
  const shoeDark = isDark || legs === 'runShorts' || legs === 'dressLegs';

  const renderSkirt = (darkSkirt: boolean) => (
    <path
      d={`M ${torsoCx - 29} ${waistY - 2}
          L ${torsoCx + 29} ${waistY - 2}
          Q ${torsoCx + 38} ${waistY + 56} ${torsoCx + 42} ${waistY + 98}
          Q ${torsoCx} ${waistY + 108} ${torsoCx - 42} ${waistY + 98}
          Q ${torsoCx - 38} ${waistY + 56} ${torsoCx - 29} ${waistY - 2} Z`}
      fill={darkSkirt ? ink : paper}
      stroke={ink}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
  );

  if (legs === 'strutWhite' || legs === 'strutBlack') {
    return (
      <g>
        {/* Back leg shoe */}
        <Shoe x={torsoCx + 22} y={ankleY - 2} dir={-0.95} dark={false} ink={ink} paper={paper} />
        {/* Front leg shoe */}
        <Shoe x={torsoCx - 10} y={ankleY + 2} dir={-1} dark={shoeDark} ink={ink} paper={paper} />
        {/* Single unified pelvis-to-ankle trousers silhouette */}
        <path
          d={`M ${torsoCx - 30} ${topY}
              L ${torsoCx + 30} ${topY}
              Q ${torsoCx + 42} ${kneeY - 26} ${torsoCx + 38} ${ankleY - 6}
              L ${torsoCx + 16} ${ankleY - 6}
              Q ${torsoCx + 16} ${kneeY - 8} ${torsoCx + 2} ${crotchY + 8}
              Q ${torsoCx - 4} ${kneeY - 12} ${torsoCx + 6} ${ankleY - 2}
              L ${torsoCx - 18} ${ankleY - 2}
              Q ${torsoCx - 36} ${kneeY - 10} ${torsoCx - 30} ${topY} Z`}
          fill={pantsFill}
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Crisp ink fold & center seam */}
        <path d={`M ${torsoCx + 2} ${topY + 10} L ${torsoCx + 2} ${crotchY + 8}`} stroke={seamCol} strokeWidth="1.4" opacity="0.5" />
        <path d={`M ${torsoCx - 20} ${kneeY - 12} Q ${torsoCx - 12} ${kneeY - 8} ${torsoCx - 10} ${kneeY - 2}`} fill="none" stroke={seamCol} strokeWidth="1.4" opacity="0.55" />
      </g>
    );
  }

  if (legs === 'walkWhite' || legs === 'walkBlack') {
    return (
      <g>
        <Shoe x={torsoCx - 48} y={ankleY + 2} dir={-1} dark={shoeDark} ink={ink} paper={paper} />
        <Shoe x={torsoCx + 42} y={ankleY + 2} dir={1} dark={shoeDark} ink={ink} paper={paper} />
        <path
          d={`M ${torsoCx - 30} ${topY}
              L ${torsoCx + 30} ${topY}
              Q ${torsoCx + 42} ${kneeY} ${torsoCx + 52} ${ankleY - 2}
              L ${torsoCx + 31} ${ankleY - 2}
              Q ${torsoCx + 18} ${kneeY + 6} ${torsoCx} ${crotchY + 6}
              Q ${torsoCx - 18} ${kneeY + 6} ${torsoCx - 33} ${ankleY - 2}
              L ${torsoCx - 54} ${ankleY - 2}
              Q ${torsoCx - 44} ${kneeY} ${torsoCx - 30} ${topY} Z`}
          fill={pantsFill}
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <line x1={torsoCx} y1={topY + 8} x2={torsoCx} y2={crotchY + 6} stroke={seamCol} strokeWidth="1.4" opacity="0.5" />
      </g>
    );
  }

  if (legs === 'runShorts' || legs === 'runPants') {
    const f = legs === 'runShorts' ? paper : pantsFill;
    return (
      <g>
        <Shoe x={torsoCx - 76} y={kneeY - 40} dir={-0.9} dark={true} ink={ink} paper={paper} />
        <Shoe x={torsoCx + 26} y={ankleY - 8} dir={1} dark={true} ink={ink} paper={paper} />
        <Limb d={`M ${torsoCx - 12} ${topY + 20} L ${torsoCx - 38} ${kneeY - 16} L ${torsoCx - 72} ${kneeY - 38}`} outerW={21} innerW={16.5} ink={ink} fill={f} />
        <Limb d={`M ${torsoCx + 12} ${topY + 20} L ${torsoCx + 38} ${kneeY - 22} L ${torsoCx + 24} ${ankleY - 12}`} outerW={21} innerW={16.5} ink={ink} fill={f} />
        {legs === 'runShorts' && (
          <path
            d={`M ${torsoCx - 30} ${waistY - 4} L ${torsoCx + 30} ${waistY - 4} L ${torsoCx + 39} ${waistY + 58} L ${torsoCx + 5} ${waistY + 58} L ${torsoCx} ${waistY + 34} L ${torsoCx - 5} ${waistY + 58} L ${torsoCx - 39} ${waistY + 58} Z`}
            fill={ink}
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        )}
      </g>
    );
  }

  if (legs === 'sitWhite' || legs === 'sitBlack') {
    return (
      <g>
        <Shoe x={torsoCx + 26} y={ankleY - 18} dir={1} dark={shoeDark} ink={ink} paper={paper} />
        <Shoe x={torsoCx + 50} y={ankleY - 18} dir={1} dark={shoeDark} ink={ink} paper={paper} />
        <path
          d={`M ${torsoCx - 28} ${topY}
              L ${torsoCx + 26} ${topY}
              L ${torsoCx + 62} ${hipY + 24}
              L ${torsoCx + 59} ${ankleY - 20}
              L ${torsoCx + 36} ${ankleY - 20}
              L ${torsoCx + 36} ${hipY + 38}
              L ${torsoCx + 36} ${ankleY - 20}
              L ${torsoCx + 14} ${ankleY - 20}
              L ${torsoCx + 14} ${hipY + 42}
              L ${torsoCx - 28} ${hipY + 24} Z`}
          fill={pantsFill}
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path d={`M ${torsoCx + 36} ${hipY + 38} L ${torsoCx + 36} ${ankleY - 20}`} stroke={seamCol} strokeWidth="1.6" />
      </g>
    );
  }

  if (legs === 'skirtWhite' || legs === 'skirtBlack' || legs === 'dressLegs') {
    return (
      <g>
        <Shoe x={torsoCx - 19} y={ankleY + 2} dir={-0.85} dark={true} ink={ink} paper={paper} />
        <Shoe x={torsoCx + 19} y={ankleY + 2} dir={0.85} dark={true} ink={ink} paper={paper} />
        {/* Delicate tapered human legs emerging cleanly beneath skirt/dress */}
        <path
          d={`M ${torsoCx - 22} ${waistY + 72} L ${torsoCx - 8} ${waistY + 72} Q ${torsoCx - 9} ${kneeY} ${torsoCx - 12} ${ankleY - 2} L ${torsoCx - 24} ${ankleY - 2} Q ${torsoCx - 25} ${kneeY} ${torsoCx - 22} ${waistY + 72} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d={`M ${torsoCx + 8} ${waistY + 72} L ${torsoCx + 22} ${waistY + 72} Q ${torsoCx + 25} ${kneeY} ${torsoCx + 24} ${ankleY - 2} L ${torsoCx + 12} ${ankleY - 2} Q ${torsoCx + 9} ${kneeY} ${torsoCx + 8} ${waistY + 72} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {legs === 'skirtWhite' && renderSkirt(false)}
        {legs === 'skirtBlack' && renderSkirt(true)}
      </g>
    );
  }

  if (legs === 'trixcyWide') {
    // High-waisted wide-leg studio trousers with crisp cuff fold & chunky editorial sneakers
    return (
      <g>
        {/* Chunky studio sneakers */}
        <path
          d={`M ${torsoCx - 12} ${ankleY - 4} L ${torsoCx - 48} ${ankleY + 2} Q ${torsoCx - 54} ${ankleY + 12} ${torsoCx - 46} ${ankleY + 15} L ${torsoCx - 10} ${ankleY + 15} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1={torsoCx - 47} y1={ankleY + 10} x2={torsoCx - 11} y2={ankleY + 10} stroke={ink} strokeWidth="1.8" />
        <path
          d={`M ${torsoCx + 12} ${ankleY - 4} L ${torsoCx + 48} ${ankleY + 2} Q ${torsoCx + 54} ${ankleY + 12} ${torsoCx + 46} ${ankleY + 15} L ${torsoCx + 10} ${ankleY + 15} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1={torsoCx + 11} y1={ankleY + 10} x2={torsoCx + 47} y2={ankleY + 10} stroke={ink} strokeWidth="1.8" />
        {/* Single unified wide-leg trouser silhouette (zero exposed waist/hip seams!) */}
        <path
          d={`M ${torsoCx - 31} ${topY}
              L ${torsoCx + 31} ${topY}
              Q ${torsoCx + 42} ${kneeY} ${torsoCx + 41} ${ankleY - 1}
              L ${torsoCx + 9} ${ankleY - 1}
              Q ${torsoCx + 8} ${kneeY} ${torsoCx + 2} ${crotchY + 4}
              Q ${torsoCx} ${crotchY} ${torsoCx - 2} ${crotchY + 4}
              Q ${torsoCx - 8} ${kneeY} ${torsoCx - 9} ${ankleY - 1}
              L ${torsoCx - 41} ${ankleY - 1}
              Q ${torsoCx - 42} ${kneeY} ${torsoCx - 31} ${topY} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Crisp tailoring pleats, slant pockets & wide hem cuffs */}
        <line x1={torsoCx} y1={topY + 8} x2={torsoCx} y2={crotchY + 1} stroke={ink} strokeWidth="1.4" opacity="0.55" />
        <path d={`M ${torsoCx - 29} ${topY + 10} Q ${torsoCx - 24} ${topY + 26} ${torsoCx - 17} ${topY + 34}`} fill="none" stroke={ink} strokeWidth="1.4" />
        <path d={`M ${torsoCx + 29} ${topY + 10} Q ${torsoCx + 24} ${topY + 26} ${torsoCx + 17} ${topY + 34}`} fill="none" stroke={ink} strokeWidth="1.4" />
        <line x1={torsoCx - 40} y1={ankleY - 11} x2={torsoCx - 10} y2={ankleY - 11} stroke={ink} strokeWidth="1.5" opacity="0.5" />
        <line x1={torsoCx + 10} y1={ankleY - 11} x2={torsoCx + 40} y2={ankleY - 11} stroke={ink} strokeWidth="1.5" opacity="0.5" />
      </g>
    );
  }

  // Stand straight — SINGLE unified pelvis-to-ankle trousers silhouette!
  return (
    <g>
      <Shoe x={torsoCx - 21} y={ankleY + 2} dir={-0.95} dark={shoeDark} ink={ink} paper={paper} />
      <Shoe x={torsoCx + 21} y={ankleY + 2} dir={0.95} dark={shoeDark} ink={ink} paper={paper} />
      <path
        d={`M ${torsoCx - 30} ${topY}
            L ${torsoCx + 30} ${topY}
            Q ${torsoCx + 33} ${kneeY} ${torsoCx + 30} ${ankleY - 2}
            L ${torsoCx + 10} ${ankleY - 2}
            Q ${torsoCx + 8} ${kneeY} ${torsoCx + 3} ${crotchY + 4}
            Q ${torsoCx} ${crotchY} ${torsoCx - 3} ${crotchY + 4}
            Q ${torsoCx - 8} ${kneeY} ${torsoCx - 10} ${ankleY - 2}
            L ${torsoCx - 30} ${ankleY - 2}
            Q ${torsoCx - 33} ${kneeY} ${torsoCx - 30} ${topY} Z`}
        fill={pantsFill}
        stroke={ink}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      {/* Crisp subtle fly seam & hem cuffs */}
      <line x1={torsoCx} y1={topY + 10} x2={torsoCx} y2={crotchY + 2} stroke={seamCol} strokeWidth="1.4" opacity="0.45" />
      <line x1={torsoCx - 29} y1={ankleY - 8} x2={torsoCx - 11} y2={ankleY - 8} stroke={seamCol} strokeWidth="1.2" opacity="0.45" />
      <line x1={torsoCx + 11} y1={ankleY - 8} x2={torsoCx + 29} y2={ankleY - 8} stroke={seamCol} strokeWidth="1.2" opacity="0.45" />
    </g>
  );
};

/** Helper to compute the outer torso shape path */
const getTorsoPath = (top: TopStyleId, ctx: InkRenderCtx) => {
  const { torsoCx, shoulderY, waistY, halfShoulder, halfWaist, bodyShift } = ctx;
  const fx = torsoCx + bodyShift * 8;

  if (top === 'dressBlack' || top === 'dressWhite') {
    return `M ${torsoCx - halfShoulder + 5} ${shoulderY + 2}
      Q ${torsoCx} ${shoulderY - 8} ${torsoCx + halfShoulder - 5} ${shoulderY + 2}
      L ${torsoCx + halfWaist - 4} ${waistY - 4}
      Q ${torsoCx + halfWaist + 14} ${waistY + 62} ${torsoCx + halfWaist + 10} ${waistY + 94}
      Q ${torsoCx} ${waistY + 104} ${torsoCx - halfWaist - 10} ${waistY + 94}
      Q ${torsoCx - halfWaist - 14} ${waistY + 62} ${torsoCx - halfWaist + 4} ${waistY - 4} Z`;
  }
  if (top === 'suitBlack' || top === 'suitWhite') {
    return `M ${torsoCx - halfShoulder} ${shoulderY + 5}
      Q ${torsoCx - halfShoulder + 10} ${shoulderY - 9} ${torsoCx} ${shoulderY - 8}
      Q ${torsoCx + halfShoulder - 10} ${shoulderY - 9} ${torsoCx + halfShoulder} ${shoulderY + 5}
      L ${torsoCx + halfWaist + 2} ${waistY + 4}
      L ${torsoCx + halfWaist + 5} ${waistY + 42}
      Q ${fx} ${waistY + 48} ${torsoCx - halfWaist - 5} ${waistY + 42}
      L ${torsoCx - halfWaist - 2} ${waistY + 4} Z`;
  }
  if (top === 'vestBlack') {
    return `M ${torsoCx - halfShoulder + 1} ${shoulderY + 4}
      Q ${torsoCx} ${shoulderY - 8} ${torsoCx + halfShoulder - 1} ${shoulderY + 4}
      L ${torsoCx + halfWaist} ${waistY + 8}
      L ${fx} ${waistY + 18}
      L ${torsoCx - halfWaist} ${waistY + 8} Z`;
  }
  if (top === 'trixcyJacket') {
    // Tailored cropped studio jacket silhouette
    return `M ${torsoCx - halfShoulder} ${shoulderY + 5}
      Q ${torsoCx - halfShoulder + 10} ${shoulderY - 9} ${torsoCx} ${shoulderY - 8}
      Q ${torsoCx + halfShoulder - 10} ${shoulderY - 9} ${torsoCx + halfShoulder} ${shoulderY + 5}
      L ${torsoCx + halfWaist + 4} ${waistY + 6}
      Q ${fx} ${waistY + 12} ${torsoCx - halfWaist - 4} ${waistY + 6} Z`;
  }
  return `M ${torsoCx - halfShoulder} ${shoulderY + 4}
    Q ${torsoCx} ${shoulderY - 8} ${torsoCx + halfShoulder} ${shoulderY + 4}
    L ${torsoCx + halfWaist + 1} ${waistY + 16}
    Q ${torsoCx} ${waistY + 21} ${torsoCx - halfWaist - 1} ${waistY + 16} Z`;
};

const getTopFill = (top: TopStyleId, ctx: InkRenderCtx) => {
  const isDark =
    top === 'dressBlack' ||
    top === 'suitBlack' ||
    top === 'vestBlack' ||
    top === 'tshirtBlack' ||
    top === 'sweaterBlack' ||
    top === 'hoodieBlack' ||
    top === 'trixcyJacket';
  return isDark ? ctx.ink : ctx.paper;
};

/** Torso interior graphic details (lapels, ties, collars, buttons, pockets) */
export const renderTopDetails = (top: TopStyleId, ctx: InkRenderCtx) => {
  const { ink, paper, torsoCx, shoulderY, waistY, bodyShift, isBackBody } = ctx;
  const fx = torsoCx + bodyShift * 8;
  if (isBackBody) return null;

  if (top === 'dressBlack' || top === 'dressWhite') {
    const dCol = top === 'dressBlack' ? paper : ink;
    return <path d={`M ${fx - 12} ${shoulderY - 2} Q ${fx} ${shoulderY + 16} ${fx + 12} ${shoulderY - 2}`} fill="none" stroke={dCol} strokeWidth="1.6" />;
  }

  if (top === 'suitBlack' || top === 'suitWhite') {
    const lineCol = top === 'suitBlack' ? paper : ink;
    return (
      <g>
        <path d={`M ${fx - 13} ${shoulderY - 6} L ${fx} ${shoulderY + 64} L ${fx + 13} ${shoulderY - 6} Z`} fill={paper} stroke={ink} strokeWidth="1.8" />
        <polygon points={`${fx - 3.2},${shoulderY + 6} ${fx + 3.2},${shoulderY + 6} ${fx + 5},${shoulderY + 54} ${fx},${shoulderY + 64} ${fx - 5},${shoulderY + 54}`} fill={ink} />
        <path d={`M ${fx - 13} ${shoulderY - 6} L ${fx - 5} ${shoulderY + 10} L ${fx} ${shoulderY + 3} L ${fx + 5} ${shoulderY + 10} L ${fx + 13} ${shoulderY - 6}`} fill={paper} stroke={ink} strokeWidth="1.6" />
        <path d={`M ${fx - 14} ${shoulderY - 4} L ${fx - 24} ${shoulderY + 18} L ${fx - 14} ${shoulderY + 28} L ${fx} ${shoulderY + 64}`} fill="none" stroke={lineCol} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M ${fx + 14} ${shoulderY - 4} L ${fx + 24} ${shoulderY + 18} L ${fx + 14} ${shoulderY + 28} L ${fx} ${shoulderY + 64}`} fill="none" stroke={lineCol} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx={fx} cy={shoulderY + 78} r="2.2" fill={lineCol} />
        <circle cx={fx} cy={shoulderY + 98} r="2.2" fill={lineCol} />
        <path d={`M ${fx + 14} ${shoulderY + 42} L ${fx + 27} ${shoulderY + 42}`} stroke={lineCol} strokeWidth="1.8" />
      </g>
    );
  }

  if (top === 'vestBlack') {
    return (
      <g>
        <path d={`M ${fx - 13} ${shoulderY - 4} L ${fx} ${shoulderY + 52} L ${fx + 13} ${shoulderY - 4} Z`} fill={paper} stroke={ink} strokeWidth="1.8" />
        <path d={`M ${fx - 13} ${shoulderY - 4} L ${fx - 5} ${shoulderY + 11} L ${fx} ${shoulderY + 4} L ${fx + 5} ${shoulderY + 11} L ${fx + 13} ${shoulderY - 4}`} fill={paper} stroke={ink} strokeWidth="1.5" />
        <circle cx={fx} cy={shoulderY + 68} r="2.1" fill={paper} />
        <circle cx={fx} cy={shoulderY + 86} r="2.1" fill={paper} />
        <circle cx={fx} cy={shoulderY + 104} r="2.1" fill={paper} />
      </g>
    );
  }

  if (top === 'shirtWhite' || top === 'blouseWhite') {
    return (
      <g>
        <path d={`M ${fx - 12} ${shoulderY - 4} L ${fx - 5} ${shoulderY + 12} L ${fx} ${shoulderY + 4} L ${fx + 5} ${shoulderY + 12} L ${fx + 12} ${shoulderY - 4}`} fill={paper} stroke={ink} strokeWidth="1.8" />
        {top === 'shirtWhite' ? (
          <>
            <line x1={fx} y1={shoulderY + 4} x2={fx} y2={waistY + 14} stroke={ink} strokeWidth="1.5" />
            {[28, 52, 76, 100].map((dy) => (
              <circle key={dy} cx={fx} cy={shoulderY + dy} r="1.6" fill={ink} />
            ))}
          </>
        ) : (
          <path d={`M ${fx - 12} ${shoulderY + 2} Q ${fx} ${shoulderY + 22} ${fx + 12} ${shoulderY + 2}`} fill="none" stroke={ink} strokeWidth="1.6" />
        )}
      </g>
    );
  }

  const isDark = top === 'tshirtBlack' || top === 'sweaterBlack' || top === 'hoodieBlack';
  const detCol = isDark ? paper : ink;
  if (top === 'sweaterBlack') {
    return <rect x={torsoCx - 12} y={shoulderY - 12} width="24" height="14" rx="4" fill={ink} stroke={ink} strokeWidth="1.8" />;
  }
  if (top === 'hoodieBlack') {
    return (
      <g stroke={detCol} strokeWidth="1.5" fill="none">
        <path d={`M ${fx - 16} ${shoulderY - 5} Q ${fx} ${shoulderY + 10} ${fx + 16} ${shoulderY - 5}`} strokeWidth="2" />
        <line x1={fx - 6} y1={shoulderY + 4} x2={fx - 6} y2={shoulderY + 34} />
        <line x1={fx + 6} y1={shoulderY + 4} x2={fx + 6} y2={shoulderY + 34} />
        <path d={`M ${fx - 20} ${waistY - 14} L ${fx + 20} ${waistY - 14} L ${fx + 16} ${waistY + 6} L ${fx - 16} ${waistY + 6} Z`} />
        <line x1={torsoCx - ctx.halfWaist} y1={waistY + 12} x2={torsoCx + ctx.halfWaist} y2={waistY + 12} strokeWidth="1.2" opacity="0.6" />
      </g>
    );
  }
  if (top === 'trixcyJacket') {
    return (
      <g>
        {/* Crisp white inner tee panel */}
        <path
          d={`M ${fx - 13} ${shoulderY - 4} L ${fx - 9} ${waistY + 8} L ${fx + 9} ${waistY + 8} L ${fx + 13} ${shoulderY - 4} Z`}
          fill={paper}
          stroke={ink}
          strokeWidth="1.6"
        />
        <path
          d={`M ${fx - 11} ${shoulderY - 2} Q ${fx} ${shoulderY + 12} ${fx + 11} ${shoulderY - 2}`}
          fill="none"
          stroke={ink}
          strokeWidth="1.6"
        />
        {/* Jacket lapel collars & diagonal pockets */}
        <path
          d={`M ${fx - 13} ${shoulderY - 4} L ${fx - 23} ${shoulderY + 22} L ${fx - 12} ${shoulderY + 30} L ${fx - 10} ${waistY + 6}`}
          fill="none"
          stroke={paper}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d={`M ${fx + 13} ${shoulderY - 4} L ${fx + 23} ${shoulderY + 22} L ${fx + 12} ${shoulderY + 30} L ${fx + 10} ${waistY + 6}`}
          fill="none"
          stroke={paper}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <line x1={fx - 26} y1={waistY - 24} x2={fx - 17} y2={waistY - 12} stroke={paper} strokeWidth="1.4" strokeLinecap="round" />
        <line x1={fx + 26} y1={waistY - 24} x2={fx + 17} y2={waistY - 12} stroke={paper} strokeWidth="1.4" strokeLinecap="round" />
        {/* Cropped ribbed waistband */}
        <line x1={torsoCx - ctx.halfWaist - 2} y1={waistY + 2} x2={fx - 9} y2={waistY + 2} stroke={paper} strokeWidth="1.3" opacity="0.65" />
        <line x1={fx + 9} y1={waistY + 2} x2={torsoCx + ctx.halfWaist + 2} y2={waistY + 2} stroke={paper} strokeWidth="1.3" opacity="0.65" />
      </g>
    );
  }
  return <path d={`M ${fx - 12} ${shoulderY - 2} Q ${fx} ${shoulderY + 12} ${fx + 12} ${shoulderY - 2}`} fill="none" stroke={detCol} strokeWidth="1.8" />;
};

/** 2-Pass Seamless Union Torso + Arms Renderer (ZERO exposed shoulder/armpit seams!) */
export const renderUnifiedTopAndArms = (
  top: TopStyleId,
  arms: ArmStyleId,
  ctx: InkRenderCtx
) => {
  const pathD = getTorsoPath(top, ctx);
  const topFill = getTopFill(top, ctx);
  const ls = ctx.torsoCx - ctx.halfShoulder + 5;
  const rs = ctx.torsoCx + ctx.halfShoulder - 5;
  const sameAsTorso = !ctx.isDressTop && ctx.sleeveFill.toLowerCase() === topFill.toLowerCase();

  return (
    <g>
      {/* PASS 1: Thick unified outer ink silhouettes (arms + torso merged!) */}
      {renderSeamlessArms(arms, ctx, 'outline')}
      <path d={pathD} fill={ctx.ink} stroke={ctx.ink} strokeWidth="4.6" strokeLinejoin="round" />

      {/* PASS 2: Clean interior fills with seamless shoulder caps */}
      {renderSeamlessArms(arms, ctx, 'fill')}
      <path d={pathD} fill={topFill} stroke="none" />
      {sameAsTorso && drawSleeveCap(ls, ctx.shoulderY + 12, 10.5, ctx.ink, topFill, true)}
      {sameAsTorso && drawSleeveCap(rs, ctx.shoulderY + 12, 10.5, ctx.ink, topFill, true)}

      {/* PASS 3: Garment details & front hands / crossing forearms */}
      {renderTopDetails(top, ctx)}
      {renderSeamlessArms(arms, ctx, 'front')}
    </g>
  );
};

/** Standalone torso renderer for thumbnails */
export const renderTop = (top: TopStyleId, ctx: InkRenderCtx) => (
  <g>
    <path d={getTorsoPath(top, ctx)} fill={getTopFill(top, ctx)} stroke={ctx.ink} strokeWidth="2.3" strokeLinejoin="round" />
    {renderTopDetails(top, ctx)}
  </g>
);

/** Compact isolated SVG thumbnail renderer for the 8-tab StoryTribe-style picker */
export const PartThumbnail: React.FC<{
  tab: CharacterPartTab;
  partId: string;
  className?: string;
}> = ({ tab, partId, className = 'w-full h-full' }) => {
  const ctx: InkRenderCtx = {
    ink: '#14171A',
    paper: '#FFFFFF',
    headCx: 100,
    headCy: 66,
    headRx: 22,
    headRy: 27,
    headOffsetX: 0,
    headDir: 1,
    isBackHead: false,
    isProfileHead: false,
    torsoCx: 100,
    shoulderY: 118,
    waistY: 238,
    hipY: 266,
    halfShoulder: 42,
    halfWaist: 30,
    bodyShift: 0,
    isBackBody: false,
    sleeveFill: '#FFFFFF',
    sleeveIsDark: false,
    sleeveDetail: '#14171A',
    isDressTop: false,
    isKid: false,
  };

  if (tab === 'hair') {
    return (
      <svg viewBox="46 16 108 106" className={className} fill="none">
        {renderHairBack(partId as HairStyleId, ctx)}
        {renderHeadBase(ctx)}
        {renderHairFront(partId as HairStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'face') {
    return (
      <svg viewBox="62 34 76 68" className={className} fill="none">
        {renderFace(partId as FaceStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'top') {
    return (
      <svg viewBox="42 102 116 196" className={className} fill="none">
        {renderTop(partId as TopStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'arms') {
    return (
      <svg viewBox="12 40 186 244" className={className} fill="none">
        {renderArms(partId as ArmStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'legs') {
    return (
      <svg viewBox="22 232 156 290" className={className} fill="none">
        {renderLegs(partId as LegStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'wrinkles') {
    return (
      <svg viewBox="64 38 72 64" className={className} fill="none">
        {renderWrinkles(partId as WrinkleStyleId, ctx)}
      </svg>
    );
  }
  if (tab === 'facialHair') {
    return (
      <svg viewBox="64 62 72 52" className={className} fill="none">
        {renderFacialHair(partId as FacialHairId, ctx)}
      </svg>
    );
  }
  return (
    <svg viewBox="62 46 76 42" className={className} fill="none">
      {renderGlasses(partId as GlassesId, ctx)}
    </svg>
  );
};
