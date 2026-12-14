import { StoryAtmosphere, VideoEffectType } from '../types/studio';
import {
  FlowAmbientAudio,
  FlowAspectRatio,
  FlowCameraMove,
  FlowIngredient,
  FlowShot,
} from '../types/flow';

export const FLOW_CAMERA_CONTROLS: Array<{
  id: FlowCameraMove;
  label: string;
  cue: string;
}> = [
  { id: 'static', label: 'Static Tripod', cue: 'Locked frame' },
  { id: 'push-in', label: 'Slow Push-In', cue: 'Dolly forward' },
  { id: 'pull-out', label: 'Pull-Out', cue: 'Dolly back' },
  { id: 'pan-left', label: 'Pan Left', cue: 'Sweep left' },
  { id: 'pan-right', label: 'Pan Right', cue: 'Sweep right' },
  { id: 'tilt-up', label: 'Tilt Up', cue: 'Reveal sky' },
  { id: 'tilt-down', label: 'Tilt Down', cue: 'Descend frame' },
  { id: 'orbit', label: 'Orbital Arc', cue: '3D subtle arc' },
  { id: 'crane-up', label: 'Crane Rise', cue: 'Ascend & widen' },
  { id: 'dolly-zoom', label: 'Dolly Zoom', cue: 'Vertigo warp' },
  { id: 'handheld', label: 'Handheld', cue: 'Cinema breath' },
];

export const FLOW_AMBIENT_OPTIONS: Array<{
  id: FlowAmbientAudio;
  label: string;
}> = [
  { id: 'none', label: 'Silent' },
  { id: 'city-neon', label: 'Neon City Ambience' },
  { id: 'rain-thunder', label: 'Rain & Distant Thunder' },
  { id: 'cinematic-drone', label: 'Cinematic Score Drone' },
  { id: 'forest-wind', label: 'Night Forest Wind' },
  { id: 'ocean-waves', label: 'Ocean Surf Swells' },
  { id: 'lofi-pulse', label: 'Warm Lo-Fi Synth' },
];

export const FLOW_SCENE_RECIPES: Array<{
  label: string;
  prompt: string;
  cameraMove: FlowCameraMove;
  atmosphere: StoryAtmosphere;
  effect: VideoEffectType;
  backdropColors: [string, string, string];
  ambientAudio: FlowAmbientAudio;
  warmth: number;
}> = [
  {
    label: 'Rainy Neon Alley',
    prompt:
      'Rain-slicked futuristic bazaar at midnight, glowing cyan and amber signs reflecting on wet cobblestones',
    cameraMove: 'push-in',
    atmosphere: 'rain',
    effect: 'glow',
    backdropColors: ['#090d16', '#164e63', '#0f172a'],
    ambientAudio: 'rain-thunder',
    warmth: -14,
  },
  {
    label: 'Golden Sunset Horizon',
    prompt:
      'Sweeping desert ridge at golden hour, warm sunbeams cutting through rising dust haze',
    cameraMove: 'pan-right',
    atmosphere: 'mist',
    effect: 'glow',
    backdropColors: ['#451a03', '#b45309', '#fbbf24'],
    ambientAudio: 'cinematic-drone',
    warmth: 28,
  },
  {
    label: 'Firefly Forest Night',
    prompt:
      'Ancient misty woodland illuminated by floating golden fireflies and soft moonlight',
    cameraMove: 'orbit',
    atmosphere: 'fireflies',
    effect: 'sparkle',
    backdropColors: ['#022c22', '#064e3b', '#0f172a'],
    ambientAudio: 'forest-wind',
    warmth: 6,
  },
  {
    label: 'Volcanic Ember Climax',
    prompt:
      'Dramatic twilight arena with glowing embers rising in slow motion through smoke',
    cameraMove: 'dolly-zoom',
    atmosphere: 'embers',
    effect: 'zoom-pulse',
    backdropColors: ['#1c0a09', '#7c2d12', '#ea580c'],
    ambientAudio: 'cinematic-drone',
    warmth: 22,
  },
  {
    label: 'Starry Alpine Summit',
    prompt:
      'Crisp mountain peak beneath a dense milky way sky with gentle drifting snow',
    cameraMove: 'crane-up',
    atmosphere: 'stars',
    effect: 'none',
    backdropColors: ['#020617', '#1e1b4b', '#1e293b'],
    ambientAudio: 'ocean-waves',
    warmth: -18,
  },
];

