import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  Settings, 
  MessageSquare, 
  Download, 
  ChevronRight,
  Menu,
  X,
  GraduationCap,
  Key
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppData, Student, Grade, Subject, Class } from './types';
import { DEMO_DATA } from './constants';
import { cn } from './lib/utils';

// Components
import Dashboard from './components/Dashboard';
import ClassManager from './components/ClassManager';
import AITutor from './components/AITutor';
import SettingsView from './components/SettingsView';

type View = 'dashboard' | 'classes' | 'ai' | 'settings' | 'export';

export default function App() {
  const [data, setData] = useState<AppData>(DEMO_DATA);
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // API Settings State
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-3-flash-preview');
  
  const AI_MODELS = [
    { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash', desc: 'Nhanh, nhẹ, mặc định' },
    { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro', desc: 'Thông minh nhất, phân tích sâu' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', desc: 'Mô hình dự phòng' }
  ];

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('edugrade_data');
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load saved data');
      }
    }

    const storedKey = localStorage.getItem('edugrade_gemini_api_key');
    const storedModel = localStorage.getItem('edugrade_gemini_model');
    if (storedKey) setApiKey(storedKey);
    if (storedModel) setSelectedModel(storedModel);
    else if (!storedKey) {
      setIsSettingsModalOpen(true);
    }
  }, []);

  const saveData = (newData: AppData) => {
    setData(newData);
    localStorage.setItem('edugrade_data', JSON.stringify(newData));
  };

  const saveApiSettings = () => {
    localStorage.setItem('edugrade_gemini_api_key', apiKey);
    localStorage.setItem('edugrade_gemini_model', selectedModel);
    setIsSettingsModalOpen(false);
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classes', label: 'Quản lý lớp', icon: Users },
    { id: 'ai', label: 'AI Tutor', icon: MessageSquare },
    { id: 'settings', label: 'Cài đặt', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {!isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(true)}
          />
        )}
      </AnimatePresence>

      {/* API Settings Modal */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl relative">
            {!apiKey && (
               <div className="absolute top-4 right-4">
                 <button onClick={() => setIsSettingsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                    <X className="w-5 h-5" />
                 </button>
               </div>
            )}
            {apiKey && (
               <button onClick={() => setIsSettingsModalOpen(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                 <X className="w-5 h-5" />
               </button>
            )}
            
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-xl">Cấu hình AI</h3>
                <p className="text-xs text-slate-500">Thiết lập Gemini API để sử dụng các tính năng thông minh</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Google Gemini API Key</label>
                <input 
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Nhập API Key của bạn (AIzaSy...)"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Lấy API Key miễn phí tại: <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Google AI Studio</a>
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Chọn Model AI Ưu Tiên</label>
                <div className="grid grid-cols-1 gap-3">
                  {AI_MODELS.map(model => (
                    <button
                      key={model.id}
                      onClick={() => setSelectedModel(model.id)}
                      className={cn(
                        "p-4 text-left border rounded-xl transition-all",
                        selectedModel === model.id 
                          ? "border-blue-500 bg-blue-50" 
                          : "border-slate-200 hover:border-blue-300 bg-white"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn("font-bold text-sm", selectedModel === model.id ? "text-blue-700" : "text-slate-700")}>
                          {model.label} {model.id === 'gemini-3-flash-preview' && '(Default)'}
                        </span>
                        {selectedModel === model.id && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{model.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={saveApiSettings}
                disabled={!apiKey.trim()}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-all shadow-lg"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transition-transform lg:relative lg:translate-x-0",
        !isSidebarOpen && "-translate-x-full"
      )}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-orange-500 rounded-xl flex items-center justify-center text-white shadow-lg">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">EduGrade</h1>
            <span className="text-xs text-slate-500">THCS Smart Manager</span>
          </div>
        </div>

        <nav className="mt-6 px-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveView(item.id as View);
                if (window.innerWidth < 1024) setIsSidebarOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                activeView === item.id 
                  ? "bg-slate-100 text-blue-600 font-medium shadow-sm" 
                  : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
            <p className="text-xs text-blue-700 font-medium mb-1">Cần hỗ trợ?</p>
            <p className="text-[10px] text-blue-600 leading-tight">Gemini AI luôn sẵn sàng giúp bạn phân tích học bạ.</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-bottom border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 hover:bg-slate-100 rounded-lg"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSettingsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 font-bold text-xs rounded-xl transition-colors border border-red-100"
            >
              <Key className="w-4 h-4" />
              <span className="hidden sm:inline">{apiKey ? 'Cấu hình API' : 'Lấy API key để sử dụng app'}</span>
            </button>

            <button 
              onClick={() => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `edugrade-backup-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }, 0);
              }}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Backup</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeView === 'dashboard' && <Dashboard data={data} />}
              {activeView === 'classes' && <ClassManager data={data} onUpdate={saveData} />}
              {activeView === 'ai' && <AITutor data={data} />}
              {activeView === 'settings' && <SettingsView data={data} onUpdate={saveData} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
