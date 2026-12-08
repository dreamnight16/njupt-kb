'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import api from '@/lib/api';
import type { KaoyanMajor, KaoyanSchool, KaoyanScoreLine } from '@/types';
import { EmptyState, ErrorNote, Loading, PageHead } from '@/components/kb/parts';

export default function KaoyanPage() {
  const [schools, setSchools] = useState<KaoyanSchool[]>([]);
  const [majors, setMajors] = useState<KaoyanMajor[]>([]);
  const [lines, setLines] = useState<KaoyanScoreLine[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [majorId, setMajorId] = useState('');
  const [loadingSchools, setLoadingSchools] = useState(true);
  const [loadingMajors, setLoadingMajors] = useState(false);
  const [loadingLines, setLoadingLines] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingSchools(true);
      setError('');
      try {
        const response = await api.get('/kaoyan/schools');
        if (!cancelled) setSchools(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (!cancelled) setError('考研院校列表没有加载成功。');
      } finally {
        if (!cancelled) setLoadingSchools(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!schoolId) {
      setMajors([]);
      setMajorId('');
      return;
    }
    let cancelled = false;
    async function load() {
      setLoadingMajors(true);
      setError('');
      try {
        const response = await api.get('/kaoyan/schools/' + schoolId + '/majors');
        if (!cancelled) {
          setMajors(Array.isArray(response.data) ? response.data : []);
          setMajorId('');
          setLines([]);
        }
      } catch {
        if (!cancelled) setError('该院校的专业列表没有加载成功。');
      } finally {
        if (!cancelled) setLoadingMajors(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [schoolId]);

  useEffect(() => {
    if (!majorId) {
      setLines([]);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoadingLines(true);
      setError('');
      try {
        const response = await api.get('/kaoyan/score-lines', { params: { major_id: majorId } });
        if (!cancelled) setLines(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (!cancelled) setError('分数线没有加载成功。');
      } finally {
        if (!cancelled) setLoadingLines(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [majorId]);

  return (
    <div className="d3-page">
      <Link href="/" className="kb-back">
        <ArrowLeft aria-hidden="true" /> HOME
      </Link>
      <PageHead
        kicker="POSTGRADUATE EXAM / 考研"
        title="考研院校与分数线"
        lede="按院校、专业逐层读取招生与分数线记录。空字段表示未收录，不用预测线或“经验值”补齐。"
      />

      <div className="d3-stack">{error ? <ErrorNote message={error} /> : null}</div>

      <div className="kb-toolbar">
        <span className="d3-select">
          <select value={schoolId} onChange={(event) => setSchoolId(event.target.value)} aria-label="选择院校">
            <option value="">选择院校</option>
            {schools.map((school) => (
              <option key={school.id} value={school.id}>
                {school.name}
                {school.is_njupt ? '（本校）' : ''}
              </option>
            ))}
          </select>
        </span>
        <span className="d3-select">
          <select
            value={majorId}
            onChange={(event) => setMajorId(event.target.value)}
            aria-label="选择专业"
            disabled={!schoolId || loadingMajors}
          >
            <option value="">{loadingMajors ? '正在读取专业…' : '选择专业'}</option>
            {majors.map((major) => (
              <option key={major.id} value={major.id}>
                {major.name}
                {major.college ? ' · ' + major.college : ''}
              </option>
            ))}
          </select>
        </span>
      </div>

      {loadingSchools ? <Loading label="正在读取院校…" /> : null}

      {!loadingSchools && schools.length === 0 ? (
        <EmptyState title="还没有考研院校记录" description="数据库为空。考研信息需要真实院校与专业数据，页面不会生成示例。" />
      ) : null}

      {!loadingSchools && schools.length > 0 && !schoolId ? (
        <div className="kb-cards">
          {schools.map((school) => (
            <button key={school.id} type="button" className="kb-card-button" onClick={() => setSchoolId(school.id)}>
              <span className="d3-badge">{school.is_njupt ? '本校' : '院校'}</span>
              <strong>{school.name}</strong>
              <span className="d3-small">查看专业与分数线</span>
            </button>
          ))}
        </div>
      ) : null}

      {schoolId && majors.length === 0 && !loadingMajors ? (
        <p className="kb-empty-note">该院校还没有收录专业。</p>
      ) : null}

      {majorId && loadingLines ? <Loading label="正在读取分数线…" /> : null}

      {majorId && !loadingLines ? (
        lines.length === 0 ? (
          <p className="kb-empty-note">该专业还没有收录分数线。</p>
        ) : (
          <div className="d3-table-wrap">
            <table className="d3-table">
              <caption className="d3-sr-only">考研分数线记录</caption>
              <thead>
                <tr>
                  <th>年份</th>
                  <th>总分线</th>
                  <th>政治</th>
                  <th>英语</th>
                  <th>业务课一</th>
                  <th>业务课二</th>
                  <th>报考 / 录取</th>
                  <th>最低 / 最高 / 平均</th>
                  <th>来源</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id}>
                    <td className="d3-td-mono">{line.year}</td>
                    <td className="d3-td-num">{line.total_score_line ?? '—'}</td>
                    <td className="d3-td-num">{line.political_line ?? '—'}</td>
                    <td className="d3-td-num">{line.english_line ?? '—'}</td>
                    <td className="d3-td-num">{line.business1_line ?? '—'}</td>
                    <td className="d3-td-num">{line.business2_line ?? '—'}</td>
                    <td className="d3-td-mono">
                      {line.applicants ?? '—'} / {line.admitted ?? '—'}
                    </td>
                    <td className="d3-td-mono">
                      {line.lowest_score ?? '—'} / {line.highest_score ?? '—'} / {line.avg_score ?? '—'}
                    </td>
                    <td>
                      {line.source_url ? (
                        <a href={line.source_url} target="_blank" rel="noreferrer" aria-label="查看来源">
                          <ExternalLink aria-hidden="true" style={{ width: 14, height: 14 }} />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </div>
  );
}
