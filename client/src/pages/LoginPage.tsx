import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import qcaLogo from '../assets/qca.svg';

export default function LoginPage() {
  const { login, isLoading, error, clearError } = useAuthStore();
  const [username, setUsername] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) return;
    login(name);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top navbar */}
      <header className="h-14 border-b border-[#D5D8E6] flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <img src={qcaLogo} alt="QCA Logo" className="h-6" />
          <span className="text-[17px] font-semibold text-[#141414]">Quickstart</span>
        </div>
      </header>

      {/* Main area */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[960px] pointer-events-none">
          <div className="w-full h-[300px] bg-gradient-to-t from-[#EDEEF6] to-transparent rounded-t-full opacity-40" />
        </div>

        {/* Login card + help area */}
        <div className="relative z-10 flex flex-col items-center w-full max-w-[436px] px-4 sm:px-0">
          {/* Login card */}
          <div className="w-full bg-white rounded-3xl shadow-[inset_0_0_0_1px_#D5D8E6] flex flex-col justify-between items-center py-8 min-h-[370px]">
            <form onSubmit={handleSubmit} className="w-full px-8 flex flex-col gap-14">
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-medium text-black">用户登录</h2>
              </div>

              <div className="border-b-[1px] border-[#3550FF] pb-0">
                <div className="flex items-center h-[54px]">
                  <div className="w-0.5 h-[22px] bg-[#3550FF] shrink-0" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); clearError(); }}
                    placeholder="请输入用户名"
                    className="flex-1 ml-2 text-sm outline-none bg-transparent placeholder:text-black/30"
                    autoFocus
                  />
                </div>
              </div>
            </form>

            {error && (
              <div className="mx-8 mt-4 w-[calc(100%-64px)] bg-red-50 text-red-600 text-sm px-4 py-2 rounded-xl border border-red-100">
                {error}
              </div>
            )}

            <div className="w-full px-8 flex justify-end items-center mt-auto pt-6">
              <button
                type="submit"
                disabled={isLoading || !username.trim()}
                onClick={handleSubmit}
                className="w-[200px] h-14 rounded-full bg-[#3550FF] text-white text-sm font-medium
                           hover:bg-[#2a42e0] disabled:opacity-50 disabled:cursor-not-allowed
                           transition flex items-center justify-center"
              >
                {isLoading ? (
                  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  '确认并登录'
                )}
              </button>
            </div>
          </div>

          {/* Help entry */}
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="mt-4 flex items-center gap-1.5 text-sm text-[#3550FF]/80 hover:text-[#3550FF] transition-colors cursor-pointer select-none"
          >
            <span className="text-base">💡</span>
            <span>{showHelp ? '收起帮助' : '使用帮助'}</span>
            <svg
              className={`w-3.5 h-3.5 transition-transform duration-300 ${showHelp ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Help panel */}
          <div
            className="w-full overflow-hidden transition-all duration-300 ease-in-out"
            style={{
              maxHeight: showHelp ? '320px' : '0px',
              opacity: showHelp ? 1 : 0,
              marginTop: showHelp ? '12px' : '0px',
            }}
          >
            <div className="w-full bg-[#F0F4FF] border border-[#D5DEFF] rounded-2xl p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 rounded-full bg-[#3550FF]/10 text-[#3550FF] text-xs flex items-center justify-center font-medium">1</span>
                <p className="text-sm text-[#333] leading-relaxed">
                  这是一个 <strong>演示程序（Demo）</strong>，用于体验 Qoder Cloud Agents 的能力，尽情探索吧 🎉
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 rounded-full bg-[#3550FF]/10 text-[#3550FF] text-xs flex items-center justify-center font-medium">2</span>
                <p className="text-sm text-[#333] leading-relaxed">
                  请确保项目根目录的 <code className="bg-white/70 px-1.5 py-0.5 rounded text-xs border border-[#D5DEFF]">.env</code> 文件中已正确配置 <code className="bg-white/70 px-1.5 py-0.5 rounded text-xs border border-[#D5DEFF]">QODER_API_KEY</code>（可参考 <code className="bg-white/70 px-1.5 py-0.5 rounded text-xs border border-[#D5DEFF]">.env.example</code>）
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 rounded-full bg-[#3550FF]/10 text-[#3550FF] text-xs flex items-center justify-center font-medium">3</span>
                <p className="text-sm text-[#333] leading-relaxed">
                  输入 <strong>任意用户名</strong> 即可进入，无需密码，轻松开始 ✨
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
