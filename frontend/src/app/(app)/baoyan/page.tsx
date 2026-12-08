'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, GraduationCap } from 'lucide-react';
import api from '@/lib/api';
import type { BaoyanExperience, BaoyanPolicy, Paginated } from '@/types';
import { formatDate } from '@/lib/format';
import { EmptyState, ErrorNote, Loading, PageHead, Pager } from '@/components/kb/parts';

type Tab = 'policies' | 'experiences';

function Value({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === '') return <span className="d3-small">未标注</span>;
  if (Array.isArray(value)) return <>{value.map((item) => String(item)).join('、')}</>;
  if (typeof value === 'object') {
    return (
      <dl className="kb-mini-facts">
        {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return <>{String(value)}</>;
}

export default function BaoyanPage() {
  const [tab, setTab] = useState<Tab>('policies');
  const [policies, setPolicies] = useState<BaoyanPolicy[]>([]);
  const [experiences, setExperiences] = useState<Paginated<BaoyanExperience> | null>(null);
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'experiences') setTab('experiences');
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (tab === 'policies') {
          const response = await api.get('/baoyan/policies');
          if (!cancelled) setPolicies(Array.isArray(response.data) ? response.data : []);
        } else {
          const response = await api.get('/baoyan/experiences', { params: { page, page_size: 10 } });
          if (!cancelled) setExperiences(response.data);
        }
      } catch {
        if (!cancelled) setError(tab === 'policies' ? '保研政策没有加载成功。' : '保研经验没有加载成功。');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [tab, page, reloadKey]);

  const years = Array.from(new Set(policies.map((policy) => policy.year))).sort((a, b) => b - a);
  const visiblePolicies = year ? policies.filter((policy) => String(policy.year) === year) : policies;
  const items = experiences?.items ?? [];

  return (
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="GRADUATE RECOMMENDATION / 保研"
        title="保研政策与经验"
        lede="政策按学院与年份索引，字段以来源链接原文为准；经验由用户投稿，未核验的内容会明确标出。这里不做 AI 预测，也不展示虚构的录取概率。"
        aside={<span className="d3-mono">POLICY FIELDS / SOURCE LINKED</span>}
      />

      <div className="d3-tabs" role="tablist" aria-label="保研内容">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'policies'}
          className="d3-tab"
          onClick={() => {
            setTab('policies');
            setError('');
          }}
        >
          政策
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'experiences'}
          className="d3-tab"
          onClick={() => {
            setTab('experiences');
            setPage(1);
            setError('');
          }}
        >
          经验
        </button>
      </div>

      <div className="d3-mt-4 d3-stack">
        {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}
        {loading ? <Loading label={tab === 'policies' ? '正在读取政策…' : '正在读取经验…'} /> : null}
      </div>

      {!loading && tab === 'policies' ? (
        <>
          <div className="kb-toolbar">
            <label className="d3-field--inline">
              <GraduationCap aria-hidden="true" style={{ width: 14, height: 14 }} />
              <span className="d3-select">
                <select value={year} onChange={(event) => setYear(event.target.value)} aria-label="按年份筛选">
                  <option value="">全部年份</option>
                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value} 年
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <span className="d3-mono">{visiblePolicies.length} 条政策</span>
          </div>
          {visiblePolicies.length === 0 ? (
            <EmptyState
              title="还没有保研政策"
              description="数据库中没有对应年份的政策记录。政策内容需由有来源链接的投稿建立，页面不会生成占位条款。"
            />
          ) : (
            <div className="kb-cards kb-cards--2">
              {visiblePolicies.map((policy) => (
                <article key={policy.id} className="d3-card">
                  <div className="d3-card__body">
                    <div className="d3-card__top">
                      <span className="d3-badge d3-badge--signal">{policy.year} 年</span>
                      <span className="d3-caption">{policy.is_verified ? 'VERIFIED' : 'UNVERIFIED'}</span>
                    </div>
                    <h2 className="d3-card__title">
                      {policy.total_quota ? '总名额 ' + policy.total_quota : '名额未标注'}
                    </h2>
                    <dl className="kb-facts">
                      <div>
                        <dt>GPA 下限</dt>
                        <dd>
                          <Value value={policy.gpa_min} />
                        </dd>
                      </div>
                      <div>
                        <dt>排名要求</dt>
                        <dd>
                          <Value value={policy.gpa_rank_requirement} />
                        </dd>
                      </div>
                      <div>
                        <dt>综合公式</dt>
                        <dd>
                          <Value value={policy.comprehensive_formula} />
                        </dd>
                      </div>
                      <div>
                        <dt>常规 / 专项</dt>
                        <dd>
                          {policy.regular_quota ?? '—'} / {policy.special_quota ?? '—'}
                        </dd>
                      </div>
                    </dl>
                    {policy.timeline ? (
                      <details className="kb-details">
                        <summary>时间线</summary>
                        <Value value={policy.timeline} />
                      </details>
                    ) : null}
                    <p className="d3-small">
                      来源类型：{policy.source_type || '未标注'} · 收录于 {formatDate(policy.created_at)}
                    </p>
                    {policy.source_url ? (
                      <a href={policy.source_url} target="_blank" rel="noreferrer" className="d3-link d3-small">
                        查看来源原文
                      </a>
                    ) : (
                      <span className="d3-small">没有来源链接，请谨慎引用。</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : null}

      {!loading && tab === 'experiences' ? (
        <>
          {items.length === 0 ? (
            <EmptyState
              title="还没有保研经验"
              description="经验投稿为空。页面不会用模板文章填充，欢迎从真实经历开始。"
            />
          ) : (
            <div className="kb-cards kb-cards--2 d3-mt-4">
              {items.map((experience) => (
                <article key={experience.id} className="kb-article">
                  <div className="kb-card-top">
                    <span className="d3-badge d3-badge--signal">{experience.year}</span>
                    <span className="d3-caption">{experience.offer_result || '结果未标注'}</span>
                  </div>
                  <h2>
                    {experience.target_university} · {experience.target_major || '专业未标注'}
                  </h2>
                  <p className="d3-small">
                    {experience.target_college || '学院未标注'} · GPA {experience.gpa ?? '未标注'} · 排名{' '}
                    {experience.gpa_rank || '未标注'}
                  </p>
                  <p className="kb-prose">
                    {experience.advice || experience.summer_camp_experience || '作者没有留下公开建议。'}
                  </p>
                  {experience.pre_interview_experience ? (
                    <details className="kb-details">
                      <summary>预推免经历</summary>
                      <p className="d3-small">{experience.pre_interview_experience}</p>
                    </details>
                  ) : null}
                  {experience.interview_questions ? (
                    <details className="kb-details">
                      <summary>面试问题</summary>
                      <Value value={experience.interview_questions} />
                    </details>
                  ) : null}
                  <div className="kb-note">
                    <span>{experience.helpful_count} 人觉得有帮助</span>
                    <span>{experience.view_count} 次浏览</span>
                  </div>
                </article>
              ))}
            </div>
          )}
          <Pager page={experiences?.page ?? 1} pages={experiences?.pages ?? 1} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}
