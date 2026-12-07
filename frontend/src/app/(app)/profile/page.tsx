'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarCheck, Medal, Star, UserRound } from 'lucide-react';
import api from '@/lib/api';
import type { LeaderboardEntry, Paginated, PointsLog } from '@/types';
import { formatDate } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { EmptyState, ErrorNote, Loading, Pager } from '@/components/kb/parts';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const fetchUser = useAuthStore((state) => state.fetchUser);
  const [logs, setLogs] = useState<Paginated<PointsLog> | null>(null);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [error, setError] = useState('');
  const [checkinPending, setCheckinPending] = useState(false);

  const load = useCallback(async () => {
    setLoadingLogs(true);
    setError('');
    try {
      const [logRes, leaderRes] = await Promise.all([
        api.get('/points/log', { params: { page, page_size: 10 } }),
        api.get('/points/leaderboard', { params: { limit: 10 } }),
      ]);
      setLogs(logRes.data);
      setLeaders(Array.isArray(leaderRes.data) ? leaderRes.data : []);
    } catch {
      setError('积分记录没有加载成功。');
    } finally {
      setLoadingLogs(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function onCheckin() {
    setCheckinPending(true);
    try {
      const response = await api.post('/points/checkin');
      window.DNDL?.toast?.(response.data?.message || '签到成功');
      await Promise.all([fetchUser(), load()]);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      window.DNDL?.toast?.(detail || '今天已经签到，或服务不可用');
    } finally {
      setCheckinPending(false);
    }
  }

  return (
    <div className="kb-page">
      <Link href="/" className="kb-back mono"><ArrowLeft aria-hidden="true" /> HOME</Link>
      <header className="kb-pagehead">
        <div>
          <p className="kb-kicker">MEMBER / 个人中心</p>
          <h1>我的知识库</h1>
          <p className="kb-lede">积分、签到与贡献记录来自后端实时数据。展示的名片信息不包含邮箱与学号。</p>
        </div>
      </header>

      <section className="kb-profile">
        <div className="kb-profile-card">
          <span className="kb-avatar kb-avatar-lg" aria-hidden="true">
            {(user?.display_name || 'U').slice(0, 1)}
          </span>
          <div>
            <h2>{user?.display_name || '未登录'}</h2>
            <p className="kb-meta">
              {user?.role === 'admin' ? '管理员' : '成员'} · {user?.is_verified ? '账号已验证' : '账号未验证'}
            </p>
          </div>
          <div className="kb-points">
            <strong>{user?.points ?? 0}</strong>
            <span>积分</span>
          </div>
          <button type="button" className="d-btn soft" onClick={onCheckin} disabled={checkinPending}>
            <CalendarCheck aria-hidden="true" />
            {checkinPending ? '正在签到…' : '每日签到'}
          </button>
        </div>
        <div className="kb-profile-stats">
          <div><Star aria-hidden="true" /><strong>{logs?.total ?? 0}</strong><span>条积分记录</span></div>
          <div><Medal aria-hidden="true" /><strong>{leaders.find((item) => item.user_id === user?.id)?.rank ?? '—'}</strong><span>积分榜排名</span></div>
          <div><UserRound aria-hidden="true" /><strong>{user?.created_at ? formatDate(user.created_at) : '—'}</strong><span>注册时间</span></div>
        </div>
      </section>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <div className="kb-columns">
        <section className="kb-panel">
          <div className="kb-section-head">
            <span className="mono">POINTS / LOG</span>
            <h2>积分明细</h2>
            <Link href="/upload" className="d-mini">上传资料赚积分</Link>
          </div>
          {loadingLogs ? (
            <Loading label="正在读取积分记录…" />
          ) : !logs || logs.items.length === 0 ? (
            <EmptyState title="还没有积分记录" description="上传资料、评论或签到后，记录会出现在这里。" />
          ) : (
            <>
              <div className="kb-rows">
                {logs.items.map((log) => (
                  <div key={log.id} className="kb-row kb-row-compact">
                    <span className={'mono kb-points-amount ' + (log.amount >= 0 ? 'plus' : 'minus')}>
                      {log.amount >= 0 ? '+' : ''}{log.amount}
                    </span>
                    <div>
                      <strong>{log.description || log.action}</strong>
                      <p className="kb-meta">{formatDate(log.created_at)}</p>
                    </div>
                    <span className="kb-pill">{log.action}</span>
                    <span />
                  </div>
                ))}
              </div>
              <Pager page={logs.page} pages={logs.pages} onChange={setPage} />
            </>
          )}
        </section>

        <aside className="kb-panel flush">
          <div className="kb-panel-head">
            <span className="mono">LEADERBOARD / 10</span>
            <span className="kb-meta">按积分</span>
          </div>
          {leaders.length === 0 ? (
            <p className="kb-empty-note">积分榜暂无数据。</p>
          ) : (
            <ol className="kb-leaderboard">
              {leaders.map((entry) => (
                <li key={entry.user_id} className={entry.user_id === user?.id ? 'me' : ''}>
                  <span className="mono">{String(entry.rank).padStart(2, '0')}</span>
                  <strong>{entry.display_name}</strong>
                  <span>{entry.points}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
