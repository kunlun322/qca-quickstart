import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../stores/chatStore';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { useChat } from '../hooks/useChat';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';

export default function ChatArea() {
  const { currentSessionId } = useSessionStore();
  const { sessionMessages, isStreamingMap, isLoadingHistory, addAttachedFiles } = useChatStore();
  const { loadHistory, sendMessage, stopSession, connectToStream } = useChat();
  const selectedAgent = useAuthStore((s) => s.selectedAgent);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const dragCounter = useRef(0);

  const messages = currentSessionId ? (sessionMessages[currentSessionId] || []) : [];
  const isStreaming = currentSessionId ? (isStreamingMap[currentSessionId] || false) : false;

  const isFileDrag = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types || []).includes('Files');

  const handleDragEnter = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current += 1;
    if (dragCounter.current === 1) setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) addAttachedFiles(files);
  };

  // 加载会话历史
  useEffect(() => {
    // 临时会话 ID 表示正在后台创建中，不需要加载历史或连接 SSE
    if (currentSessionId && currentSessionId.startsWith('temp_')) return;

    if (currentSessionId && !sessionMessages[currentSessionId]) {
      // 先加载历史（同时填充去重集合），完成后再连接 SSE
      // 避免 SSE 重放历史 agent.message 事件被误作为新事件重复拼接
      loadHistory(currentSessionId).finally(() => {
        connectToStream(currentSessionId);
      });
    } else if (currentSessionId) {
      // 已有消息缓存，只需确保 SSE 连接到该会话
      connectToStream(currentSessionId);
    }
  }, [currentSessionId]);

  // 自动滚动到底部
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  // 切换会话时重置滚动状态
  useEffect(() => {
    stickToBottomRef.current = true;
    setShowJumpToBottom(false);
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [currentSessionId]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < 40;
    stickToBottomRef.current = atBottom;
    setShowJumpToBottom(!atBottom);
  };

  const jumpToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    stickToBottomRef.current = true;
    setShowJumpToBottom(false);
  };

  const handleSend = (text: string, files?: File[]) => {
    sendMessage(text, files);
  };

  const handleStop = () => {
    if (currentSessionId) {
      stopSession(currentSessionId);
    }
  };

  const isEmpty = messages.length === 0 && !isLoadingHistory;

  return (
    <div
      className="flex-1 flex flex-col h-full overflow-hidden relative"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isEmpty ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h2 className="text-[28px] font-normal text-text">
              {selectedAgent ? `嗨~ 我是 ${selectedAgent.name}` : '嗨~ 我能为你做什么？'}
            </h2>
          </div>


          <div className="w-full max-w-[628px] flex flex-col gap-5">
            <ChatInput
              onSend={handleSend}
              disabled={isStreaming}
              isStreaming={isStreaming}
              onStop={handleStop}
              isDragOver={isDragOver}
            />
          </div>
        </div>
      ) : (
        <>
          <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-6 py-4 space-y-4 relative">
            {isLoadingHistory ? (
              <div className="flex items-center justify-center h-32 text-sm text-text-muted">
                加载历史消息中...
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
              </>
            )}
          </div>
          <div className="relative p-4 border-t border-gray-100">
            {showJumpToBottom && (
              <button
                onClick={jumpToBottom}
                className="absolute -top-5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white border border-gray-200 shadow flex items-center justify-center text-text-muted hover:text-text transition"
                title="回到底部"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            )}
            <ChatInput
              onSend={handleSend}
              disabled={isStreaming}
              isStreaming={isStreaming}
              onStop={handleStop}
              isDragOver={isDragOver}
            />
          </div>
        </>
      )}
    </div>
  );
}
