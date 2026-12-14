import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(candidate);
}

interface GroundingChunkLike {
  web?: {
    uri?: string;
    title?: string;
  };
}

function extractGroundingSources(
  chunks: GroundingChunkLike[] | undefined
): { title: string; uri: string }[] {
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: { title: string; uri: string }[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title || uri;
    if (uri && title && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title, uri });
    }
  }
  return sources.slice(0, 8);
}

const VALID_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

function parseGeminiErrorDetails(err: unknown): {
  code: number;
  status: string;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let code =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 0;
  let status = '';
  let message = raw;

  try {
    const parsed = JSON.parse(raw) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error) {
      code = parsed.error.code ?? code;
      status = parsed.error.status ?? '';
      message = parsed.error.message || raw;
    }
  } catch {
    // Raw message is not JSON
  }

  return { code, status, message };
}

function isQuotaError(err: unknown): boolean {
  const { code, status, message } = parseGeminiErrorDetails(err);
  return (
    code === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    message.includes('RESOURCE_EXHAUSTED')
  );
}

function getGeminiHttpStatus(err: unknown): number {
  const { code, status } = parseGeminiErrorDetails(err);
  if (code === 429 || status === 'RESOURCE_EXHAUSTED') return 429;
  if (code === 503 || status === 'UNAVAILABLE') return 503;
  if (code === 403 || status === 'PERMISSION_DENIED') return 403;
  if (code === 400 || status === 'API_KEY_INVALID') return 400;
  return 500;
}

function formatGeminiError(err: unknown, fallback: string): string {
  const { code, status, message } = parseGeminiErrorDetails(err);

  if (code === 429 || status === 'RESOURCE_EXHAUSTED') {
    return 'Gemini API quota or rate limit reached. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.';
  }
  if (
    code === 403 ||
    code === 400 ||
    status === 'PERMISSION_DENIED' ||
    status === 'API_KEY_INVALID'
  ) {
    if (
      message.toLowerCase().includes('api key') ||
      status === 'PERMISSION_DENIED'
    ) {
      return 'Gemini API authentication error. Please verify your API key in Settings > Secrets.';
    }
  }

  return message || fallback;
}

async function withBackoff<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const { code, status } = parseGeminiErrorDetails(err);
      const retryable =
        code === 429 ||
        code === 503 ||
        status === 'RESOURCE_EXHAUSTED' ||
        status === 'UNAVAILABLE';
      if (!retryable || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
    }
  }
  throw lastError;
}

type IdentifierType = 'email' | 'phone';

