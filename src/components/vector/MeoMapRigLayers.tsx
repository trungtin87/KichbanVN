import React from 'react';
import {
  CharacterExpression,
  CharacterLimbStyle,
  HeadTurnValue,
  StickJointPoint,
} from '../../types/storyboard';

const FUR_MAIN = '#2E2E32';
const FUR_LIGHT = '#404046';
const EAR_INNER = '#8A5F69';
const NOSE_PINK = '#F48C98';
const TONGUE_PINK = '#F28A94';
const MOUTH_DARK = '#6E2228';
const PAW_PAD = '#CE828D';

function limbCurveD(
  p0: StickJointPoint,
  joint: StickJointPoint,
  p2: StickJointPoint,
  limbStyle: CharacterLimbStyle = 'curved'
): string {
  if (limbStyle === 'angled') {
    return `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L ${joint[0].toFixed(1)} ${joint[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const cx = 1.62 * joint[0] - 0.31 * (p0[0] + p2[0]);
  const cy = 1.62 * joint[1] - 0.31 * (p0[1] + p2[1]);
  return `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
}

function darkenHex(hex: string, amount = 0.16): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#B91422';
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Articulated plump cat tail rendered from a 3-point / 2-segment fixed-length chain
 * (tailBase -> tailMid -> tailTip) anchored to the back of the hip.
 */
export const CatTailG: React.FC<{
  tailBase: StickJointPoint;
  tailMid: StickJointPoint;
  tailTip: StickJointPoint;
  limbStyle?: CharacterLimbStyle;
  ink: string;
  opacity?: number;
}> = ({ tailBase, tailMid, tailTip, limbStyle = 'curved', ink, opacity = 1 }) => {
  const d = limbCurveD(tailBase, tailMid, tailTip, limbStyle);
  const sdx = tailMid[0] - tailBase[0];
  const sdy = tailMid[1] - tailBase[1];
  const tdx = tailTip[0] - tailMid[0];
  const tdy = tailTip[1] - tailMid[1];
  const hlStart: StickJointPoint = [tailBase[0] + sdx * 0.18, tailBase[1] + sdy * 0.18 - 1.4];
  const hlMid: StickJointPoint = [tailMid[0], tailMid[1] - 1.6];
  const hlEnd: StickJointPoint = [tailMid[0] + tdx * 0.82, tailMid[1] + tdy * 0.82 - 1.2];
  const hlD = limbCurveD(hlStart, hlMid, hlEnd, limbStyle);

  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={ink} strokeWidth="15.6" />
      <path d={d} stroke={FUR_MAIN} strokeWidth="10.2" />
      <path d={hlD} stroke={FUR_LIGHT} strokeWidth="2.1" opacity="0.5" />
    </g>
  );
};

/**
 * Short, stubby, chubby black cat leg with rounded cat paw anchored at hip side.
 */
export const CatLegG: React.FC<{
  hip: StickJointPoint;
  knee: StickJointPoint;
  foot: StickJointPoint;
  toe: -1 | 0 | 1;
  limbStyle: CharacterLimbStyle;
  ink: string;
  opacity?: number;
}> = ({ hip, knee, foot, toe, limbStyle, ink, opacity = 1 }) => {
  const d = limbCurveD(hip, knee, foot, limbStyle);
  const pawDir = toe === 0 ? 0 : toe > 0 ? 1 : -1;
  const px = foot[0] + pawDir * 4.8;
  const py = foot[1] - 0.5;

  return (
    <g opacity={opacity} strokeLinecap="round" strokeLinejoin="round">
      {/* Thick plump black leg */}
      <path d={d} fill="none" stroke={ink} strokeWidth="19.6" />
      <path d={d} fill="none" stroke={FUR_MAIN} strokeWidth="14.0" />
      {/* Rounded chubby cat paw */}
      <ellipse
        cx={px.toFixed(1)}
        cy={py.toFixed(1)}
        rx={pawDir === 0 ? 8.6 : 10.6}
        ry="6.6"
        fill={FUR_MAIN}
        stroke={ink}
        strokeWidth="2.6"
      />
      {/* Toe crease ticks */}
      <path
        d={`M ${(px - 2.6).toFixed(1)} ${(py + 0.8).toFixed(1)} V ${(py + 5.2).toFixed(1)} M ${(px + 2.6).toFixed(1)} ${(py + 0.8).toFixed(1)} V ${(py + 5.2).toFixed(1)}`}
        fill="none"
        stroke={ink}
        strokeWidth="1.6"
      />
    </g>
  );
};