export function getFlowCanvasDimensions(
  aspectRatio: FlowAspectRatio,
  maxEdge = 960
): { width: number; height: number } {
  if (aspectRatio === '9:16') {
    const h = maxEdge;
    const w = Math.round((maxEdge * 9) / 16);
    return { width: w - (w % 2), height: h - (h % 2) };
  }
  if (aspectRatio === '1:1') {
    const s = Math.round(maxEdge * 0.78);
    return { width: s - (s % 2), height: s - (s % 2) };
  }
  const w = maxEdge;
  const h = Math.round((maxEdge * 9) / 16);
  return { width: w - (w % 2), height: h - (h % 2) };
}

function easeInOutSine(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const iw = img.naturalWidth || img.width || targetW;
  const ih = img.naturalHeight || img.height || targetH;
  const scale = Math.max(targetW / iw, targetH / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
}

function drawAtmosphereLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  atmo: StoryAtmosphere,
  intensity: number,
  t: number
) {
  if (atmo === 'none') return;
  const str = Math.min(1, Math.max(0.1, intensity / 100));
  ctx.save();

  if (atmo === 'rain' || atmo === 'lightning') {
    const drops = Math.round(90 * str) + 25;
    ctx.strokeStyle = `rgba(191, 219, 254, ${0.42 * str})`;
    ctx.lineWidth = Math.max(1.2, w / 640);
    ctx.lineCap = 'round';
    for (let i = 0; i < drops; i++) {
      const sx = ((Math.sin(i * 19.31) * 43758.5453) % 1 + 1) % 1;
      const spd = 0.7 + (i % 5) * 0.14;
      const x = ((sx + t * 0.11) % 1.15) * w - w * 0.05;
      const y = ((((i * 0.37) % 1) + t * spd) % 1.1) * h - h * 0.05;
      const len = (18 + (i % 4) * 8) * (h / 720);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.22, y + len);
      ctx.stroke();
    }
    if (atmo === 'lightning') {
      const flash = Math.sin(t * 2.2) * Math.sin(t * 7.3);
      if (flash > 0.68) {
        ctx.fillStyle = `rgba(224, 242, 254, ${0.24 * str})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
  } else if (atmo === 'snow') {
    const flakes = Math.round(70 * str) + 20;
    for (let i = 0; i < flakes; i++) {
      const rx = (((i * 0.618 + Math.sin(t * 0.8 + i) * 0.03) % 1) + 1) % 1;
      const ry = (((i * 0.382 + t * (0.12 + (i % 4) * 0.03)) % 1) + 1) % 1;
      const r = (1.8 + (i % 4) * 1.1) * (w / 720);
      ctx.fillStyle = `rgba(248, 250, 252, ${0.65 * str})`;
      ctx.beginPath();
      ctx.arc(rx * w, ry * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (atmo === 'fireflies') {
    const count = Math.round(34 * str) + 10;
    for (let i = 0; i < count; i++) {
      const fx =
        (((i * 0.7548 + Math.sin(t * 0.7 + i * 1.7) * 0.06) % 1) + 1) % 1;
      const fy =
        (((i * 0.5698 + Math.cos(t * 0.6 + i * 2.3) * 0.06) % 1) + 1) % 1;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + i));
      const r = (3 + (i % 4) * 1.5) * (w / 720);
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 12;
      ctx.fillStyle = `rgba(253, 224, 71, ${0.8 * pulse * str})`;
      ctx.beginPath();
      ctx.arc(fx * w, fy * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (atmo === 'embers') {
    const count = Math.round(50 * str) + 16;
    for (let i = 0; i < count; i++) {
      const ex = (((i * 0.618 + Math.sin(t * 1.3 + i) * 0.04) % 1) + 1) % 1;
      const ey = 1 - ((((i * 0.412 + t * (0.18 + (i % 5) * 0.05)) % 1) + 1) % 1);
      const r = (1.8 + (i % 3) * 1.2) * (w / 720);
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 10;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(251, 146, 60, ${0.85 * str})`
          : `rgba(253, 224, 71, ${0.8 * str})`;
      ctx.beginPath();
      ctx.arc(ex * w, ey * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (atmo === 'stars') {
    const count = Math.round(80 * str) + 25;
    for (let i = 0; i < count; i++) {
      const sx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const sy = (((Math.cos(i * 78.233) * 24634.6345) % 1 + 1) % 1) * 0.72;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i));
      const r = (1.2 + (i % 3) * 0.9) * (w / 720);
      ctx.fillStyle = `rgba(241, 245, 249, ${0.85 * twinkle * str})`;
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (atmo === 'petals') {
    const count = Math.round(36 * str) + 12;
    for (let i = 0; i < count; i++) {
      const px = (((i * 0.73 + t * 0.07 + Math.sin(t + i) * 0.04) % 1) + 1) % 1;
      const py = (((i * 0.49 + t * 0.14) % 1) + 1) % 1;
      ctx.save();
      ctx.translate(px * w, py * h);
      ctx.rotate(t * 1.3 + i);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(244, 114, 182, ${0.75 * str})`
          : `rgba(253, 186, 116, ${0.75 * str})`;
      const rx = (5 + (i % 3) * 2) * (w / 720);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, rx * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (atmo === 'mist') {
    for (let i = 0; i < 4; i++) {
      const mx = w * (0.18 + i * 0.22 + Math.sin(t * 0.3 + i) * 0.08);
      const my = h * (0.72 + (i % 2) * 0.12);
      const r = w * 0.38;
      const fog = ctx.createRadialGradient(mx, my, 0, mx, my, r);
      fog.addColorStop(0, `rgba(226, 232, 240, ${0.24 * str})`);
      fog.addColorStop(1, 'rgba(226, 232, 240, 0)');
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.restore();
}

function drawProceduralCinemaStage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shot: FlowShot,
  progress: number,
  timeSec: number
) {
  const [cTop, cMid, cBot] = shot.backdropColors;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, cTop || '#090d16');
  sky.addColorStop(0.55, cMid || '#1e293b');
  sky.addColorStop(1, cBot || '#0f766e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Volumetric celestial/key light orb with parallax drift
  const orbX = w * (0.64 - progress * 0.12);
  const orbY = h * 0.32;
  const orb = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, w * 0.42);
  orb.addColorStop(0, 'rgba(255, 244, 214, 0.35)');
  orb.addColorStop(0.35, 'rgba(251, 191, 36, 0.14)');
  orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizon architectural / mountain ridges for 3D depth perception during camera pans
  const promptLower = shot.prompt.toLowerCase();
  const isUrban =
    promptLower.includes('city') ||
    promptLower.includes('street') ||
    promptLower.includes('neon') ||
    promptLower.includes('alley') ||
    promptLower.includes('station');

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 24, 0.55)';
  const horizonY = h * 0.72;
  if (isUrban) {
    const cols = 14;
    const colW = w / cols;
    for (let i = -1; i <= cols + 1; i++) {
      const bh =
        h * (0.14 + (((Math.sin(i * 7.3) * 0.5 + 0.5) * 23) % 1) * 0.24);
      const bx = i * colW - progress * 18;
      ctx.fillRect(bx, horizonY - bh, colW * 0.86, bh + h * 0.35);
      // Warm neon window accents
      ctx.fillStyle =
        i % 2 === 0
          ? 'rgba(56, 189, 248, 0.22)'
          : 'rgba(251, 191, 36, 0.22)';
      for (let wy = horizonY - bh + 10; wy < horizonY - 8; wy += 16) {
        if ((i + Math.floor(wy)) % 3 !== 0) {
          ctx.fillRect(bx + colW * 0.2, wy, colW * 0.16, 4);
          ctx.fillRect(bx + colW * 0.5, wy, colW * 0.16, 4);
        }
      }
      ctx.fillStyle = 'rgba(8, 12, 24, 0.55)';
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, horizonY);
    for (let x = 0; x <= w; x += w / 12) {
      const ridge =
        Math.sin(x * 0.008 + 1.4 + progress * 0.4) * h * 0.08 +
        Math.cos(x * 0.017) * h * 0.04;
      ctx.lineTo(x, horizonY - Math.abs(ridge));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Floor/water reflection sheen
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  floorGrad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  floorGrad.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle floating dust motes / cinematic depth particles
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const px =
      (((i * 0.618 + Math.sin(timeSec * 0.4 + i) * 0.05) % 1) + 1) % 1;
    const py =
      (((i * 0.382 + Math.cos(timeSec * 0.3 + i) * 0.04) % 1) + 1) % 1;
    const r = 1.5 + (i % 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(px * w, py * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderFlowShotFrame(
  canvas: HTMLCanvasElement,
  shot: FlowShot,
  localTimeSec: number,
  aspectRatio: FlowAspectRatio,
  imageCache: Map<string, HTMLImageElement>,
  ingredients: FlowIngredient[],
  options?: {
    maxEdge?: number;
    showSubtitle?: boolean;
  }
) {
  const { width: w, height: h } = getFlowCanvasDimensions(
    aspectRatio,
    options?.maxEdge ?? 960
  );
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dur = Math.max(1, shot.durationSec);
  const rawProgress = Math.max(0, Math.min(1, localTimeSec / dur));
  const eased = easeInOutSine(rawProgress);
  const camStr = Math.max(0.2, Math.min(1, (shot.cameraIntensity ?? 65) / 100));

  // Camera Rig Transform Calculation
  let bgScale = 1.06;
  let fgScale = 1.04;
  let tx = 0;
  let ty = 0;
  let rotRad = 0;

  switch (shot.cameraMove) {
    case 'push-in':
      bgScale = 1.0 + eased * 0.28 * camStr;
      fgScale = 1.0 + eased * 0.32 * camStr;
      break;
    case 'pull-out':
      bgScale = 1.0 + (1 - eased) * 0.28 * camStr;
      fgScale = 1.0 + (1 - eased) * 0.32 * camStr;
      break;
    case 'pan-left':
      bgScale = 1.16;
      fgScale = 1.16;
      tx = (0.5 - eased) * w * 0.14 * camStr;
      break;
    case 'pan-right':
      bgScale = 1.16;
      fgScale = 1.16;
      tx = (eased - 0.5) * w * 0.14 * camStr;
      break;
    case 'tilt-up':
      bgScale = 1.16;
      fgScale = 1.16;
      ty = (0.5 - eased) * h * 0.14 * camStr;
      break;
    case 'tilt-down':
      bgScale = 1.16;
      fgScale = 1.16;
      ty = (eased - 0.5) * h * 0.14 * camStr;
      break;
    case 'orbit':
      bgScale = 1.14;
      fgScale = 1.15;
      tx = Math.sin(eased * Math.PI) * w * 0.06 * camStr;
      ty = Math.cos(eased * Math.PI * 2) * h * 0.025 * camStr;
      rotRad = Math.sin(eased * Math.PI) * 0.032 * camStr;
      break;
    case 'crane-up':
      bgScale = 1.24 - eased * 0.2 * camStr;
      fgScale = 1.24 - eased * 0.2 * camStr;
      ty = (eased - 0.3) * h * 0.1 * camStr;
      break;
    case 'dolly-zoom':
      // Vertigo: background compresses inward while foreground scales outward
      bgScale = 1.32 - eased * 0.3 * camStr;
      fgScale = 1.0 + eased * 0.26 * camStr;
      break;
    case 'handheld':
      bgScale = 1.1;
      fgScale = 1.1;
      tx =
        (Math.sin(localTimeSec * 2.7) * 0.6 + Math.cos(localTimeSec * 5.3) * 0.4) *
        w *
        0.012 *
        camStr;
      ty =
        (Math.cos(localTimeSec * 3.1) * 0.6 + Math.sin(localTimeSec * 4.7) * 0.4) *
        h *
        0.012 *
        camStr;
      rotRad = Math.sin(localTimeSec * 2.1) * 0.012 * camStr;
      break;
    case 'static':
    default:
      bgScale = 1.02;
      fgScale = 1.02;
      break;
  }

  ctx.clearRect(0, 0, w, h);

  // Filter grading CSS string
  const g = shot.grading;
  const bPct = 100 + (g.brightness ?? 0);
  const cPct = 100 + (g.contrast ?? 0);
  const sPct = Math.max(0, 100 + (g.saturation ?? 0));
  const blurPx = Math.max(0, g.blur ?? 0);
  const filterStr = `brightness(${bPct}%) contrast(${cPct}%) saturate(${sPct}%)${
    blurPx > 0 ? ` blur(${blurPx}px)` : ''
  }`;

  const activeIngredients = ingredients.filter((ing) =>
    shot.ingredientIds.includes(ing.id)
  );
  const envIngredient = activeIngredients.find(
    (ing) => ing.role === 'environment'
  );
  const styleIngredient = activeIngredients.find((ing) => ing.role === 'style');
  const subjectIngredients = activeIngredients.filter(
    (ing) => ing.role === 'character' || ing.role === 'prop'
  );

  // 1. BASE LAYER (Frames-to-Video, Environment Ingredient, or Procedural Text-to-Video Stage)
  ctx.save();
  ctx.filter = filterStr;
  ctx.translate(w / 2 + tx, h / 2 + ty);
  ctx.rotate(rotRad);
  ctx.scale(bgScale, bgScale);
  ctx.translate(-w / 2, -h / 2);

  const startImg = shot.startFrameUrl
    ? imageCache.get(shot.startFrameUrl)
    : undefined;
  const endImg = shot.endFrameUrl
    ? imageCache.get(shot.endFrameUrl)
    : undefined;

  if (shot.mode === 'frames-to-video' && (startImg || endImg)) {
    let blend = eased;
    if (shot.transitionCurve === 'linear') blend = rawProgress;
    else if (shot.transitionCurve === 'dramatic')
      blend = Math.pow(rawProgress, 1.8);
    else if (shot.transitionCurve === 'morph')
      blend = easeInOutSine(Math.min(1, rawProgress * 1.15));

    if (startImg && endImg) {
      drawCoverImage(ctx, startImg, w, h);
      ctx.save();
      ctx.globalAlpha = blend;
      const morphZoom = 1 + (1 - blend) * 0.05;
      ctx.translate(w / 2, h / 2);
      ctx.scale(morphZoom, morphZoom);
      ctx.translate(-w / 2, -h / 2);
      drawCoverImage(ctx, endImg, w, h);
      ctx.restore();
    } else if (startImg) {
      drawCoverImage(ctx, startImg, w, h);
    } else if (endImg) {
      drawCoverImage(ctx, endImg, w, h);
    }
  } else if (envIngredient && imageCache.has(envIngredient.dataUrl)) {
    const envImg = imageCache.get(envIngredient.dataUrl)!;
    drawCoverImage(ctx, envImg, w, h);
  } else if (startImg) {
    drawCoverImage(ctx, startImg, w, h);
  } else {
    drawProceduralCinemaStage(ctx, w, h, shot, eased, localTimeSec);
  }
  ctx.restore();

  // Optional Style Ingredient Color Wash for cross-shot look consistency
  if (styleIngredient && imageCache.has(styleIngredient.dataUrl)) {
    const sImg = imageCache.get(styleIngredient.dataUrl)!;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.filter = 'blur(26px) saturate(140%)';
    drawCoverImage(ctx, sImg, w, h);
    ctx.restore();
  }

  // 2. FOREGROUND INGREDIENTS LAYER (Character & Prop consistency lock)
  if (subjectIngredients.length > 0) {
    ctx.save();
    ctx.filter = filterStr;
    ctx.translate(w / 2 + tx * 1.25, h / 2 + ty * 1.25);
    ctx.rotate(rotRad * 0.7);
    ctx.scale(fgScale, fgScale);
    ctx.translate(-w / 2, -h / 2);

    const count = subjectIngredients.length;
    subjectIngredients.forEach((ing, idx) => {
      const img = imageCache.get(ing.dataUrl);
      if (!img) return;
      const isProp = ing.role === 'prop';
      const boxH = h * (isProp ? 0.36 : 0.64);
      const ratio = (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1);
      const boxW = Math.min(w * 0.56, boxH * ratio);
      const slotOffset =
        count === 1 ? 0 : (idx - (count - 1) / 2) * (w * 0.34);
      const cx = w * 0.5 + slotOffset;
      const cy =
        h * (isProp ? 0.68 : 0.58) + Math.sin(localTimeSec * 1.4 + idx) * 3;

      ctx.save();
      // Soft feathered portrait vignette matte so character/prop blends naturally into any scene
      ctx.beginPath();
      ctx.ellipse(cx, cy, boxW * 0.5, boxH * 0.5, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 24;
      ctx.drawImage(img, cx - boxW / 2, cy - boxH / 2, boxW, boxH);

      // Soft rim light matching the shot warmth/backdrop
      const rim = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(boxW, boxH) * 0.32,
        cx,
        cy,
        Math.max(boxW, boxH) * 0.52
      );
      rim.addColorStop(0, 'rgba(0,0,0,0)');
      rim.addColorStop(1, 'rgba(9, 13, 22, 0.55)');
      ctx.fillStyle = rim;
      ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
      ctx.restore();
    });
    ctx.restore();
  }

  // 3. WARMTH TINT
  if (g.warmth !== 0) {
    ctx.save();
    const alpha = Math.min(0.28, Math.abs(g.warmth) / 160);
    ctx.fillStyle =
      g.warmth > 0
        ? `rgba(255, 168, 56, ${alpha})`
        : `rgba(72, 160, 255, ${alpha})`;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 4. VISUAL EFFECTS
  const fxStr = Math.min(1, Math.max(0.15, (shot.effectIntensity ?? 50) / 100));
  if (shot.effect === 'glow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.22 * fxStr;
    ctx.filter = 'blur(12px)';
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  } else if (shot.effect === 'vhs') {
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${0.05 * fxStr})`;
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
    ctx.restore();
  } else if (shot.effect === 'grain') {
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${0.1 * fxStr})`;
    const seed = Math.floor(localTimeSec * 24) + 1;
    const count = Math.round(120 * fxStr);
    for (let i = 0; i < count; i++) {
      const gx = ((Math.sin(seed * 12.99 + i * 78.23) * 43758.54) % 1 + 1) % 1;
      const gy = ((Math.sin(seed * 39.35 + i * 11.13) * 24634.63) % 1 + 1) % 1;
      ctx.fillRect(gx * w, gy * h, 2, 2);
    }
    ctx.restore();
  } else if (shot.effect === 'sparkle') {
    ctx.save();
    const count = Math.round(16 * fxStr) + 5;
    for (let i = 0; i < count; i++) {
      const sx =
        (((i * 0.618 + localTimeSec * 0.03 * ((i % 3) + 1)) % 1) + 1) % 1;
      const sy =
        (((i * 0.382 + Math.sin(localTimeSec + i) * 0.05) % 1) + 1) % 1;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(localTimeSec * 3 + i));
      const r = (2 + (i % 3)) * (w / 720) * pulse;
      ctx.fillStyle = `rgba(253, 224, 71, ${0.6 * pulse * fxStr})`;
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. ATMOSPHERE OVERLAY
  drawAtmosphereLayer(
    ctx,
    w,
    h,
    shot.atmosphere,
    shot.atmosphereIntensity,
    localTimeSec
  );

  // 6. VIGNETTE
  if (g.vignette > 0) {
    ctx.save();
    const vAlpha = Math.min(0.85, g.vignette / 110);
    const vig = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${vAlpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 7. CINEMA LETTERBOX (2.39:1 feel when enabled on 16:9)
  const barH = shot.letterbox && aspectRatio === '16:9' ? Math.round(h * 0.075) : 0;
  if (barH > 0) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  }

  // 8. DIALOGUE / CAPTION SUBTITLE WITH MEASURED CONTRAST SCRIM
  if ((options?.showSubtitle ?? true) && shot.dialogueText.trim()) {
    const text = shot.dialogueText.trim();
    const fontSize = Math.max(15, Math.round(h * 0.042));
    ctx.save();
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxTextW = w * 0.84;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxTextW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    const displayLines = lines.slice(0, 2);

    const lineH = fontSize * 1.32;
    const blockH = displayLines.length * lineH + 14;
    const bottomOffset = barH + Math.round(h * 0.045);
    const boxY = h - bottomOffset - blockH;

    const longestW = Math.max(
      ...displayLines.map((ln) => ctx.measureText(ln).width)
    );
    const boxW = Math.min(w * 0.92, longestW + 34);

    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.roundRect((w - boxW) / 2, boxY, boxW, blockH, 8);
    ctx.fill();

    ctx.fillStyle = shot.subtitleColor || '#fef3c7';
    displayLines.forEach((ln, idx) => {
      ctx.fillText(ln, w / 2, boxY + 7 + lineH * (idx + 0.5));
    });
    ctx.restore();
  }
}

export function captureFlowShotFrameDataUrl(
  shot: FlowShot,
  atEnd: boolean,
  aspectRatio: FlowAspectRatio,
  imageCache: Map<string, HTMLImageElement>,
  ingredients: FlowIngredient[]
): string {
  const c = document.createElement('canvas');
  const sampleTime = atEnd
    ? Math.max(0.1, shot.trimEnd - 0.05)
    : Math.max(0, shot.trimStart);
  renderFlowShotFrame(c, shot, sampleTime, aspectRatio, imageCache, ingredients, {
    maxEdge: 960,
    showSubtitle: false,
  });
  return c.toDataURL('image/png');
}

export function startFlowAmbientAudio(
  ctx: AudioContext,
  destination: AudioNode,
  ambient: FlowAmbientAudio,
  volume: number
): () => void {
  if (ambient === 'none' || volume <= 0.01) {
    return () => {};
  }

  const master = ctx.createGain();
  master.gain.value = Math.max(0, Math.min(1, volume)) * 0.4;
  master.connect(destination);

  const stoppers: Array<() => void> = [];

  // Shared filtered noise generator for wind, rain, ocean, city air
  const createNoise = (filterType: BiquadFilterType, freq: number, q = 0.8) => {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = 0.55;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    stoppers.push(() => {
      try {
        src.stop();
      } catch {
        // Ignore stopped buffer
      }
    });
    return { filter, gain };
  };

  if (ambient === 'rain-thunder') {
    createNoise('bandpass', 1400, 0.55);
    createNoise('lowpass', 140, 1.2);
  } else if (ambient === 'forest-wind') {
    const { filter } = createNoise('bandpass', 520, 1.8);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 240;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    stoppers.push(() => {
      try {
        lfo.stop();
      } catch {}
    });
  } else if (ambient === 'ocean-waves') {
    const { gain } = createNoise('lowpass', 480, 0.7);
    gain.gain.value = 0.45;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 0.35;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    stoppers.push(() => {
      try {
        lfo.stop();
      } catch {}
    });
  } else if (ambient === 'city-neon' || ambient === 'cinematic-drone') {
    if (ambient === 'city-neon') createNoise('lowpass', 320, 0.7);
    const freqs =
      ambient === 'city-neon' ? [110, 164.81, 220] : [73.42, 110, 146.83];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      g.gain.value = idx === 0 ? 0.18 : 0.12;
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start();
      stoppers.push(() => {
        try {
          osc.stop();
        } catch {}
      });
    });
  } else if (ambient === 'lofi-pulse') {
    const freqs = [130.81, 164.81, 196.0, 246.94];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.value = 0.08;
      osc.connect(g);
      g.connect(master);
      osc.start();
      stoppers.push(() => {
        try {
          osc.stop();
        } catch {}
      });
    });
  }

  return () => {
    stoppers.forEach((fn) => fn());
    try {
      master.disconnect();
    } catch {}
  };
}
