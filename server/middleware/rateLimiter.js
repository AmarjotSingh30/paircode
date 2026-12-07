import rateLimit from 'express-rate-limit';

const roomRequestLogs = new Map();

const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_ROOM = 15;

export const checkRoomAIRateLimit = (roomId) => {
  const now = Date.now();
  const timestamps = roomRequestLogs.get(roomId) || [];
  const recent = timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_ROOM) {
    const oldestInWindow = recent[0];
    const retryAfterSec = Math.ceil((WINDOW_MS - (now - oldestInWindow)) / 1000);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  roomRequestLogs.set(roomId, recent);
  return { allowed: true, retryAfterSec: 0 };
};

export const apiRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again in a few minutes.' },
});