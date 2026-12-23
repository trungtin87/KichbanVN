import {
  ALL_VISEME_KEYS,
  CharacterMouthConfig,
  DEFAULT_CHARACTER_LOCAL_ANCHOR,
  DEFAULT_OVERLAY_MOUTH_ANCHOR,
  MouthAnchor,
  MouthAngleKey,
  MouthPack,
  MouthPackStyle,
  MouthVariant,
  VisemeKey,
  VisibleMouthAngleKey,
} from '../types/mouthRig';
import { MEO_MAP_MOUTH_PACK } from '../data/meoMapCharacter';

const MOUTH_VIEWBOX = '-12 -8 24 16';

const VISEME_FALLBACK_ORDER: Record<VisemeKey, VisemeKey[]> = {
  closed: ['closed', 'slight', 'dental', 'bite_fv', 'open', 'wide', 'round', 'surprised'],
  slight: ['slight', 'closed', 'dental', 'open', 'bite_fv', 'round', 'wide', 'surprised'],
  open: ['open', 'wide', 'slight', 'dental', 'surprised', 'round', 'bite_fv', 'closed'],
  wide: ['wide', 'open', 'surprised', 'slight', 'dental', 'round', 'bite_fv', 'closed'],
  round: ['round', 'surprised', 'open', 'slight', 'closed', 'wide', 'dental', 'bite_fv'],
  bite_fv: ['bite_fv', 'dental', 'slight', 'closed', 'open', 'round', 'wide', 'surprised'],
  dental: ['dental', 'slight', 'bite_fv', 'closed', 'open', 'wide', 'round', 'surprised'],
  surprised: ['surprised', 'round', 'wide', 'open', 'slight', 'dental', 'bite_fv', 'closed'],
};

const ANGLE_FALLBACK_ORDER: Record<VisibleMouthAngleKey, VisibleMouthAngleKey[]> = {
  front: ['front', 'three_quarter', 'profile'],
  three_quarter: ['three_quarter', 'front', 'profile'],
  profile: ['profile', 'three_quarter', 'front'],
};

// ---------------------------------------------------------------------------
// Built-in Lightweight SVG Mouth Packs (8 visemes × 3 angles each)
// ---------------------------------------------------------------------------

function makeStickFront(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.2 0.2 Q 0 1.1 4.2 0.2',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.3 -0.9 Q 0 -1.3 4.3 -0.9 Q 3.3 2.0 0 2.0 Q -3.3 2.0 -4.3 -0.9 Z',
      fill: 'paper',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.9 -1.5 Q 0 -2.0 4.9 -1.5 Q 4.3 4.1 0 4.3 Q -4.3 4.1 -4.9 -1.5 Z',
      fill: 'ink',
      accentPathD: 'M -2.3 2.6 Q 0 1.2 2.3 2.6',
      accentStroke: 'paper',
      accentStrokeWidth: 1.25,
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -6.3 -2.0 Q 0 -2.7 6.3 -2.0 Q 5.6 5.2 0 5.5 Q -5.6 5.2 -6.3 -2.0 Z',
      fill: 'ink',
      accentPathD: 'M -3.0 3.5 Q 0 1.8 3.0 3.5',
      accentStroke: 'paper',
      accentStrokeWidth: 1.4,
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0 -2.6 C 2.1 -2.6 3.5 -1.1 3.5 1.2 C 3.5 3.5 2.1 5.0 0 5.0 C -2.1 5.0 -3.5 3.5 -3.5 1.2 C -3.5 -1.1 -2.1 -2.6 0 -2.6 Z',
      fill: 'ink',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.6 -0.8 Q 0 -1.2 4.6 -0.8 Q 4.1 1.7 0 2.0 Q -4.1 1.7 -4.6 -0.8 Z',
      fill: 'paper',
      accentPathD: 'M -3.8 0.3 Q 0 0.8 3.8 0.3',
      accentStroke: 'ink',
      accentStrokeWidth: 1.15,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -5.2 -1.0 Q 0 -1.4 5.2 -1.0 Q 4.8 1.9 0 1.9 Q -4.8 1.9 -5.2 -1.0 Z',
      fill: 'paper',
      accentPathD: 'M -4.6 0.45 L 4.6 0.45',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0 -4.2 C 2.7 -4.2 4.2 -1.8 4.2 1.2 C 4.2 4.2 2.7 6.2 0 6.2 C -2.7 6.2 -4.2 4.2 -4.2 1.2 C -4.2 -1.8 -2.7 -4.2 0 -4.2 Z',
      fill: 'ink',
      accentPathD: 'M -2.0 4.0 Q 0 2.8 2.0 4.0',
      accentStroke: 'paper',
      accentStrokeWidth: 1.15,
    },
  };
}

