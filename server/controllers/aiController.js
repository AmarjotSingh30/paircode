import { GoogleGenAI } from '@google/genai';
import AIInteraction from '../models/AIInteraction.js';
import Room from '../models/Room.js';
import { checkRoomAIRateLimit } from '../middleware/rateLimiter.js';

const MODEL_NAME = 'gemini-2.5-flash';

const getAIClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

const buildPrompt = ({ actionType, code, language, userPrompt }) => {
  const lang = language || 'javascript';

  switch (actionType) {
    case 'Explain':
      return `You are a concise, senior software engineer in a pair programming session.
Explain the following ${lang} code clearly. Cover what it does, key logic, and any edge cases.

\`\`\`${lang}
${code}
\`\`\``;

    case 'Debug':
      return `You are a senior software engineer debugging ${lang} code during a live pair programming session.
1. Identify any syntax errors, logical bugs, or edge-case issues.
2. Briefly explain why each bug happens.
3. Provide the corrected ${lang} code inside a single fenced code block (\`\`\`${lang} ... \`\`\`) so the team can apply it directly.

\`\`\`${lang}
${code}
\`\`\``;

    case 'Refactor':
      return `You are a senior software engineer reviewing ${lang} code.
1. Suggest readability, maintainability, or time/space complexity improvements.
2. Provide the refactored ${lang} code inside a single fenced code block (\`\`\`${lang} ... \`\`\`) so the team can apply it directly.

\`\`\`${lang}
${code}
\`\`\``;

    case 'Summary':
      return `Summarize this collaborative ${lang} coding session in structured bullet points:
- **Purpose / Goal**: What the code accomplishes
- **Key Logic Built**: Core functions, algorithms, or components
- **Potential Next Steps**: Any TODOs or edge cases to test

Current Code:
\`\`\`${lang}
${code}
\`\`\``;

    case 'Chat':
    default:
      return `You are an AI pair programming assistant. Answer concisely and practically.
Current editor language: ${lang}.
${code ? `\nCurrent code context:\n\`\`\`${lang}\n${code}\n\`\`\`\n` : ''}
Developer question: ${userPrompt}`;
  }
};

export const handleAIStreamRequest = async (io, socket, payload) => {
  const { roomId, username, actionType, code = '', language = 'javascript', userPrompt = '' } = payload;

  if (!roomId || !username || !actionType) {
    socket.emit('ai-error', { message: 'Missing required fields for AI request.' });
    return;
  }

  // Enforce per-room rate limit
  const { allowed, retryAfterSec } = checkRoomAIRateLimit(roomId);
  if (!allowed) {
    io.to(roomId).emit('ai-error', {
      message: `Room AI rate limit reached. Try again in ${retryAfterSec}s.`,
    });
    return;
  }

  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const displayPrompt =
    actionType === 'Chat'
      ? userPrompt.trim()
      : `${actionType} (${language})${userPrompt ? `: ${userPrompt.trim()}` : ''}`;

  // Notify all room participants that an AI response has started streaming
  io.to(roomId).emit('ai-stream-start', {
    requestId,
    triggeredBy: username,
    actionType,
    prompt: displayPrompt,
    createdAt: new Date().toISOString(),
  });

  try {
    const ai = getAIClient();
    const fullPrompt = buildPrompt({ actionType, code, language, userPrompt });

    const responseStream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: fullPrompt,
    });

    let fullResponse = '';

    for await (const chunk of responseStream) {
      const text = chunk.text || '';
      if (text) {
        fullResponse += text;
        io.to(roomId).emit('ai-stream-chunk', {
          requestId,
          chunk: text,
        });
      }
    }

    // Persist interaction log in MongoDB
    const savedInteraction = await AIInteraction.create({
      roomId,
      triggeredBy: username,
      actionType,
      prompt: displayPrompt,
      response: fullResponse,
    });

    // If this was a session summary, also save it on the Room document
    if (actionType === 'Summary') {
      await Room.findOneAndUpdate(
        { roomId },
        { sessionSummary: fullResponse },
        { upsert: true }
      );
    }

    io.to(roomId).emit('ai-stream-end', {
      requestId,
      interaction: savedInteraction,
    });
  } catch (error) {
    console.error(`AI stream error in room ${roomId}:`, error.message);
    io.to(roomId).emit('ai-stream-error', {
      requestId,
      message:
        'AI assistant is temporarily unavailable or rate-limited. Collaborative editing is unaffected.',
    });
  }
};