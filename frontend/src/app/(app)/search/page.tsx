'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import api from '@/lib/api';
import type { SearchResult } from '@/types';
import { EmptyState, ErrorNote, Loading } from '@/components/kb/parts';

type SearchType = 'all' | 'resources' | 'experiences';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [type, setType] = useState<SearchType>('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  async function run(term: string, searchType: SearchType) {
    if (!term.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/search', { params: { q: term.trim(), type: searchType, limit: 30 } });
      setResults(Array.isArray(response.data?.results) ? response.data.results : []);
      setSearched(true);
    } catch {
      setResults([]);
      setError('搜索接口不可用。请确认后端已启动。');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('q') || '';
    setQ(initial);
    if (initial) run(initial, 'all');
    // The query only seeds the box once; later searches are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="kb-page">
      <Link href="/" className="kb-back mono"><ArrowLeft aria-hidden="true" /> HOME</Link>
      <header className="kb-pagehead">
        <div>
          <p className="kb-kicker">SEARCH / 全库检索</p>
          <h1>搜索资料与经验</h1>
          <p className="kb-lede">
            检索课程资料的标题/描述，以及保研经验的目标院校、专业和建议。
            结果由后端全文匹配返回，不生成摘要。
          </p>
        </div>
      </header>

      <form
        className="kb-search"
        onSubmit={(event) => {
          event.preventDefault();
          run(q, type);
        }}
        role="search"
      >
        <Search aria-hidden="true" />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="输入课程名、资料主题、目标院校…"
          aria-label="搜索关键词"
          autoFocus
        />
        <button type="submit">检索</button>
      </form>

      <div className="kb-tabs" role="tablist" aria-label="搜索范围">
        {[
          { value: 'all', label: '全部' },
          { value: 'resources', label: '课程资料' },
          { value: 'experiences', label: '保研经验' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={type === tab.value}
            className={'kb-tab' + (type === tab.value ? ' on' : '')}
            onClick={() => {
              setType(tab.value as SearchType);
              run(q, tab.value as SearchType);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? <ErrorNote message={error} onRetry={() => run(q, type)} /> : null}
      {loading ? <Loading label="正在检索…" /> : null}

      {!loading && searched && results.length === 0 ? (
        <EmptyState
          title="没有匹配结果"
          description="后端没有找到包含该关键词的记录。可以换一个更短的关键词，或先上传/分享资料。"
          actionHref="/upload"
          actionLabel="上传资料"
        />
      ) : null}

      {!loading && results.length > 0 ? (
        <>
          <div className="kb-list-meta mono">
            <span>QUERY / {q}</span>
            <span>{results.length} 条结果</span>
          </div>
          <div className="kb-rows kb-rows-bordered">
            {results.map((result) => {
              const href = result.type === 'resource' ? '/resources/' + result.id : '/baoyan?tab=experiences';
              return (
                <Link key={result.type + result.id} href={href} className="kb-row kb-row-wide">
                  <span className="mono kb-index">{result.type === 'resource' ? 'RES' : 'EXP'}</span>
                  <div>
                    <strong>{result.title}</strong>
                    <p className="kb-meta">
                      {result.type === 'resource'
                        ? result.course_name || '课程未标注'
                        : (result.target_university || '目标院校未标注') + ' · ' + (result.year || '年份未标注')}
                    </p>
                    {result.description ? <p className="kb-result-desc">{result.description}</p> : null}
                  </div>
                  <span className="kb-pill">{result.type === 'resource' ? result.resource_type || '资料' : '保研经验'}</span>
                  <span className="kb-meta">{new Date(result.created_at).toLocaleDateString('zh-CN')}</span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
