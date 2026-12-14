import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ExternalLink,
  ImagePlus,
  Loader2,
  Mic,
  Send,
  Sparkles,
  SwitchCamera,
  Trash2,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AgentMessage, HostPersona } from '../types/trivia';
import {
  CapturedFrame,
  captureVideoFrameAsJpeg,
  fileToJpegBase64,
} from '../utils/camera';
import { HostAvatar } from './HostAvatar';

interface AgentViewProps {
  host: HostPersona;
  messages: AgentMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  autoSpeak: boolean;
  isSpeakingTts: boolean;
  onToggleAutoSpeak: () => void;
  onSendMessage: (text: string, image?: CapturedFrame) => void;
  onClearMessages: () => void;
  onSpeakText: (text: string) => void;
  onOpenVoiceLounge: () => void;
}

const STARTER_QUESTIONS = [
  '2026 ke latest space missions aur discoveries kya hain?',
  'Explain quantum computing in simple everyday words.',
  'Bharat ke 5 sabse mahatvapurna vaigyanik kaun hain?',
  'Give me a tough world history riddle and explain its answer.',
];

export const AgentView: React.FC<AgentViewProps> = ({
  host,
  messages,
  isLoading,
  errorMessage,
  autoSpeak,
  isSpeakingTts,
  onToggleAutoSpeak,
  onSendMessage,
  onClearMessages,
  onSpeakText,
  onOpenVoiceLounge,
}) => {
  const [input, setInput] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [pendingImage, setPendingImage] = useState<CapturedFrame | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraOpen(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      setCameraError(null);
      setCameraReady(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera is not supported in this browser.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        setCameraOpen(true);

        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current
              .play()
              .then(() => setCameraReady(true))
              .catch(() => setCameraReady(true));
          }
        });
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? err.message
            : 'Camera access was denied. Please allow camera permission.'
        );
        setCameraOpen(false);
      }
    },
    [facingMode]
  );

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleToggleCamera = () => {
    if (cameraOpen) {
      stopCamera();
    } else {
      void startCamera(facingMode);
    }
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (cameraOpen) {
      void startCamera(nextMode);
    }
  };

  const handleSnapAndAsk = () => {
    if (isLoading || !videoRef.current) return;
    const frame = captureVideoFrameAsJpeg(videoRef.current, 896, 0.84);
    if (!frame) {
      setCameraError('Camera frame is not ready yet. Please wait a second.');
      return;
    }

    const questionText =
      input.trim() ||
      'Camera mein jo dikh raha hai use pehchano, aur agar koi sawal ya text likha hai toh uska poora jawab do.';
    setInput('');
    setPendingImage(null);
    onSendMessage(questionText, frame);
  };

  const handleCaptureToDraft = () => {
    if (!videoRef.current) return;
    const frame = captureVideoFrameAsJpeg(videoRef.current, 896, 0.84);
    if (frame) {
      setPendingImage(frame);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    try {
      const frame = await fileToJpegBase64(file);
      setPendingImage(frame);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Unable to load image.'
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    let imageToSend = pendingImage ?? undefined;
    if (!imageToSend && cameraOpen && cameraReady && videoRef.current) {
      const liveFrame = captureVideoFrameAsJpeg(videoRef.current, 896, 0.84);
      if (liveFrame) {
        imageToSend = liveFrame;
      }
    }

    const trimmed = input.trim();
    if (!trimmed && !imageToSend) return;

    const finalPrompt =
      trimmed ||
      'Is image mein jo dikh raha hai uske baare mein batao aur agar koi sawal hai toh solve karo.';
    setInput('');
    setPendingImage(null);
    onSendMessage(finalPrompt, imageToSend);
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <section className="flex flex-col rounded-2xl border border-white/10 bg-[#162032] min-h-[640px] overflow-hidden">
        {/* Agent Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#111827] px-6 py-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <HostAvatar host={host} sizeClass="h-12 w-12" />
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-slate-50">
                {host.name} · AI Answer Agent
              </h1>
              <p className="truncate text-xs text-slate-400">
                Ask via text, live camera, or voice in English, Hindi, or Hinglish
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleCamera}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                cameraOpen
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
              }`}
            >
              {cameraOpen ? (
                <>
                  <VideoOff className="h-3.5 w-3.5" />
                  <span>Camera Off</span>
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" />
                  <span>Live Camera</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAutoSpeak}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                autoSpeak
                  ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                  : 'border-white/15 bg-[#162032] text-slate-300 hover:text-white'
              }`}
            >
              {autoSpeak ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Auto Voice</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                onOpenVoiceLounge();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#162032] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5 text-amber-400" />
              <span>Voice + Video Call</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearMessages}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Camera Viewfinder */}
        {cameraOpen && (
          <div className="border-b border-white/10 bg-[#080d1a] p-4 space-y-3">
            <div className="relative mx-auto max-w-xl overflow-hidden rounded-xl border border-white/15 bg-black aspect-video">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => setCameraReady(true)}
                className="h-full w-full object-cover"
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-slate-300 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  <span>Starting live camera...</span>
                </div>
              )}
            </div>

            <div className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2.5">
              <p className="text-xs text-slate-400">
                Kisi bhi cheez ya sawal par camera point karein aur{' '}
                <span className="text-amber-300 font-medium">Snap &amp; Ask</span>{' '}
                dabayein, ya neeche apna sawal likhein.
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#162032] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <SwitchCamera className="h-3.5 w-3.5 text-amber-400" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={handleCaptureToDraft}
                  disabled={!cameraReady}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#162032] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  onClick={handleSnapAndAsk}
                  disabled={!cameraReady || isLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Snap &amp; Ask</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Conversation Feed */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#0b1120]/60"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center py-8 space-y-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/15 text-amber-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="max-w-lg space-y-2">
                <h2 className="text-xl font-bold text-slate-50">
                  Kuch bhi poochiye — Text, Camera ya Live Voice se
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {host.name} can identify objects, read books or math problems
                  through your live camera, and answer any question with real-time
                  Google Search and voice replies.
                </p>
              </div>

              <div className="grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2 text-left">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSendMessage(q)}
                    className="rounded-xl border border-white/10 bg-[#162032] p-3.5 text-xs sm:text-sm text-slate-200 hover:border-amber-400/60 hover:bg-[#1c2940] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-xs font-medium text-slate-400">
                  {isUser ? 'You' : host.name}
                </span>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-amber-400 text-slate-950 font-medium'
                      : 'bg-[#162032] border border-white/10 text-slate-100'
                  }`}
                >
                  {msg.imageDataUrl && (
                    <img
                      src={msg.imageDataUrl}
                      alt="Captured camera frame"
                      className="mb-2.5 max-h-56 w-auto rounded-lg border border-black/15 object-cover"
                    />
                  )}
                  {msg.text}

                  {!isUser && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onSpeakText(msg.text)}
                        disabled={isSpeakingTts}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 disabled:opacity-50 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>
                          {isSpeakingTts ? 'Speaking...' : 'Listen to Answer'}
                        </span>
                      </button>

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          {msg.sources.slice(0, 3).map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-300 hover:underline truncate max-w-[180px]"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-2.5 text-sm text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              <span>{host.name} is analyzing and researching your answer...</span>
            </div>
          )}
        </div>

        {(errorMessage || cameraError) && (
          <div
            role="alert"
            className="mx-6 my-2 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200"
          >
            {cameraError || errorMessage}
          </div>
        )}

        {/* Attached Frame Preview */}
        {pendingImage && (
          <div className="border-t border-white/10 bg-[#111827] px-4 pt-3 flex items-center gap-3">
            <div className="relative">
              <img
                src={pendingImage.dataUrl}
                alt="Attached camera capture"
                className="h-16 w-24 rounded-lg border border-amber-400/50 object-cover"
              />
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Remove attached photo"
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 border border-white/20 text-slate-200 hover:bg-red-600 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Photo attached — type your question below or press Ask.
            </p>
          </div>
        )}

        {/* Question Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-white/10 bg-[#111827] p-4 flex items-center gap-2.5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleToggleCamera}
            title={cameraOpen ? 'Turn off live camera' : 'Open live camera'}
            aria-label={cameraOpen ? 'Turn off live camera' : 'Open live camera'}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              cameraOpen
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/15 bg-[#0b1120] text-slate-300 hover:text-amber-300 hover:border-amber-400/50'
            }`}
          >
            {cameraOpen ? (
              <VideoOff className="h-4 w-4" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload or take a photo"
            aria-label="Upload or take a photo"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#0b1120] text-slate-300 hover:text-amber-300 hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <ImagePlus className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              cameraOpen
                ? 'Camera live hai — iske baare mein kuch bhi poochein...'
                : 'Apna koi bhi sawal likhein... / Ask any question...'
            }
            className="flex-1 min-w-0 rounded-xl border border-white/15 bg-[#0b1120] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={isLoading || (!input.trim() && !pendingImage && !cameraOpen)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Ask</span>
          </button>
        </form>
      </section>
    </main>
  );
};
