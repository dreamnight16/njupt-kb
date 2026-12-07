'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bot, Database, Send, UserRound } from 'lucide-react';
import api from '@/lib/api';
import type { AIChatSource, ChatMessage } from '@/types';
import { ErrorNote } from '@/components/kb/parts';

const suggestions = [
  '高等数学期末试卷',
  '东南大学 计算机 保研',
  '数据结构 复习资料',
  '转专业 面试',
];

interface Message extends ChatMessage {
  sources?: AIChatSource[];
}

const intro: Message = {
  role: 'assistant',
  content:
    '这是库内关键词检索，不是生成式大模型。\n\n' +
    '输入课程名、资料主题、目标院校或专业，我会返回数据库中匹配的资料与保研经验，并列出条目链接。' +
    '没有匹配记录时会直接说明没有找到，不会编造答案。',
  model: 'local-keyword-retrieval',
};

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([intro]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    setError('');
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content }]);
    setPending(true);
    try {
      const response = await api.post('/ai/chat', { message: content, session_type: 'all' });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.data.response,
          model: response.data.model_used,
          sources: response.data.sources ?? [],
        },
      ]);
    } catch {
      setError('问答接口不可用。请确认后端已启动并且登录状态有效。');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '请求失败：没有取得后端响应。', model: 'error' },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="kb-page">
      <Link href="/" className="kb-back mono"><ArrowLeft aria-hidden="true" /> HOME</Link>
      <header className="kb-pagehead">
        <div>
          <p className="kb-kicker">LOCAL RETRIEVAL / 知识问答</p>
          <h1>在库里找答案</h1>
          <p className="kb-lede">
            后端只做关键词匹配，返回已有资料与经验条目；不调用付费模型，不生成未经来源支持的结论。
          </p>
        </div>
        <aside className="kb-pagehead-aside">
          <span className="mono">MODEL / NONE · RETRIEVAL / LOCAL</span>
        </aside>
      </header>

      {error ? <ErrorNote message={error} /> : null}

      <div className="kb-chat">
        <section className="kb-chat-main">
          <div className="kb-chat-log" role="log" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={'kb-msg ' + (message.role === 'user' ? 'user' : 'bot')}>
                <span className="kb-msg-icon" aria-hidden="true">
                  {message.role === 'user' ? <UserRound /> : <Bot />}
                </span>
                <div>
                  <div className="kb-msg-meta mono">
                    {message.role === 'user' ? 'YOU' : 'KB RETRIEVAL'}
                    {message.model ? ' · ' + message.model : ''}
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{message.content}</p>
                  {message.sources && message.sources.length > 0 ? (
                    <ul className="kb-sources">
                      {message.sources.map((source) => (
                        <li key={source.kind + source.id}>
                          <Link href={source.kind === 'resource' ? '/resources/' + source.id : '/baoyan?tab=experiences'}>
                            <span className="mono">{source.kind === 'resource' ? 'RES' : 'EXP'}</span>
                            {source.title}
                            {source.subtitle ? <em>{source.subtitle}</em> : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ))}
            {pending ? (
              <div className="kb-msg bot">
                <span className="kb-msg-icon" aria-hidden="true"><Bot /></span>
                <div>
                  <div className="kb-msg-meta mono">KB RETRIEVAL</div>
                  <p className="kb-typing">正在匹配库内条目…</p>
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <form
            className="kb-chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="输入关键词，例如：高等数学 期末 试卷"
              aria-label="输入检索问题"
            />
            <button type="submit" className="d-btn" disabled={pending || !input.trim()}>
              <Send aria-hidden="true" /> 检索
            </button>
          </form>
        </section>

        <aside className="kb-aside">
          <div className="kb-panel">
            <span className="mono">SEARCH SCOPE</span>
            <ul className="kb-scope">
              <li><Database aria-hidden="true" /> 资料标题与描述</li>
              <li><Database aria-hidden="true" /> 保研目标院校 / 专业 / 建议</li>
              <li><Database aria-hidden="true" /> 最多返回 5 条来源</li>
            </ul>
            <p className="kb-meta">检索范围由后端 ai.py 固定，不读取未公开字段。</p>
          </div>
          <div className="kb-panel">
            <span className="mono">TRY</span>
            <div className="kb-suggestions">
              {suggestions.map((item) => (
                <button key={item} type="button" className="kb-chip" onClick={() => send(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="kb-panel">
            <span className="mono">BOUNDARY</span>
            <p className="kb-meta">
              这不是 ChatGPT 类生成式问答，也不保证答案完整。检索命中依赖数据库是否已有对应资料；
              需要新增内容时请上传资料或分享经验。
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
