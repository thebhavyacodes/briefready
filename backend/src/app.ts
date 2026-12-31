import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import { AnalysisServiceError, analyseProjectRequest } from './services/analyseProjectRequest.js';

const MAX_REQUEST_LENGTH = 20_000;

const handleRequestError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON body. Send { "rawRequest": "..." }.' });
  } else if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body is too large.' });
  } else {
    next(error);
  }
};

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(handleRequestError);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', message: 'BriefHinge server is running' });
  });

  app.post('/api/analyse', async (req, res) => {
    const rawRequest: unknown = req.body?.rawRequest;
    if (typeof rawRequest !== 'string' || !rawRequest.trim()) {
      res.status(400).json({
        error: 'Please provide a non-empty project request string in the "rawRequest" field.',
      });
      return;
    }

    if (rawRequest.length > MAX_REQUEST_LENGTH) {
      res.status(400).json({
        error: `Project request exceeds the maximum allowed length of ${MAX_REQUEST_LENGTH} characters.`,
      });
      return;
    }

    try {
      res.json(await analyseProjectRequest(rawRequest));
    } catch (error) {
      if (error instanceof AnalysisServiceError) {
        res.status(503).json({ code: error.code, error: error.message });
        return;
      }
      console.error('Unexpected analysis failure');
      res.status(500).json({ error: 'Unable to analyse the project request right now. Please try again.' });
    }
  });

  return app;
}
