import { StoryAtmosphere, VideoEffectType } from './studio';
import { VoiceName } from './trivia';

export type FlowGenerationMode =
  | 'text-to-video'
  | 'ingredients-to-video'
  | 'frames-to-video';

export type FlowAspectRatio = '16:9' | '9:16' | '1:1';

export type FlowCameraMove =
  | 'static'
  | 'push-in'
  | 'pull-out'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'tilt-down'
  | 'orbit'
  | 'crane-up'
  | 'dolly-zoom'
  | 'handheld';

export type FlowTransitionStyle = 'smooth' | 'linear' | 'dramatic' | 'morph';

export type FlowAmbientAudio =
  | 'none'
  | 'rain-thunder'
  | 'city-neon'
  | 'cinematic-drone'
  | 'forest-wind'
  | 'ocean-waves'
  | 'lofi-pulse';

export type FlowIngredientRole =
  | 'character'
  | 'prop'
  | 'environment'
  | 'style';

export interface FlowIngredient {
  id: string;
  name: string;
  role: FlowIngredientRole;
  dataUrl: string;
  base64: string;
  mimeType: string;
  locked: boolean;
}

export interface FlowShotGrading {
  brightness: number; // -50 to 50
  contrast: number; // -50 to 50
  saturation: number; // -100 to 100
  warmth: number; // -50 to 50
  vignette: number; // 0 to 100
  blur: number; // 0 to 12
}

export interface FlowShot {
  id: string;
  title: string;
  mode: FlowGenerationMode;
  prompt: string;
  cameraMove: FlowCameraMove;
  cameraIntensity: number; // 20 to 100
  durationSec: number; // 4 to 50
  trimStart: number; // 0 to durationSec - 1
  trimEnd: number; // 1 to durationSec
  atmosphere: StoryAtmosphere;
  atmosphereIntensity: number; // 0 to 100
  effect: VideoEffectType;
  effectIntensity: number; // 0 to 100
  backdropColors: [string, string, string];
  grading: FlowShotGrading;
  ingredientIds: string[];
  startFrameUrl: string | null;
  endFrameUrl: string | null;
  transitionCurve: FlowTransitionStyle;
  dialogueText: string;
  dialogueVoice: VoiceName;
  dialogueAudioBase64: string | null;
  ambientAudio: FlowAmbientAudio;
  ambientVolume: number; // 0 to 1
  subtitleColor: string;
  letterbox: boolean;
}

export interface FlowDirectorShotPlan {
  title: string;
  prompt: string;
  cameraMove: FlowCameraMove;
  cameraIntensity: number;
  durationSec: number;
  atmosphere: StoryAtmosphere;
  atmosphereIntensity: number;
  effect: VideoEffectType;
  backdropColors: [string, string, string];
  grading: FlowShotGrading;
  dialogueText: string;
  ambientAudio: FlowAmbientAudio;
  subtitleColor: string;
}

export interface FlowDirectorResult {
  projectTitle: string;
  visualBible: string;
  continuitySummary: string;
  suggestedAmbient: FlowAmbientAudio;
  shots: FlowDirectorShotPlan[];
}

export const DEFAULT_FLOW_GRADING: FlowShotGrading = {
  brightness: 4,
  contrast: 12,
  saturation: 10,
  warmth: 4,
  vignette: 26,
  blur: 0,
};

export function createDefaultFlowShot(
  overrides: Partial<FlowShot> = {}
): FlowShot {
  const durationSec = overrides.durationSec ?? 6;
  return {
    id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Opening Scene',
    mode: 'text-to-video',
    prompt:
      'Golden hour mist drifting over a quiet neon city street after rain, cinematic 35mm lens',
    cameraMove: 'push-in',
    cameraIntensity: 65,
    durationSec,
    trimStart: 0,
    trimEnd: durationSec,
    atmosphere: 'rain',
    atmosphereIntensity: 60,
    effect: 'glow',
    effectIntensity: 40,
    backdropColors: ['#090d16', '#1e293b', '#0f766e'],
    grading: { ...DEFAULT_FLOW_GRADING },
    ingredientIds: [],
    startFrameUrl: null,
    endFrameUrl: null,
    transitionCurve: 'smooth',
    dialogueText: '',
    dialogueVoice: 'Zephyr',
    dialogueAudioBase64: null,
    ambientAudio: 'city-neon',
    ambientVolume: 0.45,
    subtitleColor: '#fef3c7',
    letterbox: true,
    ...overrides,
  };
}
