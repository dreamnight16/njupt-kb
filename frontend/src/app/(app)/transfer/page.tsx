'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRightLeft, ExternalLink } from 'lucide-react';
import api from '@/lib/api';
import type { Paginated, TransferCase, TransferPolicy } from '@/types';
import { formatDate } from '@/lib/format';
import { EmptyState, ErrorNote, Loading, PageHead, Pager } from '@/components/kb/parts';

function Dict({ value }: { value: Record<string, unknown> | null | undefined }) {
  if (!value || Object.keys(value).length === 0) return <span className="d3-small">未标注</span>;
  return (
    <dl className="kb-mini-facts">
      {Object.entries(value).map(([key, item]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function TransferPage() {
  const [tab, setTab] = useState<'policies' | 'cases'>('policies');
  const [policies, setPolicies] = useState<TransferPolicy[]>([]);
  const [cases, setCases] = useState<Paginated<TransferCase> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (tab === 'policies') {
          const response = await api.get('/transfer/policies');
          if (!cancelled) setPolicies(Array.isArray(response.data) ? response.data : []);
        } else {
          const response = await api.get('/transfer/cases', { params: { page, page_size: 10 } });
          if (!cancelled) setCases(response.data);
        }
      } catch {
        if (!cancelled) setError(tab === 'policies' ? '转专业政策没有加载成功。' : '转专业案例没有加载成功。');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [tab, page, reloadKey]);

  const items = cases?.items ?? [];

  return (
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="MAJOR TRANSFER / 转专业"
        title="转专业政策与案例"
        lede="只展示数据库中已有的政策字段和用户分享的案例。GPA、考试科目、面试要求等字段缺失时显示未标注，不用推测值替代学校文件。"
        aside={<span className="d3-mono">NO PREDICTED ADMISSION RATE</span>}
      />

      <div className="d3-tabs" role="tablist" aria-label="转专业内容">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'policies'}
          className="d3-tab"
          onClick={() => setTab('policies')}
        >
          政策
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cases'}
          className="d3-tab"
          onClick={() => {
            setTab('cases');
            setPage(1);
          }}
        >
          案例
        </button>
      </div>

      <div className="d3-stack d3-mt-4">
        {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}
        {loading ? <Loading label="正在读取转专业信息…" /> : null}
      </div>

      {!loading && tab === 'policies' ? (
        policies.length === 0 ? (
          <EmptyState
            title="还没有转专业政策"
            description="数据库中没有政策记录。需要由来源明确的投稿建立，页面不会生成条款。"
          />
        ) : (
          <div className="kb-cards kb-cards--2">
            {policies.map((policy) => (
              <article key={policy.id} className="d3-card">
                <div className="d3-card__body">
                  <div className="d3-card__top">
                    <span className="d3-badge d3-badge--signal">{policy.year} 年</span>
                    <span className="d3-caption">
                      {policy.interview_required ? 'INTERVIEW REQUIRED' : 'NO INTERVIEW'}
                    </span>
                  </div>
                  <h2 className="d3-card__title">
                    {policy.quota !== null && policy.quota !== undefined ? '名额 ' + policy.quota : '名额未标注'}
                  </h2>
                  <dl className="kb-facts">
                    <div>
                      <dt>申请开始</dt>
                      <dd>{policy.application_start ? formatDate(policy.application_start) : '未标注'}</dd>
                    </div>
                    <div>
                      <dt>申请截止</dt>
                      <dd>{policy.application_end ? formatDate(policy.application_end) : '未标注'}</dd>
                    </div>
                  </dl>
                  <details className="kb-details">
                    <summary>申请要求</summary>
                    <Dict value={policy.requirements} />
                  </details>
                  <details className="kb-details">
                    <summary>考试科目</summary>
                    <Dict value={policy.exam_subjects} />
                  </details>
                  {policy.source_url ? (
                    <a href={policy.source_url} target="_blank" rel="noreferrer" className="d3-link d3-small">
                      查看来源原文
                    </a>
                  ) : (
                    <span className="d3-small">没有来源链接，请以教务处文件为准。</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && tab === 'cases' ? (
        <>
          {items.length === 0 ? (
            <EmptyState title="还没有转专业案例" description="案例为空的记录不会用示例故事补位。" />
          ) : (
            <div className="kb-cards kb-cards--2 d3-mt-4">
              {items.map((item) => (
                <article key={item.id} className="kb-article">
                  <div className="kb-card-top">
                    <span className="d3-badge d3-badge--signal">{item.year} 年</span>
                    <span className="d3-caption">{item.result ? '成功' : '未成功'}</span>
                  </div>
                  <h2 className="d3-row">
                    <span>{item.from_major || item.from_college || '原专业未标注'}</span>
                    <ArrowRightLeft aria-hidden="true" style={{ width: 16, height: 16 }} />
                    <span>{item.to_major || item.to_college || '目标专业未标注'}</span>
                  </h2>
                  <p className="d3-small">GPA {item.gpa ?? '未标注'}</p>
                  <p className="kb-prose">{item.experience_text || '作者没有留下文字经验。'}</p>
                  {item.exam_scores ? (
                    <details className="kb-details">
                      <summary>考试分数</summary>
                      <Dict value={item.exam_scores} />
                    </details>
                  ) : null}
                </article>
              ))}
            </div>
          )}
          <Pager page={cases?.page ?? 1} pages={cases?.pages ?? 1} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}