/**
 * Short, plump red hoodie sleeve with ribbed cuff and rounded cat paw + pink bean pad.
 * Anchored to the lowered/widened shoulder pivot (lShoulder / rShoulder), NOT the neck.
 */
export const CatArmG: React.FC<{
  shoulder: StickJointPoint;
  elbow: StickJointPoint;
  hand: StickJointPoint;
  limbStyle: CharacterLimbStyle;
  hoodieColor: string;
  ink: string;
  opacity?: number;
  /** Optional chest center anchor used to softly blend the inner shoulder cap onto the hoodie. */
  blendToChest?: StickJointPoint;
}> = ({ shoulder, elbow, hand, limbStyle, hoodieColor, ink, opacity = 1, blendToChest }) => {
  const d = limbCurveD(shoulder, elbow, hand, limbStyle);
  const shade = darkenHex(hoodieColor, 0.18);
  const dx = hand[0] - elbow[0];
  const dy = hand[1] - elbow[1];
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const cuffX = hand[0] - ux * 5.8;
  const cuffY = hand[1] - uy * 5.8;
  const cuffAng = (Math.atan2(dy, dx) * 180) / Math.PI;

  // Compute small inward blend cap so the sleeve emerges seamlessly from the red hoodie chest
  let blendCap: { cx: number; cy: number } | null = null;
  if (blendToChest) {
    const bx = blendToChest[0] - shoulder[0];
    const by = blendToChest[1] - shoulder[1];
    const bLen = Math.hypot(bx, by);
    if (bLen > 1) {
      blendCap = {
        cx: shoulder[0] + (bx / bLen) * 3.0,
        cy: shoulder[1] + (by / bLen) * 1.5,
      };
    }
  }

  return (
    <g opacity={opacity} strokeLinecap="round" strokeLinejoin="round">
      {/* Plump red hoodie sleeve */}
      <path d={d} fill="none" stroke={ink} strokeWidth="19.6" />
      <path d={d} fill="none" stroke={hoodieColor} strokeWidth="14.2" />
      {/* Seamless inner shoulder blend patch (removes hard black circle cap on chest) */}
      {blendCap && (
        <circle
          cx={blendCap.cx.toFixed(1)}
          cy={blendCap.cy.toFixed(1)}
          r="7.4"
          fill={hoodieColor}
          stroke="none"
        />
      )}
      {/* Ribbed sleeve cuff */}
      <g transform={`translate(${cuffX.toFixed(1)} ${cuffY.toFixed(1)}) rotate(${cuffAng.toFixed(1)})`}>
        <rect
          x="-3.0"
          y="-7.6"
          width="6.0"
          height="15.2"
          rx="2.3"
          fill={shade}
          stroke={ink}
          strokeWidth="2.1"
        />
      </g>
      {/* Chubby black cat paw */}
      <circle
        cx={hand[0].toFixed(1)}
        cy={hand[1].toFixed(1)}
        r="7.6"
        fill={FUR_MAIN}
        stroke={ink}
        strokeWidth="2.6"
      />
      <circle
        cx={hand[0].toFixed(1)}
        cy={(hand[1] + 0.9).toFixed(1)}
        r="2.7"
        fill={PAW_PAD}
        opacity="0.72"
      />
    </g>
  );
};

/**
 * Short, round, chubby Chibi red hoodie torso matching the original Mèo Mập silhouette.
 */
