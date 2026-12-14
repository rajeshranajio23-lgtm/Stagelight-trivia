import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clapperboard,
  Copy,
  Download,
  Layers,
  Loader2,
  Lock,
  Move,
  Pause,
  Play,
  Plus,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { StoryAtmosphere, VideoEffectType } from '../types/studio';
import { VOICE_OPTIONS } from '../data/hosts';
import { VoiceName } from '../types/trivia';
import {
  createDefaultFlowShot,
  FlowAmbientAudio,
  FlowAspectRatio,
  FlowCameraMove,
  FlowDirectorResult,
  FlowGenerationMode,
  FlowIngredient,
  FlowIngredientRole,
  FlowShot,
  FlowTransitionStyle,
} from '../types/flow';
import {
  FLOW_AMBIENT_OPTIONS,
  FLOW_CAMERA_CONTROLS,
  FLOW_SCENE_RECIPES,
  renderFlowShotFrame,
  captureFlowShotFrameDataUrl,
  startFlowAmbientAudio,
} from '../utils/flowEngine';

interface FlowStudioViewProps {
  authToken: string;
  onUnauthorized: () => void;
}

const ATMOSPHERE_ITEMS: Array<{ id: StoryAtmosphere; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'rain', label: 'Rain' },
  { id: 'lightning', label: 'Lightning' },
  { id: 'snow', label: 'Snow' },
  { id: 'stars', label: 'Stars' },
  { id: 'fireflies', label: 'Fireflies' },
  { id: 'embers', label: 'Embers' },
  { id: 'petals', label: 'Petals' },
  { id: 'mist', label: 'Mist' },
];

const FX_ITEMS: Array<{ id: VideoEffectType; label: string }> = [
  { id: 'none', label: 'Clean' },
  { id: 'glow', label: 'Cinema Glow' },
  { id: 'grain', label: '35mm Grain' },
  { id: 'vhs', label: 'VHS Tape' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'zoom-pulse', label: 'Pulse' },
  { id: 'glitch', label: 'Glitch' },
];

const FLOW_DIRECTOR_IDEAS: Array<{ label: string; text: string }> = [
  {
    label: 'Rainy Neon Thriller',
    text: 'Ek baarish wali raat mein ek detective neon city ki galiyon mein ek rahasyamayi chabi dhoondhta hai aur ant mein chhat par sach saamne aata hai.',
  },
  {
    label: 'Mountain Sunrise Journey',
    text: 'Ek musafir barfeele pahadon ke beech subah ki pehli kiran dekhne nikalta hai, jahan badal aur jugnu uska rasta dikhate hain.',
  },
  {
    label: 'Sci-Fi Portal Discovery',
    text: 'An explorer discovers a glowing golden artifact inside an ancient canyon as embers rise into a star-filled sky.',
  },
];

