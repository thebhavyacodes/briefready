import { GoogleGenAI } from '@google/genai';
import { ANALYSIS_RESPONSE_SCHEMA, SYSTEM_INSTRUCTION } from './analysisPrompt.js';
import { validateAnalysis } from './validateAnalysis.js';

const DEFAULT_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'];
const MAX_GEMINI_MODELS = 3;
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const ATTEMPT_TIMEOUT_MS = 12_000;

type FailureCode = 'AI_NOT_CONFIGURED' | 'AI_UNAVAILABLE';

export class AnalysisServiceError extends Error {
  constructor(public readonly code: FailureCode) {
    super(code === 'AI_NOT_CONFIGURED'
      ? 'The AI analysis service is not configured on the server.'
      : 'AI analysis is temporarily unavailable. Your text is still here. Please try again.');
  }
}

function parseAnalysis(text: string | undefined, rawRequest: string) {
  if (!text?.trim()) throw new Error('Empty model response');
  const json = text.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, '');
  const result: unknown = JSON.parse(json);
  return validateAnalysis(result, rawRequest);
}

interface ChatCompletion {
  choices?: Array<{ finish_reason?: string; message?: { content?: string | null } }>;
}

async function requestOpenRouter(prompt: string, apiKey: string, model: string) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
    }),
  });
  if (!response.ok) throw new Error('OpenRouter request failed');

  const payload: ChatCompletion = await response.json();
  const choice = payload.choices?.[0];
  return choice?.finish_reason === 'stop' ? choice.message?.content ?? undefined : undefined;
}

export async function analyseProjectRequest(rawRequest: string) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!geminiKey && !openRouterKey) throw new AnalysisServiceError('AI_NOT_CONFIGURED');

  const prompt = `Analyse the following client project request and return the structured JSON object. Required response shape: ${JSON.stringify(ANALYSIS_RESPONSE_SCHEMA)}\n\n<client_request>\n${rawRequest}\n</client_request>`;

  if (geminiKey) {
    const configured = process.env.GEMINI_MODELS?.split(',').map((model) => model.trim()).filter(Boolean);
    const modelOrder = [...new Set(configured?.length ? configured : DEFAULT_GEMINI_MODELS)];
    const gemini = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: { timeout: ATTEMPT_TIMEOUT_MS, retryOptions: { attempts: 1 } },
    });

    for (const model of modelOrder.slice(0, MAX_GEMINI_MODELS)) {
      try {
        const response = await gemini.models.generateContent({
          model,
          contents: prompt,
          config: {
            abortSignal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseJsonSchema: ANALYSIS_RESPONSE_SCHEMA,
          },
        });
        const text = response.candidates?.[0]?.finishReason === 'STOP' ? response.text : undefined;
        return parseAnalysis(text, rawRequest);
      } catch {
        console.warn('Gemini analysis attempt failed');
      }
    }
  }

  if (openRouterKey) {
    const model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
    try {
      const text = await requestOpenRouter(prompt, openRouterKey, model);
      return parseAnalysis(text, rawRequest);
    } catch {
      console.warn('OpenRouter analysis attempt failed');
    }
  }

  throw new AnalysisServiceError('AI_UNAVAILABLE');
}