export const CatHoodieTorsoG: React.FC<{
  hip: StickJointPoint;
  shoulder: StickJointPoint;
  bodyScaleX: number;
  isBackBody: boolean;
  hoodieColor: string;
  ink: string;
  opacity?: number;
}> = ({ hip, shoulder, bodyScaleX, isBackBody, hoodieColor, ink, opacity = 1 }) => {
  const sdx = shoulder[0] - hip[0];
  const sdy = shoulder[1] - hip[1];
  const sLen = Math.max(20, Math.hypot(sdx, sdy));
  const ang = (Math.atan2(sdx, -sdy) * 180) / Math.PI;
  const widthScale = Math.max(0.68, Math.min(1.06, Math.abs(bodyScaleX)));
  const shade = darkenHex(hoodieColor, 0.16);
  const topY = -sLen - 3;
  const botY = 10;

  return (
    <g
      transform={`translate(${hip[0].toFixed(1)} ${hip[1].toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${widthScale.toFixed(2)} 1)`}
      opacity={opacity}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Main short & round plump hoodie torso */}
      <path
        d={`M -19 ${topY + 4} Q 0 ${topY - 2} 19 ${topY + 4} C 28 ${(topY + botY) * 0.45}, 29 ${botY - 7}, 24 ${botY} Q 0 ${botY + 5} -24 ${botY} C -29 ${botY - 7}, -28 ${(topY + botY) * 0.45}, -19 ${topY + 4} Z`}
        fill={hoodieColor}
        stroke={ink}
        strokeWidth="3.0"
      />
      {/* Bottom ribbed hem */}
      <path
        d={`M -23.4 ${botY - 5.2} Q 0 ${botY - 1.8} 23.4 ${botY - 5.2} L 23.0 ${botY - 0.3} Q 0 ${botY + 4.0} -23.0 ${botY - 0.3} Z`}
        fill={shade}
        stroke={ink}
        strokeWidth="2.1"
      />
      {!isBackBody ? (
        <>
          {/* Dark fur V-neck opening */}
          <path
            d={`M -9 ${topY + 1} L 0 ${topY + 9.5} L 9 ${topY + 1} Z`}
            fill={FUR_MAIN}
            stroke={ink}
            strokeWidth="2.1"
          />
          {/* Hood collar fold arc */}
          <path
            d={`M -16.5 ${topY + 6} Q 0 ${topY + 14} 16.5 ${topY + 6}`}
            fill="none"
            stroke={shade}
            strokeWidth="2.2"
          />
          {/* Chubby front kangaroo pocket */}
          <path
            d={`M -12.5 ${botY - 19} Q 0 ${botY - 21} 12.5 ${botY - 19} L 16.5 ${botY - 6.2} Q 0 ${botY - 4.0} -16.5 ${botY - 6.2} Z`}
            fill={shade}
            fillOpacity="0.45"
            stroke={ink}
            strokeWidth="2.2"
          />
          {/* Two thick white hoodie drawstrings */}
          <g stroke={ink} strokeWidth="1.2">
            <path
              d={`M -6.4 ${topY + 9} Q -7.2 ${topY + 15.5} -6.8 ${topY + 21.5}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
            />
            <path
              d={`M -6.4 ${topY + 9} Q -7.2 ${topY + 15.5} -6.8 ${topY + 21.5}`}
              fill="none"
              stroke={ink}
              strokeWidth="0.95"
              opacity="0.35"
            />
            <circle cx="-6.8" cy={(topY + 22.4).toFixed(1)} r="2.2" fill="#FFFFFF" stroke={ink} strokeWidth="1.3" />
            <path
              d={`M 6.4 ${topY + 9} Q 7.4 ${topY + 15.5} 7.0 ${topY + 21.5}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
            />
            <path
              d={`M 6.4 ${topY + 9} Q 7.4 ${topY + 15.5} 7.0 ${topY + 21.5}`}
              fill="none"
              stroke={ink}
              strokeWidth="0.95"
              opacity="0.35"
            />
            <circle cx="7.0" cy={(topY + 22.4).toFixed(1)} r="2.2" fill="#FFFFFF" stroke={ink} strokeWidth="1.3" />
          </g>
        </>
      ) : (
        /* Back view: clean hood drape & seam */
        <>
          <path
            d={`M -19 ${topY + 4} Q 0 ${topY + 16} 19 ${topY + 4}`}
            fill={shade}
            fillOpacity="0.55"
            stroke={ink}
            strokeWidth="2.1"
          />
          <line
            x1="0"
            y1={topY + 10}
            x2="0"
            y2={botY - 5}
            stroke={shade}
            strokeWidth="1.8"
            opacity="0.65"
          />
        </>
      )}
    </g>
  );
};

/**
 * Enlarged Chibi head (~45–50% of total height) with cat ears poking through the wide red hood.
 */