function makeStickThreeQuarter(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.2 0.2 Q 0.4 1.0 4.4 0.1',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.0 -0.9 Q 0.8 -1.3 4.4 -0.8 Q 3.6 2.0 0.6 2.0 Q -2.2 1.8 -3.0 -0.9 Z',
      fill: 'paper',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.2 -1.4 Q 1.0 -2.0 4.8 -1.4 Q 4.6 3.9 0.8 4.2 Q -2.8 3.9 -3.2 -1.4 Z',
      fill: 'ink',
      accentPathD: 'M -1.2 2.6 Q 1.0 1.4 2.8 2.6',
      accentStroke: 'paper',
      accentStrokeWidth: 1.2,
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.2 -1.9 Q 1.2 -2.6 5.9 -1.9 Q 5.6 5.0 1.0 5.4 Q -3.6 4.8 -4.2 -1.9 Z',
      fill: 'ink',
      accentPathD: 'M -1.6 3.4 Q 1.1 1.9 3.6 3.3',
      accentStroke: 'paper',
      accentStrokeWidth: 1.35,
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.8 -2.5 C 2.7 -2.5 3.8 -1.0 3.8 1.2 C 3.8 3.4 2.7 4.9 0.8 4.9 C -0.9 4.9 -2.1 3.4 -2.1 1.2 C -2.1 -1.0 -0.9 -2.5 0.8 -2.5 Z',
      fill: 'ink',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.2 -0.8 Q 1.0 -1.2 4.6 -0.7 Q 4.2 1.7 0.7 1.9 Q -2.7 1.6 -3.2 -0.8 Z',
      fill: 'paper',
      accentPathD: 'M -2.5 0.3 Q 0.9 0.8 3.8 0.3',
      accentStroke: 'ink',
      accentStrokeWidth: 1.1,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.6 -0.9 Q 1.0 -1.3 5.0 -0.9 Q 4.6 1.8 0.8 1.8 Q -3.0 1.7 -3.6 -0.9 Z',
      fill: 'paper',
      accentPathD: 'M -3.1 0.45 L 4.4 0.4',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.9 -4.0 C 3.2 -4.0 4.4 -1.6 4.4 1.2 C 4.4 4.0 3.2 6.0 0.9 6.0 C -1.3 6.0 -2.6 4.0 -2.6 1.2 C -2.6 -1.6 -1.3 -4.0 0.9 -4.0 Z',
      fill: 'ink',
    },
  };
}

