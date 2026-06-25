import { useState, useEffect } from 'react';
import NavSidebar from '../components/NavSidebar';
import type { ViewType } from '../components/NavSidebar';
import SessionPanel from '../components/SessionPanel';
import ChatArea from '../components/ChatArea';
import ExpertsView from '../components/ExpertsView';
import { useAuthStore } from '../stores/authStore';
import { useSession } from '../hooks/useSession';
import qcaLogo from '../assets/qca.svg';

export default function ConsolePage() {
  const [activeTab, setActiveTab] = useState<ViewType>('chat');
  const { logout } = useAuthStore();
  const { newChat, loadSessions } = useSession();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions();
    }
  }, [isAuthenticated]);

  const handleStartChat = () => {
    setActiveTab('chat');
    newChat();
  };

  return (
    <div className="h-screen w-screen flex flex-row overflow-hidden bg-white">
      <NavSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="h-14 bg-white flex items-center justify-between px-4 shrink-0 border-b border-gray-50">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2">
              <img src={qcaLogo} alt="QCA Logo" className="h-6" />
              <span className="text-[17px] font-semibold text-[#141414]">Quickstart</span>
            </div>

          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={logout}
              className="text-xs text-black/60 hover:text-black transition px-3 py-1.5 rounded-lg hover:bg-gray-100"
            >
              退出
            </button>
          </div>
        </div>

        {/* Body: SessionPanel + Content */}
        <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
          {activeTab === 'chat' && (
            <SessionPanel onNewChat={newChat} />
          )}

          <div className={`flex-1 overflow-hidden ${activeTab === 'chat' ? 'flex flex-row gap-4 px-4 pb-2' : ''}`}>
            {activeTab === 'chat' && (
              <div className="flex-1 min-w-0">
                <ChatArea />
              </div>
            )}
            {activeTab === 'experts' && <ExpertsView onStartChat={handleStartChat} />}
          </div>
        </div>
      </div>
    </div>
  );
}