export const CatHeadBaseG: React.FC<{
  head: StickJointPoint;
  headAngleDeg: number;
  headTurn: HeadTurnValue;
  isBackHead: boolean;
  hoodieColor: string;
  ink: string;
  hideStaticNose?: boolean;
}> = ({
  head,
  headAngleDeg,
  headTurn,
  isBackHead,
  hoodieColor,
  ink,
  hideStaticNose = false,
}) => {
  const faceShiftX = Math.max(-9, Math.min(9, headTurn * 3.4));
  const shade = darkenHex(hoodieColor, 0.16);

  return (
    <g
      transform={`translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) rotate(${headAngleDeg.toFixed(1)})`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Left & Right cat ears poking through the hood */}
      <g>
        <path d="M -25 -12 L -22 -35.5 L -6 -22 Z" fill={FUR_MAIN} stroke={ink} strokeWidth="2.9" />
        <path d="M 25 -12 L 22 -35.5 L 6 -22 Z" fill={FUR_MAIN} stroke={ink} strokeWidth="2.9" />
        {!isBackHead && (
          <>
            <path d="M -21.2 -15 L -19.8 -29.2 L -10 -20.8 Z" fill={EAR_INNER} stroke="none" />
            <path d="M 21.2 -15 L 19.8 -29.2 L 10 -20.8 Z" fill={EAR_INNER} stroke="none" />
          </>
        )}
      </g>

      {/* Outer wide plump red hood */}
      <ellipse cx="0" cy="0" rx="34.5" ry="29.0" fill={hoodieColor} stroke={ink} strokeWidth="3.0" />
      <path d="M 0 -29 Q 2.2 -19 0 -13" fill="none" stroke={shade} strokeWidth="1.9" opacity="0.65" />

      {isBackHead ? (
        /* Solid back of hood */
        <path
          d="M -27 5 Q 0 -14 27 5"
          fill="none"
          stroke={shade}
          strokeWidth="2.3"
          opacity="0.7"
        />
      ) : (
        <>
          {/* Inner hood shadow rim */}
          <ellipse
            cx={faceShiftX * 0.42}
            cy="1.8"
            rx="29.8"
            ry="24.2"
            fill={shade}
            stroke={ink}
            strokeWidth="2.1"
          />
          {/* Chubby dark charcoal cat face */}
          <ellipse
            cx={faceShiftX * 0.62}
            cy="2.6"
            rx="27.2"
            ry="22.0"
            fill={FUR_MAIN}
            stroke={ink}
            strokeWidth="2.3"
          />
          {/* Crisp white whiskers */}
          <g
            transform={`translate(${faceShiftX.toFixed(1)} 0)`}
            stroke="#FFFFFF"
            strokeWidth="1.35"
            opacity="0.88"
            fill="none"
          >
            <path d="M -15 3.4 L -31.5 1.2 M -15.5 6.4 L -32 7.0 M -14.2 9.4 L -28 13.0" />
            <path d="M 15 3.4 L 31.5 1.2 M 15.5 6.4 L 32 7.0 M 14.2 9.4 L 28 13.0" />
          </g>
          {/* Cute pink cat nose (hidden when speaking with meo_map_official muzzle tiles to avoid double nose) */}
          {!hideStaticNose && (
            <g transform={`translate(${faceShiftX.toFixed(1)} 0)`}>
              <path
                d="M -3.8 1.6 Q 0 0.6 3.8 1.6 Q 2.7 5.2 0 5.8 Q -2.7 5.2 -3.8 1.6 Z"
                fill={NOSE_PINK}
                stroke={ink}
                strokeWidth="1.35"
              />
              <ellipse cx="-1.1" cy="2.4" rx="1.05" ry="0.52" fill="#FFFFFF" opacity="0.72" />
            </g>
          )}
        </>
      )}
    </g>
  );
};

/**
 * Bright high-contrast facial expressions tailored for Mèo Mập's dark charcoal face.
 */
