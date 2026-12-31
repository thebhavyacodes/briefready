import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { analyseProjectRequest } from './services/gemini.js';
import { validateAnalysis } from './services/validateAnalysis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always load server/.env regardless of the directory Node is launched from
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3001;
const MAX_REQUEST_LENGTH = 20000;

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Return clean JSON when a client sends malformed JSON
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON body. Send { "rawRequest": "..." }.',
    });
  }
  return next(err);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'BriefReady server is running' });
});

app.post('/api/analyse', async (req, res) => {
  const rawRequest = req.body?.rawRequest;

  if (typeof rawRequest !== 'string' || !rawRequest.trim()) {
    return res.status(400).json({
      error:
        'Please provide a non-empty project request string in the "rawRequest" field.',
    });
  }

  if (rawRequest.length > MAX_REQUEST_LENGTH) {
    return res.status(400).json({
      error: `Project request exceeds the maximum allowed length of ${MAX_REQUEST_LENGTH} characters.`,
    });
  }

  try {
    const rawAnalysis = await analyseProjectRequest(rawRequest);
    const validatedAnalysis = validateAnalysis(rawAnalysis, rawRequest);
    return res.json(validatedAnalysis);
  } catch (err) {
    if (err?.code === 'MISSING_API_KEY') {
      return res.status(503).json({
        error: 'The analysis service is not configured on the server.',
      });
    }

    if (
      err?.code === 'EMPTY_AI_RESPONSE' ||
      err?.code === 'INVALID_AI_JSON'
    ) {
      return res.status(502).json({
        error: 'The AI service returned an invalid response. Please try again.',
      });
    }

    const statusCode =
      err?.status === 429
        ? 429
        : err?.status === 401 || err?.status === 403
          ? 502
          : 500;

    if (statusCode === 429) {
      return res.status(429).json({
        error:
          'AI rate limit or quota reached. Please wait a moment and try again.',
      });
    }

    if (statusCode === 502) {
      return res.status(502).json({
        error:
          'Unable to authenticate with the AI service. Check server configuration.',
      });
    }

    // Never leak credentials, raw client text, or stack traces
    console.error('Analysis error:', err?.message || 'Unknown error');
    return res.status(500).json({
      error: 'Unable to analyse the project request right now. Please try again.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
