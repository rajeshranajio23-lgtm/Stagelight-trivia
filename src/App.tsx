import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CURATED_TOPICS,
  DIFFICULTY_MULTIPLIERS,
  PRESET_HOSTS,
} from './data/hosts';
import {
  AgentMessage,
  AnswerRecord,
  AuthUser,
  CompletedGameSummary,
  Difficulty,
  GameState,
  GroundingSource,
  HostPersona,
  TriviaQuestion,
} from './types/trivia';
import { AuthGateView } from './components/AuthGateView';
import { TopBar, NavSection } from './components/TopBar';
import { HostSetupView } from './components/HostSetupView';
import { LiveStageView } from './components/LiveStageView';
import { GameOverView } from './components/GameOverView';
import { AgentView } from './components/AgentView';
import { MediaStudioView } from './components/MediaStudioView';
import { VoiceLoungeDrawer } from './components/VoiceLoungeDrawer';
import { RulesModal } from './components/RulesModal';
import { CapturedFrame } from './utils/camera';
import { soundFx } from './utils/soundFx';

const INITIAL_CUSTOM_HOST: HostPersona = {
  id: 'custom-host',
  name: 'Nova Sinclair',
  archetype: 'Custom AI Host',
  tagline: 'Dramatic, curious, and delightfully unpredictable.',
  description: 'A custom-tailored trivia host built to your exact specification.',
  voiceName: 'Zephyr',
  ttsStyle: 'Charismatic late-night quiz host, sharp timing, playful warmth',
  personalityPrompt:
    'You are Nova Sinclair, a charismatic, witty late-night quiz show host who loves unexpected trivia connections and dramatic countdowns.',
  portraitUrl: null,
  isCustom: true,
};