function makeStickProfile(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.5 0.2 Q 3.8 0.7 6.0 0.0',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.8 -0.8 L 6.0 -1.2 Q 5.8 1.8 1.4 1.6 Z',
      fill: 'paper',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.4 -1.5 Q 3.8 -2.1 6.2 -1.2 Q 5.8 3.8 1.2 3.5 Q 0.0 1.2 0.4 -1.5 Z',
      fill: 'ink',
      accentPathD: 'M 2.0 2.1 Q 3.9 1.1 5.0 2.0',
      accentStroke: 'paper',
      accentStrokeWidth: 1.15,
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.0 -2.2 Q 4.0 -3.0 6.8 -1.5 Q 6.4 5.0 1.0 4.4 Q -0.4 1.4 0.0 -2.2 Z',
      fill: 'ink',
      accentPathD: 'M 1.8 2.8 Q 4.0 1.6 5.6 2.8',
      accentStroke: 'paper',
      accentStrokeWidth: 1.25,
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 3.6 -2.2 C 5.4 -2.2 6.6 -0.8 6.6 1.2 C 6.6 3.2 5.4 4.4 3.6 4.4 C 2.1 4.4 1.4 3.2 1.4 1.2 C 1.4 -0.8 2.1 -2.2 3.6 -2.2 Z',
      fill: 'ink',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.8 -0.8 L 6.1 -0.9 Q 5.6 1.7 1.3 1.4 Z',
      fill: 'paper',
      accentPathD: 'M 1.3 0.25 L 5.8 0.15',
      accentStroke: 'ink',
      accentStrokeWidth: 1.15,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.8 -0.9 L 6.2 -0.9 Q 6.0 1.6 1.2 1.5 Z',
      fill: 'paper',
      accentPathD: 'M 1.1 0.35 L 5.9 0.35',
      accentStroke: 'ink',
      accentStrokeWidth: 0.95,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 3.6 -3.8 C 5.8 -3.8 7.0 -1.5 7.0 1.2 C 7.0 3.8 5.8 5.6 3.6 5.6 C 1.8 5.6 0.8 3.8 0.8 1.2 C 0.8 -1.5 1.8 -3.8 3.6 -3.8 Z',
      fill: 'ink',
    },
  };
}

function makeChibiFront(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.2 -0.2 Q -2.1 1.9 0 0.0 Q 2.1 1.9 4.2 -0.2',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.6 -0.8 Q 0 -1.4 3.6 -0.8 Q 3.2 2.4 0 2.6 Q -3.2 2.4 -3.6 -0.8 Z',
      fill: '#D95B66',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.4 -1.4 Q 0 -2.0 4.4 -1.4 Q 4.4 4.4 0 4.7 Q -4.4 4.4 -4.4 -1.4 Z',
      fill: '#A8323E',
      accentFillPathD: 'M -2.7 3.0 Q 0 1.3 2.7 3.0 Q 1.6 4.4 0 4.5 Q -1.6 4.4 -2.7 3.0 Z',
      accentFill: '#F28A94',
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -5.8 -1.8 Q 0 -2.8 5.8 -1.8 Q 5.6 5.4 0 5.8 Q -5.6 5.4 -5.8 -1.8 Z',
      fill: '#A8323E',
      accentFillPathD: 'M -3.4 3.6 Q 0 1.4 3.4 3.6 Q 2.0 5.4 0 5.5 Q -2.0 5.4 -3.4 3.6 Z',
      accentFill: '#F28A94',
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0 -2.2 C 2.2 -2.2 3.4 -0.7 3.4 1.3 C 3.4 3.3 2.2 4.6 0 4.6 C -2.2 4.6 -3.4 3.3 -3.4 1.3 C -3.4 -0.7 -2.2 -2.2 0 -2.2 Z',
      fill: '#C44552',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.2 -0.6 Q 0 -1.3 4.2 -0.6 Q 3.6 1.8 0 2.1 Q -3.6 1.8 -4.2 -0.6 Z',
      fill: 'paper',
      accentPathD: 'M -3.2 0.35 Q 0 1.0 3.2 0.35',
      accentStroke: 'ink',
      accentStrokeWidth: 1.15,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -4.8 -1.0 Q 0 -1.6 4.8 -1.0 Q 4.2 2.2 0 2.2 Q -4.2 2.2 -4.8 -1.0 Z',
      fill: 'paper',
      accentPathD: 'M -4.2 0.5 Q 0 0.9 4.2 0.5',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0 -3.8 C 2.6 -3.8 4.0 -1.4 4.0 1.3 C 4.0 4.0 2.6 5.8 0 5.8 C -2.6 5.8 -4.0 4.0 -4.0 1.3 C -4.0 -1.4 -2.6 -3.8 0 -3.8 Z',
      fill: '#A8323E',
      accentFillPathD: 'M -2.2 3.8 Q 0 2.4 2.2 3.8 Q 1.3 5.4 0 5.5 Q -1.3 5.4 -2.2 3.8 Z',
      accentFill: '#F28A94',
    },
  };
}

