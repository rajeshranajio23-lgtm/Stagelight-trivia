import {
  AspectRatioMode,
  BeatEffectType,
  BgCutoutSettings,
  BuiltInSongId,
  DrawStroke,
  PhotoMotionType,
  StoryAtmosphere,
  TextLayer,
  VideoEffectType,
} from '../types/studio';

export interface RenderStudioOptions {
  timeSec?: number;
  totalDurationSec?: number;
  isPhotoReel?: boolean;
  photoMotion?: PhotoMotionType;
  effect?: VideoEffectType;
  effectIntensity?: number;
  beatEffect?: BeatEffectType;
  beatBpm?: number;
  beatIntensity?: number;
  audioEnergy?: number;
  atmosphere?: StoryAtmosphere;
  atmosphereIntensity?: number;
  strokes?: DrawStroke[];
  textLayers?: TextLayer[];
  bgImage?: HTMLImageElement | null;
  blackFadeOpacity?: number;
}

export interface StudioTemplateDef {
  id: string;
  name: string;
  subtitle: string;
  patch: {
    templateName: string;
    presetName: string;
    aspectRatio?: AspectRatioMode;
    brightness: number;
    contrast: number;
    saturation: number;
    warmth: number;
    sepia: number;
    grayscale: number;
    vignette: number;
    blur: number;
    fadeEdges: boolean;
    effect: VideoEffectType;
    effectIntensity: number;
    beatEffect: BeatEffectType;
    beatBpm: number;
    beatIntensity: number;
    photoMotion: PhotoMotionType;
    bgMode?: 'off' | 'subject';
    bgReplace?: 'blur' | 'gradient';
    sampleOverlayText?: string;
    sampleOverlayColor?: string;
  };
}

export const VIDEO_TEMPLATES: StudioTemplateDef[] = [
  {
    id: 'reels-beat-drop',
    name: 'Reels Beat Drop',
    subtitle: '9:16 · Beat Zoom · Flash',
    patch: {
      templateName: 'Reels Beat Drop',
      presetName: 'Crisp Vlog',
      aspectRatio: '9:16',
      brightness: 6,
      contrast: 18,
      saturation: 22,
      warmth: 4,
      sepia: 0,
      grayscale: 0,
      vignette: 18,
      blur: 0,
      fadeEdges: true,
      effect: 'zoom-pulse',
      effectIntensity: 60,
      beatEffect: 'beat-zoom',
      beatBpm: 128,
      beatIntensity: 85,
      photoMotion: 'beat-pulse',
      sampleOverlayText: 'BEAT DROP',
      sampleOverlayColor: '#fbbf24',
    },
  },
  {
    id: 'photo-50s-story',
    name: '50s Photo Story',
    subtitle: 'Ken Burns · Warm · Fade',
    patch: {
      templateName: '50s Photo Story',
      presetName: 'Warm Sunset',
      aspectRatio: 'original',
      brightness: 4,
      contrast: 10,
      saturation: 12,
      warmth: 24,
      sepia: 12,
      grayscale: 0,
      vignette: 28,
      blur: 0,
      fadeEdges: true,
      effect: 'sparkle',
      effectIntensity: 55,
      beatEffect: 'none',
      beatBpm: 90,
      beatIntensity: 50,
      photoMotion: 'zoom-in',
      sampleOverlayText: 'MEMORIES',
      sampleOverlayColor: '#fef3c7',
    },
  },
  {
    id: 'neon-glitch',
    name: 'Neon Glitch Cut',
    subtitle: 'RGB Glitch · Beat RGB',
    patch: {
      templateName: 'Neon Glitch Cut',
      presetName: 'Cinematic',
      brightness: -2,
      contrast: 24,
      saturation: 28,
      warmth: -14,
      sepia: 0,
      grayscale: 0,
      vignette: 34,
      blur: 0,
      fadeEdges: false,
      effect: 'glitch',
      effectIntensity: 70,
      beatEffect: 'beat-rgb',
      beatBpm: 132,
      beatIntensity: 80,
      photoMotion: 'beat-pulse',
      sampleOverlayText: 'NIGHT VIBES',
      sampleOverlayColor: '#38bdf8',
    },
  },
  {
    id: 'retro-vhs-98',
    name: 'Retro VHS 1998',
    subtitle: 'VHS Scan · Grain · Sepia',
    patch: {
      templateName: 'Retro VHS 1998',
      presetName: 'Retro',
      brightness: 2,
      contrast: -6,
      saturation: -16,
      warmth: 18,
      sepia: 28,
      grayscale: 0,
      vignette: 38,
      blur: 0,
      fadeEdges: true,
      effect: 'vhs',
      effectIntensity: 75,
      beatEffect: 'beat-shake',
      beatBpm: 96,
      beatIntensity: 45,
      photoMotion: 'pan-lr',
      sampleOverlayText: 'REC 1998',
      sampleOverlayColor: '#fde68a',
    },
  },
  {
    id: 'dslr-portrait',
    name: 'DSLR BG Blur',
    subtitle: 'Subject Cutout · Bokeh',
    patch: {
      templateName: 'DSLR BG Blur',
      presetName: 'Crisp Vlog',
      brightness: 6,
      contrast: 14,
      saturation: 14,
      warmth: 8,
      sepia: 0,
      grayscale: 0,
      vignette: 20,
      blur: 0,
      fadeEdges: true,
      effect: 'glow',
      effectIntensity: 45,
      beatEffect: 'none',
      beatBpm: 110,
      beatIntensity: 50,
      photoMotion: 'zoom-in',
      bgMode: 'subject',
      bgReplace: 'blur',
    },
  },
  {
    id: 'noir-flash',
    name: 'Noir Strobe',
    subtitle: 'B&W · Flash · Vignette',
    patch: {
      templateName: 'Noir Strobe',
      presetName: 'Noir B&W',
      brightness: -4,
      contrast: 28,
      saturation: -100,
      warmth: 0,
      sepia: 0,
      grayscale: 100,
      vignette: 48,
      blur: 0,
      fadeEdges: true,
      effect: 'grain',
      effectIntensity: 60,
      beatEffect: 'beat-flash',
      beatBpm: 120,
      beatIntensity: 75,
      photoMotion: 'zoom-out',
    },
  },
];

