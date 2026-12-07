'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Trophy } from 'lucide-react';
import api from '@/lib/api';
import type { Competition } from '@/types';
import { EmptyState, ErrorNote, Loading } from '@/components/kb/parts';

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
    <div className="kb-page">
      <Link href="/" className="kb-back mono"><ArrowLeft aria-hidden="true" /> HOME</Link>
      <header className="kb-pagehead">
        <div>
          <p className="kb-kicker">COMPETITION / 竞赛目录</p>
          <h1>竞赛信息索引</h1>
          <p className="kb-lede">
            收录赛事级别、主办方、报名与比赛周期、适合专业和校内联系人。
            官网链接为外部页面，信息以主办方最新通知为准。
          </p>
        </div>
        <aside className="kb-pagehead-aside">
          <span className="mono">EXTERNAL LINKS / VERIFY AT SOURCE</span>
        </aside>
      </header>

      <div className="kb-toolbar">
        <label className="kb-select">
          <Trophy aria-hidden="true" />
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="按类别筛选">
            <option value="">全部类别</option>
            {categories.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
        <span className="kb-meta">{items.length} 项赛事</span>
      </div>

      {error ? <ErrorNote message={error} onRetry={() => setReloadKey((key) => key + 1)} /> : null}
      {loading ? <Loading label="正在读取竞赛目录…" /> : null}

      {!loading && items.length === 0 ? (
        <EmptyState
          title="竞赛目录为空"
          description="当前分类下没有记录。目录内容需要真实赛事信息，页面不会生成示例赛事。"
        />
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="kb-cards kb-cards-2">
          {items.map((competition) => (
            <article key={competition.id} className="kb-card">
              <div className="kb-card-top">
                <span className="kb-pill">{competition.category || '未分类'}</span>
                <span className="mono">LEVEL {competition.difficulty ?? '—'}</span>
              </div>
              <h2>{competition.name}</h2>
              <p>{competition.description || '暂无描述。'}</p>
              <dl className="kb-facts">
                <div><dt>主办方</dt><dd>{competition.organizer || '未标注'}</dd></div>
                <div><dt>报名周期</dt><dd>{competition.registration_period || '未标注'}</dd></div>
                <div><dt>比赛周期</dt><dd>{competition.competition_period || '未标注'}</dd></div>
                <div><dt>队伍规模</dt><dd>{competition.team_size || '未标注'}</dd></div>
                <div><dt>校内联系</dt><dd>{competition.njupt_contact || '未标注'}</dd></div>
                <div><dt>校内获奖</dt><dd>{competition.njupt_winners_count ?? '未统计'} 项</dd></div>
              </dl>
              {competition.official_url ? (
                <a href={competition.official_url} target="_blank" rel="noreferrer" className="d-btn soft">
                  打开官网 <ExternalLink aria-hidden="true" />
                </a>
              ) : (
                <span className="kb-meta">暂无官网链接，请以校内通知为准。</span>
              )}
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