function fileToResizedDataUrl(
  file: File,
  maxEdge = 960
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const scale = Math.min(
          1,
          maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const w = Math.max(2, Math.round((img.naturalWidth || 512) * scale));
        const h = Math.max(2, Math.round((img.naturalHeight || 512) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function base64WavToUint8(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export const FlowStudioView: React.FC<FlowStudioViewProps> = ({
  authToken,
  onUnauthorized,
}) => {
  const [projectTitle, setProjectTitle] = useState('Midnight Neon Flow');
  const [aspectRatio, setAspectRatio] = useState<FlowAspectRatio>('16:9');
  const [panelTab, setPanelTab] = useState<
    'create' | 'camera' | 'ingredients' | 'agent'
  >('create');

  // Scenebuilder Shots Timeline
  const [shots, setShots] = useState<FlowShot[]>(() => [
    createDefaultFlowShot({
      id: 'shot-init-1',
      title: 'Establishing Rain Street',
      durationSec: 6,
      trimStart: 0,
      trimEnd: 6,
      cameraMove: 'push-in',
      atmosphere: 'rain',
      dialogueText: 'Every raindrop hides a memory in the neon fog.',
    }),
    createDefaultFlowShot({
      id: 'shot-init-2',
      title: 'Horizon Ember Reveal',
      durationSec: 6,
      trimStart: 0,
      trimEnd: 6,
      cameraMove: 'orbit',
      atmosphere: 'fireflies',
      effect: 'sparkle',
      backdropColors: ['#022c22', '#065f46', '#0f172a'],
      ambientAudio: 'forest-wind',
      dialogueText: 'Follow the light beyond the edge of the city.',
    }),
  ]);
  const [selectedShotId, setSelectedShotId] = useState<string>('shot-init-1');

  // Ingredients Cast & Props Library
  const [ingredients, setIngredients] = useState<FlowIngredient[]>([]);
  const [newIngName, setNewIngName] = useState('');
  const [newIngRole, setNewIngRole] =
    useState<FlowIngredientRole>('character');
  const ingUploadRef = useRef<HTMLInputElement | null>(null);
  const startFrameUploadRef = useRef<HTMLInputElement | null>(null);
  const endFrameUploadRef = useRef<HTMLInputElement | null>(null);

  // Playback & Scenebuilder Timeline State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [playheadTimelineSec, setPlayheadTimelineSec] = useState(0);

  // Flow Agent Storyboard State
  const [directorConcept, setDirectorConcept] = useState('');
  const [directorShotCount, setDirectorShotCount] = useState(4);
  const [directorLoading, setDirectorLoading] = useState(false);
  const [directorError, setDirectorError] = useState<string | null>(null);
  const [directorResult, setDirectorResult] =
    useState<FlowDirectorResult | null>(null);

  // Native TTS Voiceover & Movie Export State
  const [ttsLoadingShotId, setTtsLoadingShotId] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedMeta, setExportedMeta] = useState<{
    durationSec: number;
    sizeLabel: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [, setImageTick] = useState(0);

  // Audio refs for live Scenebuilder playback
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientStopRef = useRef<(() => void) | null>(null);
  const activeAmbientKeyRef = useRef<string>('');
  const activeVoiceElRef = useRef<HTMLAudioElement | null>(null);
  const lastVoicedShotKeyRef = useRef<string>('');
  const exportAbortRef = useRef<{ aborted: boolean }>({ aborted: false });

  // Preload any URLs used by ingredients or start/end frames into imageCacheRef
  const ensureCachedImage = useCallback((url: string | null | undefined) => {
    if (!url) return;
    if (imageCacheRef.current.has(url)) return;
    const img = new Image();
    img.onload = () => {
      imageCacheRef.current.set(url, img);
      setImageTick((n) => n + 1);
    };
    img.src = url;
  }, []);

  useEffect(() => {
    ingredients.forEach((ing) => ensureCachedImage(ing.dataUrl));
    shots.forEach((s) => {
      ensureCachedImage(s.startFrameUrl);
      ensureCachedImage(s.endFrameUrl);
    });
  }, [ingredients, shots, ensureCachedImage]);

  const selectedShot = useMemo(
    () => shots.find((s) => s.id === selectedShotId) ?? shots[0] ?? null,
    [shots, selectedShotId]
  );

  // Compute sequential Scenebuilder timeline offsets
  const timelineOffsets = useMemo(() => {
    let cursor = 0;
    return shots.map((shot) => {
      const clippedDur = Math.max(
        1,
        (shot.trimEnd || shot.durationSec) - (shot.trimStart || 0)
      );
      const entry = {
        shot,
        timelineStart: cursor,
        timelineEnd: cursor + clippedDur,
        clippedDur,
      };
      cursor += clippedDur;
      return entry;
    });
  }, [shots]);

  const totalMovieDuration = useMemo(
    () =>
      timelineOffsets.length > 0
        ? timelineOffsets[timelineOffsets.length - 1].timelineEnd
        : 0,
    [timelineOffsets]
  );

  // Locate active shot & local shot time for current timeline playhead
  const activePlaybackSlice = useMemo(() => {
    if (timelineOffsets.length === 0) return null;
    const clamped = Math.max(
      0,
      Math.min(Math.max(0.01, totalMovieDuration - 0.01), playheadTimelineSec)
    );
    const found =
      timelineOffsets.find(
        (item) => clamped >= item.timelineStart && clamped < item.timelineEnd
      ) ?? timelineOffsets[timelineOffsets.length - 1];
    const localTime =
      (found.shot.trimStart || 0) + (clamped - found.timelineStart);
    return {
      ...found,
      localTime,
    };
  }, [timelineOffsets, totalMovieDuration, playheadTimelineSec]);

  const updateShot = useCallback(
    (shotId: string, updater: (prev: FlowShot) => FlowShot) => {
      setShots((prev) =>
        prev.map((s) => (s.id === shotId ? updater(s) : s))
      );
    },
    []
  );

  // Stop live audio helper
  const stopLiveAudio = useCallback(() => {
    if (ambientStopRef.current) {
      ambientStopRef.current();
      ambientStopRef.current = null;
    }
    activeAmbientKeyRef.current = '';
    if (activeVoiceElRef.current) {
      activeVoiceElRef.current.pause();
      activeVoiceElRef.current = null;
    }
    lastVoicedShotKeyRef.current = '';
  }, []);

  useEffect(() => {
    return () => {
      stopLiveAudio();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopLiveAudio]);

  // Draw current frame whenever playhead, selected shot, or settings update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isPlaying && activePlaybackSlice) {
      renderFlowShotFrame(
        canvas,
        activePlaybackSlice.shot,
        activePlaybackSlice.localTime,
        aspectRatio,
        imageCacheRef.current,
        ingredients,
        { maxEdge: 960, showSubtitle: true }
      );
      return;
    }
    if (selectedShot) {
      const sampleTime = activePlaybackSlice && activePlaybackSlice.shot.id === selectedShot.id
        ? activePlaybackSlice.localTime
        : selectedShot.trimStart +
          (selectedShot.trimEnd - selectedShot.trimStart) * 0.35;
      renderFlowShotFrame(
        canvas,
        selectedShot,
        sampleTime,
        aspectRatio,
        imageCacheRef.current,
        ingredients,
        { maxEdge: 960, showSubtitle: true }
      );
    }
  }, [
    isPlaying,
    activePlaybackSlice,
    selectedShot,
    aspectRatio,
    ingredients,
    shots,
  ]);

  // Live Scenebuilder playback loop + synced Native Audio (Ambient + Shot TTS)
  useEffect(() => {
    if (!isPlaying || isExporting || totalMovieDuration <= 0) {
      stopLiveAudio();
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setPlayheadTimelineSec((prev) => {
        const next = prev + dt;
        if (next >= totalMovieDuration) {
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isExporting, totalMovieDuration, stopLiveAudio]);

  // Sync Native Audio (Ambient + Shot Dialogue WAV) while playing
  useEffect(() => {
    if (!isPlaying || isAudioMuted || !activePlaybackSlice) {
      if (!isPlaying || isAudioMuted) {
        stopLiveAudio();
      }
      return;
    }

    const currentShot = activePlaybackSlice.shot;
    const ambKey = `${currentShot.id}:${currentShot.ambientAudio}:${currentShot.ambientVolume}`;
    if (activeAmbientKeyRef.current !== ambKey) {
      if (ambientStopRef.current) {
        ambientStopRef.current();
        ambientStopRef.current = null;
      }
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        ambientStopRef.current = startFlowAmbientAudio(
          ctx,
          ctx.destination,
          currentShot.ambientAudio,
          currentShot.ambientVolume
        );
        activeAmbientKeyRef.current = ambKey;
      } catch {
        // Ignore audio autoplay constraints
      }
    }

    const voiceKey = `${currentShot.id}:${Math.floor(playheadTimelineSec / Math.max(1, totalMovieDuration))}`;
    if (
      currentShot.dialogueAudioBase64 &&
      lastVoicedShotKeyRef.current !== voiceKey
    ) {
      lastVoicedShotKeyRef.current = voiceKey;
      if (activeVoiceElRef.current) {
        activeVoiceElRef.current.pause();
      }
      const audio = new Audio(
        `data:audio/wav;base64,${currentShot.dialogueAudioBase64}`
      );
      activeVoiceElRef.current = audio;
      audio.play().catch(() => {});
    }
  }, [
    isPlaying,
    isAudioMuted,
    activePlaybackSlice,
    playheadTimelineSec,
    totalMovieDuration,
    stopLiveAudio,
  ]);

  // Jump playhead when clicking a shot in Scenebuilder
  const selectAndSeekShot = (shotId: string) => {
    setSelectedShotId(shotId);
    const entry = timelineOffsets.find((e) => e.shot.id === shotId);
    if (entry) {
      setPlayheadTimelineSec(entry.timelineStart);
    }
  };

  // --- INGREDIENT UPLOAD & LOCKING ---
  const handleAddIngredientFile = async (file: File) => {
    setStudioError(null);
    try {
      const { dataUrl, base64, mimeType } = await fileToResizedDataUrl(file, 768);
      const cleanName =
        newIngName.trim() ||
        file.name.replace(/\.[^.]+$/, '').slice(0, 24) ||
        `Asset ${ingredients.length + 1}`;
      const newIng: FlowIngredient = {
        id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        role: newIngRole,
        dataUrl,
        base64,
        mimeType,
        locked: true,
      };
      ensureCachedImage(dataUrl);
      setIngredients((prev) => [...prev, newIng]);
      setNewIngName('');

      // Auto-attach locked ingredient to the active shot
      if (selectedShot) {
        updateShot(selectedShot.id, (s) => ({
          ...s,
          mode:
            s.mode === 'text-to-video' ? 'ingredients-to-video' : s.mode,
          ingredientIds: s.ingredientIds.includes(newIng.id)
            ? s.ingredientIds
            : [...s.ingredientIds, newIng.id],
        }));
      }
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Could not add ingredient.'
      );
    }
  };

  const toggleIngredientInShot = (ingId: string) => {
    if (!selectedShot) return;
    updateShot(selectedShot.id, (s) => {
      const exists = s.ingredientIds.includes(ingId);
      const nextIds = exists
        ? s.ingredientIds.filter((id) => id !== ingId)
        : [...s.ingredientIds, ingId];
      return {
        ...s,
        ingredientIds: nextIds,
        mode:
          nextIds.length > 0 && s.mode === 'text-to-video'
            ? 'ingredients-to-video'
            : s.mode,
      };
    });
  };

  // --- FRAMES TO VIDEO UPLOADERS ---
  const handleUploadFrame = async (
    target: 'start' | 'end',
    file: File
  ) => {
    if (!selectedShot) return;
    setStudioError(null);
    try {
      const { dataUrl } = await fileToResizedDataUrl(file, 960);
      ensureCachedImage(dataUrl);
      updateShot(selectedShot.id, (s) => ({
        ...s,
        mode: 'frames-to-video',
        startFrameUrl: target === 'start' ? dataUrl : s.startFrameUrl,
        endFrameUrl: target === 'end' ? dataUrl : s.endFrameUrl,
      }));
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Could not load frame image.'
      );
    }
  };

  // --- SCENEBUILDER ACTIONS (EXTEND, JUMP-CUT FROM LAST FRAME, REORDER, DUPLICATE, ADD) ---
  const handleAddNewShot = (mode: FlowGenerationMode = 'text-to-video') => {
    const lockedIds = ingredients.filter((i) => i.locked).map((i) => i.id);
    const created = createDefaultFlowShot({
      title: `Shot ${String(shots.length + 1).padStart(2, '0')}`,
      mode: lockedIds.length > 0 && mode === 'text-to-video' ? 'ingredients-to-video' : mode,
      ingredientIds: lockedIds,
      backdropColors: selectedShot?.backdropColors ?? ['#090d16', '#1e293b', '#0f766e'],
      ambientAudio: selectedShot?.ambientAudio ?? 'cinematic-drone',
    });
    setShots((prev) => [...prev, created]);
    setSelectedShotId(created.id);
    setPlayheadTimelineSec(totalMovieDuration);
  };

  const handleExtendShot = (shot: FlowShot, addSec = 4) => {
    const nextDur = Math.min(50, shot.durationSec + addSec);
    updateShot(shot.id, (s) => ({
      ...s,
      durationSec: nextDur,
      trimEnd: nextDur,
    }));
  };

  const handleJumpCutFromLastFrame = (shot: FlowShot) => {
    const lastFrameDataUrl = captureFlowShotFrameDataUrl(
      shot,
      true,
      aspectRatio,
      imageCacheRef.current,
      ingredients
    );
    ensureCachedImage(lastFrameDataUrl);
    const lockedIds = ingredients.filter((i) => i.locked).map((i) => i.id);
    const nextShot = createDefaultFlowShot({
      title: `${shot.title} (Cont.)`,
      mode: 'frames-to-video',
      prompt: `Seamless continuation from ${shot.title}`,
      cameraMove: shot.cameraMove === 'push-in' ? 'orbit' : 'push-in',
      cameraIntensity: shot.cameraIntensity,
      durationSec: 6,
      trimStart: 0,
      trimEnd: 6,
      atmosphere: shot.atmosphere,
      atmosphereIntensity: shot.atmosphereIntensity,
      effect: shot.effect,
      backdropColors: shot.backdropColors,
      grading: { ...shot.grading },
      ingredientIds: Array.from(new Set([...shot.ingredientIds, ...lockedIds])),
      startFrameUrl: lastFrameDataUrl,
      endFrameUrl: null,
      ambientAudio: shot.ambientAudio,
      ambientVolume: shot.ambientVolume,
      dialogueVoice: shot.dialogueVoice,
      letterbox: shot.letterbox,
    });

    const idx = shots.findIndex((s) => s.id === shot.id);
    setShots((prev) => {
      const copy = [...prev];
      copy.splice(idx + 1, 0, nextShot);
      return copy;
    });
    setSelectedShotId(nextShot.id);
  };

  const handleMoveShot = (shotId: string, dir: -1 | 1) => {
    setShots((prev) => {
      const idx = prev.findIndex((s) => s.id === shotId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleDuplicateShot = (shot: FlowShot) => {
    const copy = createDefaultFlowShot({
      ...shot,
      id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${shot.title} Copy`,
    });
    const idx = shots.findIndex((s) => s.id === shot.id);
    setShots((prev) => {
      const arr = [...prev];
      arr.splice(idx + 1, 0, copy);
      return arr;
    });
    setSelectedShotId(copy.id);
  };

  const handleDeleteShot = (shotId: string) => {
    if (shots.length <= 1) return;
    setShots((prev) => {
      const next = prev.filter((s) => s.id !== shotId);
      if (selectedShotId === shotId && next[0]) {
        setSelectedShotId(next[0].id);
      }
      return next;
    });
  };

  // --- NATIVE TTS VOICEOVER PER SHOT ---
  const handleGenerateShotVoiceover = async (shot: FlowShot) => {
    if (!shot.dialogueText.trim() || ttsLoadingShotId) return;
    setTtsLoadingShotId(shot.id);
    setStudioError(null);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          text: shot.dialogueText.trim(),
          voiceName: shot.dialogueVoice,
          style: 'Cinematic film narration, expressive pacing, natural depth',
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate shot voiceover.');
      }
      if (data.audioBase64) {
        updateShot(shot.id, (s) => ({
          ...s,
          dialogueAudioBase64: data.audioBase64,
        }));
        const preview = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
        preview.play().catch(() => {});
      }
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Voiceover generation failed.'
      );
    } finally {
      setTtsLoadingShotId(null);
    }
  };

  // --- FLOW AGENT STORYBOARD DIRECTOR ---
  const handleRunFlowDirector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directorConcept.trim() || directorLoading) return;
    setDirectorLoading(true);
    setDirectorError(null);

    try {
      const res = await fetch('/api/studio/flow-director', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          concept: directorConcept.trim(),
          aspectRatio,
          shotCount: directorShotCount,
          ingredients: ingredients.slice(0, 4).map((ing) => ({
            id: ing.id,
            name: ing.name,
            role: ing.role,
            imageBase64: ing.base64,
            imageMimeType: ing.mimeType,
          })),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as FlowDirectorResult & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Flow Agent failed to build storyboard.');
      }
      setDirectorResult(data);

      if (Array.isArray(data.shots) && data.shots.length > 0) {
        const lockedIds = ingredients.filter((i) => i.locked).map((i) => i.id);
        const generatedShots: FlowShot[] = data.shots.map((plan, idx) =>
          createDefaultFlowShot({
            id: `flow-shot-${Date.now()}-${idx}`,
            title: plan.title,
            mode:
              lockedIds.length > 0 ? 'ingredients-to-video' : 'text-to-video',
            prompt: plan.prompt,
            cameraMove: plan.cameraMove,
            cameraIntensity: plan.cameraIntensity,
            durationSec: plan.durationSec,
            trimStart: 0,
            trimEnd: plan.durationSec,
            atmosphere: plan.atmosphere,
            atmosphereIntensity: plan.atmosphereIntensity,
            effect: plan.effect,
            backdropColors: plan.backdropColors,
            grading: plan.grading,
            ingredientIds: lockedIds,
            dialogueText: plan.dialogueText,
            ambientAudio: plan.ambientAudio,
            subtitleColor: plan.subtitleColor,
          })
        );
        setProjectTitle(data.projectTitle || 'Flow Short Film');
        setShots(generatedShots);
        setSelectedShotId(generatedShots[0].id);
        setPlayheadTimelineSec(0);
      }
    } catch (err) {
      setDirectorError(
        err instanceof Error ? err.message : 'Flow Agent error.'
      );
    } finally {
      setDirectorLoading(false);
    }
  };

  // --- FULL SCENEBUILDER WEBM MOVIE EXPORT ---
  const handleExportFlowMovie = async () => {
    const canvas = canvasRef.current;
    if (!canvas || shots.length === 0 || isExporting) return;

    setIsPlaying(false);
    stopLiveAudio();
    setStudioError(null);
    setExportedMeta(null);
    setExportedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setIsExporting(true);
    setExportProgress(0);
    exportAbortRef.current = { aborted: false };

    let exportAudioCtx: AudioContext | null = null;
    let currentAmbStop: (() => void) | null = null;

    try {
      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      exportAudioCtx = new AudioCtx();
      if (exportAudioCtx.state === 'suspended') {
        await exportAudioCtx.resume();
      }
      const dest = exportAudioCtx.createMediaStreamDestination();
      tracks.push(...dest.stream.getAudioTracks());

      const combinedStream = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
          ? 'video/webm;codecs=vp8,opus'
          : 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 4_000_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start(250);

      let elapsedTotal = 0;
      const totalDur = Math.max(1, totalMovieDuration);

      for (const entry of timelineOffsets) {
        if (exportAbortRef.current.aborted) break;
        const shot = entry.shot;
        const shotStart = shot.trimStart || 0;
        const shotDur = entry.clippedDur;

        // Switch ambient bed for this shot
        if (currentAmbStop) {
          currentAmbStop();
          currentAmbStop = null;
        }
        if (!isAudioMuted && shot.ambientAudio !== 'none') {
          currentAmbStop = startFlowAmbientAudio(
            exportAudioCtx,
            dest,
            shot.ambientAudio,
            shot.ambientVolume
          );
        }

        // Play shot's TTS dialogue audio into export destination
        if (!isAudioMuted && shot.dialogueAudioBase64) {
          try {
            const bytes = base64WavToUint8(shot.dialogueAudioBase64);
            const copy = new Uint8Array(bytes.length);
            copy.set(bytes);
            const decoded = await exportAudioCtx.decodeAudioData(copy.buffer);
            const bufSrc = exportAudioCtx.createBufferSource();
            bufSrc.buffer = decoded;
            bufSrc.connect(dest);
            bufSrc.start();
          } catch {
            // Skip malformed WAV buffer cleanly
          }
        }

        await new Promise<void>((resolve) => {
          const segBegin = performance.now();
          const stepShot = (now: number) => {
            if (exportAbortRef.current.aborted) {
              resolve();
              return;
            }
            const segElapsed = (now - segBegin) / 1000;
            const localTime = Math.min(shotStart + shotDur, shotStart + segElapsed);
            renderFlowShotFrame(
              canvas,
              shot,
              localTime,
              aspectRatio,
              imageCacheRef.current,
              ingredients,
              { maxEdge: 960, showSubtitle: true }
            );
            const pct = Math.min(
              99,
              Math.round(((elapsedTotal + segElapsed) / totalDur) * 100)
            );
            setExportProgress(pct);
            if (segElapsed >= shotDur) {
              resolve();
              return;
            }
            requestAnimationFrame(stepShot);
          };
          requestAnimationFrame(stepShot);
        });

        elapsedTotal += shotDur;
      }

      if (currentAmbStop) currentAmbStop();
      if (recorder.state !== 'inactive') recorder.stop();
      const blob = await donePromise;
      if (!exportAbortRef.current.aborted && blob.size > 0) {
        setExportProgress(100);
        const mb = blob.size / (1024 * 1024);
        setExportedMeta({
          durationSec: Number(totalDur.toFixed(1)),
          sizeLabel:
            mb >= 1
              ? `${mb.toFixed(1)} MB`
              : `${Math.max(1, Math.round(blob.size / 1024))} KB`,
        });
        setExportedUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Could not export Flow film.'
      );
    } finally {
      if (currentAmbStop) currentAmbStop();
      if (exportAudioCtx) {
        exportAudioCtx.close().catch(() => {});
      }
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Flow Project Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#162032] px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            aria-label="Flow film project title"
            className="rounded-lg border border-white/15 bg-[#0b1120] px-3 py-1.5 text-sm font-bold text-slate-100 focus:border-amber-400 focus:outline-none w-52"
          />
          <div className="text-xs text-slate-400 tabular-nums">
            {shots.length} shots · {totalMovieDuration.toFixed(1)}s ·{' '}
            {ingredients.filter((i) => i.locked).length} locked assets
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Aspect Ratio Switcher */}
          <div className="flex items-center gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
            {(['16:9', '9:16', '1:1'] as FlowAspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspectRatio(ratio)}
                className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  aspectRatio === ratio
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsAudioMuted((m) => !m)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAudioMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>{isAudioMuted ? 'Muted' : 'Native Audio'}</span>
          </button>

          {isExporting ? (
            <button
              type="button"
              onClick={() => {
                exportAbortRef.current.aborted = true;
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-400/40 bg-red-950/60 px-4 py-2 text-xs font-bold text-red-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span className="tabular-nums">Exporting {exportProgress}% · Cancel</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleExportFlowMovie()}
              disabled={shots.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Flow Film</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 12-Col Filmmaker Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT: Cinema Viewport + Scenebuilder Timeline */}
        <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-4">
          {/* Mode Switcher for Selected Shot */}
          {selectedShot && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                {(
                  [
                    { id: 'text-to-video', label: 'Text to Video' },
                    { id: 'ingredients-to-video', label: 'Ingredients' },
                    { id: 'frames-to-video', label: 'Frames to Video' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateShot(selectedShot.id, (s) => ({ ...s, mode: m.id }))
                    }
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedShot.mode === m.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-400">
                Camera:{' '}
                <span className="text-amber-300 font-medium">
                  {FLOW_CAMERA_CONTROLS.find(
                    (c) => c.id === selectedShot.cameraMove
                  )?.label ?? selectedShot.cameraMove}
                </span>
              </div>
            </div>
          )}

          {/* Cinema Canvas Viewport */}
          <div className="flex min-h-[340px] items-center justify-center rounded-xl border border-white/10 bg-[#0b1120] p-3 overflow-hidden">
            <canvas
              ref={canvasRef}
              className="max-h-[420px] max-w-full rounded-lg shadow-2xl object-contain"
            />
          </div>

          {/* Transport Controls & Playhead */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play Sequence</span>
                  </>
                )}
              </button>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {playheadTimelineSec.toFixed(1)}s /{' '}
                {totalMovieDuration.toFixed(1)}s
              </span>
            </div>

            <div className="flex items-center gap-2 flex-1 max-w-xs">
              <input
                type="range"
                min={0}
                max={Math.max(0.1, totalMovieDuration)}
                step={0.1}
                value={playheadTimelineSec}
                onChange={(e) => {
                  setIsPlaying(false);
                  setPlayheadTimelineSec(Number(e.target.value));
                }}
                aria-label="Scenebuilder timeline playhead"
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {selectedShot && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExtendShot(selectedShot, 4)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#162032] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-amber-400" />
                  <span>Extend +4s</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpCutFromLastFrame(selectedShot)}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-400/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Clapperboard className="h-3.5 w-3.5" />
                  <span>Next Shot from End</span>
                </button>
              </div>
            )}
          </div>

          {/* Scenebuilder Multi-Shot Timeline */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Scenebuilder Timeline
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleAddNewShot(selectedShot?.mode ?? 'text-to-video')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-amber-400" />
                <span>Add Shot</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {timelineOffsets.map(({ shot, clippedDur }, idx) => {
                const isSelected = selectedShot?.id === shot.id;
                const isNowPlaying =
                  isPlaying && activePlaybackSlice?.shot.id === shot.id;
                return (
                  <div
                    key={shot.id}
                    onClick={() => selectAndSeekShot(shot.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectAndSeekShot(shot.id);
                      }
                    }}
                    className={`rounded-xl border p-3 transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-400/10'
                        : isNowPlaying
                          ? 'border-emerald-400/60 bg-[#0b1120]'
                          : 'border-white/10 bg-[#0b1120] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {String(idx + 1).padStart(2, '0')}. {shot.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                          {clippedDur.toFixed(1)}s · {shot.cameraMove} ·{' '}
                          {shot.mode === 'frames-to-video'
                            ? 'Frames'
                            : shot.mode === 'ingredients-to-video'
                              ? `${shot.ingredientIds.length} assets`
                              : 'Text'}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleMoveShot(shot.id, -1)}
                          disabled={idx === 0}
                          title="Move earlier"
                          className="rounded p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveShot(shot.id, 1)}
                          disabled={idx === timelineOffsets.length - 1}
                          title="Move later"
                          className="rounded p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateShot(shot)}
                          title="Duplicate shot"
                          className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteShot(shot.id)}
                          disabled={shots.length <= 1}
                          title="Delete shot"
                          className="rounded p-1 text-slate-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Shot Trim Controls */}
            {selectedShot && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-white/10 bg-[#0b1120] p-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                    <span>Trim In</span>
                    <span className="font-mono text-amber-300">
                      {selectedShot.trimStart.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, selectedShot.trimEnd - 1)}
                    step={0.5}
                    value={selectedShot.trimStart}
                    onChange={(e) =>
                      updateShot(selectedShot.id, (s) => ({
                        ...s,
                        trimStart: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                    <span>Trim Out</span>
                    <span className="font-mono text-amber-300">
                      {selectedShot.trimEnd.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.min(
                      selectedShot.durationSec,
                      selectedShot.trimStart + 1
                    )}
                    max={selectedShot.durationSec}
                    step={0.5}
                    value={selectedShot.trimEnd}
                    onChange={(e) =>
                      updateShot(selectedShot.id, (s) => ({
                        ...s,
                        trimEnd: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            )}
          </div>

          {studioError && (
            <p role="alert" className="text-xs text-red-300">
              {studioError}
            </p>
          )}

          {exportedUrl && exportedMeta && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-4 py-3">
              <div className="text-xs text-emerald-200">
                Film ready · {exportedMeta.durationSec}s · {exportedMeta.sizeLabel}
              </div>
              <a
                href={exportedUrl}
                download={`${projectTitle.toLowerCase().replace(/\s+/g, '-')}.webm`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download WebM Film</span>
              </a>
            </div>
          )}
        </section>

        {/* RIGHT: Google Flow Director & Controls */}
        <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162032] p-5 sm:p-6 space-y-5">
          {/* Inspector Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#0b1120] p-1 border border-white/10">
            {(
              [
                { id: 'create', label: 'Scene' },
                { id: 'camera', label: 'Camera' },
                { id: 'ingredients', label: 'Cast' },
                { id: 'agent', label: 'Agent' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPanelTab(t.id)}
                className={`rounded-lg py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  panelTab === t.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: SCENE PROMPT / FRAMES TO VIDEO / AUDIO */}
          {panelTab === 'create' && selectedShot && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="flow-shot-title"
                  className="block text-xs font-medium text-slate-300"
                >
                  Shot Title
                </label>
                <input
                  id="flow-shot-title"
                  type="text"
                  value={selectedShot.title}
                  onChange={(e) =>
                    updateShot(selectedShot.id, (s) => ({
                      ...s,
                      title: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="flow-shot-prompt"
                  className="block text-xs font-medium text-slate-300"
                >
                  Scene Prompt &amp; Action
                </label>
                <textarea
                  id="flow-shot-prompt"
                  rows={3}
                  value={selectedShot.prompt}
                  onChange={(e) =>
                    updateShot(selectedShot.id, (s) => ({
                      ...s,
                      prompt: e.target.value,
                    }))
                  }
                  placeholder="Describe the scene, lighting, subject movement..."
                  className="w-full rounded-xl border border-white/15 bg-[#0b1120] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Quick Scene Recipes */}
              <div className="space-y-1.5">
                <span className="block text-xs text-slate-400">
                  Quick Scene Presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FLOW_SCENE_RECIPES.map((rec) => (
                    <button
                      key={rec.label}
                      type="button"
                      onClick={() =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          title: rec.label,
                          prompt: rec.prompt,
                          cameraMove: rec.cameraMove,
                          atmosphere: rec.atmosphere,
                          effect: rec.effect,
                          backdropColors: rec.backdropColors,
                          ambientAudio: rec.ambientAudio,
                          grading: { ...s.grading, warmth: rec.warmth },
                        }))
                      }
                      className="rounded-md border border-white/10 bg-[#0b1120] px-2.5 py-1 text-xs text-slate-300 hover:border-amber-400/50 hover:text-white cursor-pointer"
                    >
                      {rec.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Frames to Video Controls */}
              {selectedShot.mode === 'frames-to-video' && (
                <div className="space-y-3 rounded-xl border border-amber-400/25 bg-[#0b1120] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-300">
                      Frames to Video (Start → End)
                    </span>
                    <select
                      value={selectedShot.transitionCurve}
                      onChange={(e) =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          transitionCurve: e.target.value as FlowTransitionStyle,
                        }))
                      }
                      className="rounded border border-white/15 bg-[#162032] px-2 py-1 text-xs text-slate-200"
                    >
                      <option value="smooth">Smooth Ease</option>
                      <option value="linear">Linear Motion</option>
                      <option value="dramatic">Dramatic Push</option>
                      <option value="morph">Fast Morph</option>
                    </select>
                  </div>

                  <input
                    ref={startFrameUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void handleUploadFrame('start', f);
                    }}
                    className="hidden"
                  />
                  <input
                    ref={endFrameUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void handleUploadFrame('end', f);
                    }}
                    className="hidden"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => startFrameUploadRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 bg-[#162032] p-3 text-xs text-slate-200 hover:border-amber-400/60 cursor-pointer"
                    >
                      {selectedShot.startFrameUrl ? (
                        <img
                          src={selectedShot.startFrameUrl}
                          alt="Start frame"
                          className="h-14 w-full rounded object-cover"
                        />
                      ) : (
                        <Upload className="h-4 w-4 text-amber-400" />
                      )}
                      <span>
                        {selectedShot.startFrameUrl
                          ? 'Change Start Frame'
                          : 'Upload Start Frame'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => endFrameUploadRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 bg-[#162032] p-3 text-xs text-slate-200 hover:border-amber-400/60 cursor-pointer"
                    >
                      {selectedShot.endFrameUrl ? (
                        <img
                          src={selectedShot.endFrameUrl}
                          alt="End frame"
                          className="h-14 w-full rounded object-cover"
                        />
                      ) : (
                        <Upload className="h-4 w-4 text-amber-400" />
                      )}
                      <span>
                        {selectedShot.endFrameUrl
                          ? 'Change End Frame'
                          : 'Upload End Frame'}
                      </span>
                    </button>
                  </div>

                  {shots.findIndex((s) => s.id === selectedShot.id) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const idx = shots.findIndex(
                          (s) => s.id === selectedShot.id
                        );
                        const prevShot = shots[idx - 1];
                        if (!prevShot) return;
                        const dataUrl = captureFlowShotFrameDataUrl(
                          prevShot,
                          true,
                          aspectRatio,
                          imageCacheRef.current,
                          ingredients
                        );
                        ensureCachedImage(dataUrl);
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          startFrameUrl: dataUrl,
                        }));
                      }}
                      className="w-full rounded-lg border border-white/15 bg-[#162032] py-1.5 text-xs font-medium text-amber-300 hover:border-amber-400/50 cursor-pointer"
                    >
                      Pull Start Frame from Previous Shot
                    </button>
                  )}
                </div>
              )}

              {/* Duration Selector (6s up to 50s) */}
              <div className="space-y-1.5">
                <span className="block text-xs text-slate-300">
                  Shot Duration
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[4, 6, 8, 15, 50].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          durationSec: sec,
                          trimStart: 0,
                          trimEnd: sec,
                        }))
                      }
                      className={`rounded-md py-1.5 text-xs font-mono font-semibold cursor-pointer ${
                        selectedShot.durationSec === sec
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#0b1120] text-slate-300 border border-white/10'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Native Audio: Dialogue TTS + Ambient Soundscape */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <span className="block text-xs font-semibold text-slate-200">
                  Native Audio &amp; Dialogue
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={selectedShot.dialogueText}
                    onChange={(e) =>
                      updateShot(selectedShot.id, (s) => ({
                        ...s,
                        dialogueText: e.target.value,
                        dialogueAudioBase64: null,
                      }))
                    }
                    placeholder="Dialogue or narration for this shot..."
                    className="flex-1 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <select
                    value={selectedShot.dialogueVoice}
                    onChange={(e) =>
                      updateShot(selectedShot.id, (s) => ({
                        ...s,
                        dialogueVoice: e.target.value as VoiceName,
                        dialogueAudioBase64: null,
                      }))
                    }
                    className="rounded-lg border border-white/15 bg-[#0b1120] px-2 py-2 text-xs text-slate-200"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={
                      !selectedShot.dialogueText.trim() ||
                      ttsLoadingShotId === selectedShot.id
                    }
                    onClick={() => void handleGenerateShotVoiceover(selectedShot)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {ttsLoadingShotId === selectedShot.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Voicing...</span>
                      </>
                    ) : selectedShot.dialogueAudioBase64 ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Voiceover Ready (Replay)</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Generate Speech</span>
                      </>
                    )}
                  </button>

                  <select
                    value={selectedShot.ambientAudio}
                    onChange={(e) =>
                      updateShot(selectedShot.id, (s) => ({
                        ...s,
                        ambientAudio: e.target.value as FlowAmbientAudio,
                      }))
                    }
                    aria-label="Shot ambient soundscape"
                    className="rounded-lg border border-white/15 bg-[#0b1120] px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    {FLOW_AMBIENT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CAMERA CONTROLS, ATMOSPHERE & COLOR GRADE */}
          {panelTab === 'camera' && selectedShot && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Move className="h-3.5 w-3.5 text-amber-400" />
                    <span>Camera Controls</span>
                  </span>
                  <span className="font-mono text-xs text-amber-300 tabular-nums">
                    {selectedShot.cameraIntensity}% speed
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {FLOW_CAMERA_CONTROLS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          cameraMove: cam.id as FlowCameraMove,
                        }))
                      }
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        selectedShot.cameraMove === cam.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-[#0b1120] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold">{cam.label}</div>
                      <div className="text-[11px] text-slate-400">{cam.cue}</div>
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={selectedShot.cameraIntensity}
                  onChange={(e) =>
                    updateShot(selectedShot.id, (s) => ({
                      ...s,
                      cameraIntensity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              {/* Atmosphere & FX */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <span className="block text-xs font-semibold text-slate-200">
                  Atmosphere &amp; Visual FX
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ATMOSPHERE_ITEMS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          atmosphere: a.id,
                        }))
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        selectedShot.atmosphere === a.id
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-[#0b1120] text-slate-300 border border-white/10'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {FX_ITEMS.map((fx) => (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          effect: fx.id,
                        }))
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        selectedShot.effect === fx.id
                          ? 'bg-white/15 text-amber-300 border border-amber-400/50'
                          : 'bg-[#0b1120] text-slate-300 border border-white/10'
                      }`}
                    >
                      {fx.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color & Letterbox */}
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-amber-400" />
                    <span>Color Grade</span>
                  </span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedShot.letterbox}
                      onChange={(e) =>
                        updateShot(selectedShot.id, (s) => ({
                          ...s,
                          letterbox: e.target.checked,
                        }))
                      }
                      className="accent-amber-400"
                    />
                    <span>Cinema Bars</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'brightness', label: 'Exposure', min: -50, max: 50 },
                      { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
                      { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
                    ] as const
                  ).map(({ key, label, min, max }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                        <span>{label}</span>
                        <span className="font-mono text-slate-400">
                          {selectedShot.grading[key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={selectedShot.grading[key]}
                        onChange={(e) =>
                          updateShot(selectedShot.id, (s) => ({
                            ...s,
                            grading: {
                              ...s.grading,
                              [key]: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full accent-amber-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INGREDIENTS TO VIDEO (CHARACTER / PROP / ENVIRONMENT CONSISTENCY) */}
          {panelTab === 'ingredients' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-amber-400" />
                  <span>Ingredients Cast &amp; Assets</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Character, prop, environment ya style photos lock karein —
                  har shot mein continuity bani rahegi.
                </p>
              </div>

              <input
                ref={ingUploadRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleAddIngredientFile(f);
                }}
                className="hidden"
              />

              <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0b1120] p-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newIngName}
                    onChange={(e) => setNewIngName(e.target.value)}
                    placeholder="Ingredient name (e.g. Hero, Vintage Car)"
                    className="flex-1 rounded-lg border border-white/15 bg-[#162032] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <select
                    value={newIngRole}
                    onChange={(e) =>
                      setNewIngRole(e.target.value as FlowIngredientRole)
                    }
                    className="rounded-lg border border-white/15 bg-[#162032] px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <option value="character">Character</option>
                    <option value="prop">Prop</option>
                    <option value="environment">Environment</option>
                    <option value="style">Style Ref</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => ingUploadRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Visual Ingredient</span>
                </button>
              </div>

              {ingredients.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-[#0b1120] p-6 text-center text-xs text-slate-400">
                  Abhi koi visual ingredient add nahi kiya gaya hai. Upar se
                  character, prop, ya background asset upload karein.
                </div>
              ) : (
                <div className="space-y-2">
                  {ingredients.map((ing) => {
                    const attached =
                      selectedShot?.ingredientIds.includes(ing.id) ?? false;
                    return (
                      <div
                        key={ing.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b1120] p-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={ing.dataUrl}
                            alt={ing.name}
                            className="h-11 w-11 rounded-lg object-cover border border-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {ing.name}
                            </div>
                            <div className="text-[11px] text-slate-400 capitalize">
                              {ing.role} · {ing.locked ? 'Locked' : 'Unlocked'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {selectedShot && (
                            <button
                              type="button"
                              onClick={() => toggleIngredientInShot(ing.id)}
                              className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                attached
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'border border-white/15 bg-[#162032] text-slate-300'
                              }`}
                            >
                              {attached ? 'In Shot' : 'Add to Shot'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setIngredients((prev) =>
                                prev.map((x) =>
                                  x.id === ing.id
                                    ? { ...x, locked: !x.locked }
                                    : x
                                )
                              )
                            }
                            title={
                              ing.locked
                                ? 'Unlock from new shots'
                                : 'Lock across shots'
                            }
                            className="rounded p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
                          >
                            {ing.locked ? (
                              <Lock className="h-3.5 w-3.5 text-amber-400" />
                            ) : (
                              <Unlock className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIngredients((prev) =>
                                prev.filter((x) => x.id !== ing.id)
                              );
                              setShots((prev) =>
                                prev.map((s) => ({
                                  ...s,
                                  ingredientIds: s.ingredientIds.filter(
                                    (id) => id !== ing.id
                                  ),
                                }))
                              );
                            }}
                            title="Remove ingredient"
                            className="rounded p-1.5 text-slate-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: FLOW AGENT (AI STORYBOARD & CONTINUITY DIRECTOR) */}
          {panelTab === 'agent' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  <Wand2 className="h-4 w-4 text-amber-400" />
                  <span>Flow Agent Storyboard Director</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Apni film ka idea likhein — Flow Agent poora multi-shot
                  storyboard, camera directions, dialogue aur sound design
                  Scenebuilder mein taiyaar kar dega.
                </p>
              </div>

              <form onSubmit={handleRunFlowDirector} className="space-y-3">
                <textarea
                  rows={4}
                  value={directorConcept}
                  onChange={(e) => setDirectorConcept(e.target.value)}
                  placeholder="Apna short film ya scene idea likhein (Hindi, Hinglish ya English mein)..."
                  className="w-full rounded-xl border border-white/15 bg-[#0b1120] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />

                <div className="flex flex-wrap gap-1.5">
                  {FLOW_DIRECTOR_IDEAS.map((idea) => (
                    <button
                      key={idea.label}
                      type="button"
                      onClick={() => setDirectorConcept(idea.text)}
                      className="rounded-md border border-white/10 bg-[#0b1120] px-2.5 py-1 text-xs text-slate-300 hover:border-amber-400/50 hover:text-white cursor-pointer"
                    >
                      {idea.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-300">Shots in film:</span>
                  <div className="flex gap-1.5">
                    {[3, 4, 5].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setDirectorShotCount(cnt)}
                        className={`rounded-md px-3 py-1 text-xs font-mono font-semibold cursor-pointer ${
                          directorShotCount === cnt
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#0b1120] text-slate-300 border border-white/10'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!directorConcept.trim() || directorLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
                >
                  {directorLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Directing Storyboard...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Build Storyboard in Scenebuilder</span>
                    </>
                  )}
                </button>
              </form>

              {directorError && (
                <p role="alert" className="text-xs text-red-300">
                  {directorError}
                </p>
              )}

              {directorResult && (
                <div className="space-y-2 rounded-xl border border-amber-400/25 bg-[#0b1120] p-3.5 text-xs">
                  <div className="font-bold text-slate-100">
                    {directorResult.projectTitle}
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {directorResult.visualBible}
                  </p>
                  <p className="text-slate-400 leading-relaxed">
                    Continuity: {directorResult.continuitySummary}
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