function makeChibiThreeQuarter(): Record<VisemeKey, MouthVariant> {
  const base = makeChibiFront();
  return {
    ...base,
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.0 -0.2 Q -1.0 1.8 0.8 0.0 Q 2.6 1.8 4.6 -0.2',
      fill: 'none',
    },
    open: {
      ...base.open,
      pathD: 'M -3.0 -1.4 Q 1.0 -2.0 4.8 -1.3 Q 4.8 4.3 1.0 4.6 Q -2.9 4.1 -3.0 -1.4 Z',
    },
    wide: {
      ...base.wide,
      pathD: 'M -4.0 -1.8 Q 1.2 -2.7 5.8 -1.7 Q 5.6 5.2 1.1 5.6 Q -3.6 5.0 -4.0 -1.8 Z',
    },
  };
}

function makeChibiProfile(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.8 0.0 Q 3.6 1.3 6.0 -0.2',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 1.0 -0.8 Q 4.0 -1.4 6.1 -0.8 Q 5.6 2.1 1.6 1.8 Z',
      fill: '#D95B66',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.6 -1.5 Q 4.0 -2.2 6.3 -1.1 Q 6.0 4.0 1.4 3.7 Q 0.2 1.3 0.6 -1.5 Z',
      fill: '#A8323E',
      accentFillPathD: 'M 1.8 2.4 Q 4.0 1.2 5.4 2.4 Q 4.2 3.8 2.6 3.7 Z',
      accentFill: '#F28A94',
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.2 -2.0 Q 4.2 -2.9 6.8 -1.4 Q 6.4 5.0 1.2 4.6 Q -0.2 1.5 0.2 -2.0 Z',
      fill: '#A8323E',
      accentFillPathD: 'M 1.6 3.0 Q 4.0 1.5 5.8 3.0 Q 4.4 4.6 2.6 4.5 Z',
      accentFill: '#F28A94',
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 3.6 -2.0 C 5.5 -2.0 6.5 -0.6 6.5 1.3 C 6.5 3.2 5.5 4.3 3.6 4.3 C 2.2 4.3 1.4 3.2 1.4 1.3 C 1.4 -0.6 2.2 -2.0 3.6 -2.0 Z',
      fill: '#C44552',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 1.0 -0.7 L 6.1 -0.9 Q 5.6 1.8 1.4 1.4 Z',
      fill: 'paper',
      accentPathD: 'M 1.4 0.3 L 5.8 0.2',
      accentStroke: 'ink',
      accentStrokeWidth: 1.15,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 1.0 -0.9 L 6.2 -0.9 Q 5.8 1.7 1.3 1.6 Z',
      fill: 'paper',
      accentPathD: 'M 1.3 0.35 L 5.9 0.35',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 3.8 -3.6 C 5.8 -3.6 6.9 -1.3 6.9 1.3 C 6.9 3.8 5.8 5.4 3.8 5.4 C 2.0 5.4 1.0 3.8 1.0 1.3 C 1.0 -1.3 2.0 -3.6 3.8 -3.6 Z',
      fill: '#A8323E',
    },
  };
}

