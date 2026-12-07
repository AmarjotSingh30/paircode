import Editor from '@monaco-editor/react';
import { Sparkles } from 'lucide-react';

const SUPPORTED_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'cpp', label: 'C++' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'json', label: 'JSON' },
];

export default function CodeEditor({
  code,
  language,
  onCodeChange,
  onLanguageChange,
  onEditorMount,
  isAIPanelOpen,
  onToggleAIPanel,
}) {
  return (
    <div className="flex-1 flex flex-col min-w-0 h-full bg-surface">
      {/* Top Editor Toolbar */}
      <div className="h-12 px-4 bg-panel border-b border-border flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2">
          <label htmlFor="language-select" className="text-xs text-gray-400">
            Language:
          </label>
          <select
            id="language-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="bg-surface border border-border rounded-md px-2.5 py-1 text-xs text-gray-200 focus:outline-none focus:border-brand cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={onToggleAIPanel}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
            isAIPanelOpen
              ? 'bg-brand/15 border-brand/40 text-brand'
              : 'bg-surface border-border text-gray-300 hover:border-brand hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isAIPanelOpen ? 'Hide AI' : 'AI Assistant'}
        </button>
      </div>

      {/* Monaco Editor Canvas */}
      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          theme="vs-dark"
          language={language}
          value={code}
          onChange={(value) => onCodeChange(value ?? '')}
          onMount={onEditorMount}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            wordWrap: 'on',
            automaticLayout: true,
            scrollBeyondLastLine: false,
            tabSize: 2,
            padding: { top: 14 },
          }}
        />
      </div>
    </div>
  );
}