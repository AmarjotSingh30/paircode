import Room from '../models/Room.js';
import AIInteraction from '../models/AIInteraction.js';
import { handleAIStreamRequest } from '../controllers/aiController.js';

// In-memory store: roomId -> Map(socketId -> { socketId, username })
const roomParticipants = new Map();

// Debounce timers for saving code snapshots to MongoDB: roomId -> Timeout
const saveTimers = new Map();

const getParticipantsList = (roomId) => {
  const usersMap = roomParticipants.get(roomId);
  return usersMap ? Array.from(usersMap.values()) : [];
};

const scheduleCodeSave = (roomId, code) => {
  if (saveTimers.has(roomId)) {
    clearTimeout(saveTimers.get(roomId));
  }

  const timer = setTimeout(async () => {
    try {
      await Room.findOneAndUpdate(
        { roomId },
        { code },
        { upsert: true }
      );
    } catch (error) {
      console.error(`Failed to persist code for room ${roomId}:`, error.message);
    } finally {
      saveTimers.delete(roomId);
    }
  }, 1000);

  saveTimers.set(roomId, timer);
};

export const registerRoomHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // 1. Join or create a collaborative room
    socket.on('join-room', async ({ roomId, username }) => {
      try {
        if (!roomId || !username) {
          socket.emit('room-error', { message: 'Room ID and username are required.' });
          return;
        }

        const cleanRoomId = roomId.trim();
        const cleanUsername = username.trim();

        socket.join(cleanRoomId);
        socket.data.roomId = cleanRoomId;
        socket.data.username = cleanUsername;

        if (!roomParticipants.has(cleanRoomId)) {
          roomParticipants.set(cleanRoomId, new Map());
        }
        roomParticipants.get(cleanRoomId).set(socket.id, {
          socketId: socket.id,
          username: cleanUsername,
        });

        const room = await Room.findOneAndUpdate(
          { roomId: cleanRoomId },
          { $setOnInsert: { roomId: cleanRoomId } },
          { upsert: true, new: true }
        );

        const aiHistory = await AIInteraction.find({ roomId: cleanRoomId })
          .sort({ createdAt: 1 })
          .limit(30)
          .lean();

        const participants = getParticipantsList(cleanRoomId);

        socket.emit('room-state', {
          roomId: room.roomId,
          code: room.code,
          language: room.language,
          sessionSummary: room.sessionSummary,
          aiHistory,
          participants,
        });

        socket.to(cleanRoomId).emit('user-joined', {
          socketId: socket.id,
          username: cleanUsername,
          participants,
        });
      } catch (error) {
        console.error('Error in join-room:', error.message);
        socket.emit('room-error', { message: 'Failed to join room. Please try again.' });
      }
    });

    // 2. Real-time code synchronization
    socket.on('code-change', ({ roomId, code }) => {
      if (!roomId || typeof code !== 'string') return;

      socket.to(roomId).emit('code-update', { code });
      scheduleCodeSave(roomId, code);
    });

    // 3. Real-time language switching
    socket.on('language-change', async ({ roomId, language }) => {
      if (!roomId || !language) return;

      socket.to(roomId).emit('language-update', { language });

      try {
        await Room.findOneAndUpdate({ roomId }, { language }, { upsert: true });
      } catch (error) {
        console.error(`Failed to update language for room ${roomId}:`, error.message);
      }
    });

    // 4. Shared AI assistant & session summarizer
    socket.on('ai-request', async (payload) => {
      await handleAIStreamRequest(io, socket, payload);
    });

    // 5. Handle participant disconnect
    socket.on('disconnect', () => {
      const { roomId, username } = socket.data;
      console.log(`Socket disconnected: ${socket.id}`);

      if (!roomId || !roomParticipants.has(roomId)) return;

      const usersMap = roomParticipants.get(roomId);
      usersMap.delete(socket.id);

      const participants = getParticipantsList(roomId);

      if (usersMap.size === 0) {
        roomParticipants.delete(roomId);
      } else {
        socket.to(roomId).emit('user-left', {
          socketId: socket.id,
          username,
          participants,
        });
      }
    });
  });
};