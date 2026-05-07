import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, BrainCircuit, History } from 'lucide-react';
import { Marked } from 'marked';
import { AppData } from '../types';
import { askAITutor, analyzeStudentPerformance } from '../services/geminiService';
import { cn } from '../lib/utils';

const marked = new Marked();

export default function AITutor({ data }: { data: AppData }) {
  const [messages, setMessages] = useState<{ role: 'ai' | 'user'; content: string }[]>([
    { role: 'ai', content: 'Chào thầy cô! Tôi là trợ lý EduGrade AI. Tôi có thể giúp thầy cô phân tích bảng điểm hoặc gợi ý bài giảng.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    // Context from data
    const context = `Tổng số học sinh: ${data.students.length}, Danh sách lớp: ${data.classes.map(c => c.name).join(', ')}`;
    
    try {
      const response = await askAITutor(userMsg, context);
      setMessages(prev => [...prev, { role: 'ai', content: response }]);
    } catch (e: any) {
      setMessages(prev => [...prev, { role: 'ai', content: `**Đã dừng do lỗi:** ${e.message || 'Có lỗi xảy ra khi gọi AI.'}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-250px)] max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-bottom border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold">Hỏi đáp với AI</h3>
            <p className="text-xs text-slate-500">Phân tích học tập và trợ giúp bài giảng</p>
          </div>
        </div>
        <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
          <History className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
      >
        {messages.map((m, i) => (
          <div key={i} className={cn(
            "flex gap-4 max-w-[90%]",
            m.role === 'user' ? "ml-auto flex-row-reverse" : ""
          )}>
            <div className={cn(
              "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
              m.role === 'ai' ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600"
            )}>
              {m.role === 'ai' ? <Sparkles className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </div>
            <div className={cn(
              "p-4 rounded-2xl text-sm leading-relaxed",
              m.role === 'ai' ? "bg-slate-100 text-slate-800" : "bg-blue-600 text-white shadow-blue-200 shadow-lg"
            )}>
              <div 
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: m.role === 'ai' ? marked.parse(m.content) : m.content }} 
              />
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-4 max-w-[80%] animate-pulse">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 shrink-0" />
            <div className="p-4 rounded-2xl bg-slate-100 w-full h-12" />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 border-t border-slate-100 bg-slate-50/30">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Đặt câu hỏi: 'Phân tích điểm lớp 9A1' hoặc 'Gợi ý bài tập Toán 9'..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="w-full pl-6 pr-16 py-4 bg-white border border-slate-200 rounded-2xl shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 disabled:opacity-50 disabled:shadow-none transition-all"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="mt-3 text-[10px] text-center text-slate-400">
          EduGrade AI có thể mắc sai sót. Vui lòng kiểm tra lại các thông tin quan trọng.
        </p>
      </div>
    </div>
  );
}
