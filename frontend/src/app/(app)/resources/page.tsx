'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Upload } from 'lucide-react';
import api from '@/lib/api';
import type { Paginated, Resource } from '@/types';
import { formatDate, RESOURCE_TYPES, typeLabel } from '@/lib/format';
import { EmptyState, ErrorNote, Loading, PageHead, Pager } from '@/components/kb/parts';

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
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="RESOURCE / 课程资料"
        title="课程资料库"
        lede="资料按课程、类型与上传时间索引。搜索使用后端的 title/description 匹配；没有结果时不会补推荐内容。"
        aside={
          <Link href="/upload" className="d3-btn d3-btn--primary d3-btn--sm">
            <Upload aria-hidden="true" style={{ width: 12, height: 12 }} /> 上传资料
          </Link>
        }
      />

      <div className="kb-toolbar">
        <div className="kb-search kb-search--inline">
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
        <span className="d3-select">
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
        </span>
        <span className="d3-select">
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
        </span>
      </div>

      <div className="d3-cluster">
        <button
          type="button"
          className="d3-chip"
          aria-pressed={type === ''}
          onClick={() => {
            setType('');
            setPage(1);
          }}
        >
          全部
        </button>
        {RESOURCE_TYPES.map((item) => (
          <button
            key={item.value}
            type="button"
            className="d3-chip"
            aria-pressed={type === item.value}
            onClick={() => {
              setType(item.value);
              setPage(1);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="d3-stack d3-mt-4">
        {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}
      </div>

      {loading ? (
        <Loading label="正在读取资料列表…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="没有匹配的资料"
          description={
            q || type
              ? '当前筛选条件下没有记录。可以清空搜索词或切换类型。'
              : '资料库为空。上传第一份资料后，这里会显示真实条目。'
          }
          actionHref="/upload"
          actionLabel="上传资料"
        />
      ) : (
        <>
          <div className="kb-list-meta">
            <span>{data?.total ?? 0} 条记录</span>
            <span>
              PAGE {data?.page ?? 1} / {data?.pages || 1}
            </span>
          </div>
          <div className="kb-cards">
            {items.map((resource) => (
              <Link key={resource.id} href={'/resources/' + resource.id} className="d3-card">
                <div className="d3-card__body">
                  <div className="d3-card__top">
                    <span className="d3-badge">{typeLabel(resource.resource_type)}</span>
                    <span className="d3-caption">{resource.year || '—'}</span>
                  </div>
                  <h2 className="d3-card__title">{resource.title}</h2>
                  <p className="d3-card__excerpt">{resource.description || '暂无描述。'}</p>
                  <div className="d3-card__meta">
                    <span>{resource.course_name || '课程未标注'}</span>
                    <span>{resource.college_name || '学院未标注'}</span>
                  </div>
                  <div className="d3-card__foot">
                    <span>{resource.uploader_name || '匿名上传'}</span>
                    <span>{formatDate(resource.created_at)}</span>
                  </div>
                  <div className="d3-card__meta">
                    <span>{resource.download_count} 下载</span>
                    <span>{resource.view_count} 浏览</span>
                    <span>{resource.avg_rating ? resource.avg_rating.toFixed(1) : '—'} 评分</span>
                  </div>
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
