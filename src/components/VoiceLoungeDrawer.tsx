import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { HostPersona, LiveTranscriptEntry } from '../types/trivia';
import { float32ToPcm16Base64, LiveAudioPlayer } from '../utils/audioLive';
import { captureVideoFrameAsJpeg } from '../utils/camera';
import { HostAvatar } from './HostAvatar';

interface VoiceLoungeDrawerProps {
  isOpen: boolean;
  isStandalone?: boolean;
  host: HostPersona;
  gameContext: string;
  authToken: string;
  onUnauthorized?: () => void;
  onClose?: () => void;
  onBackToSetup?: () => void;
}

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

export const VoiceLoungeDrawer: React.FC<VoiceLoungeDrawerProps> = ({
  isOpen,
  isStandalone = false,
  host,
  gameContext,
  authToken,
  onUnauthorized,
  onClose,
  onBackToSetup,
}) => {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [transcript, setTranscript] = useState<LiveTranscriptEntry[]>([]);
  const [hostSpeaking, setHostSpeaking] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef<LiveAudioPlayer | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const isMicMutedRef = useRef(isMicMuted);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const appendTranscript = (
    speaker: 'user' | 'host' | 'system',
    chunk: string
  ) => {
    if (!chunk) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker && speaker !== 'system') {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: last.text + chunk,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text: chunk,
          timestamp: Date.now(),
        },
      ];
    });
  };

  const stopCameraFeed = useCallback(() => {
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraActive(false);
  }, []);

  const startCameraFeed = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      setErrorMsg(null);
      setCameraReady(false);
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((t) => t.stop());
        videoStreamRef.current = null;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Camera is not supported in this browser.');
        return false;
      }

      try {
        let vStream: MediaStream;
        try {
          vStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode } },
            audio: false,
          });
        } catch {
          vStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        videoStreamRef.current = vStream;
        setCameraActive(true);

        requestAnimationFrame(() => {
          if (videoElRef.current) {
            videoElRef.current.srcObject = vStream;
            videoElRef.current
              .play()
              .then(() => setCameraReady(true))
              .catch(() => setCameraReady(true));
          }
        });
        return true;
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Camera access was denied. Please allow camera permission.'
        );
        setCameraActive(false);
        return false;
      }
    },
    [facingMode]
  );

  // Stream live camera frames at 1 FPS when connected and camera is active
  useEffect(() => {
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }

    if (status === 'connected' && cameraActive && cameraReady) {
      const sendFrame = () => {
        if (
          !videoElRef.current ||
          wsRef.current?.readyState !== WebSocket.OPEN
        ) {
          return;
        }
        const frame = captureVideoFrameAsJpeg(videoElRef.current, 640, 0.75);
        if (frame) {
          wsRef.current.send(JSON.stringify({ video: frame.base64 }));
        }
      };

      sendFrame();
      frameIntervalRef.current = window.setInterval(sendFrame, 1000);
    }

    return () => {
      if (frameIntervalRef.current !== null) {
        window.clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
    };
  }, [status, cameraActive, cameraReady]);

  const cleanupSession = useCallback(() => {
    stopCameraFeed();
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    if (wsRef.current) {
      if (
        wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
    setHostSpeaking(false);
    setStatus('idle');
  }, [stopCameraFeed]);

  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, [cleanupSession]);

  // Push live game context updates if already connected
  useEffect(() => {
    if (status === 'connected' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'contextUpdate',
          gameContext,
        })
      );
    }
  }, [gameContext, status]);

  const startLiveConversation = async (withCamera = false) => {
    if (status === 'connecting' || status === 'connected') return;
    setErrorMsg(null);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      if (withCamera) {
        await startCameraFeed(facingMode);
      }

      const player = new LiveAudioPlayer();
      await player.resume();
      playerRef.current = player;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'setup',
            token: authToken,
            hostName: host.name,
            hostPersonality: host.personalityPrompt,
            voiceName: host.voiceName,
            gameContext,
          })
        );
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          type: string;
          code?: string;
          audio?: string;
          text?: string;
          message?: string;
        };

        if (msg.type === 'ready') {
          setStatus('connected');
          appendTranscript(
            'system',
            withCamera
              ? `Live mic & camera open with ${host.name}. Point your camera and speak anytime.`
              : `Live mic open with ${host.name}. Speak anytime or turn on Camera.`
          );

          // Start 16kHz mic streaming
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const inputCtx = new AudioCtx({ sampleRate: 16000 });
          inputCtxRef.current = inputCtx;

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          // Mute feedback loop through a zero-gain node
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          processor.onaudioprocess = (e) => {
            if (
              isMicMutedRef.current ||
              ws.readyState !== WebSocket.OPEN
            ) {
              return;
            }
            const base64 = float32ToPcm16Base64(
              e.inputBuffer.getChannelData(0)
            );
            ws.send(JSON.stringify({ audio: base64 }));
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);
        } else if (msg.type === 'audio' && msg.audio) {
          setHostSpeaking(true);
          playerRef.current?.enqueuePcm24k(msg.audio);
        } else if (msg.type === 'inputTranscript' && msg.text) {
          appendTranscript('user', msg.text);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          appendTranscript('host', msg.text);
        } else if (msg.type === 'interrupted') {
          playerRef.current?.interrupt();
          setHostSpeaking(false);
        } else if (msg.type === 'turnComplete') {
          setHostSpeaking(false);
        } else if (msg.type === 'error') {
          if (msg.code === 'UNAUTHORIZED') {
            cleanupSession();
            onUnauthorized?.();
            return;
          }
          setErrorMsg(msg.message || 'Voice session error.');
          setStatus('error');
        } else if (msg.type === 'closed') {
          cleanupSession();
        }
      };

      ws.onerror = () => {
        setErrorMsg('Could not establish real-time voice WebSocket.');
        setStatus('error');
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          cleanupSession();
        }
      };
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Microphone access is required for live voice conversation.'
      );
      cleanupSession();
      setStatus('error');
    }
  };

  const handleToggleCameraDuringCall = () => {
    if (cameraActive) {
      stopCameraFeed();
    } else {
      void startCameraFeed(facingMode);
    }
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (cameraActive) {
      void startCameraFeed(nextMode);
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || wsRef.current?.readyState !== WebSocket.OPEN) return;
    appendTranscript('user', trimmed);
    wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    setTextInput('');
  };

  if (!isOpen && !isStandalone) return null;

  const content = (
    <div
      className={`flex flex-col bg-[#111827] text-slate-100 ${
        isStandalone
          ? 'mx-auto max-w-4xl rounded-2xl border border-white/10 min-h-[620px]'
          : 'h-full w-full max-w-md border-l border-white/10 shadow-2xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4 bg-[#162032] rounded-t-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <HostAvatar host={host} sizeClass="h-11 w-11" />
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-50">
              Live Voice &amp; Camera · {host.name}
            </h2>
            <p className="truncate text-xs text-slate-400">
              {status === 'connected'
                ? hostSpeaking
                  ? 'Host is speaking'
                  : cameraActive
                    ? 'Listening & watching live camera'
                    : 'Listening on live mic'
                : status === 'connecting'
                  ? 'Connecting studio feed...'
                  : `${host.archetype} · Voice: ${host.voiceName}`}
            </p>
          </div>
        </div>

        {isStandalone && onBackToSetup && (
          <button
            type="button"
            onClick={() => {
              cleanupSession();
              onBackToSetup();
            }}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to Setup
          </button>
        )}

        {!isStandalone && onClose && (
          <button
            type="button"
            onClick={() => {
              cleanupSession();
              onClose();
            }}
            aria-label="Close voice lounge"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Live Camera Preview during Call */}
      {cameraActive && (
        <div className="border-b border-white/10 bg-[#080d1a] p-3.5">
          <div className="relative mx-auto max-w-md overflow-hidden rounded-xl border border-white/15 bg-black aspect-video">
            <video
              ref={videoElRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => setCameraReady(true)}
              className="h-full w-full object-cover"
            />
            {!cameraReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-slate-300 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                <span>Opening camera...</span>
              </div>
            )}
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleFlipCamera}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0b1120]/85 border border-white/20 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-[#162032] cursor-pointer"
              >
                <SwitchCamera className="h-3.5 w-3.5 text-amber-400" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                onClick={stopCameraFeed}
                className="inline-flex items-center gap-1 rounded-lg bg-red-600/90 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-500 cursor-pointer"
              >
                <VideoOff className="h-3.5 w-3.5" />
                <span>Stop</span>
              </button>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-slate-400">
            Camera stream live hai — kisi bhi cheez ya sawal ko dikhakar poochein!
          </p>
        </div>
      )}

      {/* Transcript Feed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-4 min-h-[280px]"
      >
        {transcript.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center py-10 space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/15 text-amber-400 border border-amber-400/30">
              <Radio className="h-6 w-6" />
            </div>
            <div className="max-w-sm space-y-2">
              <h3 className="text-lg font-bold text-slate-100">
                Talk &amp; Show Live with {host.name}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Start a real-time voice or live camera call. Show any object,
                book, or question to the camera and ask in English, Hindi, or
                Hinglish.
              </p>
            </div>
          </div>
        )}

        {transcript.map((entry) => {
          if (entry.speaker === 'system') {
            return (
              <p
                key={entry.id}
                className="text-center text-xs text-slate-400 py-1"
              >
                {entry.text}
              </p>
            );
          }

          const isHost = entry.speaker === 'host';
          return (
            <div
              key={entry.id}
              className={`flex flex-col ${isHost ? 'items-start' : 'items-end'}`}
            >
              <span className="mb-1 text-xs font-medium text-slate-400">
                {isHost ? host.name : 'You'}
              </span>
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  isHost
                    ? 'bg-[#162032] border border-white/10 text-slate-100'
                    : 'bg-amber-400 text-slate-950 font-medium'
                }`}
              >
                {entry.text}
              </div>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mx-6 mb-3 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Controls Footer */}
      <div className="border-t border-white/10 bg-[#162032] p-5 space-y-3 rounded-b-2xl">
        {status === 'connected' ? (
          <>
            <form onSubmit={handleSendText} className="flex gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Or type a message while on live call..."
                className="flex-1 rounded-lg border border-white/15 bg-[#0b1120] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center rounded-lg bg-white/10 px-3.5 py-2 text-slate-100 hover:bg-white/20 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setIsMicMuted((m) => !m)}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  isMicMuted
                    ? 'border-amber-400/50 bg-amber-950/40 text-amber-300'
                    : 'border-white/15 bg-[#0b1120] text-slate-100 hover:bg-white/5'
                }`}
              >
                {isMicMuted ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span>Mic Muted</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 text-emerald-400" />
                    <span>Mic Live</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleCameraDuringCall}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  cameraActive
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-[#0b1120] text-slate-100 hover:bg-white/5'
                }`}
              >
                {cameraActive ? (
                  <>
                    <Video className="h-4 w-4 text-emerald-400" />
                    <span>Camera Live</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4 text-amber-400" />
                    <span>Camera On</span>
                  </>
                )}
              </button>

              {hostSpeaking && (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 px-1.5">
                  <Volume2 className="h-4 w-4" />
                  <span>Speaking</span>
                </div>
              )}

              <button
                type="button"
                onClick={cleanupSession}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
              >
                <PhoneOff className="h-4 w-4" />
                <span>End</span>
              </button>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void startLiveConversation(false)}
              disabled={status === 'connecting'}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-3 text-sm font-bold text-slate-100 hover:bg-white/10 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {status === 'connecting' ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              ) : (
                <Mic className="h-4 w-4 text-amber-400" />
              )}
              <span>
                {status === 'connecting' ? 'Connecting...' : 'Voice Call'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void startLiveConversation(true)}
              disabled={status === 'connecting'}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {status === 'connecting' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4" />
              )}
              <span>
                {status === 'connecting'
                  ? 'Connecting...'
                  : 'Live Camera + Voice'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (isStandalone) {
    return (
      <main className="mx-auto max-w-[1280px] px-6 py-8">
        {content}
      </main>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Live voice and camera conversation with host"
    >
      {content}
    </div>
  );
};
