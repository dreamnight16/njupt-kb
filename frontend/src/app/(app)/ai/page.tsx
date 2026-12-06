'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  FileText,
  Route,
  Search,
  Save,
  User,
  Loader2,
} from 'lucide-react';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import toast from 'react-hot-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const MODES = [
  { key: 'resources', label: '资料检索', icon: FileText },
  { key: 'experiences', label: '经验检索', icon: Route },
  { key: 'all', label: '全部检索', icon: Search },
];

const QUICK_QUERIES = ['保研经验', '竞赛资料', '考研'];

const INITIAL_MESSAGE =
  '这是本地关键词检索，不调用大模型，也不会生成答案。检索范围是库内已上传资源的标题、描述，以及保研经验的目标院校、目标专业和建议；没有匹配记录时会明确提示。';

export default function AIPage() {
  const { isAuthenticated } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: INITIAL_MESSAGE },
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('all');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.post('/ai/chat', { message: text, session_type: mode });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch {
      toast.error('检索失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuery = (query: string) => {
    setInput(query);
  };

  const handleSavePlan = async () => {
    if (!isAuthenticated) {
      toast.error('请先登录');
      return;
    }
    const lastUser = [...messages].reverse().find((msg) => msg.role === 'user');
    const lastAssistant = [...messages].reverse().find((msg) => msg.role === 'assistant');
    if (!lastUser || !lastAssistant) {
      toast.error('请先进行一次检索');
      return;
    }

    try {
      await api.post('/ai/plans', {
        plan_type: mode,
        input_params: { query: lastUser.content },
        plan_content: { text: lastAssistant.content },
      });
      toast.success('检索记录已保存');
    } catch {
      toast.error('保存失败，请稍后重试');
    }
  };

  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, i) => {
      if (line.startsWith('## ')) {
        return <h3 key={i} className="text-base font-semibold text-gray-900 mt-3 mb-2">{line.slice(3)}</h3>;
      }
      if (line.startsWith('### ')) {
        return <h4 key={i} className="text-sm font-semibold text-gray-800 mt-2 mb-1">{line.slice(4)}</h4>;
      }
      if (line.startsWith('- ')) {
        return <li key={i} className="text-sm text-gray-600 ml-4 list-disc">{line.slice(2)}</li>;
      }
      if (line.startsWith('**') && line.endsWith('**')) {
        return <p key={i} className="text-sm font-bold text-gray-800 mt-2">{line.slice(2, -2)}</p>;
      }
      if (line.trim() === '') return <br key={i} />;
      return <p key={i} className="text-sm text-gray-600">{line}</p>;
    });
  };

  const activeMode = MODES.find((m) => m.key === mode);

  return (
    <div className="max-w-3xl mx-auto space-y-4 h-[calc(100vh-12rem)] flex flex-col">
      {/* Mode Selector */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              mode === m.key
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <m.icon className="w-3.5 h-3.5" />
            {m.label}
          </button>
        ))}
      </div>

      {/* Chat area */}
      <Card className="flex-1 flex flex-col overflow-hidden" padding="none">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-indigo-600" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-sm">{msg.content}</p>
                ) : (
                  <div>{renderMessageContent(msg.content)}</div>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 正在检索库内记录
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick queries */}
        <div className="px-4 pb-3 flex items-center gap-2">
          <span className="text-xs text-gray-400">快捷提问：</span>
          {QUICK_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => handleQuickQuery(q)}
              className="px-2.5 py-1 text-xs bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input area */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`在${activeMode?.label || '库内'}中检索关键词`}
              className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <Button onClick={handleSend} disabled={!input.trim() || loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </Card>

      {/* Save plan button */}
      {messages.some((msg) => msg.role === 'user') && (
        <div className="flex justify-center">
          <Button variant="secondary" size="sm" onClick={handleSavePlan} disabled={loading}>
            <Save className="w-4 h-4 mr-1.5" /> 保存检索记录
          </Button>
        </div>
      )}
    </div>
  );
}