export const CatUpperFaceG: React.FC<{
  expression: CharacterExpression;
  eyeGap: number;
  eyeY: number;
}> = ({ expression, eyeGap, eyeY }) => {
  const browStroke = '#E5E7EB';
  const eyeFill = '#FFFFFF';
  const pupil = '#14171A';

  switch (expression) {
    case 'none':
    case 'neutral':
    case 'happy':
    case 'talk':
      return (
        <g>
          <circle cx={-eyeGap} cy={eyeY} r="2.7" fill={eyeFill} stroke="none" />
          <circle cx={eyeGap} cy={eyeY} r="2.7" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
          <circle cx={eyeGap} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
        </g>
      );
    case 'laugh':
    case 'smile-blush':
      return (
        <g stroke={eyeFill} strokeWidth="2.4" fill="none">
          <path d={`M ${-eyeGap - 3.0} ${eyeY + 0.8} Q ${-eyeGap} ${eyeY - 3.2} ${-eyeGap + 3.0} ${eyeY + 0.8}`} />
          <path d={`M ${eyeGap - 3.0} ${eyeY + 0.8} Q ${eyeGap} ${eyeY - 3.2} ${eyeGap + 3.0} ${eyeY + 0.8}`} />
          {expression === 'smile-blush' && (
            <g fill="#F472B6" stroke="none" opacity="0.65">
              <ellipse cx={-eyeGap - 4.4} cy={eyeY + 6.4} rx="3.8" ry="2.0" />
              <ellipse cx={eyeGap + 4.4} cy={eyeY + 6.4} rx="3.8" ry="2.0" />
            </g>
          )}
        </g>
      );
    case 'smirk':
      return (
        <g>
          <line x1={-eyeGap - 3.0} y1={eyeY - 4.2} x2={-eyeGap + 2.5} y2={eyeY - 5.4} stroke={browStroke} strokeWidth="1.9" />
          <line x1={eyeGap - 2.5} y1={eyeY - 4.6} x2={eyeGap + 3.0} y2={eyeY - 6.0} stroke={browStroke} strokeWidth="1.9" />
          <circle cx={-eyeGap + 0.6} cy={eyeY} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={eyeGap + 0.6} cy={eyeY} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap + 1.0} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
          <circle cx={eyeGap + 1.0} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
        </g>
      );
    case 'love':
      return (
        <g fill="#FB7185" stroke="none">
          <path d={`M ${-eyeGap} ${eyeY + 2.8} C ${-eyeGap - 3.8} ${eyeY + 0.2}, ${-eyeGap - 3.5} ${eyeY - 3.2}, ${-eyeGap} ${eyeY - 1.0} C ${-eyeGap + 3.5} ${eyeY - 3.2}, ${-eyeGap + 3.8} ${eyeY + 0.2}, ${-eyeGap} ${eyeY + 2.8} Z`} />
          <path d={`M ${eyeGap} ${eyeY + 2.8} C ${eyeGap - 3.8} ${eyeY + 0.2}, ${eyeGap - 3.5} ${eyeY - 3.2}, ${eyeGap} ${eyeY - 1.0} C ${eyeGap + 3.5} ${eyeY - 3.2}, ${eyeGap + 3.8} ${eyeY + 0.2}, ${eyeGap} ${eyeY + 2.8} Z`} />
        </g>
      );
    case 'starry':
      return (
        <g stroke="#FDE047" strokeWidth="2.1">
          <line x1={-eyeGap} y1={eyeY - 3.8} x2={-eyeGap} y2={eyeY + 3.8} />
          <line x1={-eyeGap - 3.8} y1={eyeY} x2={-eyeGap + 3.8} y2={eyeY} />
          <line x1={eyeGap} y1={eyeY - 3.8} x2={eyeGap} y2={eyeY + 3.8} />
          <line x1={eyeGap - 3.8} y1={eyeY} x2={eyeGap + 3.8} y2={eyeY} />
        </g>
      );
    case 'wink':
      return (
        <g>
          <circle cx={-eyeGap} cy={eyeY} r="2.7" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
          <path d={`M ${eyeGap - 3.0} ${eyeY + 0.5} Q ${eyeGap} ${eyeY - 3.0} ${eyeGap + 3.0} ${eyeY + 0.5}`} stroke={eyeFill} strokeWidth="2.4" fill="none" />
        </g>
      );
    case 'shocked':
    case 'surprised':
    case 'scared':
      return (
        <g>
          <path d={`M ${-eyeGap - 2.8} ${eyeY - 6.0} Q ${-eyeGap} ${eyeY - 8.2} ${-eyeGap + 2.8} ${eyeY - 6.0}`} stroke={browStroke} strokeWidth="1.9" fill="none" />
          <path d={`M ${eyeGap - 2.8} ${eyeY - 6.0} Q ${eyeGap} ${eyeY - 8.2} ${eyeGap + 2.8} ${eyeY - 6.0}`} stroke={browStroke} strokeWidth="1.9" fill="none" />
          <circle cx={-eyeGap} cy={eyeY} r={expression === 'shocked' ? 4.6 : 3.7} fill={eyeFill} stroke="#14171A" strokeWidth="1.3" />
          <circle cx={eyeGap} cy={eyeY} r={expression === 'shocked' ? 4.6 : 3.7} fill={eyeFill} stroke="#14171A" strokeWidth="1.3" />
          <circle cx={-eyeGap} cy={eyeY} r="1.4" fill={pupil} stroke="none" />
          <circle cx={eyeGap} cy={eyeY} r="1.4" fill={pupil} stroke="none" />
          {expression === 'scared' && (
            <path d={`M ${eyeGap + 7.0} ${eyeY - 7.2} Q ${eyeGap + 9.2} ${eyeY - 3.4} ${eyeGap + 7.0} ${eyeY - 2.2} Q ${eyeGap + 4.8} ${eyeY - 3.4} ${eyeGap + 7.0} ${eyeY - 7.2} Z`} fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.0" />
          )}
        </g>
      );
    case 'sad':
    case 'cry':
      return (
        <g>
          <path d={`M ${-eyeGap - 3.0} ${eyeY - 3.8} L ${-eyeGap + 2.5} ${eyeY - 6.2}`} stroke={browStroke} strokeWidth="2.0" />
          <path d={`M ${eyeGap - 2.5} ${eyeY - 6.2} L ${eyeGap + 3.0} ${eyeY - 3.8}`} stroke={browStroke} strokeWidth="2.0" />
          <circle cx={-eyeGap} cy={eyeY + 0.4} r="3.2" fill={eyeFill} stroke="none" />
          <circle cx={eyeGap} cy={eyeY + 0.4} r="3.2" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap} cy={eyeY + 0.6} r="1.5" fill={pupil} stroke="none" />
          <circle cx={eyeGap} cy={eyeY + 0.6} r="1.5" fill={pupil} stroke="none" />
          {expression === 'cry' && (
            <g stroke="#38BDF8" strokeWidth="3.3" fill="none" opacity="0.9">
              <path d={`M ${-eyeGap - 1.0} ${eyeY + 2.2} Q ${-eyeGap - 4.4} ${eyeY + 8.6} ${-eyeGap - 6.0} ${eyeY + 15.0}`} />
              <path d={`M ${eyeGap + 1.0} ${eyeY + 2.2} Q ${eyeGap + 4.4} ${eyeY + 8.6} ${eyeGap + 6.0} ${eyeY + 15.0}`} />
            </g>
          )}
        </g>
      );
    case 'angry':
    case 'furious':
      return (
        <g>
          <path d={`M ${-eyeGap - 3.4} ${eyeY - 5.8} L ${-eyeGap + 2.8} ${eyeY - 2.4}`} stroke={browStroke} strokeWidth="2.4" />
          <path d={`M ${eyeGap - 2.8} ${eyeY - 2.4} L ${eyeGap + 3.4} ${eyeY - 5.8}`} stroke={browStroke} strokeWidth="2.4" />
          <circle cx={-eyeGap} cy={eyeY + 0.8} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={eyeGap} cy={eyeY + 0.8} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap} cy={eyeY + 0.8} r="1.2" fill={pupil} stroke="none" />
          <circle cx={eyeGap} cy={eyeY + 0.8} r="1.2" fill={pupil} stroke="none" />
          {expression === 'furious' && (
            <g stroke="#F87171" strokeWidth="1.8" fill="none">
              <path d={`M ${eyeGap + 4.0} ${eyeY - 9.2} Q ${eyeGap + 5.8} ${eyeY - 7.0} ${eyeGap + 7.8} ${eyeY - 8.8}`} />
              <path d={`M ${eyeGap + 4.2} ${eyeY - 5.0} Q ${eyeGap + 6.0} ${eyeY - 6.8} ${eyeGap + 8.0} ${eyeY - 5.2}`} />
            </g>
          )}
        </g>
      );
    case 'sleepy':
      return (
        <g stroke={eyeFill} strokeWidth="2.4" fill="none">
          <path d={`M ${-eyeGap - 3.2} ${eyeY - 0.2} Q ${-eyeGap} ${eyeY + 2.4} ${-eyeGap + 3.2} ${eyeY - 0.2}`} />
          <path d={`M ${eyeGap - 3.2} ${eyeY - 0.2} Q ${eyeGap} ${eyeY + 2.4} ${eyeGap + 3.2} ${eyeY - 0.2}`} />
        </g>
      );
    case 'dizzy':
      return (
        <g stroke={eyeFill} strokeWidth="2.3">
          <line x1={-eyeGap - 2.6} y1={eyeY - 2.6} x2={-eyeGap + 2.6} y2={eyeY + 2.6} />
          <line x1={-eyeGap + 2.6} y1={eyeY - 2.6} x2={-eyeGap - 2.6} y2={eyeY + 2.6} />
          <line x1={eyeGap - 2.6} y1={eyeY - 2.6} x2={eyeGap + 2.6} y2={eyeY + 2.6} />
          <line x1={eyeGap + 2.6} y1={eyeY - 2.6} x2={eyeGap - 2.6} y2={eyeY + 2.6} />
        </g>
      );
    default:
      return (
        <g>
          <path d={`M ${-eyeGap - 2.8} ${eyeY - 4.4} L ${-eyeGap + 2.5} ${eyeY - 5.0}`} stroke={browStroke} strokeWidth="1.9" />
          <path d={`M ${eyeGap - 2.5} ${eyeY - 5.8} Q ${eyeGap} ${eyeY - 7.6} ${eyeGap + 2.8} ${eyeY - 5.8}`} stroke={browStroke} strokeWidth="1.9" fill="none" />
          <circle cx={-eyeGap} cy={eyeY} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={eyeGap} cy={eyeY} r="2.5" fill={eyeFill} stroke="none" />
          <circle cx={-eyeGap} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
          <circle cx={eyeGap} cy={eyeY} r="1.25" fill={pupil} stroke="none" />
        </g>
      );
  }
};

