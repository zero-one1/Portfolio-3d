import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const WELCOME_SCRIPT = 'Welcome to my workspace.';
const ROBOT_SCRIPT = "Hello! I am Karuna Gawai's studio bot. Welcome to her portfolio.";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedWelcomeAudio: { audioBase64: string; transcript: string } | null = null;
let inflightSynthesis: Promise<{ audioBase64: string; transcript: string }> | null = null;
let cachedRobotAudio: { audioBase64: string; transcript: string } | null = null;
let inflightRobotSynthesis: Promise<{ audioBase64: string; transcript: string }> | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function synthesizeSpeechClip(
  script: string,
  voiceName: string,
  style: string,
): Promise<{ audioBase64: string; transcript: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY is not configured in Settings > Secrets.',
      ),
      { statusCode: 503 },
    );
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: script,
            speechMetadata: { style },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    throw Object.assign(
      new Error('Gemini speech synthesis returned no audio data.'),
      { statusCode: 502 },
    );
  }

  return {
    audioBase64: base64Audio,
    transcript: script,
  };
}

async function synthesizeWelcomeVoice(): Promise<{
  audioBase64: string;
  transcript: string;
}> {
  if (cachedWelcomeAudio) return cachedWelcomeAudio;
  if (inflightSynthesis) return inflightSynthesis;

  inflightSynthesis = synthesizeSpeechClip(
    WELCOME_SCRIPT,
    'Kore',
    'Warm, welcoming, calm studio voice greeting a visitor arriving at a personal workspace',
  )
    .then((res) => {
      cachedWelcomeAudio = res;
      return res;
    })
    .finally(() => {
      inflightSynthesis = null;
    });

  return inflightSynthesis;
}

async function synthesizeRobotVoice(): Promise<{
  audioBase64: string;
  transcript: string;
}> {
  if (cachedRobotAudio) return cachedRobotAudio;
  if (inflightRobotSynthesis) return inflightRobotSynthesis;

  inflightRobotSynthesis = synthesizeSpeechClip(
    ROBOT_SCRIPT,
    'Puck',
    'Cheerful, upbeat, friendly assistant robot greeting a visitor to a developer portfolio',
  )
    .then((res) => {
      cachedRobotAudio = res;
      return res;
    })
    .finally(() => {
      inflightRobotSynthesis = null;
    });

  return inflightRobotSynthesis;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const sendAudioResponse = async (
    loader: () => Promise<{ audioBase64: string; transcript: string }>,
    res: Response,
  ) => {
    try {
      const result = await loader();
      res.json({
        mimeType: 'audio/wav',
        audioBase64: result.audioBase64,
        transcript: result.transcript,
      });
    } catch (err) {
      const statusCode =
        typeof (err as { statusCode?: number }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 500;
      const message =
        err instanceof Error ? err.message : 'Unable to synthesize welcome voice.';
      const status =
        statusCode !== 500
          ? statusCode
          : /403|401|API_KEY_INVALID|PERMISSION_DENIED/i.test(message)
            ? 403
            : /429|RESOURCE_EXHAUSTED/i.test(message)
              ? 429
              : 500;
      res.status(status).json({ error: message });
    }
  };

  app.get('/api/welcome-voice', (_req: Request, res: Response) =>
    sendAudioResponse(synthesizeWelcomeVoice, res),
  );
  app.post('/api/welcome-voice', (_req: Request, res: Response) =>
    sendAudioResponse(synthesizeWelcomeVoice, res),
  );

  app.get('/api/robot-voice', (_req: Request, res: Response) =>
    sendAudioResponse(synthesizeRobotVoice, res),
  );
  app.post('/api/robot-voice', (_req: Request, res: Response) =>
    sendAudioResponse(synthesizeRobotVoice, res),
  );

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
