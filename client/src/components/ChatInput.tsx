import { useRef, useCallback, useEffect } from 'react';
import { useChatStore } from '../stores/chatStore';

const MAX_TEXTAREA_HEIGHT = 240;
const MIN_TEXTAREA_HEIGHT = 22;

interface ChatInputProps {
  onSend: (text: string, files?: File[]) => void;
  disabled?: boolean;
  onStop?: () => void;
  isStreaming?: boolean;
  isDragOver?: boolean;
}

export default function ChatInput({
  onSend, disabled, onStop, isStreaming, isDragOver,
}: ChatInputProps) {
  const text = useChatStore((s) => s.draftText);
  const setText = useChatStore((s) => s.setDraftText);
  const attachedFiles = useChatStore((s) => s.attachedFiles);
  const addAttachedFiles = useChatStore((s) => s.addAttachedFiles);
  const removeAttachedFile = useChatStore((s) => s.removeAttachedFile);
  const clearAttachedFiles = useChatStore((s) => s.clearAttachedFiles);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputBoxRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef(false);

  // Auto-grow textarea based on content height.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(Math.max(el.scrollHeight, MIN_TEXTAREA_HEIGHT), MAX_TEXTAREA_HEIGHT);
    el.style.height = `${next}px`;
  }, [text]);

  const handleSubmit = useCallback(() => {
    if (isStreaming) return;
    const trimmed = text.trim();
    if (!trimmed && attachedFiles.length === 0) return;
    onSend(trimmed, attachedFiles.length > 0 ? attachedFiles : undefined);
    setText('');
    clearAttachedFiles();
  }, [isStreaming, text, attachedFiles, onSend, setText, clearAttachedFiles]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const native = e.nativeEvent as KeyboardEvent;
    const composing = native.isComposing || native.keyCode === 229 || isComposingRef.current;

    if (e.key !== 'Enter' || e.shiftKey) return;
    if (composing) return;
    e.preventDefault();
    handleSubmit();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files ?? []);
    if (files.length === 0) return;
    e.preventDefault();
    const named = files.map((f) => {
      if (f.name && f.name !== 'image.png') return f;
      const ext = f.type.split('/')[1] || 'png';
      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      return new File([f], `pasted-${ts}.${ext}`, { type: f.type });
    });
    addAttachedFiles(named);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    addAttachedFiles(files);
    e.target.value = '';
  };

  const removeFile = (idx: number) => {
    removeAttachedFile(idx);
  };

  return (
    <div className="w-full max-w-[628px] mx-auto">
      <div ref={inputBoxRef} className="relative rounded-2xl bg-white border border-border-strong shadow-sm">
        {/* Drag-and-drop overlay */}
        {isDragOver && (
          <div className="absolute inset-0 z-30 rounded-2xl flex items-center justify-center pointer-events-none overflow-hidden">
            <div className="absolute inset-0 rounded-2xl bg-white/80 backdrop-blur-[2px] border-2 border-dashed border-primary/60" />
            <div className="relative flex items-center gap-3 text-primary px-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 7.5m0 0L7.5 12M12 7.5v9" />
                </svg>
              </div>
              <div className="flex flex-col">
                <div className="text-sm font-medium leading-tight">松开以添加附件</div>
                <div className="text-[11px] text-text-muted leading-tight mt-0.5">支持图片、文档等本地文件</div>
              </div>
            </div>
          </div>
        )}

        {/* Attached files */}
        {attachedFiles.length > 0 && (
          <div className="px-4 pt-3 flex flex-wrap gap-2">
            {attachedFiles.map((file, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary-light text-xs text-text-secondary"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                {file.name}
                <button onClick={() => removeFile(idx)} className="hover:text-red-500">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Text input */}
        <div className="px-4 py-3">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onCompositionStart={() => { isComposingRef.current = true; }}
            onCompositionEnd={() => { isComposingRef.current = false; }}
            placeholder={isStreaming ? '等待回复完成...' : '你想让我做什么'}
            rows={1}
            disabled={disabled && !isStreaming}
            className="w-full resize-none text-sm text-text placeholder:text-text-hint
                       focus:outline-none disabled:opacity-50 bg-transparent overflow-y-auto"
            style={{ minHeight: MIN_TEXTAREA_HEIGHT, maxHeight: MAX_TEXTAREA_HEIGHT }}
          />
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-4 pb-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition text-text-muted"
              title="上传文件"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isStreaming ? (
              <button
                onClick={onStop}
                className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-medium
                           hover:bg-red-100 transition flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="1" />
                </svg>
                Stop
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={disabled || (!text.trim() && attachedFiles.length === 0)}
                className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium
                           hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed
                           transition flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M5 12h14M12 5l7 7-7 7" />
                </svg>
                Send
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