interface StoredUser {
  id: string;
  name: string;
  identifierType: IdentifierType;
  identifier: string;
  salt: string;
  passwordHash: string;
  createdAt: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authSid?: string;
}

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24;
const AUTH_DATA_DIR = path.resolve(__dirname, 'server-data');
const USERS_FILE = path.resolve(AUTH_DATA_DIR, 'users.json');
const revokedSessionIds = new Set<string>();
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function loadUsers(): StoredUser[] {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]): void {
  if (!fs.existsSync(AUTH_DATA_DIR)) {
    fs.mkdirSync(AUTH_DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = path.resolve(AUTH_DATA_DIR, `users.${process.pid}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, USERS_FILE);
}

function normalizeIdentifier(
  rawType: unknown,
  rawValue: unknown
): { identifierType: IdentifierType; identifier: string } | null {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();

  const type: IdentifierType =
    rawType === 'phone'
      ? 'phone'
      : rawType === 'email'
        ? 'email'
        : trimmed.includes('@')
          ? 'email'
          : 'phone';

  if (type === 'email') {
    const email = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
      return null;
    }
    return { identifierType: 'email', identifier: email };
  }

  const compact = trimmed.replace(/[\s\-().]/g, '');
  const hasPlus = compact.startsWith('+');
  const digits = hasPlus ? compact.slice(1) : compact;
  if (!/^\d{10,15}$/.test(digits)) {
    return null;
  }
  return {
    identifierType: 'phone',
    identifier: hasPlus ? `+${digits}` : digits,
  };
}

function hashPassword(password: string): { salt: string; passwordHash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash };
}

function verifyPassword(
  password: string,
  salt: string,
  storedHashHex: string
): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(storedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function createSessionToken(user: StoredUser): string {
  const payload = {
    uid: user.id,
    sid: crypto.randomUUID(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(
  token: string | undefined | null
): { user: StoredUser; sid: string } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (
    actualSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(actualSig, expectedSig)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { uid?: string; sid?: string; exp?: number };
    if (
      !payload.uid ||
      !payload.sid ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Date.now() ||
      revokedSessionIds.has(payload.sid)
    ) {
      return null;
    }

    const users = loadUsers();
    const user = users.find((u) => u.id === payload.uid);
    if (!user) return null;
    return { user, sid: payload.sid };
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    identifierType: user.identifierType,
    identifier: user.identifier,
  };
}

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 25) {
    return false;
  }
  entry.count += 1;
  return true;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({
      error:
        'Access restricted. Please sign in with your email or phone number.',
    });
    return;
  }

  req.authUser = verified.user;
  req.authSid = verified.sid;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 0. Email / Phone Number Authentication
  app.post('/api/auth/register', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many authentication attempts. Please wait a few minutes.',
      });
      return;
    }

    const { identifierType, identifier, name, password } = req.body ?? {};
    const normalized = normalizeIdentifier(identifierType, identifier);
    if (!normalized) {
      res.status(400).json({
        error:
          identifierType === 'phone'
            ? 'Please enter a valid 10 to 15 digit phone number.'
            : 'Please enter a valid email address.',
      });
      return;
    }

    if (
      typeof password !== 'string' ||
      password.length < 6 ||
      password.length > 128
    ) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const cleanName =
      typeof name === 'string' && name.trim().length > 0
        ? name.trim().slice(0, 60)
        : normalized.identifierType === 'email'
          ? normalized.identifier.split('@')[0]
          : `Player ${normalized.identifier.slice(-4)}`;

    const users = loadUsers();
    const exists = users.some(
      (u) =>
        u.identifierType === normalized.identifierType &&
        u.identifier === normalized.identifier
    );
    if (exists) {
      res.status(409).json({
        error:
          normalized.identifierType === 'email'
            ? 'This email is already registered. Please sign in instead.'
            : 'This phone number is already registered. Please sign in instead.',
      });
      return;
    }

    const { salt, passwordHash } = hashPassword(password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: cleanName,
      identifierType: normalized.identifierType,
      identifier: normalized.identifier,
      salt,
      passwordHash,
      createdAt: Date.now(),
    };

    users.push(newUser);
    saveUsers(users);

    const token = createSessionToken(newUser);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many login attempts. Please wait a few minutes.',
      });
      return;
    }

    const { identifierType, identifier, password } = req.body ?? {};
    const normalized = normalizeIdentifier(identifierType, identifier);
    if (!normalized || typeof password !== 'string' || password.length === 0) {
      res.status(400).json({
        error: 'Please enter a valid email or phone number and password.',
      });
      return;
    }

    const users = loadUsers();
    const user = users.find(
      (u) =>
        u.identifierType === normalized.identifierType &&
        u.identifier === normalized.identifier
    );

    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      res.status(401).json({
        error: 'Invalid email/phone number or password.',
      });
      return;
    }

    const token = createSessionToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  app.post(
    '/api/auth/logout',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      if (req.authSid) {
        revokedSessionIds.add(req.authSid);
      }
      res.json({ ok: true });
    }
  );

  // 1. Generate Grounded Trivia Round using gemini-4-hydrogen + Google Search
  app.post('/api/trivia/generate', requireAuth, async (req, res) => {
    try {
      const {
        topic = 'World History & Science',
        difficulty = 'Medium',
        count = 5,
        hostName = 'Arthur Pendelton',
        hostPersonality = 'Witty British quizmaster',
      } = req.body ?? {};

      const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);
      const ai = getAiClient();

      const TRIVIA_RESPONSE_SCHEMA = {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                category: { type: Type.STRING },
                explanation: { type: Type.STRING },
                hostIntro: { type: Type.STRING },
                hostCorrectQuip: { type: Type.STRING },
                hostWrongQuip: { type: Type.STRING },
                funFact: { type: Type.STRING },
              },
              required: [
                'question',
                'options',
                'correctIndex',
                'explanation',
                'hostIntro',
                'hostCorrectQuip',
                'hostWrongQuip',
              ],
            },
          },
        },
        required: ['questions'],
      };

      const basePrompt = `Create ${safeCount} original, fact-checked multiple-choice trivia questions about "${topic}" at "${difficulty}" difficulty.
Ensure every factual claim, date, record, winner, or scientific detail is accurate and up to date as of late 2026.

You are writing scripts for the trivia show host: ${hostName}.
Host personality: ${hostPersonality}

Rules:
- Each question MUST have exactly 4 distinct options and a valid correctIndex (0, 1, 2, or 3).
- Vary correctIndex across questions so they are not all 0.
- Keep explanation concise (1-2 sentences), hostIntro 1 crisp sentence, hostCorrectQuip 1 lively sentence, hostWrongQuip 1 lively teasing/encouraging sentence, and funFact 1 surprising bonus detail.
- Make hostIntro, hostCorrectQuip, and hostWrongQuip unmistakably reflect ${hostName}'s personality and speaking style.`;

      let rawText = '';
      let groundingChunks: GroundingChunkLike[] | undefined;

      // Attempt 1: Single-pass gemini-4-hydrogen with Google Search + JSON Schema
      try {
        const directResponse = await withBackoff(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: basePrompt,
            config: {
              tools: [{ googleSearch: {} }],
              responseMimeType: 'application/json',
              responseSchema: TRIVIA_RESPONSE_SCHEMA,
              systemInstruction:
                'You are an expert trivia show writer and fact-checker. Ground facts with Google Search and output valid JSON matching the schema.',
            },
          })
        );
        const candidate0 = directResponse.candidates?.[0];
        if (
          directResponse.text?.trim() &&
          candidate0?.finishReason !== 'MALFORMED_FUNCTION_CALL'
        ) {
          rawText = directResponse.text;
          groundingChunks = candidate0?.groundingMetadata
            ?.groundingChunks as GroundingChunkLike[] | undefined;
        }
      } catch (err) {
        if (!isQuotaError(err)) {
          console.warn(
            'Single-pass Search+JSON trivia attempt fell back to 2-step:',
            err instanceof Error ? err.message : err
          );
        } else {
          // If quota error on search, fall through to non-search schema generation below
          groundingChunks = undefined;
        }
      }

      // Attempt 2: 2-Step Grounding (Search prose first -> Structured JSON formatting)
      if (!rawText.trim()) {
        let researchNotes = '';
        try {
          const searchRes = await withBackoff(() =>
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Research ${safeCount} verified, interesting trivia facts about "${topic}" suitable for ${difficulty} difficulty as of late 2026. For each fact, note the exact question angle, the verified answer, 3 plausible wrong distractors, and a short explanation.`,
              config: {
                tools: [{ googleSearch: {} }],
              },
            })
          );
          researchNotes = searchRes.text?.trim() ?? '';
          groundingChunks = searchRes.candidates?.[0]?.groundingMetadata
            ?.groundingChunks as GroundingChunkLike[] | undefined;
        } catch (searchErr) {
          if (!isQuotaError(searchErr)) {
            console.warn(
              'Search research step skipped:',
              searchErr instanceof Error ? searchErr.message : searchErr
            );
          }
        }

        const formatPrompt = researchNotes
          ? `${basePrompt}\n\nUse these verified research notes:\n${researchNotes}`
          : basePrompt;

        const jsonRes = await withBackoff(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: formatPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: TRIVIA_RESPONSE_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction:
                'You are an expert trivia show writer. Return strictly valid JSON matching the requested schema.',
            },
          })
        );
        rawText = jsonRes.text ?? '';
      }

      const parsed = extractJsonFromText(rawText) as {
        questions?: Array<{
          id?: string;
          question?: string;
          options?: string[];
          correctIndex?: number;
          category?: string;
          explanation?: string;
          hostIntro?: string;
          hostCorrectQuip?: string;
          hostWrongQuip?: string;
          funFact?: string;
        }>;
      };

      const roundSources = extractGroundingSources(groundingChunks);

      const questions = (parsed.questions ?? [])
        .filter(
          (q) =>
            q &&
            typeof q.question === 'string' &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            typeof q.correctIndex === 'number' &&
            q.correctIndex >= 0 &&
            q.correctIndex <= 3
        )
        .slice(0, safeCount)
        .map((q, idx) => ({
          id: q.id || `q-${idx + 1}`,
          question: q.question!.trim(),
          options: [
            String(q.options![0]),
            String(q.options![1]),
            String(q.options![2]),
            String(q.options![3]),
          ] as [string, string, string, string],
          correctIndex: q.correctIndex!,
          category: q.category || topic,
          explanation: q.explanation || '',
          hostIntro: q.hostIntro || 'Here is your next question.',
          hostCorrectQuip: q.hostCorrectQuip || 'Spot on!',
          hostWrongQuip: q.hostWrongQuip || 'Not quite that one.',
          funFact: q.funFact || '',
          sources: roundSources,
        }));

      if (questions.length === 0) {
        res.status(502).json({
          error:
            'Could not parse generated trivia questions. Please try again.',
        });
        return;
      }

      res.json({
        questions,
        sources: roundSources,
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(err, 'Failed to generate trivia round.');
      if (status === 429) {
        console.warn('Trivia generate quota/rate limit:', message);
      } else {
        console.error('Trivia generate error:', err);
      }
      res.status(status).json({ error: message });
    }
  });

  // 2. Real-Time Google Search Fact-Check / Host Follow-up
  app.post('/api/trivia/factcheck', requireAuth, async (req, res) => {
    try {
      const {
        question,
        correctAnswer,
        userPrompt,
        hostName = 'Arthur Pendelton',
        hostPersonality = 'Witty British quizmaster',
      } = req.body ?? {};

      if (!question || !userPrompt) {
        res.status(400).json({ error: 'Question and prompt are required.' });
        return;
      }

      const ai = getAiClient();
      const factPrompt = `Trivia Question: "${question}"
Official Answer: "${correctAnswer ?? ''}"
Contestant's question/challenge: "${userPrompt}"

Respond in 2-4 concise, conversational sentences in the voice of ${hostName} (${hostPersonality}). Verify the details using Google Search.`;

      let response;
      try {
        response = await withBackoff(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: factPrompt,
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          })
        );
      } catch (searchErr) {
        if (!isQuotaError(searchErr)) {
          throw searchErr;
        }
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: factPrompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata
        ?.groundingChunks as GroundingChunkLike[] | undefined;
      const sources = extractGroundingSources(groundingChunks);

      res.json({
        reply: response.text ?? 'Let me double-check the studio cards on that.',
        sources,
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(err, 'Fact-check request failed.');
      if (status === 429) {
        console.warn('Fact-check quota/rate limit:', message);
      } else {
        console.error('Fact-check error:', err);
      }
      res.status(status).json({ error: message });
    }
  });

  // 2b. Universal AI Q&A Agent using gemini-4-hydrogen + Google Search
  app.post('/api/agent/ask', requireAuth, async (req, res) => {
    try {
      const {
        messages,
        hostName = 'Arthur Pendelton',
        hostPersonality = 'Witty British quizmaster',
        gameContext = '',
      } = req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'At least one message is required.' });
        return;
      }

      const safeContents = messages
        .filter(
          (m: { role?: string; text?: string; imageBase64?: string }) =>
            m &&
            (m.role === 'user' || m.role === 'model') &&
            ((typeof m.text === 'string' && m.text.trim().length > 0) ||
              (typeof m.imageBase64 === 'string' && m.imageBase64.length > 0))
        )
        .slice(-16)
        .map(
          (m: {
            role: 'user' | 'model';
            text?: string;
            imageBase64?: string;
            imageMimeType?: string;
          }) => {
            const parts: Array<
              | { text: string }
              | { inlineData: { mimeType: string; data: string } }
            > = [];
            if (typeof m.imageBase64 === 'string' && m.imageBase64.trim()) {
              const cleanedBase64 = m.imageBase64.replace(
                /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
                ''
              );
              const safeMime =
                typeof m.imageMimeType === 'string' &&
                m.imageMimeType.startsWith('image/')
                  ? m.imageMimeType
                  : 'image/jpeg';
              parts.push({
                inlineData: {
                  mimeType: safeMime,
                  data: cleanedBase64,
                },
              });
            }
            const promptText =
              typeof m.text === 'string' && m.text.trim()
                ? m.text.trim()
                : 'What is shown in this image? Explain clearly.';
            parts.push({ text: promptText });
            return {
              role: m.role,
              parts,
            };
          }
        );

      if (safeContents.length === 0) {
        res.status(400).json({ error: 'Message text or image is required.' });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = `You are ${hostName}, an intelligent, accurate, and versatile AI Question-Answering Agent inside Stagelight Trivia.
Personality: ${hostPersonality}
${gameContext ? `Current show context: ${gameContext}` : ''}

Your mission:
- Answer ANY question the user asks completely, clearly, and accurately—covering general knowledge, science, history, current events, math, coding, everyday queries, or trivia questions.
- When an image or live camera frame is provided, carefully inspect everything visible in the image (objects, handwritten or printed questions, math problems, screens, products, plants, landmarks, text) and answer directly based on what you see.
- Always respond in the SAME language and style the user uses (for example, if they ask in Hindi or Hinglish, reply naturally in Hindi or Hinglish; if they ask in English, reply in English).
- Use Google Search whenever up-to-date facts, dates, or current information are needed.
- Keep answers direct, well-structured, and easy to read (or listen to via text-to-speech).`;

      let response;
      try {
        response = await withBackoff(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: safeContents,
            config: {
              tools: [{ googleSearch: {} }],
              systemInstruction,
            },
          })
        );
      } catch (searchErr) {
        if (!isQuotaError(searchErr)) {
          throw searchErr;
        }
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: safeContents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction,
          },
        });
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata
        ?.groundingChunks as GroundingChunkLike[] | undefined;
      const sources = extractGroundingSources(groundingChunks);

      res.json({
        reply:
          response.text?.trim() ||
          'I could not generate an answer right now. Please try rephrasing your question.',
        sources,
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(err, 'AI Agent request failed.');
      if (status === 429) {
        console.warn('AI Agent quota/rate limit:', message);
      } else {
        console.error('AI Agent error:', err);
      }
      res.status(status).json({ error: message });
    }
  });

  // 2c. AI Photo & Video Developing Recipe via gemini-4-hydrogen
  app.post('/api/studio/suggest', requireAuth, async (req, res) => {
    try {
      const {
        mediaType = 'photo',
        prompt = '',
        imageBase64 = '',
        imageMimeType = 'image/jpeg',
      } = req.body ?? {};

      if (typeof prompt !== 'string' || !prompt.trim()) {
        res
          .status(400)
          .json({ error: 'Please describe how you want to develop or edit it.' });
        return;
      }

      const ai = getAiClient();
      const STUDIO_SCHEMA = {
        type: Type.OBJECT,
        properties: {
          presetName: { type: Type.STRING },
          brightness: { type: Type.INTEGER },
          contrast: { type: Type.INTEGER },
          saturation: { type: Type.INTEGER },
          warmth: { type: Type.INTEGER },
          fade: { type: Type.INTEGER },
          vignette: { type: Type.INTEGER },
          sepia: { type: Type.INTEGER },
          grayscale: { type: Type.INTEGER },
          blur: { type: Type.INTEGER },
          effect: { type: Type.STRING },
          beatEffect: { type: Type.STRING },
          bgMode: { type: Type.STRING },
          playbackRate: { type: Type.NUMBER },
          muted: { type: Type.BOOLEAN },
          overlayText: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: [
          'presetName',
          'brightness',
          'contrast',
          'saturation',
          'warmth',
          'fade',
          'vignette',
          'sepia',
          'grayscale',
          'blur',
          'effect',
          'beatEffect',
          'bgMode',
          'playbackRate',
          'muted',
          'overlayText',
          'explanation',
        ],
      };

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (typeof imageBase64 === 'string' && imageBase64.trim()) {
        const cleaned = imageBase64.replace(
          /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
          ''
        );
        const safeMime =
          typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
            ? imageMimeType
            : 'image/jpeg';
        parts.push({ inlineData: { mimeType: safeMime, data: cleaned } });
      }

      parts.push({
        text: `Media type: ${mediaType === 'video' ? 'video' : 'photo'}.
User instruction: "${prompt.trim()}"

Design exact color-grading and CapCut-style edit settings that achieve the user's look:
- presetName: short 2-3 word style title
- brightness: integer from -50 to 50 (0 is neutral)
- contrast: integer from -50 to 50 (0 is neutral)
- saturation: integer from -100 to 100 (-100 removes color, 0 is neutral)
- warmth: integer from -50 to 50 (negative = cool blue, positive = warm golden)
- fade: integer from 0 to 60 (matte film shadow lift)
- vignette: integer from 0 to 100 (dark edge vignette)
- sepia: integer from 0 to 100
- grayscale: integer from 0 to 100 (100 for full black & white)
- blur: integer from 0 to 20 (0 for sharp)
- effect: one of "none", "glitch", "vhs", "flash", "mirror", "grain", "glow", "sparkle", "zoom-pulse"
- beatEffect: one of "none", "beat-zoom", "beat-flash", "beat-shake", "beat-rgb", "beat-vignette"
- bgMode: one of "off", "subject", "chroma" ("subject" for background blur/cutout portrait mode, "chroma" for green-screen cutout)
- playbackRate: number (only 0.5, 0.75, 1, 1.25, 1.5, or 2; use 1 for photos or normal speed)
- muted: boolean (true only if user asks to mute audio)
- overlayText: short caption/title text ONLY if user asks to add text/title/watermark, otherwise empty string ""
- explanation: 1 concise sentence in the SAME language/style as the user explaining the applied edit.`,
      });

      const response = await withBackoff(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: STUDIO_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const raw = extractJsonFromText(response.text ?? '{}') as Record<
        string,
        unknown
      >;
      const clamp = (val: unknown, min: number, max: number, fallback = 0) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
      };
      const allowedRates = [0.5, 0.75, 1, 1.25, 1.5, 2];
      const rawRate = Number(raw.playbackRate);
      const playbackRate = allowedRates.reduce((prev, curr) =>
        Math.abs(curr - rawRate) < Math.abs(prev - rawRate) ? curr : prev
      );
      const allowedEffects = new Set([
        'none',
        'glitch',
        'vhs',
        'flash',
        'mirror',
        'grain',
        'glow',
        'sparkle',
        'zoom-pulse',
      ]);
      const allowedBeatEffects = new Set([
        'none',
        'beat-zoom',
        'beat-flash',
        'beat-shake',
        'beat-rgb',
        'beat-vignette',
      ]);
      const allowedBgModes = new Set(['off', 'subject', 'chroma']);

      res.json({
        settings: {
          presetName:
            typeof raw.presetName === 'string' && raw.presetName.trim()
              ? raw.presetName.trim().slice(0, 40)
              : 'AI Custom Look',
          brightness: clamp(raw.brightness, -50, 50),
          contrast: clamp(raw.contrast, -50, 50),
          saturation: clamp(raw.saturation, -100, 100),
          warmth: clamp(raw.warmth, -50, 50),
          fade: clamp(raw.fade, 0, 60),
          vignette: clamp(raw.vignette, 0, 100),
          sepia: clamp(raw.sepia, 0, 100),
          grayscale: clamp(raw.grayscale, 0, 100),
          blur: clamp(raw.blur, 0, 20),
          effect:
            typeof raw.effect === 'string' && allowedEffects.has(raw.effect)
              ? raw.effect
              : 'none',
          beatEffect:
            typeof raw.beatEffect === 'string' &&
            allowedBeatEffects.has(raw.beatEffect)
              ? raw.beatEffect
              : 'none',
          bgMode:
            typeof raw.bgMode === 'string' && allowedBgModes.has(raw.bgMode)
              ? raw.bgMode
              : 'off',
          playbackRate: Number.isFinite(rawRate) ? playbackRate : 1,
          muted: Boolean(raw.muted),
          overlayText:
            typeof raw.overlayText === 'string'
              ? raw.overlayText.slice(0, 80)
              : '',
        },
        explanation:
          typeof raw.explanation === 'string' && raw.explanation.trim()
            ? raw.explanation.trim()
            : 'Custom look applied.',
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(err, 'Could not apply AI edit recipe.');
      res.status(status).json({ error: message });
    }
  });

  // 2b. Story-to-Photo & Story-to-Video Converter (gemini-4-hydrogen)
  app.post('/api/studio/story-transform', requireAuth, async (req, res) => {
    try {
      const {
        story = '',
        stylePreference = 'Auto',
        transformBackground = true,
        imageBase64 = '',
        imageMimeType = 'image/jpeg',
      } = req.body ?? {};

      if (typeof story !== 'string' || story.trim().length < 4) {
        res.status(400).json({
          error: 'Please write a short story describing how to transform your photo.',
        });
        return;
      }

      const safeStory = story.trim().slice(0, 2000);
      const ai = getAiClient();

      const STORY_SCHEMA = {
        type: Type.OBJECT,
        properties: {
          storyTitle: { type: Type.STRING },
          moodName: { type: Type.STRING },
          transformationSummary: { type: Type.STRING },
          photoCaption: { type: Type.STRING },
          captionColor: { type: Type.STRING },
          fontStyle: { type: Type.STRING },
          atmosphere: { type: Type.STRING },
          atmosphereIntensity: { type: Type.INTEGER },
          bgMode: { type: Type.STRING },
          bgReplaceMode: { type: Type.STRING },
          bgBackdropColors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          effect: { type: Type.STRING },
          photoMotion: { type: Type.STRING },
          suggestedBeat: { type: Type.STRING },
          brightness: { type: Type.INTEGER },
          contrast: { type: Type.INTEGER },
          saturation: { type: Type.INTEGER },
          warmth: { type: Type.INTEGER },
          fade: { type: Type.INTEGER },
          vignette: { type: Type.INTEGER },
          sepia: { type: Type.INTEGER },
          grayscale: { type: Type.INTEGER },
          blur: { type: Type.INTEGER },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                caption: { type: Type.STRING },
                moodNote: { type: Type.STRING },
              },
              required: ['caption', 'moodNote'],
            },
          },
        },
        required: [
          'storyTitle',
          'moodName',
          'transformationSummary',
          'photoCaption',
          'captionColor',
          'fontStyle',
          'atmosphere',
          'atmosphereIntensity',
          'bgMode',
          'bgReplaceMode',
          'bgBackdropColors',
          'effect',
          'photoMotion',
          'suggestedBeat',
          'brightness',
          'contrast',
          'saturation',
          'warmth',
          'fade',
          'vignette',
          'sepia',
          'grayscale',
          'blur',
          'scenes',
        ],
      };

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (typeof imageBase64 === 'string' && imageBase64.trim()) {
        const cleaned = imageBase64.replace(
          /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
          ''
        );
        const safeMime =
          typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
            ? imageMimeType
            : 'image/jpeg';
        parts.push({ inlineData: { mimeType: safeMime, data: cleaned } });
      }

      parts.push({
        text: `Transform the user's uploaded photo visually and cinematically to match this story:
Story: "${safeStory}"
Visual Style Preference: "${typeof stylePreference === 'string' ? stylePreference : 'Auto'}"
Background Scene Replacement Allowed: ${transformBackground ? 'YES (use "subject" cutout with rich 3-color sky/environment gradient when story takes place in a distinct setting like rain, night, space, forest, sunset, fire, wedding, winter)' : 'NO (keep bgMode "off")'}

Output exact JSON matching the schema:
- storyTitle: poetic 2-5 word title for this story
- moodName: 2-3 word visual mood name (e.g. "Rainy Neon Mystery")
- transformationSummary: 1-2 crisp sentences in the SAME language/script/style as the user's story (e.g. Hinglish, Hindi, or English) explaining how the photo was transformed to match the story
- photoCaption: 1 short evocative line (max 60 chars) in the same language as the story to overlay on the photo
- captionColor: 6-digit hex color with # (e.g. "#fef3c7" or "#7dd3fc")
- fontStyle: one of "bold", "neon", "serif", "mono"
- atmosphere: choose the best atmospheric overlay for the story from: "none", "rain", "snow", "fireflies", "embers", "stars", "petals", "mist", "lightning"
- atmosphereIntensity: integer 30 to 95
- bgMode: ${transformBackground ? '"subject" if replacing the backdrop matches the story scene well, or "off" if keeping original scenery works better' : '"off"'}
- bgReplaceMode: "gradient" (when bgMode is "subject" for story environment) or "blur"
- bgBackdropColors: array of EXACTLY 3 6-digit hex colors with # representing top, middle, and bottom of the story's environment sky/backdrop (e.g. ["#090d16", "#1e1b4b", "#0f766e"] for rainy neon night, or ["#451a03", "#b45309", "#fcd34d"] for golden sunset)
- effect: one of "none", "glitch", "vhs", "flash", "mirror", "grain", "glow", "sparkle", "zoom-pulse"
- photoMotion: one of "zoom-in", "zoom-out", "pan-lr", "beat-pulse"
- suggestedBeat: one of "none", "lofi-90", "pop-118", "trap-132", "cinematic-85"
- brightness: integer -50 to 50
- contrast: integer -50 to 50
- saturation: integer -100 to 100
- warmth: integer -50 to 50 (negative cool blue/night, positive warm golden/fire)
- fade: integer 0 to 60
- vignette: integer 0 to 100
- sepia: integer 0 to 100
- grayscale: integer 0 to 100
- blur: integer 0 to 8
- scenes: array of 4 or 5 short sequential story captions (each <= 70 chars) in the SAME language as the user's story telling the story from beginning to end across a 50s+ story reel.`,
      });

      const response = await withBackoff(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: STORY_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const raw = extractJsonFromText(response.text ?? '{}') as Record<
        string,
        unknown
      >;
      const clamp = (val: unknown, min: number, max: number, fallback = 0) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
      };
      const safeHex = (val: unknown, fallback: string) =>
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())
          ? val.trim()
          : fallback;

      const allowedAtmos = new Set([
        'none',
        'rain',
        'snow',
        'fireflies',
        'embers',
        'stars',
        'petals',
        'mist',
        'lightning',
      ]);
      const allowedFonts = new Set(['bold', 'neon', 'serif', 'mono']);
      const allowedEffects = new Set([
        'none',
        'glitch',
        'vhs',
        'flash',
        'mirror',
        'grain',
        'glow',
        'sparkle',
        'zoom-pulse',
      ]);
      const allowedMotions = new Set([
        'zoom-in',
        'zoom-out',
        'pan-lr',
        'beat-pulse',
      ]);
      const allowedBeats = new Set([
        'none',
        'lofi-90',
        'pop-118',
        'trap-132',
        'cinematic-85',
      ]);

      const rawColors = Array.isArray(raw.bgBackdropColors)
        ? raw.bgBackdropColors
        : [];
      const bgBackdropColors: [string, string, string] = [
        safeHex(rawColors[0], '#0f172a'),
        safeHex(rawColors[1], '#312e81'),
        safeHex(rawColors[2], '#b45309'),
      ];

      const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
      const scenes = rawScenes
        .slice(0, 5)
        .map((s) => {
          const obj = (s ?? {}) as Record<string, unknown>;
          return {
            caption:
              typeof obj.caption === 'string' && obj.caption.trim()
                ? obj.caption.trim().slice(0, 90)
                : '',
            moodNote:
              typeof obj.moodNote === 'string' ? obj.moodNote.trim() : '',
          };
        })
        .filter((s) => s.caption.length > 0);

      res.json({
        storyTitle:
          typeof raw.storyTitle === 'string' && raw.storyTitle.trim()
            ? raw.storyTitle.trim().slice(0, 50)
            : 'Story Scene',
        moodName:
          typeof raw.moodName === 'string' && raw.moodName.trim()
            ? raw.moodName.trim().slice(0, 40)
            : 'Cinematic Story',
        transformationSummary:
          typeof raw.transformationSummary === 'string' &&
          raw.transformationSummary.trim()
            ? raw.transformationSummary.trim()
            : 'Photo transformed to match your story.',
        photoCaption:
          typeof raw.photoCaption === 'string'
            ? raw.photoCaption.trim().slice(0, 80)
            : '',
        captionColor: safeHex(raw.captionColor, '#ffffff'),
        fontStyle:
          typeof raw.fontStyle === 'string' && allowedFonts.has(raw.fontStyle)
            ? raw.fontStyle
            : 'bold',
        atmosphere:
          typeof raw.atmosphere === 'string' &&
          allowedAtmos.has(raw.atmosphere)
            ? raw.atmosphere
            : 'none',
        atmosphereIntensity: clamp(raw.atmosphereIntensity, 20, 100, 65),
        bgMode:
          transformBackground && raw.bgMode === 'subject' ? 'subject' : 'off',
        bgReplaceMode:
          raw.bgReplaceMode === 'blur' ? 'blur' : 'gradient',
        bgBackdropColors,
        effect:
          typeof raw.effect === 'string' && allowedEffects.has(raw.effect)
            ? raw.effect
            : 'none',
        photoMotion:
          typeof raw.photoMotion === 'string' &&
          allowedMotions.has(raw.photoMotion)
            ? raw.photoMotion
            : 'zoom-in',
        suggestedBeat:
          typeof raw.suggestedBeat === 'string' &&
          allowedBeats.has(raw.suggestedBeat)
            ? raw.suggestedBeat
            : 'cinematic-85',
        grading: {
          brightness: clamp(raw.brightness, -50, 50, 0),
          contrast: clamp(raw.contrast, -50, 50, 10),
          saturation: clamp(raw.saturation, -100, 100, 0),
          warmth: clamp(raw.warmth, -50, 50, 0),
          fade: clamp(raw.fade, 0, 60, 0),
          vignette: clamp(raw.vignette, 0, 100, 25),
          sepia: clamp(raw.sepia, 0, 100, 0),
          grayscale: clamp(raw.grayscale, 0, 100, 0),
          blur: clamp(raw.blur, 0, 8, 0),
        },
        scenes,
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(
        err,
        'Could not transform photo from your story.'
      );
      res.status(status).json({ error: message });
    }
  });

  // 2c. Google Flow Agent: Storyboard & Shot Continuity Director (gemini-4-hydrogen)
  app.post('/api/studio/flow-director', requireAuth, async (req, res) => {
    try {
      const {
        concept = '',
        aspectRatio = '16:9',
        shotCount = 4,
        ingredients = [],
      } = req.body ?? {};

      if (typeof concept !== 'string' || concept.trim().length < 4) {
        res.status(400).json({
          error: 'Please describe your film idea or scene concept for Flow Agent.',
        });
        return;
      }

      const safeConcept = concept.trim().slice(0, 1800);
      const safeCount = Math.min(5, Math.max(2, Math.round(Number(shotCount) || 4)));
      const ai = getAiClient();

      const FLOW_DIRECTOR_SCHEMA = {
        type: Type.OBJECT,
        properties: {
          projectTitle: { type: Type.STRING },
          visualBible: { type: Type.STRING },
          continuitySummary: { type: Type.STRING },
          suggestedAmbient: { type: Type.STRING },
          shots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                prompt: { type: Type.STRING },
                cameraMove: { type: Type.STRING },
                cameraIntensity: { type: Type.INTEGER },
                durationSec: { type: Type.INTEGER },
                atmosphere: { type: Type.STRING },
                atmosphereIntensity: { type: Type.INTEGER },
                effect: { type: Type.STRING },
                backdropColors: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                brightness: { type: Type.INTEGER },
                contrast: { type: Type.INTEGER },
                saturation: { type: Type.INTEGER },
                warmth: { type: Type.INTEGER },
                vignette: { type: Type.INTEGER },
                blur: { type: Type.INTEGER },
                dialogueText: { type: Type.STRING },
                ambientAudio: { type: Type.STRING },
                subtitleColor: { type: Type.STRING },
              },
              required: [
                'title',
                'prompt',
                'cameraMove',
                'cameraIntensity',
                'durationSec',
                'atmosphere',
                'atmosphereIntensity',
                'effect',
                'backdropColors',
                'brightness',
                'contrast',
                'saturation',
                'warmth',
                'vignette',
                'blur',
                'dialogueText',
                'ambientAudio',
                'subtitleColor',
              ],
            },
          },
        },
        required: [
          'projectTitle',
          'visualBible',
          'continuitySummary',
          'suggestedAmbient',
          'shots',
        ],
      };

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      const safeIngredients = Array.isArray(ingredients)
        ? ingredients.slice(0, 4)
        : [];
      const ingredientSummaryLines: string[] = [];

      for (const ing of safeIngredients) {
        if (!ing || typeof ing !== 'object') continue;
        const rec = ing as Record<string, unknown>;
        const name =
          typeof rec.name === 'string' ? rec.name.trim().slice(0, 40) : 'Asset';
        const role =
          typeof rec.role === 'string' ? rec.role.trim().slice(0, 20) : 'prop';
        ingredientSummaryLines.push(`- ${name} (${role})`);
        if (typeof rec.imageBase64 === 'string' && rec.imageBase64.trim()) {
          const cleaned = rec.imageBase64.replace(
            /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
            ''
          );
          const mime =
            typeof rec.imageMimeType === 'string' &&
            rec.imageMimeType.startsWith('image/')
              ? rec.imageMimeType
              : 'image/jpeg';
          parts.push({ inlineData: { mimeType: mime, data: cleaned } });
        }
      }

      parts.push({
        text: `You are Flow Agent, a master AI film director & storyboard architect inside Google Flow Studio.
Film Concept: "${safeConcept}"
Target Aspect Ratio: ${aspectRatio === '9:16' || aspectRatio === '1:1' ? aspectRatio : '16:9'}
Number of Sequential Shots: ${safeCount}
Locked Visual Ingredients (maintain strict character/prop/style continuity across shots):
${ingredientSummaryLines.length > 0 ? ingredientSummaryLines.join('\n') : '(None uploaded yet — design cohesive original visual scenes)'}

Return valid JSON matching the schema:
- projectTitle: crisp 2-5 word film title in the same language as the concept
- visualBible: 1-2 sentences describing lighting, lens choice, and color palette rules
- continuitySummary: 1-2 sentences explaining how characters, props, and camera flow stay consistent across shots
- suggestedAmbient: one of "none", "rain-thunder", "city-neon", "cinematic-drone", "forest-wind", "ocean-waves", "lofi-pulse"
- shots: array of EXACTLY ${safeCount} sequential shots forming a complete mini-film:
  - title: short shot label (e.g. "Establishing Rainy Alley")
  - prompt: rich visual director prompt (1-2 sentences)
  - cameraMove: choose best cinematic motion from: "static", "push-in", "pull-out", "pan-left", "pan-right", "tilt-up", "tilt-down", "orbit", "crane-up", "dolly-zoom", "handheld"
  - cameraIntensity: integer 35 to 90
  - durationSec: integer 5 to 12
  - atmosphere: one of "none", "rain", "snow", "fireflies", "embers", "stars", "petals", "mist", "lightning"
  - atmosphereIntensity: integer 25 to 90
  - effect: one of "none", "glitch", "vhs", "flash", "mirror", "grain", "glow", "sparkle", "zoom-pulse"
  - backdropColors: array of EXACTLY 3 6-digit hex colors ["#top", "#mid", "#bottom"]
  - brightness: integer -30 to 30
  - contrast: integer -20 to 40
  - saturation: integer -60 to 60
  - warmth: integer -40 to 40
  - vignette: integer 10 to 70
  - blur: integer 0 to 4
  - dialogueText: 1 concise spoken narration or character dialogue line (max 95 chars) in the same language as the concept
  - ambientAudio: one of "none", "rain-thunder", "city-neon", "cinematic-drone", "forest-wind", "ocean-waves", "lofi-pulse"
  - subtitleColor: 6-digit hex color with # (e.g. "#fef3c7" or "#e0f2fe")`,
      });

      const response = await withBackoff(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: FLOW_DIRECTOR_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const raw = extractJsonFromText(response.text ?? '{}') as Record<
        string,
        unknown
      >;
      const clamp = (val: unknown, min: number, max: number, fallback = 0) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
      };
      const safeHex = (val: unknown, fallback: string) =>
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())
          ? val.trim()
          : fallback;

      const allowedCam = new Set([
        'static',
        'push-in',
        'pull-out',
        'pan-left',
        'pan-right',
        'tilt-up',
        'tilt-down',
        'orbit',
        'crane-up',
        'dolly-zoom',
        'handheld',
      ]);
      const allowedAtmos = new Set([
        'none',
        'rain',
        'snow',
        'fireflies',
        'embers',
        'stars',
        'petals',
        'mist',
        'lightning',
      ]);
      const allowedEffects = new Set([
        'none',
        'glitch',
        'vhs',
        'flash',
        'mirror',
        'grain',
        'glow',
        'sparkle',
        'zoom-pulse',
      ]);
      const allowedAmbient = new Set([
        'none',
        'rain-thunder',
        'city-neon',
        'cinematic-drone',
        'forest-wind',
        'ocean-waves',
        'lofi-pulse',
      ]);

      const rawShots = Array.isArray(raw.shots) ? raw.shots : [];
      const shots = rawShots.slice(0, 6).map((item, idx) => {
        const s = (item && typeof item === 'object' ? item : {}) as Record<
          string,
          unknown
        >;
        const rawColors = Array.isArray(s.backdropColors)
          ? s.backdropColors
          : [];
        const backdropColors: [string, string, string] = [
          safeHex(rawColors[0], '#090d16'),
          safeHex(rawColors[1], '#1e293b'),
          safeHex(rawColors[2], '#0f766e'),
        ];
        return {
          title:
            typeof s.title === 'string' && s.title.trim()
              ? s.title.trim().slice(0, 48)
              : `Shot ${idx + 1}`,
          prompt:
            typeof s.prompt === 'string' && s.prompt.trim()
              ? s.prompt.trim().slice(0, 400)
              : safeConcept,
          cameraMove:
            typeof s.cameraMove === 'string' && allowedCam.has(s.cameraMove)
              ? s.cameraMove
              : 'push-in',
          cameraIntensity: clamp(s.cameraIntensity, 25, 100, 65),
          durationSec: clamp(s.durationSec, 4, 20, 6),
          atmosphere:
            typeof s.atmosphere === 'string' && allowedAtmos.has(s.atmosphere)
              ? s.atmosphere
              : 'none',
          atmosphereIntensity: clamp(s.atmosphereIntensity, 15, 100, 60),
          effect:
            typeof s.effect === 'string' && allowedEffects.has(s.effect)
              ? s.effect
              : 'none',
          backdropColors,
          grading: {
            brightness: clamp(s.brightness, -50, 50, 2),
            contrast: clamp(s.contrast, -50, 50, 12),
            saturation: clamp(s.saturation, -100, 100, 8),
            warmth: clamp(s.warmth, -50, 50, 4),
            vignette: clamp(s.vignette, 0, 100, 26),
            blur: clamp(s.blur, 0, 12, 0),
          },
          dialogueText:
            typeof s.dialogueText === 'string'
              ? s.dialogueText.trim().slice(0, 120)
              : '',
          ambientAudio:
            typeof s.ambientAudio === 'string' &&
            allowedAmbient.has(s.ambientAudio)
              ? s.ambientAudio
              : 'cinematic-drone',
          subtitleColor: safeHex(s.subtitleColor, '#fef3c7'),
        };
      });

      res.json({
        projectTitle:
          typeof raw.projectTitle === 'string' && raw.projectTitle.trim()
            ? raw.projectTitle.trim().slice(0, 55)
            : 'Flow Short Film',
        visualBible:
          typeof raw.visualBible === 'string' && raw.visualBible.trim()
            ? raw.visualBible.trim()
            : 'Cohesive cinematic lighting with controlled camera motion.',
        continuitySummary:
          typeof raw.continuitySummary === 'string' &&
          raw.continuitySummary.trim()
            ? raw.continuitySummary.trim()
            : 'Consistent visual tone and locked character framing across shots.',
        suggestedAmbient:
          typeof raw.suggestedAmbient === 'string' &&
          allowedAmbient.has(raw.suggestedAmbient)
            ? raw.suggestedAmbient
            : 'cinematic-drone',
        shots,
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(
        err,
        'Flow Agent could not generate storyboard.'
      );
      res.status(status).json({ error: message });
    }
  });

  // 3. Text-to-Speech using gemini-3.8-flash-tts
  app.post('/api/tts', requireAuth, async (req, res) => {
    try {
      const { text, voiceName = 'Charon', style = '' } = req.body ?? {};
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Text is required for TTS.' });
        return;
      }

      const safeVoice = VALID_VOICES.has(voiceName) ? voiceName : 'Charon';
      const ai = getAiClient();

      const response = await withBackoff(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: text.slice(0, 1200),
                  speechMetadata: {
                    style:
                      style ||
                      'Charismatic live television trivia show host, crisp broadcast delivery',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
          },
        })
      );

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio returned from TTS model.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const status = getGeminiHttpStatus(err);
      const message = formatGeminiError(err, 'Speech synthesis failed.');
      if (status === 429) {
        console.warn('TTS quota/rate limit:', message);
      } else {
        console.error('TTS error:', err);
      }
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);

  // 4. Real-Time Voice Conversations using gemini-3.8-live (Live API)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    if (url.pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null =
      null;
    let isClosing = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          token?: string;
          hostName?: string;
          hostPersonality?: string;
          voiceName?: string;
          gameContext?: string;
          audio?: string;
          video?: string;
          text?: string;
        };

        if (msg.type === 'setup' && !liveSession) {
          const verified = verifySessionToken(msg.token);
          if (!verified) {
            sendToClient({
              type: 'error',
              code: 'UNAUTHORIZED',
              message:
                'Authentication required. Please sign in with your email or phone number.',
            });
            clientWs.close(4001, 'Unauthorized');
            return;
          }

          const ai = getAiClient();
          const voiceName = VALID_VOICES.has(msg.voiceName || '')
            ? msg.voiceName!
            : 'Charon';

          const systemInstruction = `You are ${msg.hostName || 'Arthur Pendelton'}, hosting "Stagelight Trivia" and serving as an all-purpose live AI Q&A agent with live camera vision.
Personality: ${msg.hostPersonality || 'Charismatic, quick-witted trivia show host.'}
Current studio context: ${msg.gameContext || 'Open lounge chat between rounds.'}

Conversation guidelines:
- Stay vividly in character at all times.
- Answer ANY question the user asks—general knowledge, science, history, current affairs, coding, math, or trivia—clearly and accurately.
- If the user streams their live camera, inspect the video frames carefully to identify objects, read text/questions shown on paper or screens, and answer whatever they point the camera at.
- Always respond in the SAME language the user speaks (English, Hindi, Hinglish, etc.).
- Keep spoken responses snappy, conversational, and broadcast-ready (2 to 4 sentences).
- If the contestant asks for a hint on an active trivia game question, give a clever indirect clue unless they explicitly ask for the full answer.`;

          liveSession = await ai.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                sendToClient({ type: 'ready' });
              },
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  sendToClient({
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  });
                }
                if (content?.outputTranscription?.text) {
                  sendToClient({
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendToClient({
                      type: 'audio',
                      audio: part.inlineData.data,
                    });
                  }
                }
                if (content?.interrupted) {
                  sendToClient({ type: 'interrupted' });
                }
                if (content?.turnComplete) {
                  sendToClient({ type: 'turnComplete' });
                }
              },
              onerror: (errorEvent) => {
                console.error('Gemini Live error:', errorEvent);
                sendToClient({
                  type: 'error',
                  message:
                    'Live voice connection encountered an error. Please reconnect.',
                });
              },
              onclose: () => {
                if (!isClosing) {
                  sendToClient({ type: 'closed' });
                }
              },
            },
          });

          // Trigger a brief in-character welcome greeting
          liveSession.sendClientContent({
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: 'The contestant just stepped up to the live mic. Greet them briefly in character and invite them to chat, ask for a clue, or talk trivia!',
                  },
                ],
              },
            ],
            turnComplete: true,
          });
          return;
        }

        if (msg.audio && liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
          return;
        }

        if (msg.video && liveSession) {
          liveSession.sendRealtimeInput({
            video: { data: msg.video, mimeType: 'image/jpeg' },
          });
          return;
        }

        if (msg.type === 'text' && msg.text && liveSession) {
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
          return;
        }

        if (msg.type === 'contextUpdate' && msg.gameContext && liveSession) {
          liveSession.sendClientContent({
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: `[Studio Stage Update — do not reply unless spoken to]: ${msg.gameContext}`,
                  },
                ],
              },
            ],
            turnComplete: false,
          });
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Live session setup failed.';
        console.error('Live WS message error:', err);
        sendToClient({ type: 'error', message });
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors
        }
        liveSession = null;
      }
    });
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Stagelight Trivia server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
