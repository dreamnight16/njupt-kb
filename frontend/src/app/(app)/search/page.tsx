'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import api from '@/lib/api';
import type { SearchResult } from '@/types';
import { EmptyState, ErrorNote, Loading, PageHead } from '@/components/kb/parts';

type SearchType = 'all' | 'resources' | 'experiences';

const scopes = [
  { value: 'all', label: '全部' },
  { value: 'resources', label: '课程资料' },
  { value: 'experiences', label: '保研经验' },
];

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
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="SEARCH / 全库检索"
        title="搜索资料与经验"
        lede="检索课程资料的标题/描述，以及保研经验的目标院校、专业和建议。结果由后端全文匹配返回，不生成摘要。"
      />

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
        <button type="submit" className="d3-btn d3-btn--primary">
          检索
        </button>
      </form>

      <div className="d3-cluster d3-mt-4" role="group" aria-label="搜索范围">
        {scopes.map((scope) => (
          <button
            key={scope.value}
            type="button"
            className="d3-chip"
            aria-pressed={type === scope.value}
            onClick={() => {
              setType(scope.value as SearchType);
              run(q, scope.value as SearchType);
            }}
          >
            {scope.label}
          </button>
        ))}
      </div>

      <div className="d3-stack d3-mt-4">
        {error ? <ErrorNote message={error} onRetry={() => run(q, type)} /> : null}
        {loading ? <Loading label="正在检索…" /> : null}
      </div>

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
          <div className="kb-list-meta">
            <span>QUERY / {q}</span>
            <span>{results.length} 条结果</span>
          </div>
          <div className="d3-list">
            {results.map((result) => {
              const href = result.type === 'resource' ? '/resources/' + result.id : '/baoyan?tab=experiences';
              return (
                <Link key={result.type + result.id} href={href} className="d3-list__item">
                  <span className="d3-list__index">{result.type === 'resource' ? 'RES' : 'EXP'}</span>
                  <span className="d3-list__main">
                    <span className="d3-list__title">{result.title}</span>
                    <span className="d3-list__meta">
                      {result.type === 'resource'
                        ? result.course_name || '课程未标注'
                        : (result.target_university || '目标院校未标注') +
                          ' · ' +
                          (result.year || '年份未标注')}
                    </span>
                    {result.description ? <span className="kb-result-desc">{result.description}</span> : null}
                  </span>
                  <span className="d3-badge">{result.type === 'resource' ? result.resource_type || '资料' : '保研经验'}</span>
                  <span className="d3-list__end">{new Date(result.created_at).toLocaleDateString('zh-CN')}</span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
