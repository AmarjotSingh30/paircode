import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createSocketConnection } from '../services/socket';
import ParticipantsSidebar from '../components/ParticipantsSidebar';
import CodeEditor from '../components/CodeEditor';
import AIAssistantPanel from '../components/AIAssistantPanel';

export default function EditorPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const username = location.state?.username;

  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const isRemoteUpdateRef = useRef(false);

  const [code, setCode] = useState('// Connecting to room...\n');
  const [language, setLanguage] = useState('javascript');
  const [participants, setParticipants] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('reconnecting');

  const [aiMessages, setAiMessages] = useState([]);
  const [isAIStreaming, setIsAIStreaming] = useState(false);
  const [isAIPanelOpen, setIsAIPanelOpen] = useState(true);

  useEffect(() => {
    if (!username) {
      toast.error('Please enter your name to join a room.');
      navigate('/', { replace: true });
      return;
    }

    const socket = createSocketConnection();
    socketRef.current = socket;

    const joinRoom = () => {
      setConnectionStatus('connected');
      socket.emit('join-room', { roomId, username });
    };

    socket.on('connect', joinRoom);

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', () => {
      setConnectionStatus('reconnecting');
    });

    socket.on('connect_error', () => {
      setConnectionStatus('disconnected');
      toast.error('Unable to reach PairCode server.');
    });

    // Initial room sync (code, language, participants, and persisted AI history)
    socket.on(
      'room-state',
      ({ code: syncedCode, language: syncedLang, participants: list, aiHistory }) => {
        isRemoteUpdateRef.current = true;
        setCode(syncedCode ?? '');
        setLanguage(syncedLang || 'javascript');
        setParticipants(list || []);
        setAiMessages(
          (aiHistory || []).map((item) => ({
            id: item._id,
            triggeredBy: item.triggeredBy,
            actionType: item.actionType,
            prompt: item.prompt,
            response: item.response,
            isStreaming: false,
          }))
        );
      }
    );

    socket.on('user-joined', ({ username: joinedUser, participants: list }) => {
      setParticipants(list || []);
      toast.success(`${joinedUser} joined the room`);
    });

    socket.on('user-left', ({ username: leftUser, participants: list }) => {
      setParticipants(list || []);
      if (leftUser) {
        toast(`${leftUser} left the room`);
      }
    });

    socket.on('code-update', ({ code: incomingCode }) => {
      isRemoteUpdateRef.current = true;
      setCode(incomingCode);
    });

    socket.on('language-update', ({ language: incomingLang }) => {
      setLanguage(incomingLang);
      toast(`Language switched to ${incomingLang}`);
    });

    socket.on('room-error', ({ message }) => {
      toast.error(message || 'Room error occurred.');
    });

    // Shared AI streaming events
    socket.on('ai-stream-start', ({ requestId, triggeredBy, actionType, prompt }) => {
      setIsAIStreaming(true);
      setIsAIPanelOpen(true);
      setAiMessages((prev) => [
        ...prev,
        {
          id: requestId,
          triggeredBy,
          actionType,
          prompt,
          response: '',
          isStreaming: true,
        },
      ]);
    });

    socket.on('ai-stream-chunk', ({ requestId, chunk }) => {
      setAiMessages((prev) =>
        prev.map((msg) =>
          msg.id === requestId ? { ...msg, response: msg.response + chunk } : msg
        )
      );
    });

    socket.on('ai-stream-end', ({ requestId }) => {
      setIsAIStreaming(false);
      setAiMessages((prev) =>
        prev.map((msg) =>
          msg.id === requestId ? { ...msg, isStreaming: false } : msg
        )
      );
    });

    socket.on('ai-stream-error', ({ requestId, message }) => {
      setIsAIStreaming(false);
      setAiMessages((prev) =>
        prev.map((msg) =>
          msg.id === requestId
            ? { ...msg, isStreaming: false, error: message }
            : msg
        )
      );
      toast.error(message || 'AI request failed.');
    });

    socket.on('ai-error', ({ message }) => {
      setIsAIStreaming(false);
      toast.error(message || 'AI rate limit reached.');
    });

    return () => {
      socket.disconnect();
    };
  }, [roomId, username, navigate]);

  const handleCodeChange = (newCode) => {
    setCode(newCode);

    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    socketRef.current?.emit('code-change', { roomId, code: newCode });
  };

  const handleLanguageChange = (newLanguage) => {
    setLanguage(newLanguage);
    socketRef.current?.emit('language-change', { roomId, language: newLanguage });
  };

  const handleEditorMount = (editor) => {
    editorRef.current = editor;
  };

  const getSelectedOrFullCode = () => {
    const editor = editorRef.current;
    if (editor) {
      const selection = editor.getSelection();
      if (selection && !selection.isEmpty()) {
        const selectedText = editor.getModel()?.getValueInRange(selection);
        if (selectedText?.trim()) return selectedText;
      }
    }
    return code;
  };

  const handleAIRequest = (actionType, userPrompt = '') => {
    if (isAIStreaming) return;

    const targetCode = actionType === 'Summary' ? code : getSelectedOrFullCode();

    socketRef.current?.emit('ai-request', {
      roomId,
      username,
      actionType,
      code: targetCode,
      language,
      userPrompt,
    });
  };

  const handleApplyFix = (suggestedCode) => {
    setCode(suggestedCode);
    socketRef.current?.emit('code-change', { roomId, code: suggestedCode });
    toast.success('Applied AI fix to shared editor');
  };

  const handleLeaveRoom = () => {
    socketRef.current?.disconnect();
    navigate('/');
  };

  if (!username) return null;

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-surface text-gray-100">
      <ParticipantsSidebar
        roomId={roomId}
        participants={participants}
        currentUsername={username}
        connectionStatus={connectionStatus}
        onLeaveRoom={handleLeaveRoom}
      />

      <CodeEditor
        code={code}
        language={language}
        onCodeChange={handleCodeChange}
        onLanguageChange={handleLanguageChange}
        onEditorMount={handleEditorMount}
        isAIPanelOpen={isAIPanelOpen}
        onToggleAIPanel={() => setIsAIPanelOpen((prev) => !prev)}
      />

      <AIAssistantPanel
        isOpen={isAIPanelOpen}
        onClose={() => setIsAIPanelOpen(false)}
        messages={aiMessages}
        isStreaming={isAIStreaming}
        onTriggerAction={handleAIRequest}
        onApplyFix={handleApplyFix}
      />
    </div>
  );
}