function makeComicFront(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -5.8 0.5 L -1.5 0.0 L 5.8 0.4',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -5.6 -1.0 L 5.6 -1.4 L 4.8 1.9 L -4.8 1.9 Z',
      fill: 'paper',
      accentPathD: 'M -5.0 0.2 L 5.0 0.0',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -6.4 -2.0 L 6.4 -2.0 L 5.4 4.4 L -5.4 4.4 Z',
      fill: '#1B1814',
      accentFillPathD: 'M -5.6 -1.7 L 5.6 -1.7 L 5.1 0.1 L -5.1 0.1 Z',
      accentFill: '#FFFFFF',
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -8.0 -2.6 L 8.0 -2.6 L 6.6 5.6 L -6.6 5.6 Z',
      fill: '#1B1814',
      accentFillPathD: 'M -7.1 -2.2 L 7.1 -2.2 L 6.5 -0.2 L -6.5 -0.2 Z',
      accentFill: '#FFFFFF',
      accentPathD: 'M -4.2 3.8 Q 0 2.0 4.2 3.8',
      accentStroke: '#E05A5A',
      accentStrokeWidth: 2.0,
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -2.2 -3.0 L 2.2 -3.0 L 4.2 -0.6 L 4.2 2.4 L 2.2 4.8 L -2.2 4.8 L -4.2 2.4 L -4.2 -0.6 Z',
      fill: '#1B1814',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -5.8 -1.2 L 5.8 -1.2 L 5.0 2.0 L -5.0 2.0 Z',
      fill: 'paper',
      accentPathD: 'M -5.2 0.6 L 5.2 0.6',
      accentStroke: 'ink',
      accentStrokeWidth: 1.5,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -6.8 -1.4 L 6.8 -1.4 L 6.0 2.2 L -6.0 2.2 Z',
      fill: 'paper',
      accentPathD: 'M -6.2 0.4 L 6.2 0.4 M -2.4 -1.3 L -2.4 2.1 M 2.4 -1.3 L 2.4 2.1',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -3.0 -4.8 L 3.0 -4.8 L 5.0 -1.4 L 5.0 3.0 L 3.0 6.2 L -3.0 6.2 L -5.0 3.0 L -5.0 -1.4 Z',
      fill: '#1B1814',
      accentFillPathD: 'M -3.4 -4.3 L 3.4 -4.3 L 3.9 -2.5 L -3.9 -2.5 Z',
      accentFill: '#FFFFFF',
    },
  };
}

function makeComicThreeQuarter(): Record<VisemeKey, MouthVariant> {
  const base = makeComicFront();
  return {
    ...base,
    open: {
      ...base.open,
      pathD: 'M -4.2 -2.0 L 6.6 -2.0 L 5.8 4.4 L -3.6 4.1 Z',
    },
    wide: {
      ...base.wide,
      pathD: 'M -5.2 -2.6 L 8.0 -2.6 L 6.8 5.6 L -4.4 5.2 Z',
    },
  };
}

