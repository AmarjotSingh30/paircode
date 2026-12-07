import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Bug,
  Wand2,
  BookOpen,
  FileText,
  Send,
  X,
  Check,
  Loader2,
} from 'lucide-react';

// Extracts the first fenced code block (```lang ... ```) from an AI response
const extractCodeBlock = (text = '') => {
  const match = text.match(/```[\w+-]*\n([\s\S]*?)```/);
  return match ? match[1].trim() : null;
};

export default function AIAssistantPanel({
  isOpen,
  onClose,
  messages,
  isStreaming,
  onTriggerAction,
  onApplyFix,
}) {
  const [chatInput, setChatInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isStreaming) return;

    onTriggerAction('Chat', trimmed);
    setChatInput('');
  };

  const quickActions = [
    { type: 'Explain', label: 'Explain', Icon: BookOpen },
    { type: 'Debug', label: 'Debug', Icon: Bug },
    { type: 'Refactor', label: 'Refactor', Icon: Wand2 },
    { type: 'Summary', label: 'Summary', Icon: FileText },
  ];

  return (
    <aside className="w-96 shrink-0 bg-panel border-l border-border flex flex-col h-full">
      {/* Panel Header */}
      <div className="h-12 px-4 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-semibold text-white">Shared AI Assistant</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-surface transition-colors cursor-pointer"
          title="Collapse AI Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Action Buttons */}
      <div className="p-3 border-b border-border grid grid-cols-2 gap-2 shrink-0">
        {quickActions.map(({ type, label, Icon }) => (
          <button
            key={type}
            disabled={isStreaming}
            onClick={() => onTriggerAction(type)}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-surface hover:bg-brand/15 border border-border hover:border-brand/50 text-xs font-medium text-gray-200 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Icon className="w-3.5 h-3.5 text-brand" />
            {label}
          </button>
        ))}
        <p className="col-span-2 text-[11px] text-gray-500 text-center">
          Highlight code in the editor to target a snippet, or leave unselected for the full file.
        </p>
      </div>

      {/* Shared AI Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-2">
            <Sparkles className="w-8 h-8 text-brand/60" />
            <p className="text-xs font-medium text-gray-300">No AI interactions yet</p>
            <p className="text-[11px] text-gray-500">
              Use the quick actions above or ask a coding question below. Responses stream live to everyone in the room.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const suggestedCode = !msg.isStreaming ? extractCodeBlock(msg.response) : null;

            return (
              <div
                key={msg.id}
                className="rounded-xl bg-surface border border-border p-3 space-y-2.5"
              >
                {/* Prompt Header */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-brand">{msg.triggeredBy}</span>
                  <span className="px-2 py-0.5 rounded-full bg-panel border border-border text-gray-400">
                    {msg.actionType}
                  </span>
                </div>

                <p className="text-xs text-gray-300 bg-panel/70 rounded-lg px-2.5 py-2 border border-border/60">
                  {msg.prompt}
                </p>

                {/* AI Response Body */}
                <div className="text-xs text-gray-200 whitespace-pre-wrap leading-relaxed font-sans break-words">
                  {msg.response || (
                    <span className="inline-flex items-center gap-1.5 text-gray-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                      Thinking...
                    </span>
                  )}
                  {msg.isStreaming && msg.response && (
                    <span className="inline-block w-1.5 h-3.5 ml-1 bg-brand animate-pulse align-middle" />
                  )}
                </div>

                {/* Error Notice */}
                {msg.error && (
                  <p className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
                    {msg.error}
                  </p>
                )}

                {/* Apply Fix Button (when a code block is present) */}
                {suggestedCode && (
                  <button
                    onClick={() => onApplyFix(suggestedCode)}
                    className="w-full mt-1 py-1.5 px-3 rounded-lg bg-brand/15 hover:bg-brand border border-brand/40 text-brand hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Apply Fix to Editor
                  </button>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Chat Input */}
      <form onSubmit={handleChatSubmit} className="p-3 border-t border-border flex gap-2 shrink-0">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          disabled={isStreaming}
          placeholder="Ask AI about this code..."
          className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isStreaming || !chatInput.trim()}
          className="px-3 py-2 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
          title="Send prompt"
        >
          {isStreaming ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </aside>
  );
}