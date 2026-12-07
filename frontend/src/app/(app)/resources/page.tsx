'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, SlidersHorizontal, Upload } from 'lucide-react';
import api from '@/lib/api';
import type { Paginated, Resource } from '@/types';
import { formatDate, RESOURCE_TYPES, typeLabel } from '@/lib/format';
import { EmptyState, ErrorNote, Loading, Pager } from '@/components/kb/parts';

const sortOptions = [
  { value: 'newest', label: '最新上传' },
  { value: 'downloads', label: '下载最多' },
  { value: 'rating', label: '评分最高' },
];

export default function ResourcesPage() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Resource> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialType = params.get('type');
    if (initialType && RESOURCE_TYPES.some((item) => item.value === initialType)) setType(initialType);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/resources', {
          params: {
            page,
            page_size: 12,
            sort,
            ...(q.trim() ? { search: q.trim() } : {}),
            ...(type ? { resource_type: type } : {}),
          },
        });
        if (!cancelled) setData(response.data);
      } catch {
        if (!cancelled) {
          setData(null);
          setError('资料列表没有加载成功。请确认后端已启动。');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q, type, sort, page, reloadKey]);

  const items = data?.items ?? [];

  return (
    <div className="kb-page">
      <header className="kb-pagehead">
        <div>
          <Link href="/" className="kb-back mono"><ArrowLeft aria-hidden="true" /> HOME</Link>
          <p className="kb-kicker">RESOURCE / 课程资料</p>
          <h1>课程资料库</h1>
          <p className="kb-lede">
            资料按课程、类型与上传时间索引。搜索使用后端的 title/description 匹配；
            没有结果时不会补推荐内容。
          </p>
        </div>
        <aside className="kb-pagehead-aside">
          <Link href="/upload" className="d-btn">
            <Upload aria-hidden="true" /> 上传资料
          </Link>
        </aside>
      </header>

      <div className="kb-toolbar">
        <div className="kb-searchline">
          <Search aria-hidden="true" />
          <input
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
            placeholder="按标题或描述搜索"
            aria-label="搜索资料"
          />
        </div>
        <label className="kb-select">
          <SlidersHorizontal aria-hidden="true" />
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            aria-label="资料类型"
          >
            <option value="">全部类型</option>
            {RESOURCE_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="kb-select">
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            aria-label="排序方式"
          >
            {sortOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="kb-chips">
        <button type="button" className={'kb-chip' + (type === '' ? ' on' : '')} onClick={() => { setType(''); setPage(1); }}>
          全部
        </button>
        {RESOURCE_TYPES.map((item) => (
          <button
            key={item.value}
            type="button"
            className={'kb-chip' + (type === item.value ? ' on' : '')}
            onClick={() => {
              setType(item.value);
              setPage(1);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}

      {loading ? (
        <Loading label="正在读取资料列表…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="没有匹配的资料"
          description={q || type ? '当前筛选条件下没有记录。可以清空搜索词或切换类型。' : '资料库为空。上传第一份资料后，这里会显示真实条目。'}
          actionHref="/upload"
          actionLabel="上传资料"
        />
      ) : (
        <>
          <div className="kb-list-meta mono">
            <span>{data?.total ?? 0} 条记录</span>
            <span>PAGE {data?.page ?? 1} / {data?.pages || 1}</span>
          </div>
          <div className="kb-cards">
            {items.map((resource) => (
              <Link key={resource.id} href={'/resources/' + resource.id} className="kb-card kb-card-link">
                <div className="kb-card-top">
                  <span className="kb-pill">{typeLabel(resource.resource_type)}</span>
                  <span className="mono">{resource.year || '—'}</span>
                </div>
                <h2>{resource.title}</h2>
                <p>{resource.description || '暂无描述。'}</p>
                <div className="kb-meta-line">
                  <span>{resource.course_name || '课程未标注'}</span>
                  <span>{resource.college_name || '学院未标注'}</span>
                </div>
                <div className="kb-card-foot">
                  <span>{resource.uploader_name || '匿名上传'}</span>
                  <span>{formatDate(resource.created_at)}</span>
                </div>
                <div className="kb-card-stats mono">
                  <span>{resource.download_count} 下载</span>
                  <span>{resource.view_count} 浏览</span>
                  <span>{resource.avg_rating ? resource.avg_rating.toFixed(1) : '—'} 评分</span>
                </div>
              </Link>
            ))}
          </div>
          <Pager page={data?.page ?? 1} pages={data?.pages ?? 1} onChange={setPage} />
        </>
      )}
    </div>
  );
}
