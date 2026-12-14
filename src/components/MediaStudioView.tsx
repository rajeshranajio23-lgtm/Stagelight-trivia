import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Brush,
  Camera,
  Check,
  Clapperboard,
  Download,
  Eye,
  Film,
  FlipHorizontal,
  FlipVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  AspectRatioMode,
  BeatEffectType,
  BgCutoutMode,
  BgReplaceMode,
  BuiltInSongId,
  DEFAULT_PHOTO_SETTINGS,
  DEFAULT_VIDEO_SETTINGS,
  DrawStroke,
  PhotoEditSettings,
  PhotoMotionType,
  StoryAtmosphere,
  StoryTransformResult,
  TextAnimation,
  TextFontStyle,
  TextLayer,
  VideoEditSettings,
  VideoEffectType,
  VideoSegment,
} from '../types/studio';
import { captureVideoFrameAsJpeg } from '../utils/camera';
import {
  BUILTIN_BEAT_TRACKS,
  renderStudioFrame,
  startStudioBeatSynth,
  StudioTemplateDef,
  VIDEO_TEMPLATES,
} from '../utils/studioEngine';
import { FlowStudioView } from './FlowStudioView';

export type StudioTabMode = 'photo' | 'story' | 'video' | 'flow';

interface MediaStudioViewProps {
  authToken: string;
  onUnauthorized: () => void;
  initialTab?: StudioTabMode;
}

const PHOTO_PRESETS: Array<{
  name: string;
  patch: Partial<PhotoEditSettings>;
}> = [
  {
    name: 'Original',
    patch: {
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
    },
  },
  {
    name: 'Studio Crisp',
    patch: {
      presetName: 'Studio Crisp',
      brightness: 6,
      contrast: 16,
      saturation: 12,
      warmth: 2,
      fade: 0,
      vignette: 12,
      sepia: 0,
      grayscale: 0,
      blur: 0,
    },
  },
  {
    name: 'Warm Film',
    patch: {
      presetName: 'Warm Film',
      brightness: 4,
      contrast: 10,
      saturation: 8,
      warmth: 22,
      fade: 18,
      vignette: 28,
      sepia: 14,
      grayscale: 0,
      blur: 0,
    },
  },
  {
    name: 'Moody Noir',
    patch: {
      presetName: 'Moody Noir',
      brightness: -6,
      contrast: 28,
      saturation: -100,
      warmth: 0,
      fade: 8,
      vignette: 52,
      sepia: 0,
      grayscale: 100,
      blur: 0,
    },
  },
  {
    name: 'Golden Hour',
    patch: {
      presetName: 'Golden Hour',
      brightness: 8,
      contrast: 8,
      saturation: 24,
      warmth: 34,
      fade: 6,
      vignette: 20,
      sepia: 10,
      grayscale: 0,
      blur: 0,
    },
  },
  {
    name: 'Retro Fade',
    patch: {
      presetName: 'Retro Fade',
      brightness: 2,
      contrast: -12,
      saturation: -18,
      warmth: 12,
      fade: 36,
      vignette: 22,
      sepia: 26,
      grayscale: 0,
      blur: 0,
    },
  },
  {
    name: 'Vivid Pop',
    patch: {
      presetName: 'Vivid Pop',
      brightness: 5,
      contrast: 22,
      saturation: 42,
      warmth: -4,
      fade: 0,
      vignette: 16,
      sepia: 0,
      grayscale: 0,
      blur: 0,
    },
  },
];

const VIDEO_PRESETS: Array<{
  name: string;
  patch: Partial<VideoEditSettings>;
}> = [
  {
    name: 'Original',
    patch: {
      presetName: 'Original',
      brightness: 0,
      contrast: 0,
      saturation: 0,
      warmth: 0,
      sepia: 0,
      grayscale: 0,
      vignette: 0,
      blur: 0,
    },
  },
  {
    name: 'Cinematic',
    patch: {
      presetName: 'Cinematic',
      brightness: -4,
      contrast: 20,
      saturation: -8,
      warmth: 12,
      sepia: 8,
      grayscale: 0,
      vignette: 38,
    },
  },
  {
    name: 'Noir B&W',
    patch: {
      presetName: 'Noir B&W',
      brightness: -4,
      contrast: 26,
      saturation: -100,
      warmth: 0,
      sepia: 0,
      grayscale: 100,
      vignette: 45,
    },
  },
  {
    name: 'Warm Sunset',
    patch: {
      presetName: 'Warm Sunset',
      brightness: 6,
      contrast: 10,
      saturation: 22,
      warmth: 32,
      sepia: 12,
      grayscale: 0,
      vignette: 18,
    },
  },
  {
    name: 'Crisp Vlog',
    patch: {
      presetName: 'Crisp Vlog',
      brightness: 8,
      contrast: 16,
      saturation: 18,
      warmth: 4,
      sepia: 0,
      grayscale: 0,
      vignette: 10,
    },
  },
];

const EFFECT_OPTIONS: Array<{ id: VideoEffectType; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glitch', label: 'RGB Glitch' },
  { id: 'vhs', label: 'VHS Retro' },
  { id: 'flash', label: 'Flash Strobe' },
  { id: 'mirror', label: 'Mirror Split' },
  { id: 'grain', label: 'Film Grain' },
  { id: 'glow', label: 'Dreamy Glow' },
  { id: 'sparkle', label: 'Gold Sparkle' },
  { id: 'zoom-pulse', label: 'Zoom Pulse' },
];

const BEAT_EFFECT_OPTIONS: Array<{ id: BeatEffectType; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'beat-zoom', label: 'Beat Zoom' },
  { id: 'beat-flash', label: 'Beat Flash' },
  { id: 'beat-shake', label: 'Beat Shake' },
  { id: 'beat-rgb', label: 'Beat RGB' },
  { id: 'beat-vignette', label: 'Beat Vignette' },
];

const ATMOSPHERE_OPTIONS: Array<{ id: StoryAtmosphere; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'rain', label: 'Rain' },
  { id: 'lightning', label: 'Storm & Lightning' },
  { id: 'snow', label: 'Snowfall' },
  { id: 'stars', label: 'Starry Night' },
  { id: 'fireflies', label: 'Fireflies' },
  { id: 'embers', label: 'Fire Embers' },
  { id: 'petals', label: 'Flower Petals' },
  { id: 'mist', label: 'Dreamy Mist' },
];

const STORY_STARTERS: Array<{ label: string; text: string }> = [
  {
    label: 'Rainy Neon Night',
    text: 'Ek baarish wali raat mein main shehar ki chamakti neon lights ke beech akela khada tha, aasmaan mein halki bijli chamak rahi thi aur sab kuch ek filmy mystery jaisa lag raha tha.',
  },
  {
    label: 'Royal Golden Wedding',
    text: 'Ek khushiyon bhari shaam, sunehri roshni charon taraf phaili hui thi aur hawa mein phoolon ki pankhudiyan ud rahi thi jaise ek shaahi kahani.',
  },
  {
    label: 'Starry Mountain Camp',
    text: 'Thandi pahadi raat mein taaron se bhara aasmaan, halki barf aur jugnuon ki roshni ke beech ek sukoon bhara safar.',
  },
  {
    label: 'Fire Warrior Action',
    text: 'Ek himmat bhari ladai ka maidan jahan aag ki chingariyan hawa mein ud rahi thi aur roshni aur andhere ke beech ek heroic pal tha.',
  },
];

