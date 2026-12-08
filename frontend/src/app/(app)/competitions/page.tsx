'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Trophy } from 'lucide-react';
import api from '@/lib/api';
import type { Competition } from '@/types';
import { EmptyState, ErrorNote, Loading, PageHead } from '@/components/kb/parts';

export default function CompetitionsPage() {
  const [items, setItems] = useState<Competition[]>([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/competitions', { params: category ? { category } : {} });
        if (!cancelled) setItems(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (!cancelled) setError('竞赛目录没有加载成功。');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [category, reloadKey]);

  const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))) as string[];

  return (
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="COMPETITION / 竞赛目录"
        title="竞赛信息索引"
        lede="收录赛事级别、主办方、报名与比赛周期、适合专业和校内联系人。官网链接为外部页面，信息以主办方最新通知为准。"
        aside={<span className="d3-mono">EXTERNAL LINKS / VERIFY AT SOURCE</span>}
      />

      <div className="kb-toolbar">
        <label className="d3-field--inline">
          <Trophy aria-hidden="true" style={{ width: 14, height: 14 }} />
          <span className="d3-select">
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="按类别筛选">
              <option value="">全部类别</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </span>
        </label>
        <span className="d3-mono">{items.length} 项赛事</span>
      </div>

      <div className="d3-stack">
        {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}
        {loading ? <Loading label="正在读取竞赛目录…" /> : null}
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState
          title="竞赛目录为空"
          description="当前分类下没有记录。目录内容需要真实赛事信息，页面不会生成示例赛事。"
        />
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="kb-cards kb-cards--2">
          {items.map((competition) => (
            <article key={competition.id} className="d3-card">
              <div className="d3-card__body">
                <div className="d3-card__top">
                  <span className="d3-badge">{competition.category || '未分类'}</span>
                  <span className="d3-caption">LEVEL {competition.difficulty ?? '—'}</span>
                </div>
                <h2 className="d3-card__title">{competition.name}</h2>
                <p className="d3-card__excerpt">{competition.description || '暂无描述。'}</p>
                <dl className="kb-facts">
                  <div>
                    <dt>主办方</dt>
                    <dd>{competition.organizer || '未标注'}</dd>
                  </div>
                  <div>
                    <dt>报名周期</dt>
                    <dd>{competition.registration_period || '未标注'}</dd>
                  </div>
                  <div>
                    <dt>比赛周期</dt>
                    <dd>{competition.competition_period || '未标注'}</dd>
                  </div>
                  <div>
                    <dt>队伍规模</dt>
                    <dd>{competition.team_size || '未标注'}</dd>
                  </div>
                  <div>
                    <dt>校内联系</dt>
                    <dd>{competition.njupt_contact || '未标注'}</dd>
                  </div>
                  <div>
                    <dt>校内获奖</dt>
                    <dd>{competition.njupt_winners_count ?? '未统计'} 项</dd>
                  </div>
                </dl>
                {competition.official_url ? (
                  <a
                    href={competition.official_url}
                    target="_blank"
                    rel="noreferrer"
                    className="d3-btn d3-btn--outline d3-btn--sm"
                  >
                    打开官网
                    <ExternalLink aria-hidden="true" style={{ width: 12, height: 12 }} />
                  </a>
                ) : (
                  <span className="d3-small">暂无官网链接，请以校内通知为准。</span>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
