export type AspectRatioMode = 'original' | '1:1' | '16:9' | '9:16' | '4:5';

export type VideoEffectType =
  | 'none'
  | 'glitch'
  | 'vhs'
  | 'flash'
  | 'mirror'
  | 'grain'
  | 'glow'
  | 'sparkle'
  | 'zoom-pulse';

export type BeatEffectType =
  | 'none'
  | 'beat-zoom'
  | 'beat-flash'
  | 'beat-shake'
  | 'beat-rgb'
  | 'beat-vignette';

export type PhotoMotionType =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-lr'
  | 'beat-pulse';

export type BgCutoutMode = 'off' | 'subject' | 'chroma';
export type BgReplaceMode = 'blur' | 'solid' | 'gradient' | 'image';

export type StoryAtmosphere =
  | 'none'
  | 'rain'
  | 'snow'
  | 'fireflies'
  | 'embers'
  | 'stars'
  | 'petals'
  | 'mist'
  | 'lightning';

export type TextFontStyle = 'bold' | 'neon' | 'serif' | 'mono';
export type TextAnimation = 'none' | 'pop' | 'fade';

export type BuiltInSongId =
  | 'none'
  | 'lofi-90'
  | 'pop-118'
  | 'trap-132'
  | 'cinematic-85';

export interface DrawStroke {
  points: Array<{ x: number; y: number }>;
  color: string;
  size: number;
}

export interface VideoSegment {
  id: string;
  start: number;
  end: number;
  kept: boolean;
}

export interface TextLayer {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  position: 'top' | 'center' | 'bottom';
  color: string;
  bgColor: string;
  useBg: boolean;
  fontStyle: TextFontStyle;
  size: 'sm' | 'md' | 'lg';
  animation: TextAnimation;
}

export interface BgCutoutSettings {
  mode: BgCutoutMode;
  replaceMode: BgReplaceMode;
  chromaColor: string;
  tolerance: number; // 10 to 120
  feather: number; // 0 to 40
  subjectRadius: number; // 25 to 85 (%)
  bgBlur: number; // 6 to 30 px
  bgColor: string;
  storyBackdrop?: [string, string, string];
}

export interface PhotoEditSettings {
  presetName: string;
  brightness: number; // -50 to 50 (0 = normal)
  contrast: number; // -50 to 50 (0 = normal)
  saturation: number; // -100 to 100 (0 = normal)
  warmth: number; // -50 to 50 (0 = normal)
  fade: number; // 0 to 60
  vignette: number; // 0 to 100
  sepia: number; // 0 to 100
  grayscale: number; // 0 to 100
  blur: number; // 0 to 20
  rotateDeg: number; // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
  aspectRatio: AspectRatioMode;
  atmosphere: StoryAtmosphere;
  atmosphereIntensity: number; // 0 to 100
  overlayText: string;
  overlayColor: string;
  overlayPosition: 'top' | 'center' | 'bottom';
  bgCutout: BgCutoutSettings;
}

export interface VideoEditSettings {
  presetName: string;
  templateName: string;
  brightness: number; // -50 to 50
  contrast: number; // -50 to 50
  saturation: number; // -100 to 100
  warmth: number; // -50 to 50
  sepia: number; // 0 to 100
  grayscale: number; // 0 to 100
  vignette: number; // 0 to 100
  blur: number; // 0 to 20
  rotateDeg: number; // 0, 90, 180, 270
  flipH: boolean;
  aspectRatio: AspectRatioMode;
  playbackRate: number; // 0.5 to 2
  muted: boolean;
  videoVolume: number; // 0 to 1
  songVolume: number; // 0 to 1
  fadeEdges: boolean;
  effect: VideoEffectType;
  effectIntensity: number; // 0 to 100
  beatEffect: BeatEffectType;
  beatBpm: number; // 60 to 180
  beatIntensity: number; // 0 to 100
  atmosphere: StoryAtmosphere;
  atmosphereIntensity: number; // 0 to 100
  photoMotion: PhotoMotionType;
  bgCutout: BgCutoutSettings;
  overlayText: string;
  overlayColor: string;
  overlayPosition: 'top' | 'center' | 'bottom';
}

export interface StoryTransformResult {
  storyTitle: string;
  moodName: string;
  transformationSummary: string;
  photoCaption: string;
  captionColor: string;
  fontStyle: TextFontStyle;
  atmosphere: StoryAtmosphere;
  atmosphereIntensity: number;
  bgMode: BgCutoutMode;
  bgReplaceMode: BgReplaceMode;
  bgBackdropColors: [string, string, string];
  effect: VideoEffectType;
  photoMotion: PhotoMotionType;
  suggestedBeat: BuiltInSongId;
  grading: {
    brightness: number;
    contrast: number;
    saturation: number;
    warmth: number;
    fade: number;
    vignette: number;
    sepia: number;
    grayscale: number;
    blur: number;
  };
  scenes: Array<{
    caption: string;
    moodNote: string;
  }>;
}

export const DEFAULT_BG_CUTOUT: BgCutoutSettings = {
  mode: 'off',
  replaceMode: 'blur',
  chromaColor: '#00b140',
  tolerance: 55,
  feather: 14,
  subjectRadius: 56,
  bgBlur: 18,
  bgColor: '#0f172a',
};

export const DEFAULT_PHOTO_SETTINGS: PhotoEditSettings = {
  presetName: 'Original',
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  fade: 0,
  vignette: 0,
  sepia: 0,
  grayscale: 0,
  blur: 0,
  rotateDeg: 0,
  flipH: false,
  flipV: false,
  aspectRatio: 'original',
  atmosphere: 'none',
  atmosphereIntensity: 65,
  overlayText: '',
  overlayColor: '#ffffff',
  overlayPosition: 'bottom',
  bgCutout: { ...DEFAULT_BG_CUTOUT },
};

export const DEFAULT_VIDEO_SETTINGS: VideoEditSettings = {
  presetName: 'Original',
  templateName: 'None',
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  sepia: 0,
  grayscale: 0,
  vignette: 0,
  blur: 0,
  rotateDeg: 0,
  flipH: false,
  aspectRatio: 'original',
  playbackRate: 1,
  muted: false,
  videoVolume: 1,
  songVolume: 0.8,
  fadeEdges: false,
  effect: 'none',
  effectIntensity: 65,
  beatEffect: 'none',
  beatBpm: 120,
  beatIntensity: 70,
  atmosphere: 'none',
  atmosphereIntensity: 65,
  photoMotion: 'zoom-in',
  bgCutout: { ...DEFAULT_BG_CUTOUT },
  overlayText: '',
  overlayColor: '#ffffff',
  overlayPosition: 'bottom',
};