export const BUILTIN_BEAT_TRACKS: Array<{
  id: Exclude<BuiltInSongId, 'none'>;
  name: string;
  bpm: number;
  vibe: string;
}> = [
  { id: 'lofi-90', name: 'Lo-Fi Chill Groove', bpm: 90, vibe: 'Warm Chill' },
  { id: 'pop-118', name: 'Upbeat Reels Pop', bpm: 118, vibe: 'Energetic' },
  { id: 'trap-132', name: 'Bass Drop 808', bpm: 132, vibe: 'Hard Beat' },
  { id: 'cinematic-85', name: 'Dreamy Story Pad', bpm: 85, vibe: 'Emotional' },
];

export function getTargetAspectRatio(mode: AspectRatioMode): number | null {
  switch (mode) {
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case '4:5':
      return 4 / 5;
    default:
      return null;
  }
}

export function computeBeatPulse(
  timeSec: number,
  bpm: number,
  audioEnergy = 0
): number {
  const safeBpm = Math.min(200, Math.max(40, bpm || 120));
  const beatsElapsed = timeSec * (safeBpm / 60);
  const phase = beatsElapsed - Math.floor(beatsElapsed);
  // Sharp kick envelope on the downbeat decaying quickly
  const bpmPulse = Math.exp(-phase * 5.2);
  return Math.min(1, Math.max(bpmPulse, audioEnergy * 0.95));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 0;
    const g = parseInt(clean[1] + clean[1], 16) || 0;
    const b = parseInt(clean[2] + clean[2], 16) || 0;
    return [r, g, b];
  }
  const full = clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return [r, g, b];
}

// Reusable scratch canvases for background cutting & effects to avoid GC spikes
let scratchFgCanvas: HTMLCanvasElement | null = null;
let scratchBgCanvas: HTMLCanvasElement | null = null;
let scratchFxCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(slot: 'fg' | 'bg' | 'fx'): HTMLCanvasElement {
  if (slot === 'fg') {
    if (!scratchFgCanvas) scratchFgCanvas = document.createElement('canvas');
    return scratchFgCanvas;
  }
  if (slot === 'bg') {
    if (!scratchBgCanvas) scratchBgCanvas = document.createElement('canvas');
    return scratchBgCanvas;
  }
  if (!scratchFxCanvas) scratchFxCanvas = document.createElement('canvas');
  return scratchFxCanvas;
}