function makeComicProfile(): Record<VisemeKey, MouthVariant> {
  return {
    closed: {
      viseme: 'closed',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.0 0.4 L 6.8 0.0',
      fill: 'none',
    },
    slight: {
      viseme: 'slight',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.4 -1.1 L 6.8 -1.4 L 6.4 1.9 L 0.6 1.8 Z',
      fill: 'paper',
    },
    open: {
      viseme: 'open',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.0 -2.0 L 7.0 -2.0 L 6.2 4.3 L 0.4 3.8 Z',
      fill: '#1B1814',
      accentFillPathD: 'M 0.5 -1.6 L 6.5 -1.6 L 6.1 0.0 L 0.5 0.0 Z',
      accentFill: '#FFFFFF',
    },
    wide: {
      viseme: 'wide',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M -0.4 -2.6 L 7.8 -2.6 L 6.8 5.4 L 0.0 4.6 Z',
      fill: '#1B1814',
      accentFillPathD: 'M 0.2 -2.2 L 7.2 -2.2 L 6.8 -0.4 L 0.2 -0.4 Z',
      accentFill: '#FFFFFF',
    },
    round: {
      viseme: 'round',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 2.0 -2.8 L 5.6 -2.8 L 7.0 -0.4 L 7.0 2.4 L 5.6 4.4 L 2.0 4.4 L 1.0 2.4 L 1.0 -0.4 Z',
      fill: '#1B1814',
    },
    bite_fv: {
      viseme: 'bite_fv',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.4 -1.2 L 6.8 -1.2 L 6.2 1.9 L 0.6 1.8 Z',
      fill: 'paper',
      accentPathD: 'M 0.8 0.4 L 6.4 0.4',
      accentStroke: 'ink',
      accentStrokeWidth: 1.4,
    },
    dental: {
      viseme: 'dental',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 0.4 -1.3 L 7.0 -1.3 L 6.4 2.0 L 0.6 1.8 Z',
      fill: 'paper',
      accentPathD: 'M 0.8 0.4 L 6.6 0.4',
      accentStroke: 'ink',
      accentStrokeWidth: 1.0,
    },
    surprised: {
      viseme: 'surprised',
      viewBox: MOUTH_VIEWBOX,
      pathD: 'M 1.6 -4.6 L 5.8 -4.6 L 7.2 -1.2 L 7.2 2.8 L 5.8 5.8 L 1.6 5.8 L 0.6 2.8 L 0.6 -1.2 Z',
      fill: '#1B1814',
    },
  };
}

export const BUILTIN_MOUTH_PACKS: MouthPack[] = [
  {
    id: 'stick_classic',
    name: 'Nét mực cổ điển (8 khẩu hình)',
    style: 'stick',
    isBuiltIn: true,
    description: 'Bộ miệng nét mực mảnh chuẩn PhanCanhVN với 8 viseme cho đủ 3 góc mặt.',
    variantsByAngle: {
      front: makeStickFront(),
      three_quarter: makeStickThreeQuarter(),
      profile: makeStickProfile(),
    },
  },
  {
    id: 'chibi_round',
    name: 'Chibi tròn dễ thương',
    style: 'chibi',
    isBuiltIn: true,
    description: 'Miệng tròn mềm mại có màu lưỡi hồng ấm, hợp hoạt hình chibi/kể chuyện.',
    variantsByAngle: {
      front: makeChibiFront(),
      three_quarter: makeChibiThreeQuarter(),
      profile: makeChibiProfile(),
    },
  },
  {
    id: 'comic_bold',
    name: 'Truyện tranh đậm nét',
    style: 'comic',
    isBuiltIn: true,
    description: 'Khẩu hình góc cạnh, tương phản cao kiểu comic/storyboard hành động.',
    variantsByAngle: {
      front: makeComicFront(),
      three_quarter: makeComicThreeQuarter(),
      profile: makeComicProfile(),
    },
  },
  MEO_MAP_MOUTH_PACK,
];

export const DEFAULT_MOUTH_PACK_ID = 'stick_classic';

// ---------------------------------------------------------------------------
// Lookup & Angle Mapping Helpers
// ---------------------------------------------------------------------------

export function mapHeadTurnToMouthAngle(
  headTurn: number | undefined,
  isBackHead = false
): MouthAngleKey {
  if (isBackHead) return 'back';
  const abs = Math.abs(headTurn ?? 0);
  if (abs >= 2) return 'profile';
  if (abs >= 1) return 'three_quarter';
  return 'front';
}

export function getAllMouthPacks(customPacks?: MouthPack[]): MouthPack[] {
  const seen = new Set<string>(BUILTIN_MOUTH_PACKS.map((p) => p.id));
  const extras = (customPacks || []).filter((p) => p && p.id && !seen.has(p.id));
  return [...BUILTIN_MOUTH_PACKS, ...extras];
}

export function findMouthPack(
  packId: string | undefined,
  customPacks?: MouthPack[]
): MouthPack {
  if (packId) {
    const all = getAllMouthPacks(customPacks);
    const hit = all.find((p) => p.id === packId);
    if (hit) return hit;
  }
  return BUILTIN_MOUTH_PACKS[0];
}