export const MediaStudioView: React.FC<MediaStudioViewProps> = ({
  authToken,
  onUnauthorized,
  initialTab = 'photo',
}) => {
  const [activeTab, setActiveTab] = useState<StudioTabMode>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // --- PHOTO STUDIO STATE ---
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [photoSettings, setPhotoSettings] = useState<PhotoEditSettings>(
    DEFAULT_PHOTO_SETTINGS
  );
  const [photoPanelTab, setPhotoPanelTab] = useState<'color' | 'bg' | 'draw'>(
    'color'
  );
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [photoPrompt, setPhotoPrompt] = useState('');
  const [photoAiLoading, setPhotoAiLoading] = useState(false);
  const [photoAiNote, setPhotoAiNote] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [camOpen, setCamOpen] = useState(false);
  const [photoBgUrl, setPhotoBgUrl] = useState<string | null>(null);
  const [photoBgImg, setPhotoBgImg] = useState<HTMLImageElement | null>(null);

  // --- STORY-TO-PHOTO STATE ---
  const [storyInput, setStoryInput] = useState('');
  const [storyStyle, setStoryStyle] = useState<string>('Auto');
  const [storyTransformBg, setStoryTransformBg] = useState<boolean>(true);
  const [storyLoading, setStoryLoading] = useState<boolean>(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [storyResult, setStoryResult] = useState<StoryTransformResult | null>(
    null
  );

  // Photo -> 50s+ Video Generator State
  const [photoVideoDuration, setPhotoVideoDuration] = useState<number>(50);
  const [photoVideoMotion, setPhotoVideoMotion] =
    useState<PhotoMotionType>('zoom-in');

  // Photo Freehand Brush State
  const [brushEnabled, setBrushEnabled] = useState(false);
  const [brushColor, setBrushColor] = useState('#fbbf24');
  const [brushSize, setBrushSize] = useState<number>(6);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const isDrawingRef = useRef(false);

  const photoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoBgInputRef = useRef<HTMLInputElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  // --- VIDEO STUDIO STATE ---
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [photoReelSrc, setPhotoReelSrc] = useState<string | null>(null);
  const [photoReelImg, setPhotoReelImg] = useState<HTMLImageElement | null>(
    null
  );
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [segments, setSegments] = useState<VideoSegment[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const [videoSettings, setVideoSettings] = useState<VideoEditSettings>(
    DEFAULT_VIDEO_SETTINGS
  );
  const [videoPanelTab, setVideoPanelTab] = useState<
    'templates' | 'effects' | 'text' | 'music' | 'bg'
  >('templates');

  // Timed CapCut Text Layers
  const [textLayers, setTextLayers] = useState<TextLayer[]>([]);

  // Song / Music State
  const [songSrc, setSongSrc] = useState<string | null>(null);
  const [songName, setSongName] = useState<string | null>(null);
  const [builtInSong, setBuiltInSong] = useState<BuiltInSongId>('none');

  // Background Replacement Image for Video Studio
  const [videoBgUrl, setVideoBgUrl] = useState<string | null>(null);
  const [videoBgImg, setVideoBgImg] = useState<HTMLImageElement | null>(null);

  const [videoPrompt, setVideoPrompt] = useState('');
  const [videoAiLoading, setVideoAiLoading] = useState(false);
  const [videoAiNote, setVideoAiNote] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState('');
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedVideoInfo, setExportedVideoInfo] = useState<{
    durationSec: number;
    sizeLabel: string;
  } | null>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const songAudioElRef = useRef<HTMLAudioElement | null>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const videoPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const songInputRef = useRef<HTMLInputElement | null>(null);
  const videoBgInputRef = useRef<HTMLInputElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const exportAbortRef = useRef<{ aborted: boolean }>({ aborted: false });
  const previewSynthStopRef = useRef<(() => void) | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const previewAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioEnergyRef = useRef<number>(0);

  const hasVideoSource = Boolean(videoSrc || photoReelImg);

  const keptSegments = useMemo(
    () => segments.filter((s) => s.kept && s.end - s.start > 0.05),
    [segments]
  );

  const activeEditedDuration = useMemo(
    () => keptSegments.reduce((acc, s) => acc + Math.max(0, s.end - s.start), 0),
    [keptSegments]
  );

  // Clean up object URLs and streams on unmount
  useEffect(() => {
    return () => {
      if (photoSrc && photoSrc.startsWith('blob:')) URL.revokeObjectURL(photoSrc);
      if (videoSrc && videoSrc.startsWith('blob:')) URL.revokeObjectURL(videoSrc);
      if (photoReelSrc && photoReelSrc.startsWith('blob:'))
        URL.revokeObjectURL(photoReelSrc);
      if (songSrc && songSrc.startsWith('blob:')) URL.revokeObjectURL(songSrc);
      if (photoBgUrl && photoBgUrl.startsWith('blob:'))
        URL.revokeObjectURL(photoBgUrl);
      if (videoBgUrl && videoBgUrl.startsWith('blob:'))
        URL.revokeObjectURL(videoBgUrl);
      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (previewSynthStopRef.current) {
        previewSynthStopRef.current();
      }
      if (previewAudioCtxRef.current) {
        previewAudioCtxRef.current.close().catch(() => {});
      }
    };
  }, [
    photoSrc,
    videoSrc,
    photoReelSrc,
    songSrc,
    photoBgUrl,
    videoBgUrl,
    exportedVideoUrl,
  ]);

  // Render photo to preview canvas whenever image, settings, or strokes change
  useEffect(() => {
    if (!photoImg || !photoCanvasRef.current) return;
    const active = compareOriginal ? DEFAULT_PHOTO_SETTINGS : photoSettings;
    renderStudioFrame(
      photoCanvasRef.current,
      photoImg,
      photoImg.naturalWidth,
      photoImg.naturalHeight,
      active,
      1280,
      {
        timeSec: 2.4,
        atmosphere: compareOriginal ? 'none' : active.atmosphere,
        atmosphereIntensity: active.atmosphereIntensity,
        strokes: compareOriginal ? [] : strokes,
        bgImage: photoBgImg,
      }
    );
  }, [photoImg, photoSettings, compareOriginal, strokes, photoBgImg, activeTab]);

  const handleLoadPhotoFile = (file: File) => {
    setPhotoError(null);
    setPhotoAiNote(null);
    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPhotoSrc((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setPhotoImg(img);
      setPhotoSettings(DEFAULT_PHOTO_SETTINGS);
      setStrokes([]);
      setCompareOriginal(false);
    };
    img.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setPhotoError('Could not open that image file.');
    };
    img.src = nextUrl;
  };

  const handleLoadBgImage = (file: File, target: 'photo' | 'video') => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (target === 'photo') {
        setPhotoBgUrl((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
        setPhotoBgImg(img);
        setPhotoSettings((prev) => ({
          ...prev,
          bgCutout: {
            ...prev.bgCutout,
            mode: prev.bgCutout.mode === 'off' ? 'subject' : prev.bgCutout.mode,
            replaceMode: 'image',
          },
        }));
      } else {
        setVideoBgUrl((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
        setVideoBgImg(img);
        setVideoSettings((prev) => ({
          ...prev,
          bgCutout: {
            ...prev.bgCutout,
            mode: prev.bgCutout.mode === 'off' ? 'subject' : prev.bgCutout.mode,
            replaceMode: 'image',
          },
        }));
      }
    };
    img.src = url;
  };

  const stopCamera = useCallback(() => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    setCamOpen(false);
  }, []);

  const openCamera = async () => {
    setPhotoError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhotoError('Camera is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      camStreamRef.current = stream;
      setCamOpen(true);
      requestAnimationFrame(() => {
        if (camVideoRef.current) {
          camVideoRef.current.srcObject = stream;
          camVideoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Camera permission was denied.'
      );
    }
  };

  const snapPhotoFromCamera = () => {
    if (!camVideoRef.current) return;
    const frame = captureVideoFrameAsJpeg(camVideoRef.current, 1600, 0.92);
    if (!frame) return;
    const img = new Image();
    img.onload = () => {
      setPhotoSrc((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return frame.dataUrl;
      });
      setPhotoImg(img);
      setPhotoSettings(DEFAULT_PHOTO_SETTINGS);
      setStrokes([]);
      setPhotoAiNote(null);
      stopCamera();
    };
    img.src = frame.dataUrl;
  };

  const getCanvasNormalizedPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    const canvas = photoCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePhotoPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!brushEnabled || !photoImg || compareOriginal) return;
    const pt = getCanvasNormalizedPoint(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    setStrokes((prev) => [
      ...prev,
      { points: [pt], color: brushColor, size: brushSize },
    ]);
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !brushEnabled) return;
    const pt = getCanvasNormalizedPoint(e);
    if (!pt) return;
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = {
        ...last,
        points: [...last.points, pt],
      };
      return next;
    });
  };

  const handlePhotoPointerUp = () => {
    isDrawingRef.current = false;
  };

  const handleAiDevelopPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoPrompt.trim() || photoAiLoading || !photoImg) return;
    setPhotoAiLoading(true);
    setPhotoError(null);
    setPhotoAiNote(null);

    try {
      const tempCanvas = document.createElement('canvas');
      renderStudioFrame(
        tempCanvas,
        photoImg,
        photoImg.naturalWidth,
        photoImg.naturalHeight,
        DEFAULT_PHOTO_SETTINGS,
        640
      );
      const previewB64 = tempCanvas
        .toDataURL('image/jpeg', 0.8)
        .replace(/^data:image\/jpeg;base64,/, '');

      const res = await fetch('/api/studio/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          mediaType: 'photo',
          prompt: photoPrompt.trim(),
          imageBase64: previewB64,
          imageMimeType: 'image/jpeg',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not apply AI photo recipe.');
      }

      const s = data.settings || {};
      setPhotoSettings((prev) => ({
        ...prev,
        presetName: s.presetName || 'AI Custom',
        brightness: s.brightness ?? prev.brightness,
        contrast: s.contrast ?? prev.contrast,
        saturation: s.saturation ?? prev.saturation,
        warmth: s.warmth ?? prev.warmth,
        fade: s.fade ?? prev.fade,
        vignette: s.vignette ?? prev.vignette,
        sepia: s.sepia ?? prev.sepia,
        grayscale: s.grayscale ?? prev.grayscale,
        blur: s.blur ?? prev.blur,
        bgCutout:
          s.bgMode && s.bgMode !== 'off'
            ? { ...prev.bgCutout, mode: s.bgMode as BgCutoutMode }
            : prev.bgCutout,
        overlayText:
          typeof s.overlayText === 'string' && s.overlayText
            ? s.overlayText
            : prev.overlayText,
      }));
      setCompareOriginal(false);
      setPhotoAiNote(data.explanation || 'AI developing settings applied.');
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Unable to reach AI Photo Studio.'
      );
    } finally {
      setPhotoAiLoading(false);
    }
  };

  const handleDownloadPhoto = (format: 'image/png' | 'image/jpeg') => {
    if (!photoImg) return;
    const exportCanvas = document.createElement('canvas');
    renderStudioFrame(
      exportCanvas,
      photoImg,
      photoImg.naturalWidth,
      photoImg.naturalHeight,
      photoSettings,
      2048,
      {
        timeSec: 2.4,
        atmosphere: photoSettings.atmosphere,
        atmosphereIntensity: photoSettings.atmosphereIntensity,
        strokes,
        bgImage: photoBgImg,
      }
    );
    const ext = format === 'image/png' ? 'png' : 'jpg';
    const dataUrl = exportCanvas.toDataURL(format, 0.94);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `stagelight-photo-${Date.now()}.${ext}`;
    link.click();
  };

  const handleConvertPhotoToStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoImg || !storyInput.trim() || storyLoading) return;

    setStoryLoading(true);
    setStoryError(null);

    try {
      const tempCanvas = document.createElement('canvas');
      renderStudioFrame(
        tempCanvas,
        photoImg,
        photoImg.naturalWidth,
        photoImg.naturalHeight,
        DEFAULT_PHOTO_SETTINGS,
        640
      );
      const previewB64 = tempCanvas
        .toDataURL('image/jpeg', 0.8)
        .replace(/^data:image\/jpeg;base64,/, '');

      const res = await fetch('/api/studio/story-transform', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          story: storyInput.trim(),
          stylePreference: storyStyle,
          transformBackground: storyTransformBg,
          imageBase64: previewB64,
          imageMimeType: 'image/jpeg',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as StoryTransformResult & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not convert photo from story.');
      }

      setStoryResult(data);
      setCompareOriginal(false);
      setPhotoSettings((prev) => ({
        ...prev,
        presetName: data.moodName || 'Story Scene',
        brightness: data.grading.brightness,
        contrast: data.grading.contrast,
        saturation: data.grading.saturation,
        warmth: data.grading.warmth,
        fade: data.grading.fade,
        vignette: data.grading.vignette,
        sepia: data.grading.sepia,
        grayscale: data.grading.grayscale,
        blur: data.grading.blur,
        atmosphere: data.atmosphere,
        atmosphereIntensity: data.atmosphereIntensity,
        overlayText: data.photoCaption || data.storyTitle,
        overlayColor: data.captionColor || '#ffffff',
        overlayPosition: 'bottom',
        bgCutout: {
          ...prev.bgCutout,
          mode: data.bgMode,
          replaceMode: data.bgReplaceMode,
          storyBackdrop: data.bgBackdropColors,
        },
      }));
    } catch (err) {
      setStoryError(
        err instanceof Error ? err.message : 'Unable to transform photo right now.'
      );
    } finally {
      setStoryLoading(false);
    }
  };

  // Convert current Photo (with its grades/strokes baked or clean) into a 50s+ Video timeline
  const loadPhotoAsLongVideo = (
    sourceImg: HTMLImageElement,
    durationSec: number,
    motion: PhotoMotionType,
    bakePhotoEdits: boolean,
    storyAdaptation?: StoryTransformResult | null
  ) => {
    const safeDur = Math.max(50, durationSec);
    setVideoError(null);
    setIsVideoPlaying(false);
    setExportedVideoInfo(null);
    setExportedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setVideoSrc((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });

    const assignImageToTimeline = (finalImg: HTMLImageElement, dataUrl: string) => {
      setPhotoReelSrc((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return dataUrl;
      });
      setPhotoReelImg(finalImg);
      setVideoDuration(safeDur);
      setSegments([
        { id: `seg-${Date.now()}`, start: 0, end: safeDur, kept: true },
      ]);
      setCurrentTime(0);

      if (storyAdaptation) {
        setVideoSettings((prev) => ({
          ...DEFAULT_VIDEO_SETTINGS,
          presetName: storyAdaptation.moodName,
          brightness: storyAdaptation.grading.brightness,
          contrast: storyAdaptation.grading.contrast,
          saturation: storyAdaptation.grading.saturation,
          warmth: storyAdaptation.grading.warmth,
          vignette: storyAdaptation.grading.vignette,
          sepia: storyAdaptation.grading.sepia,
          grayscale: storyAdaptation.grading.grayscale,
          blur: storyAdaptation.grading.blur,
          atmosphere: storyAdaptation.atmosphere,
          atmosphereIntensity: storyAdaptation.atmosphereIntensity,
          effect: storyAdaptation.effect,
          photoMotion: storyAdaptation.photoMotion || motion,
          fadeEdges: true,
          songVolume: prev.songVolume,
          bgCutout: {
            ...prev.bgCutout,
            mode: storyAdaptation.bgMode,
            replaceMode: storyAdaptation.bgReplaceMode,
            storyBackdrop: storyAdaptation.bgBackdropColors,
          },
          overlayText: storyAdaptation.storyTitle,
          overlayColor: storyAdaptation.captionColor || '#ffffff',
          overlayPosition: 'top',
        }));

        if (storyAdaptation.suggestedBeat !== 'none') {
          setBuiltInSong(storyAdaptation.suggestedBeat);
          setSongName(null);
        }

        const scenes = storyAdaptation.scenes || [];
        if (scenes.length > 0) {
          const slice = safeDur / scenes.length;
          setTextLayers(
            scenes.map((sc, idx) => ({
              id: `story-scene-${Date.now()}-${idx}`,
              text: sc.caption,
              startTime: Number((idx * slice).toFixed(1)),
              endTime: Number(Math.max(idx * slice + 2, (idx + 1) * slice - 0.3).toFixed(1)),
              position: 'bottom',
              color: storyAdaptation.captionColor || '#ffffff',
              bgColor: '#0f172a',
              useBg: true,
              fontStyle: storyAdaptation.fontStyle || 'bold',
              size: 'md',
              animation: 'fade',
            }))
          );
        }

        setVideoAiNote(
          `Story "${storyAdaptation.storyTitle}" loaded into a ${safeDur}s animated story reel with ${scenes.length} timed captions!`
        );
      } else {
        setVideoSettings((prev) => ({
          ...DEFAULT_VIDEO_SETTINGS,
          photoMotion: motion,
          atmosphere: photoSettings.atmosphere,
          atmosphereIntensity: photoSettings.atmosphereIntensity,
          fadeEdges: true,
          songVolume: prev.songVolume,
        }));
        setVideoAiNote(
          `Photo converted into a ${safeDur}-second animated video timeline. Add a song, text, cuts, or effects!`
        );
      }

      setActiveTab('video');
    };

    if (bakePhotoEdits) {
      const bakeCanvas = document.createElement('canvas');
      renderStudioFrame(
        bakeCanvas,
        sourceImg,
        sourceImg.naturalWidth,
        sourceImg.naturalHeight,
        photoSettings,
        1600,
        {
          timeSec: 2.4,
          atmosphere: 'none', // Keep live atmosphere animated in Video Studio
          strokes,
          bgImage: photoBgImg,
        }
      );
      const dataUrl = bakeCanvas.toDataURL('image/png');
      const baked = new Image();
      baked.onload = () => assignImageToTimeline(baked, dataUrl);
      baked.src = dataUrl;
    } else {
      assignImageToTimeline(sourceImg, sourceImg.src);
    }
  };

  // --- VIDEO STUDIO HELPERS ---
  const stopPreviewAudio = useCallback(() => {
    if (previewSynthStopRef.current) {
      previewSynthStopRef.current();
      previewSynthStopRef.current = null;
    }
    if (songAudioElRef.current) {
      songAudioElRef.current.pause();
    }
    audioEnergyRef.current = 0;
  }, []);

  const startPreviewSongIfAny = useCallback(
    async (timeSec: number) => {
      stopPreviewAudio();
      if (builtInSong === 'none' && !songSrc) return;

      try {
        if (!previewAudioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          previewAudioCtxRef.current = new AudioCtx();
        }
        const ctx = previewAudioCtxRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const gain = ctx.createGain();
        gain.gain.value = videoSettings.songVolume;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        previewAnalyserRef.current = analyser;
        gain.connect(analyser);
        analyser.connect(ctx.destination);

        if (builtInSong !== 'none') {
          previewSynthStopRef.current = startStudioBeatSynth(
            ctx,
            gain,
            builtInSong
          );
        } else if (songAudioElRef.current && songSrc) {
          songAudioElRef.current.volume = videoSettings.songVolume;
          songAudioElRef.current.currentTime =
            timeSec % Math.max(1, songAudioElRef.current.duration || 60);
          await songAudioElRef.current.play().catch(() => {});
        }
      } catch {
        // Ignore browser audio autoplay blocks
      }
    },
    [builtInSong, songSrc, videoSettings.songVolume, stopPreviewAudio]
  );

  useEffect(() => {
    if (songAudioElRef.current) {
      songAudioElRef.current.volume = videoSettings.songVolume;
    }
  }, [videoSettings.songVolume]);

  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    vid.playbackRate = videoSettings.playbackRate;
    vid.muted = videoSettings.muted;
    vid.volume = videoSettings.videoVolume;
  }, [
    videoSettings.playbackRate,
    videoSettings.muted,
    videoSettings.videoVolume,
  ]);

  const getVideoFadeOpacity = useCallback(
    (timeSec: number) => {
      if (!videoSettings.fadeEdges || keptSegments.length === 0) return 0;
      const firstStart = keptSegments[0].start;
      const lastEnd = keptSegments[keptSegments.length - 1].end;
      const fadeSec = Math.min(0.65, (lastEnd - firstStart) / 4);
      if (fadeSec <= 0) return 0;
      const intoClip = timeSec - firstStart;
      const beforeEnd = lastEnd - timeSec;
      if (intoClip >= 0 && intoClip < fadeSec) return 1 - intoClip / fadeSec;
      if (beforeEnd >= 0 && beforeEnd < fadeSec) return 1 - beforeEnd / fadeSec;
      return 0;
    },
    [videoSettings.fadeEdges, keptSegments]
  );

  const drawCurrentVideoFrame = useCallback(
    (overrideTimeSec?: number) => {
      const canvas = videoCanvasRef.current;
      if (!canvas) return;
      const t = overrideTimeSec ?? currentTime;

      // Sample live audio bass energy if analyser is running
      let audioEnergy = audioEnergyRef.current;
      if (previewAnalyserRef.current && isVideoPlaying) {
        const bins = new Uint8Array(previewAnalyserRef.current.frequencyBinCount);
        previewAnalyserRef.current.getByteFrequencyData(bins);
        const bassAvg = (bins[0] + bins[1] + bins[2] + bins[3]) / (4 * 255);
        audioEnergy = bassAvg;
        audioEnergyRef.current = bassAvg;
      }

      if (photoReelImg) {
        renderStudioFrame(
          canvas,
          photoReelImg,
          photoReelImg.naturalWidth,
          photoReelImg.naturalHeight,
          videoSettings,
          960,
          {
            timeSec: t,
            totalDurationSec: Math.max(50, videoDuration),
            isPhotoReel: true,
            photoMotion: videoSettings.photoMotion,
            effect: videoSettings.effect,
            effectIntensity: videoSettings.effectIntensity,
            beatEffect: videoSettings.beatEffect,
            beatBpm: videoSettings.beatBpm,
            beatIntensity: videoSettings.beatIntensity,
            audioEnergy,
            atmosphere: videoSettings.atmosphere,
            atmosphereIntensity: videoSettings.atmosphereIntensity,
            textLayers,
            bgImage: videoBgImg,
            blackFadeOpacity: getVideoFadeOpacity(t),
          }
        );
        return;
      }

      const vid = videoElRef.current;
      if (!vid || !vid.videoWidth || !vid.videoHeight) return;
      renderStudioFrame(
        canvas,
        vid,
        vid.videoWidth,
        vid.videoHeight,
        videoSettings,
        960,
        {
          timeSec: vid.currentTime,
          totalDurationSec: Math.max(1, videoDuration),
          isPhotoReel: false,
          effect: videoSettings.effect,
          effectIntensity: videoSettings.effectIntensity,
          beatEffect: videoSettings.beatEffect,
          beatBpm: videoSettings.beatBpm,
          beatIntensity: videoSettings.beatIntensity,
          audioEnergy,
          atmosphere: videoSettings.atmosphere,
          atmosphereIntensity: videoSettings.atmosphereIntensity,
          textLayers,
          bgImage: videoBgImg,
          blackFadeOpacity: getVideoFadeOpacity(vid.currentTime),
        }
      );
    },
    [
      currentTime,
      photoReelImg,
      videoSettings,
      videoDuration,
      textLayers,
      videoBgImg,
      getVideoFadeOpacity,
      isVideoPlaying,
    ]
  );

  useEffect(() => {
    drawCurrentVideoFrame();
  }, [drawCurrentVideoFrame, currentTime]);

  // Playback loop (supports both <video> and Photo 50s+ timeline, skipping cut segments!)
  useEffect(() => {
    if (!isVideoPlaying || isExporting || !hasVideoSource) {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      return;
    }

    let lastTs = performance.now();
    let localTime = currentTime;

    const findNextKeptTime = (t: number): { time: number; wrapped: boolean } => {
      if (keptSegments.length === 0) return { time: t, wrapped: false };
      for (const seg of keptSegments) {
        if (t >= seg.start - 0.02 && t < seg.end) {
          return { time: t, wrapped: false };
        }
        if (t < seg.start) {
          return { time: seg.start, wrapped: false };
        }
      }
      return { time: keptSegments[0].start, wrapped: true };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000) * videoSettings.playbackRate;
      lastTs = now;

      if (photoReelImg) {
        localTime += dt;
        const next = findNextKeptTime(localTime);
        localTime = next.time;
        setCurrentTime(localTime);
        drawCurrentVideoFrame(localTime);
        animFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      const vid = videoElRef.current;
      if (!vid) return;
      const next = findNextKeptTime(vid.currentTime);
      if (next.wrapped || Math.abs(next.time - vid.currentTime) > 0.08) {
        vid.currentTime = next.time;
      }
      setCurrentTime(vid.currentTime);
      drawCurrentVideoFrame(vid.currentTime);
      if (!vid.paused && !vid.ended) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        setIsVideoPlaying(false);
        stopPreviewAudio();
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [
    isVideoPlaying,
    isExporting,
    hasVideoSource,
    photoReelImg,
    keptSegments,
    videoSettings.playbackRate,
    drawCurrentVideoFrame,
    stopPreviewAudio,
  ]);

  const handleLoadVideoFile = (file: File) => {
    stopPreviewAudio();
    setVideoError(null);
    setVideoAiNote(null);
    setIsVideoPlaying(false);
    setExportedVideoInfo(null);
    setExportedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPhotoReelImg(null);
    setPhotoReelSrc((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });

    const nextUrl = URL.createObjectURL(file);
    setVideoSrc((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setVideoSettings(DEFAULT_VIDEO_SETTINGS);
  };

  const handleLoadPhotoDirectIntoVideo = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadPhotoAsLongVideo(img, 50, 'zoom-in', false);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setVideoError('Could not load photo into video timeline.');
    };
    img.src = url;
  };

  const handleLoadSongFile = (file: File) => {
    stopPreviewAudio();
    const url = URL.createObjectURL(file);
    setSongSrc((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setSongName(file.name);
    setBuiltInSong('none');
  };

  const handleExtractFrameToPhoto = (downloadOnly: boolean) => {
    const canvas = videoCanvasRef.current;
    if (!canvas || !hasVideoSource) return;
    drawCurrentVideoFrame();
    const dataUrl = canvas.toDataURL('image/png');
    if (downloadOnly) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `stagelight-frame-${Date.now()}.png`;
      link.click();
      return;
    }

    const img = new Image();
    img.onload = () => {
      setPhotoSrc((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return dataUrl;
      });
      setPhotoImg(img);
      setPhotoSettings(DEFAULT_PHOTO_SETTINGS);
      setStrokes([]);
      setCompareOriginal(false);
      setActiveTab('photo');
    };
    img.src = dataUrl;
  };

  const toggleVideoPlay = async () => {
    if (isExporting || !hasVideoSource) return;
    if (isVideoPlaying) {
      videoElRef.current?.pause();
      setIsVideoPlaying(false);
      stopPreviewAudio();
      return;
    }

    const firstStart = keptSegments[0]?.start ?? 0;
    const insideKept = keptSegments.some(
      (s) => currentTime >= s.start && currentTime < s.end - 0.05
    );
    const startAt = insideKept ? currentTime : firstStart;
    setCurrentTime(startAt);

    if (photoReelImg) {
      setIsVideoPlaying(true);
      void startPreviewSongIfAny(startAt);
      return;
    }

    const vid = videoElRef.current;
    if (!vid) return;
    vid.currentTime = startAt;
    try {
      await vid.play();
      setIsVideoPlaying(true);
      void startPreviewSongIfAny(startAt);
    } catch {
      setVideoError('Could not start video playback.');
    }
  };

  const handleSeekVideo = (t: number) => {
    setCurrentTime(t);
    if (videoElRef.current && !photoReelImg) {
      videoElRef.current.currentTime = t;
    }
    drawCurrentVideoFrame(t);
  };

  // CapCut Split / Cut Actions
  const handleSplitAtPlayhead = () => {
    const t = Number(currentTime.toFixed(2));
    setSegments((prev) => {
      const next: VideoSegment[] = [];
      let didSplit = false;
      for (const seg of prev) {
        if (!didSplit && t > seg.start + 0.3 && t < seg.end - 0.3) {
          next.push({ ...seg, end: t });
          next.push({
            id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            start: t,
            end: seg.end,
            kept: seg.kept,
          });
          didSplit = true;
        } else {
          next.push(seg);
        }
      }
      return next;
    });
  };

  const handleToggleSegmentKept = (id: string) => {
    setSegments((prev) => {
      const keptCount = prev.filter((s) => s.kept).length;
      return prev.map((s) => {
        if (s.id !== id) return s;
        if (s.kept && keptCount <= 1) return s; // Always keep at least 1 segment
        return { ...s, kept: !s.kept };
      });
    });
  };

  const handleApplyQuickTrim = (clipLen: number | 'full') => {
    if (!videoDuration) return;
    if (clipLen === 'full') {
      setSegments([
        { id: `seg-${Date.now()}`, start: 0, end: videoDuration, kept: true },
      ]);
      handleSeekVideo(0);
      return;
    }
    const end = Math.min(videoDuration, currentTime + clipLen);
    const start = Math.max(0, end - clipLen);
    setSegments([
      {
        id: `seg-${Date.now()}`,
        start: Number(start.toFixed(1)),
        end: Number(end.toFixed(1)),
        kept: true,
      },
    ]);
    handleSeekVideo(start);
  };

  const handleChangePhotoReelDuration = (nextDur: number) => {
    const safeDur = Math.max(50, nextDur);
    setVideoDuration(safeDur);
    setSegments([
      { id: `seg-${Date.now()}`, start: 0, end: safeDur, kept: true },
    ]);
    if (currentTime > safeDur) setCurrentTime(0);
  };

  const handleApplyTemplate = (tpl: StudioTemplateDef) => {
    const p = tpl.patch;
    setVideoSettings((prev) => ({
      ...prev,
      templateName: p.templateName,
      presetName: p.presetName,
      aspectRatio: p.aspectRatio ?? prev.aspectRatio,
      brightness: p.brightness,
      contrast: p.contrast,
      saturation: p.saturation,
      warmth: p.warmth,
      sepia: p.sepia,
      grayscale: p.grayscale,
      vignette: p.vignette,
      blur: p.blur,
      fadeEdges: p.fadeEdges,
      effect: p.effect,
      effectIntensity: p.effectIntensity,
      beatEffect: p.beatEffect,
      beatBpm: p.beatBpm,
      beatIntensity: p.beatIntensity,
      photoMotion: p.photoMotion,
      bgCutout: p.bgMode
        ? {
            ...prev.bgCutout,
            mode: p.bgMode,
            replaceMode: p.bgReplace ?? prev.bgCutout.replaceMode,
          }
        : prev.bgCutout,
      overlayText:
        p.sampleOverlayText && !prev.overlayText
          ? p.sampleOverlayText
          : prev.overlayText,
      overlayColor: p.sampleOverlayColor || prev.overlayColor,
    }));
  };

  const handleAddTextLayer = () => {
    const start = Number(currentTime.toFixed(1));
    const end = Math.min(
      Math.max(1, videoDuration || 50),
      Number((start + 5).toFixed(1))
    );
    const newLayer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: 'Your Title Here',
      startTime: start,
      endTime: Math.max(start + 1, end),
      position: 'center',
      color: '#ffffff',
      bgColor: '#0f172a',
      useBg: true,
      fontStyle: 'bold',
      size: 'md',
      animation: 'pop',
    };
    setTextLayers((prev) => [...prev, newLayer]);
  };

  const handleAiEditVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoPrompt.trim() || videoAiLoading || !hasVideoSource) return;

    setVideoAiLoading(true);
    setVideoError(null);
    setVideoAiNote(null);

    try {
      let frameB64 = '';
      const vid = videoElRef.current;
      if (photoReelImg && videoCanvasRef.current) {
        frameB64 = videoCanvasRef.current
          .toDataURL('image/jpeg', 0.78)
          .replace(/^data:image\/jpeg;base64,/, '');
      } else if (vid && vid.videoWidth && vid.videoHeight) {
        const snap = captureVideoFrameAsJpeg(vid, 640, 0.78);
        frameB64 = snap?.base64 || '';
      }

      const res = await fetch('/api/studio/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          mediaType: 'video',
          prompt: videoPrompt.trim(),
          imageBase64: frameB64,
          imageMimeType: 'image/jpeg',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not apply AI video edit.');
      }

      const s = data.settings || {};
      setVideoSettings((prev) => ({
        ...prev,
        presetName: s.presetName || 'AI Custom',
        brightness: s.brightness ?? prev.brightness,
        contrast: s.contrast ?? prev.contrast,
        saturation: s.saturation ?? prev.saturation,
        warmth: s.warmth ?? prev.warmth,
        sepia: s.sepia ?? prev.sepia,
        grayscale: s.grayscale ?? prev.grayscale,
        vignette: s.vignette ?? prev.vignette,
        blur: s.blur ?? prev.blur,
        effect: (s.effect as VideoEffectType) || prev.effect,
        beatEffect: (s.beatEffect as BeatEffectType) || prev.beatEffect,
        bgCutout:
          s.bgMode && s.bgMode !== 'off'
            ? { ...prev.bgCutout, mode: s.bgMode as BgCutoutMode }
            : prev.bgCutout,
        playbackRate: s.playbackRate ?? prev.playbackRate,
        muted: typeof s.muted === 'boolean' ? s.muted : prev.muted,
        overlayText:
          typeof s.overlayText === 'string' && s.overlayText
            ? s.overlayText
            : prev.overlayText,
      }));
      setVideoAiNote(data.explanation || 'AI video edit applied.');
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'Unable to reach AI Video Studio.'
      );
    } finally {
      setVideoAiLoading(false);
    }
  };

  // Full Video Export with Multi-Segment Cuts, Audio/Song Mixing, Effects, Beat Effects, Text & BG Cutout
  const handleExportVideo = async () => {
    const canvas = videoCanvasRef.current;
    if (!canvas || !hasVideoSource || isExporting || keptSegments.length === 0)
      return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setVideoError(
        'Your browser does not support in-browser video export (MediaRecorder).'
      );
      return;
    }

    stopPreviewAudio();
    setVideoError(null);
    setIsVideoPlaying(false);
    videoElRef.current?.pause();
    setIsExporting(true);
    setExportProgress(0);
    setExportedVideoInfo(null);
    exportAbortRef.current = { aborted: false };
    setExportedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    let exportAudioCtx: AudioContext | null = null;
    let exportSynthStop: (() => void) | null = null;
    let exportSongEl: HTMLAudioElement | null = null;

    try {
      const totalEditedSec = Math.max(
        0.5,
        activeEditedDuration / videoSettings.playbackRate
      );
      setExportStatusText(`0.0s / ${totalEditedSec.toFixed(1)}s`);

      const firstStart = keptSegments[0].start;
      drawCurrentVideoFrame(firstStart);

      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      // Set up mixed Web Audio destination (Song + Video audio)
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      exportAudioCtx = new AudioCtx();
      if (exportAudioCtx.state === 'suspended') {
        await exportAudioCtx.resume();
      }
      const mixDest = exportAudioCtx.createMediaStreamDestination();
      let hasAnyAudioTrack = false;

      if (builtInSong !== 'none') {
        const songGain = exportAudioCtx.createGain();
        songGain.gain.value = videoSettings.songVolume;
        songGain.connect(mixDest);
        exportSynthStop = startStudioBeatSynth(
          exportAudioCtx,
          songGain,
          builtInSong
        );
        hasAnyAudioTrack = true;
      } else if (songSrc) {
        exportSongEl = new Audio(songSrc);
        exportSongEl.loop = true;
        exportSongEl.volume = videoSettings.songVolume;
        const songSource = exportAudioCtx.createMediaElementSource(exportSongEl);
        const songGain = exportAudioCtx.createGain();
        songGain.gain.value = videoSettings.songVolume;
        songSource.connect(songGain);
        songGain.connect(mixDest);
        await exportSongEl.play().catch(() => {});
        hasAnyAudioTrack = true;
      }

      if (!photoReelImg && videoElRef.current && !videoSettings.muted) {
        try {
          const mediaWithCapture = videoElRef.current as HTMLVideoElement & {
            captureStream?: () => MediaStream;
            mozCaptureStream?: () => MediaStream;
          };
          const vStream =
            mediaWithCapture.captureStream?.() ||
            mediaWithCapture.mozCaptureStream?.();
          if (vStream && vStream.getAudioTracks().length > 0) {
            const vAudioSource =
              exportAudioCtx.createMediaStreamSource(vStream);
            const vGain = exportAudioCtx.createGain();
            vGain.gain.value = videoSettings.videoVolume;
            vAudioSource.connect(vGain);
            vGain.connect(mixDest);
            hasAnyAudioTrack = true;
          }
        } catch {
          // Proceed cleanly if video stream audio capture isn't allowed
        }
      }

      if (hasAnyAudioTrack) {
        for (const aTrack of mixDest.stream.getAudioTracks()) {
          tracks.push(aTrack);
        }
      }

      const combinedStream = new MediaStream(tracks);
      const mimeTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const chosenMime =
        mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = chosenMime
        ? new MediaRecorder(combinedStream, { mimeType: chosenMime })
        : new MediaRecorder(combinedStream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: chosenMime || 'video/webm' }));
        };
      });

      recorder.start(250);

      let accumulatedEdited = 0;

      if (photoReelImg) {
        // Export Photo 50s+ Reel across all kept segments cleanly
        for (const seg of keptSegments) {
          if (exportAbortRef.current.aborted) break;
          let segPos = seg.start;
          let lastFrameTs = performance.now();

          await new Promise<void>((resolve) => {
            const stepPhotoSeg = (now: number) => {
              if (exportAbortRef.current.aborted) {
                resolve();
                return;
              }
              const dt =
                Math.min(0.1, (now - lastFrameTs) / 1000) *
                videoSettings.playbackRate;
              lastFrameTs = now;
              segPos += dt;
              const clippedPos = Math.min(seg.end, segPos);
              drawCurrentVideoFrame(clippedPos);

              const currentEditedElapsed =
                accumulatedEdited +
                (clippedPos - seg.start) / videoSettings.playbackRate;
              setExportProgress(
                Math.min(
                  99,
                  Math.round((currentEditedElapsed / totalEditedSec) * 100)
                )
              );
              setExportStatusText(
                `${currentEditedElapsed.toFixed(1)}s / ${totalEditedSec.toFixed(1)}s`
              );

              if (segPos >= seg.end) {
                resolve();
                return;
              }
              requestAnimationFrame(stepPhotoSeg);
            };
            requestAnimationFrame(stepPhotoSeg);
          });

          accumulatedEdited +=
            (seg.end - seg.start) / videoSettings.playbackRate;
        }
      } else if (videoElRef.current) {
        const vid = videoElRef.current;
        vid.playbackRate = videoSettings.playbackRate;
        vid.muted = videoSettings.muted;

        for (const seg of keptSegments) {
          if (exportAbortRef.current.aborted) break;
          vid.currentTime = seg.start;
          await new Promise<void>((resolve) => {
            const onSeeked = () => {
              vid.removeEventListener('seeked', onSeeked);
              resolve();
            };
            vid.addEventListener('seeked', onSeeked);
            setTimeout(resolve, 600);
          });

          await vid.play();
          await new Promise<void>((resolve) => {
            const stepVidSeg = () => {
              if (exportAbortRef.current.aborted) {
                vid.pause();
                resolve();
                return;
              }
              drawCurrentVideoFrame(vid.currentTime);
              const segElapsed = Math.max(0, vid.currentTime - seg.start);
              const currentEditedElapsed =
                accumulatedEdited + segElapsed / videoSettings.playbackRate;
              setExportProgress(
                Math.min(
                  99,
                  Math.round((currentEditedElapsed / totalEditedSec) * 100)
                )
              );
              setExportStatusText(
                `${currentEditedElapsed.toFixed(1)}s / ${totalEditedSec.toFixed(1)}s`
              );

              if (vid.currentTime >= seg.end || vid.ended || vid.paused) {
                vid.pause();
                resolve();
                return;
              }
              requestAnimationFrame(stepVidSeg);
            };
            requestAnimationFrame(stepVidSeg);
          });

          accumulatedEdited +=
            (seg.end - seg.start) / videoSettings.playbackRate;
        }
      }

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }

      const blob = await recordingDone;
      if (!exportAbortRef.current.aborted && blob.size > 0) {
        setExportProgress(100);
        const sizeMb = blob.size / (1024 * 1024);
        setExportedVideoInfo({
          durationSec: Number(totalEditedSec.toFixed(1)),
          sizeLabel:
            sizeMb >= 1
              ? `${sizeMb.toFixed(1)} MB`
              : `${Math.max(1, Math.round(blob.size / 1024))} KB`,
        });
        setExportedVideoUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'Video export failed.'
      );
    } finally {
      if (exportSynthStop) exportSynthStop();
      if (exportSongEl) {
        exportSongEl.pause();
        exportSongEl.src = '';
      }
      if (exportAudioCtx) {
        exportAudioCtx.close().catch(() => {});
      }
      setIsExporting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-8 space-y-6">
      {/* Studio Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
            Photo, Video &amp; Flow Studio
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Photo edit, Story-to-Photo, 50s+ CapCut Video Editor, aur Google
            Flow (Text/Ingredients/Frames to Video, Camera Controls, Scenebuilder
            &amp; Flow Agent).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-[#162032] p-1 border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsVideoPlaying(false);
              stopPreviewAudio();
              setActiveTab('photo');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'photo'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Photo Studio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsVideoPlaying(false);
              stopPreviewAudio();
              setActiveTab('story');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'story'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Story to Photo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'video'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Film className="h-4 w-4" />
            <span>Video Editor</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsVideoPlaying(false);
              stopPreviewAudio();
              setActiveTab('flow');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'flow'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Clapperboard className="h-4 w-4" />
            <span>Flow Studio</span>
          </button>
        </div>
      </div>

      {/* ================= PHOTO STUDIO ================= */}
      {activeTab === 'photo' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Canvas Preview, 50s+ Video Converter & AI Develop */}
          <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-4">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadPhotoFile(file);
              }}
              className="hidden"
            />
            <input
              ref={photoBgInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadBgImage(file, 'photo');
              }}
              className="hidden"
            />

            {/* Top Action Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  <span>{photoImg ? 'Change Photo' : 'Upload Photo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => (camOpen ? stopCamera() : void openCamera())}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0b1120] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-amber-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-amber-400" />
                  <span>{camOpen ? 'Close Camera' : 'Take Photo'}</span>
                </button>
              </div>

              {photoImg && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareOriginal((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      compareOriginal
                        ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                        : 'border-white/15 bg-[#0b1120] text-slate-300 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      {compareOriginal ? 'Showing Original' : 'Before / After'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoSettings(DEFAULT_PHOTO_SETTINGS);
                      setStrokes([]);
                      setBrushEnabled(false);
                      setPhotoAiNote(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>

            {/* Inline Camera Snap */}
            {camOpen && (
              <div className="rounded-xl border border-white/15 bg-[#0b1120] p-3 space-y-3">
                <video
                  ref={camVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-72 rounded-lg object-cover bg-black"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={snapPhotoFromCamera}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Capture into Studio</span>
                  </button>
                </div>
              </div>
            )}

            {/* Canvas Preview Area */}
            <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-white/10 bg-[#0b1120] p-4 overflow-hidden">
              {photoImg ? (
                <canvas
                  ref={photoCanvasRef}
                  onPointerDown={handlePhotoPointerDown}
                  onPointerMove={handlePhotoPointerMove}
                  onPointerUp={handlePhotoPointerUp}
                  onPointerCancel={handlePhotoPointerUp}
                  className={`max-h-[480px] max-w-full rounded-lg shadow-xl object-contain ${
                    brushEnabled && !compareOriginal
                      ? 'cursor-crosshair touch-none'
                      : ''
                  }`}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-3 text-center py-12 px-6 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-400">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-200">
                      Koi bhi photo upload karein ya camera se click karein
                    </p>
                    <p className="text-xs text-slate-400">
                      Edit karein, background cut karein, ya sidha 50+ second ka
                      video banayein
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Convert Photo to 50s+ Video Strip */}
            {photoImg && (
              <div className="rounded-xl border border-amber-400/25 bg-[#0b1120] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      Photo to 50s+ Video Maker
                    </h3>
                    <p className="text-xs text-slate-400">
                      Is photo ko kam se kam 50 second ke animated video mein
                      badlein aur Video Editor mein song, cuts aur effects
                      jodein.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      loadPhotoAsLongVideo(
                        photoImg,
                        photoVideoDuration,
                        photoVideoMotion,
                        true
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Film className="h-4 w-4" />
                    <span>Make {photoVideoDuration}s Video</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400 mr-1">
                      Duration:
                    </span>
                    {[50, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setPhotoVideoDuration(sec)}
                        className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold cursor-pointer ${
                          photoVideoDuration === sec
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#162032] text-slate-300 border border-white/10'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-400 mr-1">Motion:</span>
                    {(
                      [
                        { id: 'zoom-in', label: 'Zoom In' },
                        { id: 'zoom-out', label: 'Zoom Out' },
                        { id: 'pan-lr', label: 'Slow Pan' },
                        { id: 'beat-pulse', label: 'Beat Pulse' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPhotoVideoMotion(m.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                          photoVideoMotion === m.id
                            ? 'bg-white/15 text-amber-300 border border-amber-400/50'
                            : 'bg-[#162032] text-slate-300 border border-white/10'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AI Auto-Develop Bar */}
            {photoImg && (
              <form onSubmit={handleAiDevelopPhoto} className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={photoPrompt}
                    onChange={(e) => setPhotoPrompt(e.target.value)}
                    placeholder="Batayein photo kaisi develop karni hai (e.g. Blur background DSLR look, Vintage film)..."
                    className="flex-1 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={photoAiLoading || !photoPrompt.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 border border-amber-400/35 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-400/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {photoAiLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Developing...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>AI Develop</span>
                      </>
                    )}
                  </button>
                </div>
                {photoAiNote && (
                  <p className="text-xs text-emerald-300">{photoAiNote}</p>
                )}
              </form>
            )}

            {photoError && (
              <p role="alert" className="text-xs text-red-300">
                {photoError}
              </p>
            )}
          </section>

          {/* Right: Organized Photo Control Tabs */}
          <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-amber-400" />
                <h2 className="text-lg font-bold text-slate-50">
                  Photo Controls
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                {(
                  [
                    { id: 'color', label: 'Color & Blur' },
                    { id: 'bg', label: 'BG Cut & Crop' },
                    { id: 'draw', label: 'Brush & Text' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPhotoPanelTab(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      photoPanelTab === tab.id
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {photoPanelTab === 'color' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-300">
                    Film &amp; Studio Presets
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PHOTO_PRESETS.map((preset) => {
                      const active = photoSettings.presetName === preset.name;
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          disabled={!photoImg}
                          onClick={() =>
                            setPhotoSettings((prev) => ({
                              ...prev,
                              ...preset.patch,
                            }))
                          }
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                            active
                              ? 'bg-amber-400 text-slate-950 font-semibold'
                              : 'bg-[#0b1120] text-slate-300 border border-white/10 hover:border-white/25'
                          }`}
                        >
                          {preset.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      { key: 'brightness', label: 'Exposure', min: -50, max: 50 },
                      { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
                      {
                        key: 'saturation',
                        label: 'Saturation',
                        min: -100,
                        max: 100,
                      },
                      { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
                      { key: 'fade', label: 'Matte Fade', min: 0, max: 60 },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
                      { key: 'sepia', label: 'Sepia', min: 0, max: 100 },
                      {
                        key: 'grayscale',
                        label: 'Black & White',
                        min: 0,
                        max: 100,
                      },
                      { key: 'blur', label: 'Blur Effect', min: 0, max: 20 },
                    ] as const
                  ).map(({ key, label, min, max }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                        <span>{label}</span>
                        <span className="font-mono text-slate-400">
                          {photoSettings[key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        disabled={!photoImg}
                        value={photoSettings[key]}
                        onChange={(e) =>
                          setPhotoSettings((prev) => ({
                            ...prev,
                            presetName: 'Custom',
                            [key]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {photoPanelTab === 'bg' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-slate-300">
                    Background Cutting
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                    {(
                      [
                        { id: 'off', label: 'Off' },
                        { id: 'subject', label: 'Subject Cut' },
                        { id: 'chroma', label: 'Chroma Key' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!photoImg}
                        onClick={() =>
                          setPhotoSettings((prev) => ({
                            ...prev,
                            bgCutout: { ...prev.bgCutout, mode: m.id },
                          }))
                        }
                        className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                          photoSettings.bgCutout.mode === m.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {photoSettings.bgCutout.mode !== 'off' && (
                    <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1120] p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'blur', label: 'DSLR Blur' },
                            { id: 'solid', label: 'Solid Color' },
                            { id: 'gradient', label: 'Studio Grad' },
                            { id: 'image', label: 'Photo BG' },
                          ] as const
                        ).map((rep) => (
                          <button
                            key={rep.id}
                            type="button"
                            onClick={() => {
                              if (rep.id === 'image' && !photoBgImg) {
                                photoBgInputRef.current?.click();
                              }
                              setPhotoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  replaceMode: rep.id,
                                },
                              }));
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                              photoSettings.bgCutout.replaceMode === rep.id
                                ? 'bg-amber-400 text-slate-950 font-semibold'
                                : 'bg-[#162032] text-slate-300 border border-white/10'
                            }`}
                          >
                            {rep.label}
                          </button>
                        ))}
                      </div>

                      {photoSettings.bgCutout.replaceMode === 'blur' && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                            <span>BG Blur Strength</span>
                            <span className="font-mono">
                              {photoSettings.bgCutout.bgBlur}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={6}
                            max={30}
                            value={photoSettings.bgCutout.bgBlur}
                            onChange={(e) =>
                              setPhotoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  bgBlur: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>
                      )}

                      {photoSettings.bgCutout.replaceMode === 'solid' && (
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>Background Color</span>
                          <input
                            type="color"
                            value={photoSettings.bgCutout.bgColor}
                            onChange={(e) =>
                              setPhotoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  bgColor: e.target.value,
                                },
                              }))
                            }
                            className="h-7 w-10 rounded border border-white/15 bg-transparent cursor-pointer"
                          />
                        </div>
                      )}

                      {photoSettings.bgCutout.replaceMode === 'image' && (
                        <button
                          type="button"
                          onClick={() => photoBgInputRef.current?.click()}
                          className="w-full rounded-lg border border-white/15 bg-[#162032] py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
                        >
                          {photoBgImg
                            ? 'Change Background Photo'
                            : 'Upload Background Photo'}
                        </button>
                      )}

                      {photoSettings.bgCutout.mode === 'subject' && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                            <span>Subject Focus Size</span>
                            <span className="font-mono">
                              {photoSettings.bgCutout.subjectRadius}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={25}
                            max={85}
                            value={photoSettings.bgCutout.subjectRadius}
                            onChange={(e) =>
                              setPhotoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  subjectRadius: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>
                      )}

                      {photoSettings.bgCutout.mode === 'chroma' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-300">
                            <span>Key Color (Screen)</span>
                            <input
                              type="color"
                              value={photoSettings.bgCutout.chromaColor}
                              onChange={(e) =>
                                setPhotoSettings((prev) => ({
                                  ...prev,
                                  bgCutout: {
                                    ...prev.bgCutout,
                                    chromaColor: e.target.value,
                                  },
                                }))
                              }
                              className="h-7 w-10 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                              <span>Color Tolerance</span>
                              <span className="font-mono">
                                {photoSettings.bgCutout.tolerance}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={120}
                              value={photoSettings.bgCutout.tolerance}
                              onChange={(e) =>
                                setPhotoSettings((prev) => ({
                                  ...prev,
                                  bgCutout: {
                                    ...prev.bgCutout,
                                    tolerance: Number(e.target.value),
                                  },
                                }))
                              }
                              className="w-full accent-amber-400"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Transform & Aspect Crop */}
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <span className="block text-xs font-medium text-slate-300">
                    Crop &amp; Transform
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['original', '1:1', '16:9', '9:16', '4:5'] as const).map(
                      (ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          disabled={!photoImg}
                          onClick={() =>
                            setPhotoSettings((prev) => ({
                              ...prev,
                              aspectRatio: ratio,
                            }))
                          }
                          className={`rounded-md px-2.5 py-1.5 text-xs font-mono cursor-pointer disabled:opacity-40 ${
                            photoSettings.aspectRatio === ratio
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-[#0b1120] text-slate-300 border border-white/10'
                          }`}
                        >
                          {ratio === 'original' ? 'Orig' : ratio}
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      disabled={!photoImg}
                      onClick={() =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          rotateDeg: (prev.rotateDeg + 90) % 360,
                        }))
                      }
                      title="Rotate 90°"
                      className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!photoImg}
                      onClick={() =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          flipH: !prev.flipH,
                        }))
                      }
                      title="Flip Horizontal"
                      className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <FlipHorizontal className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!photoImg}
                      onClick={() =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          flipV: !prev.flipV,
                        }))
                      }
                      title="Flip Vertical"
                      className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <FlipVertical className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {photoPanelTab === 'draw' && (
              <div className="space-y-4">
                {/* Freehand Brush / Draw Tool */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">
                      Brush / Freehand Draw
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!photoImg}
                        onClick={() => {
                          setCompareOriginal(false);
                          setBrushEnabled((v) => !v);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                          brushEnabled
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : 'border-white/15 bg-[#0b1120] text-slate-200 hover:border-amber-400/50'
                        }`}
                      >
                        <Brush className="h-3.5 w-3.5" />
                        <span>
                          {brushEnabled ? 'Drawing On' : 'Enable Brush'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!photoImg || strokes.length === 0}
                        onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                        title="Undo last stroke"
                        className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!photoImg || strokes.length === 0}
                        onClick={() => setStrokes([])}
                        title="Clear all brush strokes"
                        className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-red-300 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {[
                        '#fbbf24',
                        '#ffffff',
                        '#ef4444',
                        '#38bdf8',
                        '#22c55e',
                      ].map((c) => (
                        <button
                          key={c}
                          type="button"
                          disabled={!photoImg}
                          onClick={() => setBrushColor(c)}
                          aria-label={`Brush color ${c}`}
                          className={`h-6 w-6 rounded-full border-2 cursor-pointer disabled:opacity-40 ${
                            brushColor.toLowerCase() === c
                              ? 'border-white scale-110'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                      <input
                        type="color"
                        disabled={!photoImg}
                        value={brushColor}
                        onChange={(e) => setBrushColor(e.target.value)}
                        aria-label="Custom brush color"
                        className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent p-0"
                      />
                    </div>

                    <div className="flex items-center gap-1 rounded-md bg-[#0b1120] p-0.5 border border-white/10">
                      {[
                        { label: 'S', size: 3 },
                        { label: 'M', size: 7 },
                        { label: 'L', size: 14 },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={!photoImg}
                          onClick={() => setBrushSize(opt.size)}
                          className={`rounded px-2 py-0.5 text-[11px] font-mono font-semibold cursor-pointer disabled:opacity-40 ${
                            brushSize === opt.size
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Caption / Watermark Overlay */}
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <span className="block text-xs font-medium text-slate-300">
                    Caption / Text Overlay
                  </span>
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      disabled={!photoImg}
                      value={photoSettings.overlayText}
                      onChange={(e) =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          overlayText: e.target.value,
                        }))
                      }
                      placeholder="Optional caption or watermark..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
                    />
                    <input
                      type="color"
                      disabled={!photoImg}
                      value={photoSettings.overlayColor}
                      onChange={(e) =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          overlayColor: e.target.value,
                        }))
                      }
                      aria-label="Photo caption color"
                      className="h-8 w-8 shrink-0 cursor-pointer rounded border border-white/15 bg-[#0b1120] p-0.5 disabled:opacity-40"
                    />
                    <select
                      disabled={!photoImg}
                      value={photoSettings.overlayPosition}
                      onChange={(e) =>
                        setPhotoSettings((prev) => ({
                          ...prev,
                          overlayPosition: e.target.value as
                            | 'top'
                            | 'center'
                            | 'bottom',
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-[#0b1120] px-2.5 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none disabled:opacity-50"
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Download Buttons */}
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={!photoImg}
                onClick={() => handleDownloadPhoto('image/png')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                disabled={!photoImg}
                onClick={() => handleDownloadPhoto('image/jpeg')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/5 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4 text-amber-400" />
                <span>Download JPG</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ================= STORY TO PHOTO CONVERTER ================= */}
      {activeTab === 'story' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Photo Preview + Story Adaptation Result */}
          <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-4">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadPhotoFile(file);
              }}
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  <span>{photoImg ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => (camOpen ? stopCamera() : void openCamera())}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0b1120] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-amber-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-amber-400" />
                  <span>{camOpen ? 'Close Camera' : 'Take Photo'}</span>
                </button>
              </div>

              {photoImg && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareOriginal((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      compareOriginal
                        ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                        : 'border-white/15 bg-[#0b1120] text-slate-300 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      {compareOriginal ? 'Showing Original' : 'Before / After'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoSettings(DEFAULT_PHOTO_SETTINGS);
                      setStoryResult(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>

            {camOpen && (
              <div className="rounded-xl border border-white/15 bg-[#0b1120] p-3 space-y-3">
                <video
                  ref={camVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-72 rounded-lg object-cover bg-black"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={snapPhotoFromCamera}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Capture Photo</span>
                  </button>
                </div>
              </div>
            )}

            {/* Story Canvas Preview */}
            <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-white/10 bg-[#0b1120] p-4 overflow-hidden">
              {photoImg ? (
                <canvas
                  ref={photoCanvasRef}
                  className="max-h-[480px] max-w-full rounded-lg shadow-xl object-contain"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-3 text-center py-12 px-6 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-400">
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-200">
                      Pehle apni photo upload karein ya camera se lein
                    </p>
                    <p className="text-xs text-slate-400">
                      Phir side mein apni story likhein — AI photo ko us story
                      ke rang, mausam, background aur mood mein badal dega
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Story Transformation Summary + 50s+ Story Video CTA */}
            {storyResult && photoImg && (
              <div className="rounded-xl border border-amber-400/30 bg-[#0b1120] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-50">
                      {storyResult.storyTitle}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{storyResult.moodName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">
                        Atmosphere: {storyResult.atmosphere}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{storyResult.scenes.length} story scenes</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      loadPhotoAsLongVideo(
                        photoImg,
                        photoVideoDuration,
                        storyResult.photoMotion,
                        false,
                        storyResult
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Film className="h-4 w-4" />
                    <span>Turn into {photoVideoDuration}s Story Video</span>
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {storyResult.transformationSummary}
                </p>

                {storyResult.scenes.length > 0 && (
                  <div className="border-t border-white/10 pt-3 space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-400">
                      Story Reel Captions (included in 50s+ video)
                    </span>
                    <ol className="space-y-1 text-xs text-slate-200 list-decimal list-inside">
                      {storyResult.scenes.map((sc, i) => (
                        <li key={i}>{sc.caption}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}

            {photoImg && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadPhoto('image/png')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Story PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPhoto('image/jpeg')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4 text-amber-400" />
                  <span>Download Story JPG</span>
                </button>
              </div>
            )}
          </section>

          {/* Right: Story Form */}
          <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-5">
            <div className="border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-slate-50">
                Write Your Story
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Form mein koi bhi kahani likhein — photo ka lighting, mausam,
                backdrop aur look us story ke hisaab se badal jayega.
              </p>
            </div>

            <form onSubmit={handleConvertPhotoToStory} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="story-textarea"
                  className="block text-xs font-medium text-slate-300"
                >
                  Story Description
                </label>
                <textarea
                  id="story-textarea"
                  rows={5}
                  value={storyInput}
                  onChange={(e) => setStoryInput(e.target.value)}
                  placeholder="Apni story likhein (e.g. Ek baarish wali raat mein main ek purane railway station par akela khada tha aur bijli chamak rahi thi)..."
                  className="w-full rounded-xl border border-white/15 bg-[#0b1120] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Starter Story Ideas */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">
                  Quick Story Ideas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STORY_STARTERS.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      onClick={() => setStoryInput(starter.text)}
                      className="rounded-md border border-white/10 bg-[#0b1120] px-2.5 py-1 text-xs text-slate-300 hover:border-amber-400/50 hover:text-white cursor-pointer"
                    >
                      {starter.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Story Style & Background Toggle */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="story-style-select"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Visual Style
                  </label>
                  <select
                    id="story-style-select"
                    value={storyStyle}
                    onChange={(e) => setStoryStyle(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Auto">Auto from Story</option>
                    <option value="Cinematic Drama">Cinematic Drama</option>
                    <option value="Dreamy Fairy Tale">Dreamy Fairy Tale</option>
                    <option value="Dark Mystery">Dark Mystery</option>
                    <option value="Vintage Memory">Vintage Memory</option>
                    <option value="Cyber Neon">Cyber Neon</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-slate-300">
                    Story Video Duration
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                    {[50, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setPhotoVideoDuration(sec)}
                        className={`rounded py-1 text-xs font-mono font-semibold cursor-pointer ${
                          photoVideoDuration === sec
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storyTransformBg}
                  onChange={(e) => setStoryTransformBg(e.target.checked)}
                  className="h-4 w-4 accent-amber-400 rounded"
                />
                <span>
                  Background scene ko bhi story ke hisaab se badlein (Subject
                  Cutout + Story Sky)
                </span>
              </label>

              <button
                type="submit"
                disabled={!photoImg || !storyInput.trim() || storyLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
              >
                {storyLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Converting Photo to Story...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Convert Photo to Story</span>
                  </>
                )}
              </button>

              {!photoImg && (
                <p className="text-xs text-amber-300/90">
                  Tip: Pehle left side mein &ldquo;Upload Photo&rdquo; ya
                  &ldquo;Take Photo&rdquo; se photo chunein.
                </p>
              )}

              {storyError && (
                <p role="alert" className="text-xs text-red-300">
                  {storyError}
                </p>
              )}
            </form>

            {/* Live Atmosphere & Fine-Tune Controls */}
            <div className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-medium">Story Atmosphere Overlay</span>
                {photoSettings.atmosphere !== 'none' && (
                  <span className="font-mono text-amber-300 tabular-nums">
                    {photoSettings.atmosphereIntensity}%
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ATMOSPHERE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!photoImg}
                    onClick={() =>
                      setPhotoSettings((prev) => ({
                        ...prev,
                        atmosphere: opt.id,
                      }))
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                      photoSettings.atmosphere === opt.id
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#0b1120] text-slate-300 border border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {photoSettings.atmosphere !== 'none' && (
                <input
                  type="range"
                  min={15}
                  max={100}
                  disabled={!photoImg}
                  value={photoSettings.atmosphereIntensity}
                  onChange={(e) =>
                    setPhotoSettings((prev) => ({
                      ...prev,
                      atmosphereIntensity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-400"
                />
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ================= CAPCUT VIDEO STUDIO ================= */}
      {activeTab === 'video' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Video Canvas Player + Timeline Cutting & Segments */}
          <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-4">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadVideoFile(file);
              }}
              className="hidden"
            />
            <input
              ref={videoPhotoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadPhotoDirectIntoVideo(file);
              }}
              className="hidden"
            />
            <input
              ref={songInputRef}
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadSongFile(file);
              }}
              className="hidden"
            />
            <input
              ref={videoBgInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleLoadBgImage(file, 'video');
              }}
              className="hidden"
            />

            {/* Hidden HTMLVideoElement & Song HTMLAudioElement */}
            {videoSrc && (
              <video
                ref={videoElRef}
                src={videoSrc}
                playsInline
                onLoadedMetadata={() => {
                  const vid = videoElRef.current;
                  if (!vid) return;
                  const dur = Number.isFinite(vid.duration) ? vid.duration : 0;
                  setVideoDuration(dur);
                  setSegments([
                    {
                      id: `seg-${Date.now()}`,
                      start: 0,
                      end: dur,
                      kept: true,
                    },
                  ]);
                  setCurrentTime(0);
                  drawCurrentVideoFrame(0);
                }}
                onSeeked={() => drawCurrentVideoFrame()}
                onEnded={() => {
                  setIsVideoPlaying(false);
                  stopPreviewAudio();
                }}
                className="hidden"
              />
            )}
            {songSrc && (
              <audio ref={songAudioElRef} src={songSrc} loop className="hidden" />
            )}

            {/* Top Video Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{videoSrc ? 'Change Video' : 'Upload Video'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => videoPhotoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Photo to 50s+ Video</span>
                </button>
              </div>

              {hasVideoSource && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleVideoPlay()}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isVideoPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 text-amber-400" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-amber-400 fill-current" />
                        <span>Preview</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExtractFrameToPhoto(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0b1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5 text-amber-400" />
                    <span>Save Frame</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExtractFrameToPhoto(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0b1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                    <span>Frame to Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopPreviewAudio();
                      setIsVideoPlaying(false);
                      setVideoSettings(DEFAULT_VIDEO_SETTINGS);
                      setTextLayers([]);
                      setSegments(
                        videoDuration > 0
                          ? [
                              {
                                id: `seg-${Date.now()}`,
                                start: 0,
                                end: videoDuration,
                                kept: true,
                              },
                            ]
                          : []
                      );
                      setVideoAiNote(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>

            {/* Canvas Video Preview */}
            <div className="flex min-h-[340px] items-center justify-center rounded-xl border border-white/10 bg-[#0b1120] p-4 overflow-hidden">
              {hasVideoSource ? (
                <canvas
                  ref={videoCanvasRef}
                  className="max-h-[440px] max-w-full rounded-lg shadow-xl object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center py-10 px-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-400">
                    <Film className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-200">
                      Video upload karein ya kisi Photo ko 50+ second ka video
                      banayein
                    </p>
                    <p className="text-xs text-slate-400">
                      CapCut-style cutting, split clips, songs, beat effects,
                      templates, blur, styled text &amp; background cutout
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      Upload Video
                    </button>
                    <button
                      type="button"
                      onClick={() => videoPhotoInputRef.current?.click()}
                      className="rounded-lg border border-white/15 bg-[#162032] px-4 py-2 text-xs font-semibold text-slate-100 hover:border-amber-400/50 cursor-pointer"
                    >
                      Pick Photo (Make 50s Video)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* CapCut Timeline Scrubber + Split / Cut Segments */}
            {hasVideoSource && videoDuration > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#0b1120] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 font-mono tabular-nums">
                  <span>
                    Playhead: {currentTime.toFixed(1)}s /{' '}
                    {videoDuration.toFixed(1)}s
                  </span>
                  <span>
                    Edited Length: {activeEditedDuration.toFixed(1)}s (
                    {keptSegments.length} active cut
                    {keptSegments.length === 1 ? '' : 's'})
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={videoDuration}
                  step={0.1}
                  value={currentTime}
                  disabled={isExporting}
                  onChange={(e) => handleSeekVideo(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />

                {/* Split & Quick Cut Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleSplitAtPlayhead}
                      className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      <span>Split at Playhead</span>
                    </button>
                    <button
                      type="button"
                      disabled={isExporting || segments.length <= 1}
                      onClick={() => handleApplyQuickTrim('full')}
                      className="rounded-md border border-white/10 bg-[#162032] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Reset Cuts
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: 'Full', val: 'full' as const },
                      { label: '5s', val: 5 },
                      { label: '10s', val: 10 },
                      ...(videoDuration >= 50
                        ? [{ label: '50s', val: 50 }]
                        : []),
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleApplyQuickTrim(opt.val)}
                        className="rounded-md border border-white/10 bg-[#162032] px-2 py-1 text-[11px] font-mono text-slate-300 hover:border-amber-400/50 cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Segments Strip */}
                <div className="flex flex-wrap gap-1.5">
                  {segments.map((seg, idx) => (
                    <div
                      key={seg.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-mono tabular-nums ${
                        seg.kept
                          ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                          : 'border-red-500/30 bg-red-950/20 text-slate-500 line-through'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSeekVideo(seg.start)}
                        className="hover:underline cursor-pointer"
                      >
                        #{idx + 1} {seg.start.toFixed(1)}s–{seg.end.toFixed(1)}s
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSegmentKept(seg.id)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-sans font-semibold cursor-pointer ${
                          seg.kept
                            ? 'bg-red-500/20 text-red-300 hover:bg-red-500/35'
                            : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35'
                        }`}
                      >
                        {seg.kept ? 'Cut' : 'Restore'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Auto-Edit Prompt */}
            {hasVideoSource && (
              <form onSubmit={handleAiEditVideo} className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder="Batayein video kaisi edit karni hai (e.g. Beat glitch reel, Blur background warm cinematic)..."
                    className="flex-1 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={videoAiLoading || !videoPrompt.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 border border-amber-400/35 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-400/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {videoAiLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Applying...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>AI Edit</span>
                      </>
                    )}
                  </button>
                </div>
                {videoAiNote && (
                  <p className="text-xs text-emerald-300">{videoAiNote}</p>
                )}
              </form>
            )}

            {videoError && (
              <p role="alert" className="text-xs text-red-300">
                {videoError}
              </p>
            )}

            {/* Exported Video Result */}
            {exportedVideoUrl && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/25 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs font-semibold text-emerald-300">
                      Edited Video Ready
                    </span>
                    {exportedVideoInfo && (
                      <span className="text-[11px] font-mono text-emerald-200/80 tabular-nums">
                        {exportedVideoInfo.durationSec}s ·{' '}
                        {exportedVideoInfo.sizeLabel} · WebM
                      </span>
                    )}
                  </div>
                  <a
                    href={exportedVideoUrl}
                    download={`stagelight-video-${Date.now()}.webm`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Video</span>
                  </a>
                </div>
                <video
                  src={exportedVideoUrl}
                  controls
                  className="w-full max-h-64 rounded-lg bg-black"
                />
              </div>
            )}
          </section>

          {/* Right: CapCut Control Workspace */}
          <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-5">
            {/* Compact Tab Selector */}
            <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#0b1120] p-1 border border-white/10">
              {(
                [
                  { id: 'templates', label: 'Templates', icon: Wand2 },
                  { id: 'effects', label: 'FX & Blur', icon: Sparkles },
                  { id: 'text', label: 'Text', icon: TypeIcon },
                  { id: 'music', label: 'Song', icon: Music },
                  { id: 'bg', label: 'BG Cut', icon: Layers },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVideoPanelTab(id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    videoPanelTab === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* TAB 1: TEMPLATES, PRESETS, SPEED & PHOTO 50s+ SETTINGS */}
            {videoPanelTab === 'templates' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-300">
                    One-Click CapCut Templates
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {VIDEO_TEMPLATES.map((tpl) => {
                      const active = videoSettings.templateName === tpl.name;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          disabled={!hasVideoSource}
                          onClick={() => handleApplyTemplate(tpl)}
                          className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer disabled:opacity-40 ${
                            active
                              ? 'border-amber-400 bg-amber-400/15'
                              : 'border-white/10 bg-[#0b1120] hover:border-white/25'
                          }`}
                        >
                          <span className="block text-xs font-bold text-slate-100">
                            {tpl.name}
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-0.5">
                            {tpl.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {photoReelImg && (
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-300">
                        Photo Video Length (Min 50s)
                      </span>
                      <div className="flex gap-1">
                        {[50, 60, 90].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => handleChangePhotoReelDuration(sec)}
                            className={`rounded px-2 py-0.5 font-mono font-semibold cursor-pointer ${
                              Math.round(videoDuration) === sec
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[#0b1120] text-slate-300 border border-white/10'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'zoom-in', label: 'Zoom In' },
                          { id: 'zoom-out', label: 'Zoom Out' },
                          { id: 'pan-lr', label: 'Slow Pan' },
                          { id: 'beat-pulse', label: 'Beat Pulse' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setVideoSettings((prev) => ({
                              ...prev,
                              photoMotion: m.id,
                            }))
                          }
                          className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            videoSettings.photoMotion === m.id
                              ? 'bg-amber-400 text-slate-950 font-semibold'
                              : 'bg-[#0b1120] text-slate-300 border border-white/10'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <span className="block text-xs font-medium text-slate-300">
                    Color Look Presets
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {VIDEO_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            ...preset.patch,
                          }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          videoSettings.presetName === preset.name
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Speed &amp; Transition
                    </span>
                    <button
                      type="button"
                      disabled={!hasVideoSource}
                      onClick={() =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          fadeEdges: !prev.fadeEdges,
                        }))
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                        videoSettings.fadeEdges
                          ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                          : 'border-white/15 bg-[#0b1120] text-slate-300'
                      }`}
                    >
                      Fade In/Out
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            playbackRate: rate,
                          }))
                        }
                        className={`rounded-md py-1.5 text-xs font-mono font-semibold cursor-pointer disabled:opacity-40 ${
                          videoSettings.playbackRate === rate
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {rate}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CAPCUT EFFECTS, BEAT EFFECTS, BLUR & COLOR */}
            {videoPanelTab === 'effects' && (
              <div className="space-y-4">
                {/* Visual Effects */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-300">
                    <span className="font-medium">Visual Effects</span>
                    {videoSettings.effect !== 'none' && (
                      <span className="font-mono text-amber-300 tabular-nums">
                        {videoSettings.effectIntensity}%
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EFFECT_OPTIONS.map((fx) => (
                      <button
                        key={fx.id}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({ ...prev, effect: fx.id }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          videoSettings.effect === fx.id
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {fx.label}
                      </button>
                    ))}
                  </div>
                  {videoSettings.effect !== 'none' && (
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={videoSettings.effectIntensity}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          effectIntensity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  )}
                </div>

                {/* Beat Effects */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex justify-between items-center text-xs text-slate-300">
                    <span className="font-medium">Beat Effects</span>
                    <span className="font-mono text-amber-300 tabular-nums">
                      {videoSettings.beatBpm} BPM
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {BEAT_EFFECT_OPTIONS.map((be) => (
                      <button
                        key={be.id}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            beatEffect: be.id,
                          }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          videoSettings.beatEffect === be.id
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {be.label}
                      </button>
                    ))}
                  </div>
                  {videoSettings.beatEffect !== 'none' && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-400">
                          Tempo (BPM)
                        </span>
                        <input
                          type="range"
                          min={60}
                          max={180}
                          value={videoSettings.beatBpm}
                          onChange={(e) =>
                            setVideoSettings((prev) => ({
                              ...prev,
                              beatBpm: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-400">
                          Beat Punch ({videoSettings.beatIntensity}%)
                        </span>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          value={videoSettings.beatIntensity}
                          onChange={(e) =>
                            setVideoSettings((prev) => ({
                              ...prev,
                              beatIntensity: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Animated Story Atmosphere */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex justify-between items-center text-xs text-slate-300">
                    <span className="font-medium">
                      Story Atmosphere (Rain, Stars, Embers)
                    </span>
                    {videoSettings.atmosphere !== 'none' && (
                      <span className="font-mono text-amber-300 tabular-nums">
                        {videoSettings.atmosphereIntensity}%
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ATMOSPHERE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            atmosphere: opt.id,
                          }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          videoSettings.atmosphere === opt.id
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {videoSettings.atmosphere !== 'none' && (
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={videoSettings.atmosphereIntensity}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          atmosphereIntensity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  )}
                </div>

                {/* Blur & Color Sliders */}
                <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                  {(
                    [
                      { key: 'blur', label: 'Blur Effect', min: 0, max: 20 },
                      { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
                      { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
                      {
                        key: 'saturation',
                        label: 'Saturation',
                        min: -100,
                        max: 100,
                      },
                      { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
                      { key: 'sepia', label: 'Sepia', min: 0, max: 100 },
                      {
                        key: 'grayscale',
                        label: 'Black & White',
                        min: 0,
                        max: 100,
                      },
                    ] as const
                  ).map(({ key, label, min, max }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                        <span>{label}</span>
                        <span className="font-mono text-slate-400">
                          {videoSettings[key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        disabled={!hasVideoSource}
                        value={videoSettings[key]}
                        onChange={(e) =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            presetName: 'Custom',
                            [key]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: CAPCUT RICH TEXT & TIMED LAYERS */}
            {videoPanelTab === 'text' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-300">
                    Persistent Watermark / Title
                  </span>
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      disabled={!hasVideoSource}
                      value={videoSettings.overlayText}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          overlayText: e.target.value,
                        }))
                      }
                      placeholder="Full-video title or watermark..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
                    />
                    <input
                      type="color"
                      disabled={!hasVideoSource}
                      value={videoSettings.overlayColor}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          overlayColor: e.target.value,
                        }))
                      }
                      aria-label="Title color"
                      className="h-8 w-8 shrink-0 cursor-pointer rounded border border-white/15 bg-[#0b1120] p-0.5 disabled:opacity-40"
                    />
                    <select
                      disabled={!hasVideoSource}
                      value={videoSettings.overlayPosition}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          overlayPosition: e.target.value as
                            | 'top'
                            | 'center'
                            | 'bottom',
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-[#0b1120] px-2 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Timed Text Layers ({textLayers.length})
                    </span>
                    <button
                      type="button"
                      disabled={!hasVideoSource}
                      onClick={handleAddTextLayer}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Text Layer</span>
                    </button>
                  </div>

                  {textLayers.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3">
                      Kisi bhi second par styled text, neon caption ya subtitle
                      dikhane ke liye &ldquo;Add Text Layer&rdquo; dabayein.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                      {textLayers.map((layer) => (
                        <div
                          key={layer.id}
                          className="rounded-xl border border-white/10 bg-[#0b1120] p-3 space-y-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={layer.text}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? { ...l, text: e.target.value }
                                      : l
                                  )
                                )
                              }
                              className="flex-1 rounded-lg border border-white/15 bg-[#162032] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setTextLayers((prev) =>
                                  prev.filter((l) => l.id !== layer.id)
                                )
                              }
                              title="Remove text layer"
                              className="rounded-md p-1.5 text-slate-400 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                            <label className="flex items-center justify-between gap-1 text-slate-400">
                              <span>Start (s)</span>
                              <input
                                type="number"
                                min={0}
                                max={videoDuration || 999}
                                step={0.5}
                                value={layer.startTime}
                                onChange={(e) =>
                                  setTextLayers((prev) =>
                                    prev.map((l) =>
                                      l.id === layer.id
                                        ? {
                                            ...l,
                                            startTime: Math.max(
                                              0,
                                              Number(e.target.value)
                                            ),
                                          }
                                        : l
                                    )
                                  )
                                }
                                className="w-16 rounded border border-white/15 bg-[#162032] px-1.5 py-1 text-slate-100"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-1 text-slate-400">
                              <span>End (s)</span>
                              <input
                                type="number"
                                min={0.5}
                                max={videoDuration || 999}
                                step={0.5}
                                value={layer.endTime}
                                onChange={(e) =>
                                  setTextLayers((prev) =>
                                    prev.map((l) =>
                                      l.id === layer.id
                                        ? {
                                            ...l,
                                            endTime: Math.max(
                                              l.startTime + 0.5,
                                              Number(e.target.value)
                                            ),
                                          }
                                        : l
                                    )
                                  )
                                }
                                className="w-16 rounded border border-white/15 bg-[#162032] px-1.5 py-1 text-slate-100"
                              />
                            </label>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <select
                              value={layer.fontStyle}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? {
                                          ...l,
                                          fontStyle: e.target
                                            .value as TextFontStyle,
                                        }
                                      : l
                                  )
                                )
                              }
                              className="rounded border border-white/15 bg-[#162032] px-2 py-1 text-slate-200"
                            >
                              <option value="bold">Bold</option>
                              <option value="neon">Neon</option>
                              <option value="serif">Serif</option>
                              <option value="mono">Mono</option>
                            </select>
                            <select
                              value={layer.size}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? {
                                          ...l,
                                          size: e.target.value as
                                            | 'sm'
                                            | 'md'
                                            | 'lg',
                                        }
                                      : l
                                  )
                                )
                              }
                              className="rounded border border-white/15 bg-[#162032] px-2 py-1 text-slate-200"
                            >
                              <option value="sm">Small</option>
                              <option value="md">Medium</option>
                              <option value="lg">Large</option>
                            </select>
                            <select
                              value={layer.position}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? {
                                          ...l,
                                          position: e.target.value as
                                            | 'top'
                                            | 'center'
                                            | 'bottom',
                                        }
                                      : l
                                  )
                                )
                              }
                              className="rounded border border-white/15 bg-[#162032] px-2 py-1 text-slate-200"
                            >
                              <option value="top">Top</option>
                              <option value="center">Center</option>
                              <option value="bottom">Bottom</option>
                            </select>
                            <select
                              value={layer.animation}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? {
                                          ...l,
                                          animation: e.target
                                            .value as TextAnimation,
                                        }
                                      : l
                                  )
                                )
                              }
                              className="rounded border border-white/15 bg-[#162032] px-2 py-1 text-slate-200"
                            >
                              <option value="pop">Pop</option>
                              <option value="fade">Fade</option>
                              <option value="none">Static</option>
                            </select>
                            <input
                              type="color"
                              value={layer.color}
                              onChange={(e) =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? { ...l, color: e.target.value }
                                      : l
                                  )
                                )
                              }
                              aria-label="Layer text color"
                              className="h-6 w-6 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setTextLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? { ...l, useBg: !l.useBg }
                                      : l
                                  )
                                )
                              }
                              className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                                layer.useBg
                                  ? 'bg-amber-400 text-slate-950 font-semibold'
                                  : 'border border-white/15 text-slate-300'
                              }`}
                            >
                              Box
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: SONG & AUDIO MIXER */}
            {videoPanelTab === 'music' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-300">
                    Add Song / Music Track
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!hasVideoSource}
                      onClick={() => songInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
                    >
                      <Music className="h-3.5 w-3.5" />
                      <span>{songName ? 'Change Song' : 'Upload Song / MP3'}</span>
                    </button>
                    {(songSrc || builtInSong !== 'none') && (
                      <button
                        type="button"
                        onClick={() => {
                          stopPreviewAudio();
                          setSongSrc((prev) => {
                            if (prev && prev.startsWith('blob:'))
                              URL.revokeObjectURL(prev);
                            return null;
                          });
                          setSongName(null);
                          setBuiltInSong('none');
                        }}
                        className="rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-red-300 hover:bg-red-950/40 cursor-pointer"
                      >
                        Remove Song
                      </button>
                    )}
                  </div>
                  {songName && (
                    <p className="text-xs text-emerald-300 truncate">
                      Selected: {songName}
                    </p>
                  )}
                </div>

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <span className="block text-xs font-medium text-slate-300">
                    Built-in Studio Beat Tracks
                  </span>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {BUILTIN_BEAT_TRACKS.map((track) => {
                      const active = builtInSong === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          disabled={!hasVideoSource}
                          onClick={() => {
                            setBuiltInSong(active ? 'none' : track.id);
                            if (!active) {
                              setSongName(null);
                              setVideoSettings((prev) => ({
                                ...prev,
                                beatBpm: track.bpm,
                              }));
                            }
                          }}
                          className={`rounded-lg border p-2 text-left transition-colors cursor-pointer disabled:opacity-40 ${
                            active
                              ? 'border-amber-400 bg-amber-400/15'
                              : 'border-white/10 bg-[#0b1120] hover:border-white/25'
                          }`}
                        >
                          <span className="block text-xs font-semibold text-slate-100">
                            {track.name}
                          </span>
                          <span className="block text-[11px] font-mono text-slate-400">
                            {track.bpm} BPM · {track.vibe}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-white/10 pt-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                      <span>Song Volume</span>
                      <span className="font-mono">
                        {Math.round(videoSettings.songVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={videoSettings.songVolume}
                      onChange={(e) =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          songVolume: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>

                  {!photoReelImg && (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                          <span>Original Video Audio</span>
                          <span className="font-mono">
                            {videoSettings.muted
                              ? 'Muted'
                              : `${Math.round(videoSettings.videoVolume * 100)}%`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          disabled={videoSettings.muted}
                          value={videoSettings.videoVolume}
                          onChange={(e) =>
                            setVideoSettings((prev) => ({
                              ...prev,
                              videoVolume: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            muted: !prev.muted,
                          }))
                        }
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                          videoSettings.muted
                            ? 'border-red-400/40 bg-red-950/40 text-red-300'
                            : 'border-white/15 bg-[#0b1120] text-slate-200'
                        }`}
                      >
                        {videoSettings.muted ? (
                          <VolumeX className="h-3.5 w-3.5" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                        )}
                        <span>{videoSettings.muted ? 'Muted' : 'Mute'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: BACKGROUND CUTTING & CROP */}
            {videoPanelTab === 'bg' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-slate-300">
                    Background Cutting &amp; Replacement
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                    {(
                      [
                        { id: 'off', label: 'Off' },
                        { id: 'subject', label: 'Subject Cut' },
                        { id: 'chroma', label: 'Chroma Key' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            bgCutout: { ...prev.bgCutout, mode: m.id },
                          }))
                        }
                        className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                          videoSettings.bgCutout.mode === m.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {videoSettings.bgCutout.mode !== 'off' && (
                    <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1120] p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'blur', label: 'DSLR Blur' },
                            { id: 'solid', label: 'Solid Color' },
                            { id: 'gradient', label: 'Studio Grad' },
                            { id: 'image', label: 'Photo BG' },
                          ] as const
                        ).map((rep: { id: BgReplaceMode; label: string }) => (
                          <button
                            key={rep.id}
                            type="button"
                            onClick={() => {
                              if (rep.id === 'image' && !videoBgImg) {
                                videoBgInputRef.current?.click();
                              }
                              setVideoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  replaceMode: rep.id,
                                },
                              }));
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                              videoSettings.bgCutout.replaceMode === rep.id
                                ? 'bg-amber-400 text-slate-950 font-semibold'
                                : 'bg-[#162032] text-slate-300 border border-white/10'
                            }`}
                          >
                            {rep.label}
                          </button>
                        ))}
                      </div>

                      {videoSettings.bgCutout.replaceMode === 'blur' && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                            <span>BG Blur Strength</span>
                            <span className="font-mono">
                              {videoSettings.bgCutout.bgBlur}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={6}
                            max={30}
                            value={videoSettings.bgCutout.bgBlur}
                            onChange={(e) =>
                              setVideoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  bgBlur: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>
                      )}

                      {videoSettings.bgCutout.replaceMode === 'solid' && (
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>Background Color</span>
                          <input
                            type="color"
                            value={videoSettings.bgCutout.bgColor}
                            onChange={(e) =>
                              setVideoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  bgColor: e.target.value,
                                },
                              }))
                            }
                            className="h-7 w-10 rounded border border-white/15 bg-transparent cursor-pointer"
                          />
                        </div>
                      )}

                      {videoSettings.bgCutout.replaceMode === 'image' && (
                        <button
                          type="button"
                          onClick={() => videoBgInputRef.current?.click()}
                          className="w-full rounded-lg border border-white/15 bg-[#162032] py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
                        >
                          {videoBgImg
                            ? 'Change Background Photo'
                            : 'Upload Background Photo'}
                        </button>
                      )}

                      {videoSettings.bgCutout.mode === 'subject' && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                            <span>Subject Focus Size</span>
                            <span className="font-mono">
                              {videoSettings.bgCutout.subjectRadius}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={25}
                            max={85}
                            value={videoSettings.bgCutout.subjectRadius}
                            onChange={(e) =>
                              setVideoSettings((prev) => ({
                                ...prev,
                                bgCutout: {
                                  ...prev.bgCutout,
                                  subjectRadius: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>
                      )}

                      {videoSettings.bgCutout.mode === 'chroma' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-300">
                            <span>Key Color (Screen)</span>
                            <input
                              type="color"
                              value={videoSettings.bgCutout.chromaColor}
                              onChange={(e) =>
                                setVideoSettings((prev) => ({
                                  ...prev,
                                  bgCutout: {
                                    ...prev.bgCutout,
                                    chromaColor: e.target.value,
                                  },
                                }))
                              }
                              className="h-7 w-10 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                              <span>Color Tolerance</span>
                              <span className="font-mono">
                                {videoSettings.bgCutout.tolerance}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={120}
                              value={videoSettings.bgCutout.tolerance}
                              onChange={(e) =>
                                setVideoSettings((prev) => ({
                                  ...prev,
                                  bgCutout: {
                                    ...prev.bgCutout,
                                    tolerance: Number(e.target.value),
                                  },
                                }))
                              }
                              className="w-full accent-amber-400"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Aspect Crop & Orientation */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <span className="block text-xs font-medium text-slate-300">
                    Aspect Ratio &amp; Orientation
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      ['original', '1:1', '16:9', '9:16', '4:5'] as AspectRatioMode[]
                    ).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        disabled={!hasVideoSource}
                        onClick={() =>
                          setVideoSettings((prev) => ({
                            ...prev,
                            aspectRatio: ratio,
                          }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-mono cursor-pointer disabled:opacity-40 ${
                          videoSettings.aspectRatio === ratio
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {ratio === 'original' ? 'Orig' : ratio}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={!hasVideoSource}
                      onClick={() =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          rotateDeg: (prev.rotateDeg + 90) % 360,
                        }))
                      }
                      title="Rotate 90°"
                      className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!hasVideoSource}
                      onClick={() =>
                        setVideoSettings((prev) => ({
                          ...prev,
                          flipH: !prev.flipH,
                        }))
                      }
                      title="Flip Horizontal"
                      className="rounded-md border border-white/10 bg-[#0b1120] p-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <FlipHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Export Button */}
            <div className="border-t border-white/10 pt-4 space-y-2.5">
              {isExporting ? (
                <div className="flex items-center gap-3">
                  <div className="flex-1 rounded-xl border border-amber-400/40 bg-[#0b1120] px-4 py-2.5">
                    <div className="flex justify-between text-xs text-amber-300 mb-1.5 font-mono tabular-nums">
                      <span>Rendering ({exportStatusText})</span>
                      <span>{exportProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all"
                        style={{ width: `${exportProgress}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      exportAbortRef.current.aborted = true;
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-2.5 text-xs font-semibold text-red-200 hover:bg-red-900/50 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!hasVideoSource}
                  onClick={() => void handleExportVideo()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    Export Edited Video ({activeEditedDuration.toFixed(1)}s)
                  </span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ================= GOOGLE FLOW STUDIO ================= */}
      {activeTab === 'flow' && (
        <FlowStudioView authToken={authToken} onUnauthorized={onUnauthorized} />
      )}
    </main>
  );
};