function drawBackgroundReplacement(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  source: HTMLImageElement | HTMLVideoElement,
  drawSourceCentered: (targetCtx: CanvasRenderingContext2D, targetW: number, targetH: number) => void,
  bgCutout: BgCutoutSettings,
  bgImage?: HTMLImageElement | null
) {
  if (bgCutout.replaceMode === 'solid') {
    ctx.fillStyle = bgCutout.bgColor || '#0f172a';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (bgCutout.replaceMode === 'gradient') {
    const [c1, c2, c3] = bgCutout.storyBackdrop ?? [
      '#0f172a',
      '#312e81',
      '#b45309',
    ];
    const grad = ctx.createLinearGradient(0, 0, w * 0.25, h);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.55, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric horizon bloom behind subject
    const glow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      w * 0.04,
      w * 0.5,
      h * 0.48,
      Math.max(w, h) * 0.6
    );
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (bgCutout.replaceMode === 'image' && bgImage && bgImage.naturalWidth) {
    const scale = Math.max(w / bgImage.naturalWidth, h / bgImage.naturalHeight);
    const dw = bgImage.naturalWidth * scale;
    const dh = bgImage.naturalHeight * scale;
    ctx.drawImage(bgImage, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return;
  }

  // Default: DSLR Blur Background
  ctx.save();
  ctx.filter = `blur(${Math.max(4, bgCutout.bgBlur || 16)}px) brightness(86%)`;
  drawSourceCentered(ctx, w, h);
  ctx.restore();
  void source;
}

export function renderStudioFrame(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  settings: {
    brightness: number;
    contrast: number;
    saturation: number;
    warmth: number;
    fade?: number;
    vignette: number;
    sepia: number;
    grayscale: number;
    blur?: number;
    rotateDeg: number;
    flipH: boolean;
    flipV?: boolean;
    aspectRatio?: AspectRatioMode;
    overlayText: string;
    overlayColor: string;
    overlayPosition: 'top' | 'center' | 'bottom';
    bgCutout?: BgCutoutSettings;
  },
  maxOutDim = 1600,
  options?: RenderStudioOptions
) {
  if (!srcWidth || !srcHeight) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const timeSec = options?.timeSec ?? 0;
  const totalDur = Math.max(1, options?.totalDurationSec ?? 50);
  const progress = Math.min(1, Math.max(0, timeSec / totalDur));

  const isQuarterTurn = settings.rotateDeg === 90 || settings.rotateDeg === 270;
  const rotW = isQuarterTurn ? srcHeight : srcWidth;
  const rotH = isQuarterTurn ? srcWidth : srcHeight;

  const desiredRatio = settings.aspectRatio
    ? getTargetAspectRatio(settings.aspectRatio)
    : null;

  let outW = rotW;
  let outH = rotH;
  if (desiredRatio) {
    const currentRatio = rotW / rotH;
    if (currentRatio > desiredRatio) {
      outW = Math.round(rotH * desiredRatio);
    } else {
      outH = Math.round(rotW / desiredRatio);
    }
  }

  const scale = Math.min(1, maxOutDim / Math.max(outW, outH));
  const finalW = Math.max(2, Math.round(outW * scale));
  const finalH = Math.max(2, Math.round(outH * scale));

  if (canvas.width !== finalW || canvas.height !== finalH) {
    canvas.width = finalW;
    canvas.height = finalH;
  }

  const beatType = options?.beatEffect ?? 'none';
  const beatStrength = (options?.beatIntensity ?? 70) / 100;
  const beatPulse =
    beatType !== 'none'
      ? computeBeatPulse(
          timeSec,
          options?.beatBpm ?? 120,
          options?.audioEnergy ?? 0
        ) * beatStrength
      : 0;

  const fxType = options?.effect ?? 'none';
  const fxStrength = (options?.effectIntensity ?? 65) / 100;

  // Dynamic transform for Ken Burns (Photo 50s+ Reel) + Beat Zoom/Shake + Zoom Pulse
  let zoomFactor = 1;
  let panOffsetX = 0;
  let panOffsetY = 0;

  if (options?.isPhotoReel) {
    const motion = options.photoMotion ?? 'zoom-in';
    if (motion === 'zoom-in') {
      zoomFactor *= 1 + 0.16 * progress;
    } else if (motion === 'zoom-out') {
      zoomFactor *= 1.16 - 0.16 * progress;
    } else if (motion === 'pan-lr') {
      zoomFactor *= 1.14;
      panOffsetX = Math.sin(progress * Math.PI * 2) * (finalW * 0.045);
    } else if (motion === 'beat-pulse') {
      zoomFactor *=
        1.04 +
        0.04 * Math.sin(timeSec * 2.5) +
        computeBeatPulse(timeSec, options?.beatBpm ?? 120, options?.audioEnergy) *
          0.06;
    }
  }

  if (fxType === 'zoom-pulse') {
    zoomFactor *= 1 + (0.04 + 0.04 * Math.sin(timeSec * 4.5)) * fxStrength;
  }
  if (beatType === 'beat-zoom') {
    zoomFactor *= 1 + beatPulse * 0.12;
  }
  if (beatType === 'beat-shake') {
    panOffsetX += Math.sin(timeSec * 48) * beatPulse * 14;
    panOffsetY += Math.cos(timeSec * 37) * beatPulse * 10;
  }

  const b =
    100 +
    settings.brightness * 1.2 +
    (beatType === 'beat-flash' ? beatPulse * 48 : 0) +
    (fxType === 'flash'
      ? Math.max(0, Math.sin(timeSec * 16)) * 38 * fxStrength
      : 0);
  const c = 100 + settings.contrast * 1.2;
  const s = 100 + settings.saturation;
  const blurPx = settings.blur ?? 0;

  const filterStr = `brightness(${b}%) contrast(${c}%) saturate(${s}%) sepia(${settings.sepia}%) grayscale(${settings.grayscale}%) blur(${blurPx}px)`;

  const drawTransformedSource = (
    targetCtx: CanvasRenderingContext2D,
    w: number,
    h: number,
    mirrorHalf = false
  ) => {
    targetCtx.save();
    targetCtx.translate(w / 2 + panOffsetX, h / 2 + panOffsetY);
    targetCtx.scale(zoomFactor, zoomFactor);
    targetCtx.rotate((settings.rotateDeg * Math.PI) / 180);
    targetCtx.scale(settings.flipH ? -1 : 1, settings.flipV ? -1 : 1);

    const drawScale = Math.max(w / rotW, h / rotH);
    const drawW = srcWidth * drawScale;
    const drawH = srcHeight * drawScale;

    if (mirrorHalf) {
      targetCtx.scale(-1, 1);
    }
    targetCtx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
    targetCtx.restore();
  };

  ctx.save();
  ctx.clearRect(0, 0, finalW, finalH);

  const bgCutout = settings.bgCutout;
  const useBgCutout = bgCutout && bgCutout.mode !== 'off';

  if (useBgCutout && bgCutout) {
    // 1. Render Background Replacement layer
    const bgCanvas = getScratchCanvas('bg');
    if (bgCanvas.width !== finalW || bgCanvas.height !== finalH) {
      bgCanvas.width = finalW;
      bgCanvas.height = finalH;
    }
    const bgCtx = bgCanvas.getContext('2d');
    if (bgCtx) {
      bgCtx.clearRect(0, 0, finalW, finalH);
      drawBackgroundReplacement(
        bgCtx,
        finalW,
        finalH,
        source,
        (tCtx, tw, th) => drawTransformedSource(tCtx, tw, th),
        bgCutout,
        options?.bgImage
      );
      ctx.drawImage(bgCanvas, 0, 0, finalW, finalH);
    }

    // 2. Render Foreground subject cutout onto scratch canvas
    const fgScale = Math.min(1, 520 / Math.max(finalW, finalH));
    const fgW = Math.max(2, Math.round(finalW * fgScale));
    const fgH = Math.max(2, Math.round(finalH * fgScale));
    const fgCanvas = getScratchCanvas('fg');
    if (fgCanvas.width !== fgW || fgCanvas.height !== fgH) {
      fgCanvas.width = fgW;
      fgCanvas.height = fgH;
    }
    const fgCtx = fgCanvas.getContext('2d', { willReadFrequently: true });
    if (fgCtx) {
      fgCtx.clearRect(0, 0, fgW, fgH);
      fgCtx.save();
      fgCtx.filter = filterStr;
      drawTransformedSource(fgCtx, fgW, fgH);
      fgCtx.restore();

      if (bgCutout.mode === 'chroma') {
        const imgData = fgCtx.getImageData(0, 0, fgW, fgH);
        const data = imgData.data;
        const [kr, kg, kb] = hexToRgb(bgCutout.chromaColor || '#00b140');
        const tol = bgCutout.tolerance ?? 55;
        const feather = Math.max(4, bgCutout.feather ?? 14);
        for (let i = 0; i < data.length; i += 4) {
          const dr = data[i] - kr;
          const dg = data[i + 1] - kg;
          const db = data[i + 2] - kb;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          if (dist < tol) {
            data[i + 3] = 0;
          } else if (dist < tol + feather) {
            const alphaFactor = (dist - tol) / feather;
            data[i + 3] = Math.round(data[i + 3] * alphaFactor);
          }
        }
        fgCtx.putImageData(imgData, 0, 0);
      } else if (bgCutout.mode === 'subject') {
        // Soft center-subject focus cutout matte
        fgCtx.save();
        fgCtx.globalCompositeOperation = 'destination-in';
        const radPct = (bgCutout.subjectRadius ?? 56) / 100;
        const rInner = Math.min(fgW, fgH) * radPct * 0.48;
        const rOuter = Math.min(fgW, fgH) * radPct * 0.92;
        const grad = fgCtx.createRadialGradient(
          fgW * 0.5,
          fgH * 0.46,
          rInner,
          fgW * 0.5,
          fgH * 0.48,
          rOuter
        );
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.65, 'rgba(0,0,0,0.92)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        fgCtx.fillStyle = grad;
        fgCtx.fillRect(0, 0, fgW, fgH);
        fgCtx.restore();
      }

      ctx.drawImage(fgCanvas, 0, 0, finalW, finalH);
    }
  } else {
    // Standard single-pass filtered draw
    ctx.save();
    ctx.filter = filterStr;
    drawTransformedSource(ctx, finalW, finalH);

    if (fxType === 'mirror') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(finalW / 2, 0, finalW / 2, finalH);
      ctx.clip();
      drawTransformedSource(ctx, finalW, finalH, true);
      ctx.restore();
    }
    ctx.restore();
  }

  // Warmth / Cool color tint
  if (settings.warmth !== 0) {
    ctx.save();
    const alpha = Math.min(0.32, Math.abs(settings.warmth) / 160);
    ctx.fillStyle =
      settings.warmth > 0
        ? `rgba(255, 168, 56, ${alpha})`
        : `rgba(72, 160, 255, ${alpha})`;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(0, 0, finalW, finalH);
    ctx.restore();
  }

  // Matte film shadow fade
  if ((settings.fade ?? 0) > 0) {
    ctx.save();
    const fadeAlpha = Math.min(0.32, (settings.fade ?? 0) / 180);
    ctx.fillStyle = `rgba(30, 36, 52, ${fadeAlpha})`;
    ctx.globalCompositeOperation = 'lighten';
    ctx.fillRect(0, 0, finalW, finalH);
    ctx.restore();
  }

  // CapCut Visual Effects & Beat RGB overlays
  const rgbShiftAmount =
    (fxType === 'glitch' ? 14 * fxStrength : 0) +
    (beatType === 'beat-rgb' ? beatPulse * 18 : 0);

  if (rgbShiftAmount > 1) {
    const fxCanvas = getScratchCanvas('fx');
    if (fxCanvas.width !== finalW || fxCanvas.height !== finalH) {
      fxCanvas.width = finalW;
      fxCanvas.height = finalH;
    }
    const fxCtx = fxCanvas.getContext('2d');
    if (fxCtx) {
      fxCtx.clearRect(0, 0, finalW, finalH);
      fxCtx.drawImage(canvas, 0, 0);

      const jitter = Math.sin(timeSec * 37) * rgbShiftAmount;
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(fxCanvas, jitter, 0);
      ctx.drawImage(fxCanvas, -jitter, 0);
      ctx.restore();

      if (fxType === 'glitch') {
        // Horizontal glitch tear slices
        ctx.save();
        for (let i = 0; i < 4; i++) {
          const sy = ((Math.sin(timeSec * 19 + i * 7) * 0.5 + 0.5) * finalH) % finalH;
          const sh = Math.max(6, Math.round(finalH * 0.04));
          const offset = Math.cos(timeSec * 29 + i * 3) * 24 * fxStrength;
          ctx.drawImage(fxCanvas, 0, sy, finalW, sh, offset, sy, finalW, sh);
        }
        ctx.restore();
      }
    }
  }

  if (fxType === 'vhs') {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.06 * fxStrength})`;
    for (let y = 0; y < finalH; y += 6) {
      ctx.fillRect(0, y, finalW, 2);
    }
    const barY = ((timeSec * 90) % (finalH + 60)) - 30;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.14 * fxStrength})`;
    ctx.fillRect(0, barY, finalW, 12);
    ctx.restore();
  }

  if (fxType === 'glow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.24 * fxStrength;
    ctx.filter = 'blur(12px)';
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  }

  if (fxType === 'grain') {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.12 * fxStrength})`;
    const seed = Math.floor(timeSec * 24) + 1;
    const count = Math.round(140 * fxStrength);
    for (let i = 0; i < count; i++) {
      const gx = ((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1;
      const gy = ((Math.sin(seed * 39.346 + i * 11.135) * 24634.6345) % 1 + 1) % 1;
      ctx.fillRect(gx * finalW, gy * finalH, 2, 2);
    }
    ctx.restore();
  }

  if (fxType === 'sparkle') {
    ctx.save();
    const count = Math.round(18 * fxStrength) + 6;
    for (let i = 0; i < count; i++) {
      const sx = (((i * 0.6180339 + timeSec * 0.03 * ((i % 3) + 1)) % 1) + 1) % 1;
      const sy = (((i * 0.381966 + Math.sin(timeSec + i) * 0.05) % 1) + 1) % 1;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 3 + i));
      const r = (2 + (i % 4)) * (finalW / 720) * pulse;
      ctx.fillStyle = `rgba(253, 224, 71, ${0.65 * pulse * fxStrength})`;
      ctx.beginPath();
      ctx.arc(sx * finalW, sy * finalH, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Story Atmosphere Overlays (Rain, Snow, Fireflies, Embers, Stars, Petals, Mist, Lightning)
  const atmo = options?.atmosphere ?? 'none';
  const atmoStrength = Math.min(
    1,
    Math.max(0.1, (options?.atmosphereIntensity ?? 65) / 100)
  );
  if (atmo !== 'none') {
    const t = options?.timeSec ?? 2.4;
    ctx.save();

    if (atmo === 'rain' || atmo === 'lightning') {
      const dropCount = Math.round(95 * atmoStrength) + 25;
      ctx.strokeStyle = `rgba(191, 219, 254, ${0.42 * atmoStrength})`;
      ctx.lineWidth = Math.max(1.2, finalW / 640);
      ctx.lineCap = 'round';
      for (let i = 0; i < dropCount; i++) {
        const seedX = ((Math.sin(i * 19.31) * 43758.5453) % 1 + 1) % 1;
        const speed = 0.65 + (i % 5) * 0.14;
        const x = ((seedX + t * 0.12) % 1.15) * finalW - finalW * 0.05;
        const y =
          ((((i * 0.37) % 1) + t * speed) % 1.1) * finalH - finalH * 0.05;
        const len = (18 + (i % 4) * 8) * (finalH / 720);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.22, y + len);
        ctx.stroke();
      }
      if (atmo === 'lightning') {
        const flashPhase = Math.sin(t * 2.1) * Math.sin(t * 7.7);
        if (flashPhase > 0.68 || Math.abs(t - 2.4) < 0.05) {
          ctx.fillStyle = `rgba(224, 242, 254, ${0.26 * atmoStrength})`;
          ctx.fillRect(0, 0, finalW, finalH);
        }
        // Stylized forked lightning bolt in upper sky
        ctx.strokeStyle = `rgba(240, 249, 255, ${0.78 * atmoStrength})`;
        ctx.lineWidth = Math.max(2, finalW / 320);
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        const bx = finalW * 0.72;
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx - finalW * 0.04, finalH * 0.12);
        ctx.lineTo(bx + finalW * 0.02, finalH * 0.18);
        ctx.lineTo(bx - finalW * 0.05, finalH * 0.34);
        ctx.stroke();
      }
    } else if (atmo === 'snow') {
      const flakeCount = Math.round(75 * atmoStrength) + 20;
      for (let i = 0; i < flakeCount; i++) {
        const rx = (((i * 0.61803 + Math.sin(t * 0.9 + i) * 0.03) % 1) + 1) % 1;
        const ry = (((i * 0.38196 + t * (0.12 + (i % 4) * 0.03)) % 1) + 1) % 1;
        const radius = (1.8 + (i % 4) * 1.1) * (finalW / 720);
        ctx.fillStyle = `rgba(248, 250, 252, ${(0.5 + (i % 3) * 0.15) * atmoStrength})`;
        ctx.beginPath();
        ctx.arc(rx * finalW, ry * finalH, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (atmo === 'fireflies') {
      const orbCount = Math.round(36 * atmoStrength) + 10;
      for (let i = 0; i < orbCount; i++) {
        const fx =
          (((i * 0.7548 + Math.sin(t * 0.7 + i * 1.7) * 0.06) % 1) + 1) % 1;
        const fy =
          (((i * 0.5698 + Math.cos(t * 0.6 + i * 2.3) * 0.06) % 1) + 1) % 1;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i));
        const r = (3 + (i % 4) * 1.6) * (finalW / 720);
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 14;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.8 * pulse * atmoStrength})`;
        ctx.beginPath();
        ctx.arc(fx * finalW, fy * finalH, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (atmo === 'embers') {
      const sparkCount = Math.round(55 * atmoStrength) + 18;
      for (let i = 0; i < sparkCount; i++) {
        const ex =
          (((i * 0.618 + Math.sin(t * 1.4 + i) * 0.04) % 1) + 1) % 1;
        const ey =
          1 - ((((i * 0.412 + t * (0.18 + (i % 5) * 0.05)) % 1) + 1) % 1);
        const r = (1.8 + (i % 3) * 1.2) * (finalW / 720);
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 10;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(251, 146, 60, ${0.85 * atmoStrength})`
            : `rgba(253, 224, 71, ${0.8 * atmoStrength})`;
        ctx.beginPath();
        ctx.arc(ex * finalW, ey * finalH, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (atmo === 'stars') {
      const starCount = Math.round(80 * atmoStrength) + 25;
      for (let i = 0; i < starCount; i++) {
        const sx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
        const sy =
          (((Math.cos(i * 78.233) * 24634.6345) % 1 + 1) % 1) * 0.72;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 + i));
        const r = (1.2 + (i % 3) * 0.9) * (finalW / 720);
        ctx.fillStyle = `rgba(241, 245, 249, ${0.85 * twinkle * atmoStrength})`;
        ctx.beginPath();
        ctx.arc(sx * finalW, sy * finalH, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (atmo === 'petals') {
      const petalCount = Math.round(40 * atmoStrength) + 14;
      for (let i = 0; i < petalCount; i++) {
        const px = (((i * 0.73 + t * 0.07 + Math.sin(t + i) * 0.04) % 1) + 1) % 1;
        const py = (((i * 0.49 + t * 0.14) % 1) + 1) % 1;
        ctx.save();
        ctx.translate(px * finalW, py * finalH);
        ctx.rotate(t * 1.4 + i);
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(244, 114, 182, ${0.75 * atmoStrength})`
            : `rgba(253, 186, 116, ${0.75 * atmoStrength})`;
        const rx = (5 + (i % 3) * 2) * (finalW / 720);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, rx * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (atmo === 'mist') {
      for (let i = 0; i < 4; i++) {
        const mx =
          finalW * (0.2 + i * 0.22 + Math.sin(t * 0.3 + i) * 0.08);
        const my = finalH * (0.72 + (i % 2) * 0.12);
        const r = finalW * 0.38;
        const fog = ctx.createRadialGradient(mx, my, 0, mx, my, r);
        fog.addColorStop(0, `rgba(226, 232, 240, ${0.26 * atmoStrength})`);
        fog.addColorStop(1, 'rgba(226, 232, 240, 0)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, finalW, finalH);
      }
    }

    ctx.restore();
  }

  // Vignette (plus optional Beat Vignette boost)
  const totalVignette = Math.min(
    100,
    settings.vignette + (beatType === 'beat-vignette' ? beatPulse * 62 : 0)
  );
  if (totalVignette > 0) {
    ctx.save();
    const radius = Math.hypot(finalW / 2, finalH / 2);
    const grad = ctx.createRadialGradient(
      finalW / 2,
      finalH / 2,
      radius * 0.35,
      finalW / 2,
      finalH / 2,
      radius
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, totalVignette / 108)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, finalW, finalH);
    ctx.restore();
  }

  // Freehand brush strokes (normalized 0..1 coordinates)
  if (options?.strokes && options.strokes.length > 0) {
    const baseDim = Math.min(finalW, finalH);
    for (const stroke of options.strokes) {
      if (stroke.points.length === 0) continue;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = Math.max(2, stroke.size * (baseDim / 700));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(
          stroke.points[0].x * finalW,
          stroke.points[0].y * finalH,
          ctx.lineWidth / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x * finalW, stroke.points[0].y * finalH);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x * finalW, stroke.points[i].y * finalH);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Primary Caption / Watermark Overlay
  const caption = settings.overlayText.trim();
  if (caption) {
    ctx.save();
    const fontSize = Math.max(18, Math.round(Math.min(finalW, finalH) * 0.055));
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const y =
      settings.overlayPosition === 'top'
        ? Math.max(fontSize, finalH * 0.1)
        : settings.overlayPosition === 'center'
          ? finalH * 0.5
          : Math.min(finalH - fontSize, finalH * 0.89);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = settings.overlayColor || '#ffffff';
    ctx.fillText(caption, finalW / 2, y, finalW * 0.88);
    ctx.restore();
  }

  // CapCut Timed Text Layers
  if (options?.textLayers && options.textLayers.length > 0) {
    const activeLayers = options.textLayers.filter(
      (layer) =>
        layer.text.trim() &&
        timeSec >= layer.startTime &&
        timeSec <= layer.endTime
    );
    activeLayers.forEach((layer, idx) => {
      ctx.save();
      const sizeScale =
        layer.size === 'sm' ? 0.042 : layer.size === 'lg' ? 0.075 : 0.056;
      const fontSize = Math.max(16, Math.round(Math.min(finalW, finalH) * sizeScale));
      const fontFamily =
        layer.fontStyle === 'serif'
          ? '"Fraunces", Georgia, serif'
          : layer.fontStyle === 'mono'
            ? '"JetBrains Mono", monospace'
            : '"Plus Jakarta Sans", sans-serif';
      const fontWeight = layer.fontStyle === 'mono' ? '600' : '800';
      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const baseY =
        layer.position === 'top'
          ? Math.max(fontSize * 1.4, finalH * 0.15)
          : layer.position === 'center'
            ? finalH * 0.5
            : Math.min(finalH - fontSize * 1.4, finalH * 0.82);
      const yOffset = idx * (fontSize * 1.35) * (layer.position === 'bottom' ? -1 : 1);
      const y = baseY + yOffset;

      // Entrance animation
      const elapsed = Math.max(0, timeSec - layer.startTime);
      let alpha = 1;
      let animScale = 1;
      if (layer.animation === 'fade' && elapsed < 0.35) {
        alpha = elapsed / 0.35;
      } else if (layer.animation === 'pop' && elapsed < 0.25) {
        const p = elapsed / 0.25;
        animScale = 0.75 + 0.25 * Math.sin((p * Math.PI) / 2);
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(finalW / 2, y);
      ctx.scale(animScale, animScale);

      const textStr = layer.text.trim();
      const metrics = ctx.measureText(textStr);
      const textW = Math.min(finalW * 0.88, metrics.width);

      if (layer.useBg) {
        const padX = fontSize * 0.55;
        const padY = fontSize * 0.35;
        const boxW = textW + padX * 2;
        const boxH = fontSize + padY * 2;
        const rx = -boxW / 2;
        const ry = -boxH / 2;
        const r = Math.min(12, boxH / 3);
        ctx.fillStyle = layer.bgColor || 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(rx, ry, boxW, boxH, r);
        ctx.fill();
      }

      if (layer.fontStyle === 'neon') {
        ctx.shadowColor = layer.color || '#38bdf8';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 2;
      }

      ctx.fillStyle = layer.color || '#ffffff';
      ctx.fillText(textStr, 0, 0, finalW * 0.86);
      ctx.restore();
    });
  }

  // Fade in / fade out transition overlay
  const blackFade = options?.blackFadeOpacity ?? 0;
  if (blackFade > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, blackFade))})`;
    ctx.fillRect(0, 0, finalW, finalH);
    ctx.restore();
  }
}

// Built-in Web Audio Beat Synthesizer (works offline & during WebM export)
export function startStudioBeatSynth(
  ctx: AudioContext,
  destination: AudioNode,
  songId: Exclude<BuiltInSongId, 'none'>
): () => void {
  const track =
    BUILTIN_BEAT_TRACKS.find((t) => t.id === songId) ?? BUILTIN_BEAT_TRACKS[0];
  const stepSec = 60 / track.bpm / 2; // eighth-note steps
  let nextStepTime = ctx.currentTime + 0.04;
  let stepIndex = 0;
  let stopped = false;

  const scheduleStep = (time: number, step: number) => {
    const barStep = step % 8;

    // Kick drum
    const playKick =
      songId === 'trap-132'
        ? barStep === 0 || barStep === 3 || barStep === 6
        : barStep === 0 || barStep === 4;
    if (playKick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(songId === 'trap-132' ? 145 : 125, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.14);
      gain.gain.setValueAtTime(0.65, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(time);
      osc.stop(time + 0.26);
    }

    // Snare / Clap on 2 and 6
    if ((barStep === 2 || barStep === 6) && songId !== 'cinematic-85') {
      const bufSize = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 900;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      noise.start(time);
    }

    // Hi-hat on off-beats
    if (songId === 'pop-118' || songId === 'trap-132' || barStep % 2 === 1) {
      const bufSize = Math.floor(ctx.sampleRate * 0.04);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 5200;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      noise.start(time);
    }

    // Warm synth chord / bass notes every half-bar
    if (barStep === 0 || barStep === 4) {
      const chords =
        songId === 'cinematic-85'
          ? [220, 261.63, 329.63]
          : songId === 'lofi-90'
            ? [196, 246.94, 293.66]
            : songId === 'trap-132'
              ? [146.83, 220, 261.63]
              : [261.63, 329.63, 392.0];
      const rootShift = Math.floor(step / 16) % 2 === 1 ? 1.122 : 1;
      for (const freq of chords) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = songId === 'cinematic-85' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * rootShift, time);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.08, time + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, time + stepSec * 3.8);
        osc.connect(gain);
        gain.connect(destination);
        osc.start(time);
        osc.stop(time + stepSec * 4);
      }
    }
  };

  const timer = window.setInterval(() => {
    if (stopped) return;
    while (nextStepTime < ctx.currentTime + 0.16) {
      scheduleStep(nextStepTime, stepIndex);
      nextStepTime += stepSec;
      stepIndex += 1;
    }
  }, 45);

  return () => {
    stopped = true;
    window.clearInterval(timer);
  };
}
