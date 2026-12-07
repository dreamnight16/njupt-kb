'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  GraduationCap,
  Search,
  Trophy,
  Waypoints,
} from 'lucide-react';
import api from '@/lib/api';
import type { BaoyanPolicy, Competition, Resource } from '@/types';
import { formatDate } from '@/lib/format';
import { EmptyState, ErrorNote, ResourceRow, SectionHead } from '@/components/kb/parts';

type Counts = { resources: number | null; policies: number | null; experiences: number | null; courses: number | null };

const modules = [
  { href: '/resources', label: '课程资料', note: '试卷 · 笔记 · 课件', icon: BookOpen, code: '01' },
  { href: '/baoyan', label: '保研政策', note: '政策 · 经验 · 时间线', icon: GraduationCap, code: '02' },
  { href: '/competitions', label: '竞赛目录', note: '赛事 · 级别 · 官网', icon: Trophy, code: '03' },
  { href: '/transfer', label: '转专业', note: '政策 · 案例', icon: Waypoints, code: '04' },
  { href: '/kaoyan', label: '考研信息', note: '院校 · 分数线', icon: Compass, code: '05' },
];

export default function HomePage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [counts, setCounts] = useState<Counts>({ resources: null, policies: null, experiences: null, courses: null });
  const [latest, setLatest] = useState<Resource[]>([]);
  const [policies, setPolicies] = useState<BaoyanPolicy[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      const [resourcePage, experiencePage, coursePage, policyRes, competitionRes] = await Promise.allSettled([
        api.get('/resources', { params: { page: 1, page_size: 6, sort: 'newest' } }),
        api.get('/baoyan/experiences', { params: { page: 1, page_size: 1 } }),
        api.get('/courses', { params: { page: 1, page_size: 1 } }),
        api.get('/baoyan/policies'),
        api.get('/competitions'),
      ]);
      if (cancelled) return;
      if (resourcePage.status === 'fulfilled') {
        setLatest(resourcePage.value.data.items ?? []);
        setCounts((prev) => ({ ...prev, resources: resourcePage.value.data.total ?? 0 }));
      } else {
        setError('首页数据没有加载成功：后端可能未启动。页面保留入口，不显示占位统计。');
      }
      if (experiencePage.status === 'fulfilled') {
        setCounts((prev) => ({ ...prev, experiences: experiencePage.value.data.total ?? 0 }));
      }
      if (coursePage.status === 'fulfilled') {
        setCounts((prev) => ({ ...prev, courses: coursePage.value.data.total ?? 0 }));
      }
      if (policyRes.status === 'fulfilled') {
        setPolicies((policyRes.value.data ?? []).slice(0, 3));
        setCounts((prev) => ({ ...prev, policies: (policyRes.value.data ?? []).length }));
      }
      if (competitionRes.status === 'fulfilled') {
        setCompetitions((competitionRes.value.data ?? []).slice(0, 4));
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function onSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!q.trim()) return;
    router.push('/search?q=' + encodeURIComponent(q.trim()));
  }

  const stats = [
    { value: counts.resources, label: '条课程资料', href: '/resources' },
    { value: counts.policies, label: '条保研政策', href: '/baoyan' },
    { value: counts.experiences, label: '条保研经验', href: '/baoyan?tab=experiences' },
    { value: counts.courses, label: '门课程索引', href: '/resources' },
  ];

  return (
    <div className="kb-page">
      <section className="kb-hero">
        <div className="kb-hero-main">
          <p className="kb-kicker">南京邮电大学 · 学生资料索引</p>
          <h1>
            资料有出处，
            <br />
            经验可检索。
          </h1>
          <p className="kb-lede">
            课程试卷、保研政策、竞赛信息与转专业记录集中在这里。每条数据都带来源字段；
            没有记录时显示为空，不用随机内容补位。
          </p>
          <form className="kb-search" onSubmit={onSearch} role="search">
            <Search aria-hidden="true" />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="搜索课程、资料、保研经验…"
              aria-label="搜索知识库"
            />
            <button type="submit">检索</button>
          </form>
          <div className="kb-note">
            <span className="mono">INDEX STATUS</span>
            <span>
              {loading ? '正在读取实时总数…' : '统计来自资源、课程与政策接口的 total 字段。'}
            </span>
          </div>
        </div>

        <aside className="kb-plate" aria-label="资料库索引">
          <div className="kb-plate-head">
            <span className="mono">ARCHIVE / NJUPT</span>
            <span className="kb-plate-mark">知</span>
          </div>
          <dl className="kb-stats">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>
                  <Link href={stat.href}>{stat.label}</Link>
                </dt>
                <dd>{stat.value === null ? '—' : stat.value}</dd>
              </div>
            ))}
          </dl>
          <div className="kb-plate-foot">
            <span className="mono">SOURCE: API TOTAL</span>
            <span className="mono">NO MOCK DATA</span>
          </div>
        </aside>
      </section>

      {error ? <ErrorNote message={error} /> : null}

      <section className="kb-section kb-band">
        <div className="kb-section-head">
          <span className="mono">DIRECTORY / 01—05</span>
          <h2>按需求进入</h2>
          <Link href="/search" className="d-mini">
            全局搜索 <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <div className="kb-modules">
          {modules.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="kb-module">
                <span className="kb-module-index mono">{item.code}</span>
                <Icon aria-hidden="true" />
                <strong>{item.label}</strong>
                <span>{item.note}</span>
                <ArrowUpRight aria-hidden="true" className="kb-module-arrow" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="kb-columns kb-section">
        <div className="kb-panel">
          <SectionHead
            label="LATEST / RESOURCE"
            title="最近上传"
            action={
              <Link href="/resources" className="d-mini">
                全部资料 <ArrowRight aria-hidden="true" />
              </Link>
            }
          />
          {loading ? (
            <p className="kb-empty-note">正在读取最近资料…</p>
          ) : latest.length === 0 ? (
            <EmptyState
              title="还没有课程资料"
              description="数据库为空或后端未连接。上传第一份资料后，这里会显示真实条目。"
              actionHref="/upload"
              actionLabel="上传资料"
            />
          ) : (
            <div className="kb-rows">
              {latest.map((resource) => (
                <ResourceRow key={resource.id} resource={resource} />
              ))}
            </div>
          )}
        </div>

        <aside className="kb-panel flush">
          <div className="kb-panel-head">
            <span className="mono">POLICY / BAOYAN</span>
            <Link href="/baoyan" className="d-mini">
              查看 <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          {policies.length === 0 ? (
            <p className="kb-empty-note">暂无已核验的保研政策记录。</p>
          ) : (
            <div className="kb-rows">
              {policies.map((policy) => (
                <Link key={policy.id} href="/baoyan" className="kb-item">
                  <span className="mono kb-index">{policy.year}</span>
                  <div>
                    <strong>{policy.total_quota ? '总名额 ' + policy.total_quota : '名额未标注'}</strong>
                    <p className="kb-meta">
                      GPA 下限 {policy.gpa_min ?? '未标注'} · {policy.is_verified ? '已核验' : '未核验'}
                    </p>
                  </div>
                  <span className="kb-pill">{policy.source_type || '来源未标注'}</span>
                  <time className="kb-meta">{formatDate(policy.created_at)}</time>
                </Link>
              ))}
            </div>
          )}
          <div className="kb-note kb-note-inside">
            <span className="mono">READING NOTE</span>
            <span>政策字段以 source_url 原文为准；此处仅做索引。</span>
          </div>
        </aside>
      </section>

      <section className="kb-section">
        <SectionHead
          label="COMPETITION / INDEX"
          title="竞赛索引"
          action={
            <Link href="/competitions" className="d-mini">
              全部竞赛 <ArrowRight aria-hidden="true" />
            </Link>
          }
        />
        {competitions.length === 0 ? (
          <p className="kb-empty-note">暂无竞赛记录。</p>
        ) : (
          <div className="kb-cards">
            {competitions.map((competition) => (
              <article key={competition.id} className="kb-card">
                <span className="kb-pill">{competition.category || '未分类'}</span>
                <h3>{competition.name}</h3>
                <p>{competition.description || '暂无描述。'}</p>
                <div className="kb-meta-line">
                  <span>{competition.difficulty || '难度未标注'}</span>
                  <span>{competition.registration_period || '报名时间未标注'}</span>
                </div>
                {competition.official_url ? (
                  <a href={competition.official_url} target="_blank" rel="noreferrer" className="d-mini">
                    官网 <ArrowUpRight aria-hidden="true" />
                  </a>
                ) : (
                  <span className="kb-meta">暂无官网链接</span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