const TIMER_SECONDS = 25;

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [activeNav, setActiveNav] = useState<NavSection>('setup');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);

  // Host & Show Config
  const [customHost, setCustomHost] =
    useState<HostPersona>(INITIAL_CUSTOM_HOST);
  const [selectedHostId, setSelectedHostId] = useState<string>(
    PRESET_HOSTS[0].id
  );
  const [topic, setTopic] = useState<string>(CURATED_TOPICS[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [timedMode, setTimedMode] = useState<boolean>(true);
  const [autoTts, setAutoTts] = useState<boolean>(true);
  const [sfxMuted, setSfxMuted] = useState<boolean>(false);

  // Active Round State
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [roundSources, setRoundSources] = useState<GroundingSource[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [rawScore, setRawScore] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('stagelight_best_score');
      return saved ? Math.max(0, Number(saved) || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(TIMER_SECONDS);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [recentGames, setRecentGames] = useState<CompletedGameSummary[]>(() => {
    try {
      const saved = localStorage.getItem('stagelight_recent_games');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // AI Answer Agent State
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [agentLoading, setAgentLoading] = useState<boolean>(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentAutoSpeak, setAgentAutoSpeak] = useState<boolean>(false);

  // TTS Playback Management
  const [isSpeakingTts, setIsSpeakingTts] = useState<boolean>(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsRequestIdRef = useRef<number>(0);

  const selectedHost = useMemo(() => {
    if (selectedHostId === customHost.id) return customHost;
    return (
      PRESET_HOSTS.find((h) => h.id === selectedHostId) ?? PRESET_HOSTS[0]
    );
  }, [selectedHostId, customHost]);

  const stopHostAudio = useCallback(() => {
    ttsRequestIdRef.current += 1;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    setIsSpeakingTts(false);
  }, []);

  const handleUnauthorized = useCallback(() => {
    stopHostAudio();
    setVoiceDrawerOpen(false);
    setAuthToken(null);
    setAuthUser(null);
    setAuthNotice('Your session expired. Please sign in again.');
  }, [stopHostAudio]);

  const handleSignOut = useCallback(async () => {
    const tokenToRevoke = authToken;
    stopHostAudio();
    setVoiceDrawerOpen(false);
    setAuthToken(null);
    setAuthUser(null);
    setAuthNotice(null);
    setGameState('TITLE_MENU');
    setActiveNav('setup');
    setAgentMessages([]);
    if (tokenToRevoke) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
  }, [authToken, stopHostAudio]);

  const speakWithHost = useCallback(
    async (text: string, isManual = false) => {
      if (!text.trim() || !authToken) return;
      stopHostAudio();
      setTtsError(null);
      const reqId = ttsRequestIdRef.current;
      setIsSpeakingTts(true);

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            text,
            voiceName: selectedHost.voiceName,
            style: selectedHost.ttsStyle,
          }),
        });
        if (res.status === 401) {
          setIsSpeakingTts(false);
          handleUnauthorized();
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          if (isManual) {
            setTtsError(data.error || 'Could not play host voice.');
          }
          setIsSpeakingTts(false);
          return;
        }
        if (reqId !== ttsRequestIdRef.current || !data.audioBase64) {
          setIsSpeakingTts(false);
          return;
        }
        const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
        activeAudioRef.current = audio;
        audio.onended = () => {
          if (reqId === ttsRequestIdRef.current) {
            setIsSpeakingTts(false);
          }
        };
        audio.onerror = () => {
          if (reqId === ttsRequestIdRef.current) {
            setIsSpeakingTts(false);
          }
        };
        await audio.play();
      } catch (err) {
        if (reqId === ttsRequestIdRef.current) {
          if (isManual) {
            setTtsError(
              err instanceof Error ? err.message : 'Host voice unavailable.'
            );
          }
          setIsSpeakingTts(false);
        }
      }
    },
    [
      authToken,
      selectedHost.voiceName,
      selectedHost.ttsStyle,
      stopHostAudio,
      handleUnauthorized,
    ]
  );

  // Sync SFX mute
  useEffect(() => {
    soundFx.setMuted(sfxMuted);
  }, [sfxMuted]);

  const handleSelectAnswer = useCallback(
    (optionIndex: number | null) => {
      if (gameState !== 'PLAYING') return;
      const currentQ = questions[currentIndex];
      if (!currentQ) return;

      soundFx.playLockIn();
      const isCorrect =
        optionIndex !== null && optionIndex === currentQ.correctIndex;

      const multiplier = DIFFICULTY_MULTIPLIERS[difficulty];
      let rawPoints = 0;
      let basePoints = 0;
      let speedBonus = 0;
      let streakBonus = 0;
      let nextStreak = 0;
      if (isCorrect) {
        basePoints = 100;
        speedBonus = timedMode ? timeRemaining * 2 : 20;
        streakBonus = streak * 25;
        rawPoints = basePoints + speedBonus + streakBonus;
        nextStreak = streak + 1;
        setTimeout(() => soundFx.playCorrect(), 120);
      } else {
        setTimeout(() => soundFx.playIncorrect(), 120);
      }

      const nextRawScore = rawScore + rawPoints;
      const nextScore = Math.round(nextRawScore * multiplier);
      const pointsEarned = nextScore - score;

      setSelectedOption(optionIndex);
      setRawScore(nextRawScore);
      setScore(nextScore);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        try {
          localStorage.setItem('stagelight_best_score', String(nextScore));
        } catch {
          // Ignore storage errors
        }
      }
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));

      const record: AnswerRecord = {
        questionId: currentQ.id,
        question: currentQ.question,
        options: currentQ.options,
        selectedIndex: optionIndex,
        correctIndex: currentQ.correctIndex,
        isCorrect,
        pointsEarned,
        rawPoints,
        multiplier,
        basePoints,
        speedBonus,
        streakBonus,
        timeRemaining,
        explanation: currentQ.explanation,
      };
      setRecords((prev) => [...prev, record]);
      setGameState('ROUND_REVEAL');

      if (autoTts) {
        const quip = isCorrect
          ? currentQ.hostCorrectQuip
          : currentQ.hostWrongQuip;
        const spokenReveal = `${quip} ${currentQ.explanation}`;
        speakWithHost(spokenReveal);
      }
    },
    [
      gameState,
      questions,
      currentIndex,
      difficulty,
      timedMode,
      timeRemaining,
      streak,
      rawScore,
      score,
      bestScore,
      autoTts,
      speakWithHost,
    ]
  );

  // Countdown Timer during active question
  useEffect(() => {
    if (
      gameState !== 'PLAYING' ||
      !timedMode ||
      activeNav !== 'stage' ||
      voiceDrawerOpen
    ) {
      return;
    }

    if (timeRemaining <= 0) {
      handleSelectAnswer(null);
      return;
    }

    const timer = window.setInterval(() => {
      setTimeRemaining((t) => t - 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    gameState,
    timedMode,
    timeRemaining,
    activeNav,
    voiceDrawerOpen,
    handleSelectAnswer,
  ]);

  const startNewGame = async () => {
    if (!topic.trim() || gameState === 'GENERATING' || !authToken) return;
    stopHostAudio();
    setErrorMessage(null);
    if (activeNav === 'lounge') {
      setActiveNav('setup');
    }
    setGameState('GENERATING');

    try {
      const res = await fetch('/api/trivia/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          topic: topic.trim(),
          difficulty,
          count: questionCount,
          hostName: selectedHost.name,
          hostPersonality: selectedHost.personalityPrompt,
        }),
      });
      if (res.status === 401) {
        setGameState('TITLE_MENU');
        handleUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate trivia questions.');
      }

      const loadedQuestions: TriviaQuestion[] = data.questions || [];
      setQuestions(loadedQuestions);
      setRoundSources(data.sources || []);
      setCurrentIndex(0);
      setSelectedOption(null);
      setRawScore(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setRecords([]);
      setTimeRemaining(TIMER_SECONDS);
      setGameState('PLAYING');
      setActiveNav('stage');

      if (autoTts && loadedQuestions[0]) {
        const firstQ = loadedQuestions[0];
        speakWithHost(`${firstQ.hostIntro} ${firstQ.question}`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to start trivia show.'
      );
      setGameState('TITLE_MENU');
    }
  };

  const handleNextQuestion = () => {
    stopHostAudio();
    setTtsError(null);
    const nextIdx = currentIndex + 1;
    if (nextIdx >= questions.length) {
      const summary: CompletedGameSummary = {
        id: `game-${Date.now()}`,
        topic,
        difficulty,
        hostName: selectedHost.name,
        score,
        correctCount: records.filter((r) => r.isCorrect).length,
        totalCount: questions.length,
        bestStreak,
        playedAt: Date.now(),
      };
      setRecentGames((prev) => {
        const updated = [summary, ...prev].slice(0, 6);
        try {
          localStorage.setItem(
            'stagelight_recent_games',
            JSON.stringify(updated)
          );
        } catch {
          // Ignore storage errors
        }
        return updated;
      });
      setGameState('GAME_OVER');
      soundFx.playFinale();
      return;
    }

    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setTimeRemaining(TIMER_SECONDS);
    setGameState('PLAYING');

    if (autoTts && questions[nextIdx]) {
      const nextQ = questions[nextIdx];
      speakWithHost(`${nextQ.hostIntro} ${nextQ.question}`);
    }
  };

  const handleReplayHostVoice = () => {
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    if (gameState === 'ROUND_REVEAL') {
      const last = records[records.length - 1];
      const quip = last?.isCorrect
        ? currentQ.hostCorrectQuip
        : currentQ.hostWrongQuip;
      speakWithHost(`${quip} ${currentQ.explanation}`, true);
    } else {
      speakWithHost(`${currentQ.hostIntro} ${currentQ.question}`, true);
    }
  };

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    if (section !== 'stage') {
      stopHostAudio();
    }
  };

  const hasActiveGame =
    gameState === 'PLAYING' ||
    gameState === 'ROUND_REVEAL' ||
    gameState === 'GAME_OVER';

  const currentQuestion = questions[currentIndex];
  const liveGameContext = useMemo(() => {
    if (gameState === 'PLAYING' && currentQuestion) {
      return `Topic: ${topic}. Difficulty: ${difficulty}. Score: ${score} pts. Streak: ${streak}. Active Question ${currentIndex + 1}/${questions.length}: "${currentQuestion.question}". Options: ${currentQuestion.options.join(' | ')}. Official answer (DO NOT REVEAL while question is active): "${currentQuestion.options[currentQuestion.correctIndex]}".`;
    }
    if (gameState === 'ROUND_REVEAL' && currentQuestion) {
      return `Topic: ${topic}. Score: ${score} pts. Just finished Question ${currentIndex + 1}/${questions.length}: "${currentQuestion.question}". Correct answer was "${currentQuestion.options[currentQuestion.correctIndex]}". Explanation: ${currentQuestion.explanation}`;
    }
    if (gameState === 'GAME_OVER') {
      const correctCount = records.filter((r) => r.isCorrect).length;
      return `Show just ended! Topic: ${topic}. Final Score: ${score} pts. Answered ${correctCount}/${records.length} correctly. Best streak: ${bestStreak}.`;
    }
    return `Pre-show lounge. Selected topic: ${topic} (${difficulty}). Ready to chat or warm up with quick trivia.`;
  }, [
    gameState,
    currentQuestion,
    topic,
    difficulty,
    score,
    streak,
    currentIndex,
    questions.length,
    records,
    bestStreak,
  ]);

  const handleSendAgentMessage = useCallback(
    async (text: string, image?: CapturedFrame) => {
      const trimmed = text.trim();
      if ((!trimmed && !image) || agentLoading || !authToken) return;

      const userMsg: AgentMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: trimmed || 'What is shown in this camera frame?',
        imageDataUrl: image?.dataUrl,
        imageBase64: image?.base64,
        imageMimeType: image?.mimeType,
        timestamp: Date.now(),
      };
      const nextHistory = [...agentMessages, userMsg];
      setAgentMessages(nextHistory);
      setAgentLoading(true);
      setAgentError(null);

      try {
        // Include up to the 2 most recent images in history to keep payloads fast
        let remainingImages = 2;
        const payloadMessages = [...nextHistory]
          .reverse()
          .map((m) => {
            let includeImg = false;
            if (m.imageBase64 && remainingImages > 0) {
              includeImg = true;
              remainingImages -= 1;
            }
            return {
              role: m.role,
              text: m.text,
              ...(includeImg
                ? {
                    imageBase64: m.imageBase64,
                    imageMimeType: m.imageMimeType || 'image/jpeg',
                  }
                : {}),
            };
          })
          .reverse();

        const res = await fetch('/api/agent/ask', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            messages: payloadMessages,
            hostName: selectedHost.name,
            hostPersonality: selectedHost.personalityPrompt,
            gameContext: liveGameContext,
          }),
        });
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not get an answer from the AI Agent.');
        }

        const replyText: string =
          data.reply || 'No response received. Please try asking again.';
        const modelMsg: AgentMessage = {
          id: `model-${Date.now()}`,
          role: 'model',
          text: replyText,
          sources: Array.isArray(data.sources) ? data.sources : [],
          timestamp: Date.now(),
        };
        setAgentMessages((prev) => [...prev, modelMsg]);

        if (agentAutoSpeak) {
          speakWithHost(replyText, false);
        }
      } catch (err) {
        setAgentError(
          err instanceof Error
            ? err.message
            : 'Unable to reach AI Agent right now.'
        );
      } finally {
        setAgentLoading(false);
      }
    },
    [
      authToken,
      agentLoading,
      agentMessages,
      selectedHost.name,
      selectedHost.personalityPrompt,
      liveGameContext,
      agentAutoSpeak,
      speakWithHost,
      handleUnauthorized,
    ]
  );

  const handleAskAgentFromStage = useCallback(
    (questionText: string) => {
      stopHostAudio();
      setActiveNav('agent');
      void handleSendAgentMessage(questionText);
    },
    [stopHostAudio, handleSendAgentMessage]
  );

  if (!authToken || !authUser) {
    return (
      <AuthGateView
        externalNotice={authNotice}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
          setAuthNotice(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0b1120] text-slate-100">
      <TopBar
        activeSection={activeNav}
        hasActiveGame={hasActiveGame}
        user={authUser}
        onNavigate={handleNavigate}
        onOpenRules={() => setRulesOpen(true)}
        onPrimaryAction={() => {
          if (hasActiveGame) {
            stopHostAudio();
            setGameState('TITLE_MENU');
            setActiveNav('setup');
          } else {
            startNewGame();
          }
        }}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex-1">
        {activeNav === 'lounge' && (
          <VoiceLoungeDrawer
            isOpen={true}
            isStandalone={true}
            host={selectedHost}
            gameContext={liveGameContext}
            authToken={authToken}
            onUnauthorized={handleUnauthorized}
            onBackToSetup={() => setActiveNav('setup')}
          />
        )}

        {activeNav === 'setup' && (
          <HostSetupView
            selectedHost={selectedHost}
            customHost={customHost}
            topic={topic}
            difficulty={difficulty}
            questionCount={questionCount}
            timedMode={timedMode}
            autoTts={autoTts}
            bestScore={bestScore}
            recentGames={recentGames}
            isGenerating={gameState === 'GENERATING'}
            errorMessage={errorMessage}
            onSelectHost={(host) => setSelectedHostId(host.id)}
            onUpdateCustomHost={(updated) => {
              setCustomHost(updated);
              setSelectedHostId(updated.id);
            }}
            onChangeTopic={setTopic}
            onChangeDifficulty={setDifficulty}
            onChangeCount={setQuestionCount}
            onChangeTimedMode={setTimedMode}
            onChangeAutoTts={setAutoTts}
            onClearHistory={() => {
              setRecentGames([]);
              try {
                localStorage.removeItem('stagelight_recent_games');
              } catch {
                // Ignore storage errors
              }
            }}
            authToken={authToken}
            onUnauthorized={handleUnauthorized}
            onStartGame={startNewGame}
            onOpenVoiceLounge={() => handleNavigate('lounge')}
            onOpenAgent={() => handleNavigate('agent')}
            onOpenStudio={() => handleNavigate('studio')}
          />
        )}

        {activeNav === 'studio' && (
          <MediaStudioView
            authToken={authToken}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeNav === 'agent' && (
          <AgentView
            host={selectedHost}
            messages={agentMessages}
            isLoading={agentLoading}
            errorMessage={agentError}
            autoSpeak={agentAutoSpeak}
            isSpeakingTts={isSpeakingTts}
            onToggleAutoSpeak={() => {
              if (agentAutoSpeak) stopHostAudio();
              setAgentAutoSpeak((v) => !v);
            }}
            onSendMessage={handleSendAgentMessage}
            onClearMessages={() => {
              stopHostAudio();
              setAgentMessages([]);
              setAgentError(null);
            }}
            onSpeakText={(text) => speakWithHost(text, true)}
            onOpenVoiceLounge={() => {
              stopHostAudio();
              setActiveNav('lounge');
            }}
          />
        )}

        {activeNav === 'stage' &&
          (gameState === 'PLAYING' || gameState === 'ROUND_REVEAL') && (
            <LiveStageView
              host={selectedHost}
              topic={topic}
              difficulty={difficulty}
              questions={questions}
              currentIndex={currentIndex}
              score={score}
              bestScore={bestScore}
              streak={streak}
              timedMode={timedMode}
              timeRemaining={timeRemaining}
              selectedOption={selectedOption}
              isRevealed={gameState === 'ROUND_REVEAL'}
              isSpeakingTts={isSpeakingTts}
              ttsError={ttsError}
              autoTts={autoTts}
              sfxMuted={sfxMuted}
              lastAnswerRecord={records[records.length - 1] ?? null}
              authToken={authToken}
              onUnauthorized={handleUnauthorized}
              onSelectAnswer={handleSelectAnswer}
              onNextQuestion={handleNextQuestion}
              onReplayHostVoice={handleReplayHostVoice}
              onToggleAutoTts={() => {
                if (autoTts) stopHostAudio();
                setAutoTts((v) => !v);
              }}
              onToggleSfxMute={() => setSfxMuted((m) => !m)}
              onOpenVoiceLounge={() => {
                stopHostAudio();
                setVoiceDrawerOpen(true);
              }}
              onSpeakText={(text) => speakWithHost(text, true)}
              onAskAgent={handleAskAgentFromStage}
            />
          )}

        {activeNav === 'stage' && gameState === 'GAME_OVER' && (
          <GameOverView
            host={selectedHost}
            topic={topic}
            difficulty={difficulty}
            rawScore={rawScore}
            score={score}
            bestScore={bestScore}
            bestStreak={bestStreak}
            records={records}
            sources={roundSources}
            isSpeakingTts={isSpeakingTts}
            onSpeakSummary={(text) => speakWithHost(text, true)}
            onOpenVoiceLounge={() => {
              stopHostAudio();
              setVoiceDrawerOpen(true);
            }}
            onPlayAgain={startNewGame}
            onChangeSetup={() => {
              stopHostAudio();
              setGameState('TITLE_MENU');
              setActiveNav('setup');
            }}
          />
        )}
      </div>

      {/* Quiet Studio Footer (provides mobile navigation access too) */}
      <footer className="border-t border-white/10 bg-[#0b1120] py-5">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-400">
          <span>
            Stagelight Trivia · Signed in as{' '}
            <span className="text-slate-200 font-medium">
              {authUser.identifier}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('setup')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Host Setup
            </button>
            {hasActiveGame && (
              <button
                type="button"
                onClick={() => handleNavigate('stage')}
                className="hover:text-slate-200 transition-colors cursor-pointer"
              >
                Live Stage
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('agent')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              AI Agent
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('studio')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Media Studio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('lounge')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Voice Lounge
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              How to Play
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </footer>

      {/* Slide-over Live Voice Drawer during gameplay */}
      <VoiceLoungeDrawer
        isOpen={voiceDrawerOpen && activeNav !== 'lounge'}
        host={selectedHost}
        gameContext={liveGameContext}
        authToken={authToken}
        onUnauthorized={handleUnauthorized}
        onClose={() => setVoiceDrawerOpen(false)}
      />

      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
