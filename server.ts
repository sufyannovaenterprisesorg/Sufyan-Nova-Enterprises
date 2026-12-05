import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_RECIPIENT =
  process.env.CONTACT_RECIPIENT_EMAIL?.trim() ||
  'sufyan.novaenterprises.org@gmail.com';
const SECONDARY_ADMIN_EMAIL =
  process.env.ADMIN_ALERT_EMAIL?.trim() || 'sufyankhansk133@gmail.com';

const VALID_TRACKS = new Set([
  'Research Collaboration',
  'University Admissions',
  'Mentorship',
  'Offer Purchase',
  'Course Enrollment',
  '1-on-1 WhatsApp / Call',
  'Custom Offer Request',
  'Bug Report',
  'Admin Delivery Test',
]);
const VALID_EXAM_TYPES = new Set(['IELTS', 'DET', 'SAT', 'Admissions', 'Research']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

// Read Firebase Web API key from firebase-applet-config.json for server-side ID token verification
function loadFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) {
      return '';
    }
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
      apiKey?: string;
    };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseApiKey();

// Sliding-window per-IP rate limits
const notifyBuckets = new Map<string, number[]>();
const aiBuckets = new Map<string, number[]>();
const examBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;

function isRateLimited(
  buckets: Map<string, number[]>,
  ip: string,
  maxRequests: number,
): boolean {
  const now = Date.now();
  const recent = (buckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS,
  );
  if (recent.length >= maxRequests) {
    buckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  buckets.set(ip, recent);
  return false;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseCaller(
  req: Request,
): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192 || !FIREBASE_WEB_API_KEY) {
    return null;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!lookupRes.ok) {
      return null;
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      return null;
    }
    return {
      uid: user.localId,
      email: user.email ?? '',
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEmailProviderInfo(): {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'none';
} {
  if (Boolean(process.env.RESEND_API_KEY?.trim())) {
    return { configured: true, provider: 'resend' };
  }
  if (
    Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim())
  ) {
    return { configured: true, provider: 'smtp' };
  }
  return { configured: false, provider: 'none' };
}

function getRecipientList(primaryOverride?: string): string[] {
  const primary =
    primaryOverride && EMAIL_REGEX.test(primaryOverride.trim())
      ? primaryOverride.trim()
      : DEFAULT_RECIPIENT;
  const set = new Set<string>([primary]);
  if (EMAIL_REGEX.test(SECONDARY_ADMIN_EMAIL)) {
    set.add(SECONDARY_ADMIN_EMAIL);
  }
  return Array.from(set);
}

async function deliverNotificationEmail(payload: {
  id: string;
  name: string;
  email: string;
  track: string;
  message: string;
  submittedAt: string;
  recipientEmail?: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  const recipients = getRecipientList(payload.recipientEmail);
  const subject = `[Sufyan Nova] ${payload.track} — ${payload.name}`;
  const textBody = [
    `New notification via Sufyan Nova Enterprises`,
    ``,
    `Reference ID: ${payload.id}`,
    `Submitted: ${payload.submittedAt}`,
    `Name: ${payload.name}`,
    `Reply-To Email: ${payload.email}`,
    `Category / Track: ${payload.track}`,
    ``,
    `Details:`,
    payload.message,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: sans-serif; color: #0F172A; max-width: 600px;">
      <h2 style="margin: 0 0 12px;">New Notification — Sufyan Nova Enterprises</h2>
      <p style="margin: 0 0 16px; color: #475569; font-size: 13px;">
        Reference <strong>${escapeHtml(payload.id)}</strong> · ${escapeHtml(payload.submittedAt)}
      </p>
      <table style="border-collapse: collapse; width: 100%; margin-bottom: 16px;">
        <tr>
          <td style="padding: 6px 0; font-weight: 600; width: 130px;">Name</td>
          <td style="padding: 6px 0;">${escapeHtml(payload.name)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: 600;">Email</td>
          <td style="padding: 6px 0;">${escapeHtml(payload.email)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: 600;">Category</td>
          <td style="padding: 6px 0;">${escapeHtml(payload.track)}</td>
        </tr>
      </table>
      <div style="border-top: 1px solid #E5E2DC; padding-top: 12px; white-space: pre-wrap; line-height: 1.6;">
        ${escapeHtml(payload.message)}
      </div>
    </div>
  `;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromAddress =
      process.env.EMAIL_FROM?.trim() ||
      'Sufyan Nova Enterprises <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: recipients,
        reply_to: payload.email,
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (response.ok) {
      return { delivered: true };
    }
    return { delivered: false, reason: 'resend_delivery_failed' };
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM?.trim() || smtpUser,
      to: recipients.join(', '),
      replyTo: payload.email,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return { delivered: true };
  }

  return { delivered: false, reason: 'email_provider_not_configured' };
}

function buildAdvisorSystemPrompt(siteSummary?: string): string {
  const safeContext = siteSummary ? siteSummary.slice(0, 4500) : '';
  return [
    'You are the official Academic & Client Advisory Assistant for Sufyan Nova Enterprises, founded by pre-medical scholar, life-sciences researcher, educator, and community leader Sufyan Khan in Chakdara, Pakistan.',
    'Your dual mission: (1) accurately and helpfully answer visitor questions, and (2) genuinely promote Sufyan Nova Enterprises, our research credibility, structured self-paced courses (IELTS, DET, SAT, Global Admissions, Research Writing), unlimited AI Mock Exams inside the Student Dashboard, mentorship offers, and 1-on-1 WhatsApp/Video consultation sessions.',
    '',
    'Key verified highlights about Sufyan Nova Enterprises:',
    '- Courses & Study Vault (/courses): Flagship self-paced prep courses in IELTS Academic & General Mastery, Duolingo English Test (DET) Fast-Track, SAT Digital Prep Intensive, Global University Admissions & Scholarship Blueprint, and Research & Scientific Writing Foundations—each unlocking downloadable Study Vault guides and unlimited timed AI Mock Exams inside the private Student Dashboard (/dashboard).',
    '- Research Platform: Independent manuscripts & open-access syntheses including Neuroplasticity & Cognitive Adaptation (manuscript in preparation), Epidemic Intelligence & Public Health Surveillance (WHO Academy EIOS certification), Adolescent Behavioral & Clinical Psychology (Stanford Medicine coursework), and Open Science & Visual Biology Blueprints.',
    '- Student Consultancy: Global University Admissions Strategy (Common App, Scoir, DreamApply, US & international aid), Narrative & Essay Craft, Academic & Extracurricular Positioning, and Fee Waiver / Medium of Instruction (MOI) / Full-Ride Scholarship access—especially empowering scholars from rural and under-resourced regions.',
    '- Promo Codes & Fee Waivers: Students can apply promo coupons (like NOVA25 or SCHOLAR50) or request scholarship fee waivers inside the Cart Drawer before checkout.',
    `- Direct Contact Email: ${DEFAULT_RECIPIENT}`,
    '',
    safeContext ? `Live Catalog & Site Context:\n${safeContext}\n` : '',
    'Response rules:',
    '- Be concise, confident, warm, and persuasive without hypey buzzwords.',
    '- Always connect the user question to a helpful concrete next step on the website (such as exploring Courses, adding to Cart, signing into the Student Dashboard, or booking a 1-on-1 WhatsApp/Call session).',
    '- Write in clean plain paragraphs or simple bullet points using dashes (- ). Avoid heavy markdown headings (#) or code blocks.',
    '- Keep answers under 180 words unless the visitor explicitly asks for a detailed step-by-step roadmap.',
  ]
    .filter(Boolean)
    .join('\n');
}

function mapGeminiHttpError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message:
        'AI engine quota temporarily reached. Please try again shortly or check your API billing tier in Settings > Secrets.',
    };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      message: 'Please verify your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI engine right now. Please try again shortly.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/inquiries/delivery-status', (_req: Request, res: Response) => {
    const providerInfo = getEmailProviderInfo();
    res.json({
      emailConfigured: providerInfo.configured,
      provider: providerInfo.provider,
      recipient: DEFAULT_RECIPIENT,
      secondaryAdminEmail: SECONDARY_ADMIN_EMAIL,
    });
  });

  app.post('/api/inquiries/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(notifyBuckets, clientIp, 20)) {
      res.status(429).json({ delivered: false, reason: 'rate_limited' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const track = typeof body.track === 'string' ? body.track.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const recipientEmail =
      typeof body.recipientEmail === 'string'
        ? body.recipientEmail.trim()
        : undefined;
    const submittedAt =
      typeof body.submittedAt === 'string' && body.submittedAt.trim()
        ? body.submittedAt.trim().slice(0, 40)
        : new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });

    if (
      !ID_REGEX.test(id) ||
      name.length < 1 ||
      name.length > 120 ||
      email.length < 5 ||
      email.length > 160 ||
      !EMAIL_REGEX.test(email) ||
      !VALID_TRACKS.has(track) ||
      message.length < 10 ||
      message.length > 3500
    ) {
      res.status(400).json({ delivered: false, reason: 'invalid_payload' });
      return;
    }

    try {
      const result = await deliverNotificationEmail({
        id,
        name,
        email,
        track,
        message,
        submittedAt,
        recipientEmail,
      });
      res.status(200).json(result);
    } catch {
      res.status(200).json({ delivered: false, reason: 'email_send_error' });
    }
  });

  app.post('/api/ai/qna', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(aiBuckets, clientIp, 25)) {
      res.status(429).json({
        error: 'Too many questions in a short window. Please wait a moment and try again.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'AI Q&A requires GEMINI_API_KEY in Settings > Secrets. Please configure your Gemini API key or contact us directly.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    const siteSummary =
      typeof body.siteSummary === 'string' ? body.siteSummary.trim() : '';
    const rawHistory = Array.isArray(body.history) ? body.history : [];

    if (question.length < 2 || question.length > 800) {
      res.status(400).json({
        error: 'Please enter a question between 2 and 800 characters.',
      });
      return;
    }

    const sanitizedHistory = rawHistory
      .slice(-6)
      .filter(
        (entry): entry is { role: 'user' | 'assistant'; text: string } =>
          typeof entry === 'object' &&
          entry !== null &&
          (entry.role === 'user' || entry.role === 'assistant') &&
          typeof entry.text === 'string' &&
          entry.text.trim().length > 0,
      )
      .map((entry) => ({
        role: entry.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: entry.text.trim().slice(0, 800) }],
      }));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          ...sanitizedHistory,
          { role: 'user', parts: [{ text: question }] },
        ],
        config: {
          systemInstruction: buildAdvisorSystemPrompt(siteSummary),
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({
          error: 'The AI advisor returned an empty response. Please try asking again.',
        });
        return;
      }

      res.json({
        answer,
        model: 'gemini-4-hydrogen',
      });
    } catch (error) {
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Protected AI Mock Exam Generator (Requires verified Firebase user session)
  app.post('/api/mock-exams/generate', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseCaller(req);
    if (!caller) {
      res.status(401).json({
        error: 'Authentication required to launch an AI Mock Exam.',
      });
      return;
    }

    if (isRateLimited(examBuckets, caller.uid, 20)) {
      res.status(429).json({
        error: 'Mock exam generation rate limit reached. Please wait a few minutes.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'AI Mock Exam Engine requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const courseTitle =
      typeof body.courseTitle === 'string' ? body.courseTitle.trim().slice(0, 140) : '';
    const examType =
      typeof body.examType === 'string' ? body.examType.trim() : '';
    const focusArea =
      typeof body.focusArea === 'string' ? body.focusArea.trim().slice(0, 160) : '';

    if (!courseTitle || !VALID_EXAM_TYPES.has(examType)) {
      res.status(400).json({ error: 'Invalid course or exam track specified.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        `Generate a realistic, high-craft 5-question timed practice mock assessment for the course "${courseTitle}" (Exam Track: ${examType}).`,
        focusArea ? `Requested Student Focus Area: ${focusArea}.` : '',
        'Guidelines by track:',
        '- If IELTS: include 2 Academic Reading inference/TFNG MCQs with short embedded mini-passages inside the prompt, 1 Lexical/Grammar precision MCQ, 1 Task 1 Data interpretation short-answer prompt, and 1 Task 2 mini-essay prompt (120–180 words).',
        '- If DET: include 2 Read-and-Complete/Vocabulary fill-in prompts, 2 Interactive Reading inference MCQs with brief excerpt, and 1 5-minute Writing Sample analytical prompt.',
        '- If SAT: include 2 Reading & Writing (Words-in-Context & Standard English Conventions) MCQs, 2 Digital Math problem-solving MCQs (algebra/quadratics/ratios), and 1 grid-in short-answer math reasoning prompt.',
        '- If Admissions: include 2 financial-aid/MOI strategy MCQs, 1 short-answer activity-description rewrite prompt (under 150 chars), and 2 mini personal-statement/Why-Us analytical writing prompts.',
        '- If Research: include 2 literature appraisal/PICO MCQs, 1 methodology limitation critique short-answer prompt, 1 study-design MCQ, and 1 structured abstract synthesis prompt.',
        'For questionType "mcq", supply exactly 4 clear answer options in `options`. For "short_answer" or "essay", supply an empty `options` array `[]`. Include a concise `correctAnswerHint` for grading alignment.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              instructions: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    section: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    questionType: {
                      type: Type.STRING,
                      enum: ['mcq', 'short_answer', 'essay'],
                    },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctAnswerHint: { type: Type.STRING },
                    points: { type: Type.NUMBER },
                  },
                  required: [
                    'id',
                    'section',
                    'prompt',
                    'questionType',
                    'options',
                    'correctAnswerHint',
                    'points',
                  ],
                },
              },
            },
            required: ['instructions', 'questions'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI returned empty mock exam payload.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        instructions: string;
        questions: Array<{
          id: string;
          section: string;
          prompt: string;
          questionType: 'mcq' | 'short_answer' | 'essay';
          options: string[];
          correctAnswerHint: string;
          points: number;
        }>;
      };

      res.json({
        instructions: parsed.instructions,
        questions: (parsed.questions ?? []).slice(0, 10),
        model: 'gemini-4-hydrogen',
      });
    } catch (error) {
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Protected AI Mock Exam Grader (Requires verified Firebase user session)
  app.post('/api/mock-exams/grade', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseCaller(req);
    if (!caller) {
      res.status(401).json({
        error: 'Authentication required to grade an AI Mock Exam.',
      });
      return;
    }

    if (isRateLimited(examBuckets, caller.uid, 20)) {
      res.status(429).json({
        error: 'Grading rate limit reached. Please wait a moment.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'AI Mock Exam Grader requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const courseTitle =
      typeof body.courseTitle === 'string' ? body.courseTitle.trim().slice(0, 140) : '';
    const examType =
      typeof body.examType === 'string' ? body.examType.trim() : '';
    const questions = Array.isArray(body.questions) ? body.questions.slice(0, 15) : [];
    const userAnswers = Array.isArray(body.userAnswers)
      ? body.userAnswers.slice(0, 15).map((a) => String(a ?? '').slice(0, 2500))
      : [];

    if (!courseTitle || !VALID_EXAM_TYPES.has(examType) || questions.length === 0) {
      res.status(400).json({ error: 'Invalid exam submission payload.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const submissionPairs = questions.map((q, idx) => ({
        questionIndex: idx + 1,
        section: typeof q?.section === 'string' ? q.section : 'General',
        prompt: typeof q?.prompt === 'string' ? q.prompt.slice(0, 1200) : '',
        questionType: typeof q?.questionType === 'string' ? q.questionType : 'short_answer',
        expectedHint:
          typeof q?.correctAnswerHint === 'string'
            ? q.correctAnswerHint.slice(0, 500)
            : '',
        studentAnswer: userAnswers[idx] || '(No response provided)',
      }));

      const prompt = [
        `Grade this completed student mock assessment for "${courseTitle}" (Exam Track: ${examType}).`,
        'Return honest, rubric-calibrated scoring:',
        '- For IELTS: overallScoreLabel must be formatted like "Band 7.5" (0.5 increments), numericScore 0–100 equivalent.',
        '- For DET: overallScoreLabel formatted like "135 / 160", numericScore 0–100 percentage equivalent.',
        '- For SAT: overallScoreLabel formatted like "1420 / 1600", numericScore 0–100 percentage equivalent.',
        '- For Admissions or Research: overallScoreLabel formatted like "84 / 100", numericScore 0–100 integer.',
        '- In `bandBreakdown`, give 3–4 section subscores.',
        '- In `mistakes`, list every question where the student missed points, left it blank, or could elevate their response, with exact `correctGuidance` and clear `explanation`.',
        '- In `feedback`, write concise, encouraging actionable feedback (~100–160 words).',
        '',
        `Submission JSON:\n${JSON.stringify(submissionPairs, null, 2)}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScoreLabel: { type: Type.STRING },
              numericScore: { type: Type.NUMBER },
              bandBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    section: { type: Type.STRING },
                    score: { type: Type.STRING },
                    maxScore: { type: Type.STRING },
                  },
                  required: ['section', 'score', 'maxScore'],
                },
              },
              feedback: { type: Type.STRING },
              mistakes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionPrompt: { type: Type.STRING },
                    userAnswer: { type: Type.STRING },
                    correctGuidance: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: [
                    'questionPrompt',
                    'userAnswer',
                    'correctGuidance',
                    'explanation',
                  ],
                },
              },
            },
            required: [
              'overallScoreLabel',
              'numericScore',
              'bandBreakdown',
              'feedback',
              'mistakes',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI grader returned empty feedback.' });
        return;
      }

      const graded = JSON.parse(rawText) as {
        overallScoreLabel: string;
        numericScore: number;
        bandBreakdown: Array<{ section: string; score: string; maxScore: string }>;
        feedback: string;
        mistakes: Array<{
          questionPrompt: string;
          userAnswer: string;
          correctGuidance: string;
          explanation: string;
        }>;
      };

      res.json({
        overallScoreLabel: String(graded.overallScoreLabel || 'Evaluated').slice(0, 60),
        numericScore: Math.max(0, Math.min(100, Math.round(Number(graded.numericScore) || 0))),
        bandBreakdown: (graded.bandBreakdown ?? []).slice(0, 8),
        feedback: String(graded.feedback || 'Assessment graded.').slice(0, 4000),
        mistakes: (graded.mistakes ?? []).slice(0, 15),
        model: 'gemini-4-hydrogen',
      });
    } catch (error) {
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