/**
 * Resolves the best matching MouthVariant for a given (pack, angle, viseme).
 * Falls back cleanly across similar visemes & angles if a user only uploaded 1–3 images.
 */
export function resolveMouthVariant(
  pack: MouthPack,
  angle: MouthAngleKey,
  viseme: VisemeKey
): MouthVariant | null {
  if (angle === 'back') return null;

  const angleChain = ANGLE_FALLBACK_ORDER[angle];
  const visemeChain = VISEME_FALLBACK_ORDER[viseme];

  for (const ang of angleChain) {
    const table = pack.variantsByAngle?.[ang];
    if (!table) continue;
    for (const v of visemeChain) {
      const hit = table[v];
      if (hit && (hit.svgOrDataUrl || hit.pathD)) {
        return hit;
      }
    }
  }

  // Final safety fallback to built-in stick_classic
  const builtinTable = BUILTIN_MOUTH_PACKS[0].variantsByAngle[angle] || BUILTIN_MOUTH_PACKS[0].variantsByAngle.front;
  return builtinTable?.[viseme] || builtinTable?.open || null;
}

export function getCharacterMouthAnchor(
  config: CharacterMouthConfig | undefined,
  angle: MouthAngleKey,
  isOverlayElement = false
): MouthAnchor {
  const base = isOverlayElement ? DEFAULT_OVERLAY_MOUTH_ANCHOR : DEFAULT_CHARACTER_LOCAL_ANCHOR;
  if (!config?.anchorsByAngle) return { ...base };
  const exact = config.anchorsByAngle[angle];
  if (exact) return { ...base, ...exact };
  if (angle === 'profile' && config.anchorsByAngle.three_quarter) {
    return { ...base, ...config.anchorsByAngle.three_quarter };
  }
  if (config.anchorsByAngle.front) {
    return { ...base, ...config.anchorsByAngle.front };
  }
  return { ...base };
}

// ---------------------------------------------------------------------------
// Custom Pack Upload, Sanitization & JSON Import/Export
// ---------------------------------------------------------------------------

function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export async function readMouthVariantFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  const isSvg = file.type === 'image/svg+xml' || lower.endsWith('.svg');
  const isPng = file.type === 'image/png' || lower.endsWith('.png');
  const isWebp = file.type === 'image/webp' || lower.endsWith('.webp');

  if (!isSvg && !isPng && !isWebp) {
    throw new Error('Chỉ hỗ trợ file ảnh miệng định dạng .svg, .png hoặc .webp.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('File miệng quá lớn (tối đa 4 MB mỗi khẩu hình).');
  }

  if (isSvg) {
    const raw = await file.text();
    const safe = sanitizeSvgMarkup(raw);
    if (!/<svg[\s>]/i.test(safe)) {
      throw new Error('File SVG không hợp lệ (thiếu thẻ <svg>).');
    }
    const encoded = encodeURIComponent(safe);
    return `data:image/svg+xml;charset=utf-8,${encoded}`;
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không thể đọc dữ liệu ảnh miệng.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi khi đọc file ảnh miệng.'));
    reader.readAsDataURL(file);
  });
}

export function createEmptyCustomMouthPack(
  name: string,
  style: MouthPackStyle = 'custom'
): MouthPack {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 24);
  return {
    id: `custom_${slug || 'pack'}_${Date.now().toString(36)}`,
    name: name.trim() || 'Bộ miệng tùy chỉnh',
    style,
    isBuiltIn: false,
    description: 'Bộ miệng tùy chỉnh lưu cục bộ offline.',
    variantsByAngle: {
      front: {},
      three_quarter: {},
      profile: {},
    },
  };
}

export function exportMouthPackJson(pack: MouthPack): string {
  return JSON.stringify(
    {
      format: 'phancanhvn_mouth_pack_v1',
      exportedAt: new Date().toISOString(),
      pack: {
        ...pack,
        isBuiltIn: false,
      },
    },
    null,
    2
  );
}