export const CatStaticMouthG: React.FC<{
  expression: CharacterExpression;
  mouthY: number;
  ink: string;
}> = ({ expression, mouthY, ink }) => {
  switch (expression) {
    case 'none':
    case 'neutral':
    case 'happy':
    case 'wink':
    case 'smile-blush':
    case 'sleepy':
      return (
        <path
          d={`M -6.8 ${mouthY + 0.4} Q -3.4 ${mouthY + 4.2} 0 ${mouthY + 0.8} Q 3.4 ${mouthY + 4.2} 6.8 ${mouthY + 0.4}`}
          fill="none"
          stroke={ink}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    case 'smirk':
    case 'think':
      return (
        <path
          d={`M -5.4 ${mouthY + 1.6} Q 0 ${mouthY + 2.8} 6.0 ${mouthY - 0.8}`}
          fill="none"
          stroke={ink}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    case 'laugh':
    case 'talk':
    case 'love':
    case 'starry':
      return (
        <g>
          <path
            d={`M -7.4 ${mouthY + 0.2} Q 0 ${mouthY + 1.6} 7.4 ${mouthY + 0.2} Q 6.2 ${mouthY + 9.4} 0 ${mouthY + 9.8} Q -6.2 ${mouthY + 9.4} -7.4 ${mouthY + 0.2} Z`}
            fill={MOUTH_DARK}
            stroke={ink}
            strokeWidth="2.0"
          />
          <path
            d={`M -4.2 ${mouthY + 6.4} Q 0 ${mouthY + 3.2} 4.2 ${mouthY + 6.4} Q 2.5 ${mouthY + 9.2} 0 ${mouthY + 9.4} Q -2.5 ${mouthY + 9.2} -4.2 ${mouthY + 6.4} Z`}
            fill={TONGUE_PINK}
            stroke="none"
          />
        </g>
      );
    case 'shocked':
    case 'surprised':
    case 'scared':
      return (
        <g>
          <ellipse
            cx="0"
            cy={mouthY + 4.2}
            rx={expression === 'shocked' ? 5.6 : 4.2}
            ry={expression === 'shocked' ? 6.8 : 5.2}
            fill={MOUTH_DARK}
            stroke={ink}
            strokeWidth="2.0"
          />
          <ellipse cx="0" cy={mouthY + 7.6} rx="2.9" ry="2.2" fill={TONGUE_PINK} stroke="none" />
        </g>
      );
    case 'sad':
    case 'angry':
    case 'furious':
    case 'cry':
      return (
        <path
          d={`M -6.6 ${mouthY + 5.2} Q 0 ${mouthY - 0.8} 6.6 ${mouthY + 5.2}`}
          fill="none"
          stroke={ink}
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      );
    default:
      return (
        <path
          d={`M -5.4 ${mouthY + 1.8} Q 0 ${mouthY + 0.8} 5.4 ${mouthY + 1.8}`}
          fill="none"
          stroke={ink}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      );
  }
};