export function parseImportedMouthPackJson(rawJson: string): MouthPack {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File JSON không hợp lệ.');
  }

  const root = parsed as { pack?: unknown; id?: unknown; name?: unknown; variantsByAngle?: unknown };
  const candidate = (root.pack && typeof root.pack === 'object' ? root.pack : root) as Partial<MouthPack>;

  if (!candidate || typeof candidate !== 'object' || !candidate.name || !candidate.variantsByAngle) {
    throw new Error('Cấu trúc JSON MouthPack thiếu trường bắt buộc (name, variantsByAngle).');
  }

  const safeId =
    typeof candidate.id === 'string' && candidate.id.trim().length > 0
      ? candidate.id.startsWith('custom_')
        ? candidate.id
        : `custom_${candidate.id}`
      : `custom_import_${Date.now().toString(36)}`;

  // Sanitize any inline SVG data URLs
  const cleanAngles: MouthPack['variantsByAngle'] = {};
  const angles: VisibleMouthAngleKey[] = ['front', 'three_quarter', 'profile'];
  for (const ang of angles) {
    const src = candidate.variantsByAngle[ang];
    if (!src || typeof src !== 'object') continue;
    const out: Partial<Record<VisemeKey, MouthVariant>> = {};
    for (const v of ALL_VISEME_KEYS) {
      const item = src[v];
      if (!item || typeof item !== 'object') continue;
      if (typeof item.svgOrDataUrl === 'string' && item.svgOrDataUrl.startsWith('data:image/')) {
        out[v] = { ...item, viseme: v };
      } else if (typeof item.pathD === 'string' && item.pathD.trim().length > 0) {
        out[v] = { ...item, viseme: v };
      }
    }
    cleanAngles[ang] = out;
  }

  return {
    id: safeId,
    name: String(candidate.name).trim(),
    style: candidate.style || 'custom',
    isBuiltIn: false,
    description: candidate.description ? String(candidate.description) : undefined,
    variantsByAngle: cleanAngles,
  };
}

// ---------------------------------------------------------------------------
// Offline IndexedDB mirror for custom MouthPacks & CharacterMouthConfigs
// ---------------------------------------------------------------------------

const MOUTH_RIG_DB_NAME = 'phancanhvn_mouth_rig_db';
const MOUTH_RIG_DB_VERSION = 1;
const STORE_PACKS = 'custom_mouth_packs';
const STORE_CONFIGS = 'character_mouth_configs';

function openMouthRigDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng.'));
      return;
    }
    const req = indexedDB.open(MOUTH_RIG_DB_NAME, MOUTH_RIG_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CONFIGS)) {
        db.createObjectStore(STORE_CONFIGS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không thể mở kho bộ miệng cục bộ.'));
  });
}

export async function saveCustomMouthPacksToDb(packs: MouthPack[]): Promise<void> {
  try {
    const db = await openMouthRigDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_PACKS, 'readwrite');
      const store = tx.objectStore(STORE_PACKS);
      store.clear();
      for (const p of packs) {
        if (!p.isBuiltIn) store.put(p);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore storage errors
  }
}

export async function loadCustomMouthPacksFromDb(): Promise<MouthPack[]> {
  try {
    const db = await openMouthRigDb();
    return await new Promise<MouthPack[]>((resolve) => {
      const tx = db.transaction(STORE_PACKS, 'readonly');
      const req = tx.objectStore(STORE_PACKS).getAll();
      req.onsuccess = () => resolve((req.result as MouthPack[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveCharacterMouthConfigsToDb(
  configs: Record<string, CharacterMouthConfig>
): Promise<void> {
  try {
    const db = await openMouthRigDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CONFIGS, 'readwrite');
      const store = tx.objectStore(STORE_CONFIGS);
      store.clear();
      for (const [key, config] of Object.entries(configs)) {
        store.put({ key, config });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
