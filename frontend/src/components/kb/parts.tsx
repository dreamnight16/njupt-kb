'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, Inbox, Loader2 } from 'lucide-react';
import type { Resource } from '@/types';
import { typeLabel } from '@/lib/format';

export function PageHead({
  kicker,
  title,
  lede,
  aside,
}: {
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <header className="kb-pagehead">
      <div>
        <p className="kb-kicker">{kicker}</p>
        <h1>{title}</h1>
        {lede ? <p className="kb-lede">{lede}</p> : null}
      </div>
      {aside ? <aside className="kb-pagehead-aside">{aside}</aside> : null}
    </header>
  );
}

export function SectionHead({
  label,
  title,
  action,
}: {
  label: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="kb-section-head">
      <span className="mono">{label}</span>
      <h2>{title}</h2>
      {action ?? null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="kb-empty">
      <Inbox aria-hidden="true" />
      <strong>{title}</strong>
      <p>{description}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="d-btn soft">
          {actionLabel} <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="kb-error" role="alert">
      <AlertTriangle aria-hidden="true" />
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="d-btn ghost" style={{ marginLeft: 'auto' }}>
          重试
        </button>
      ) : null}
    </div>
  );
}

export function Loading({ label = '正在读取…' }: { label?: string }) {
  return (
    <div className="kb-loading" role="status">
      <Loader2 aria-hidden="true" className="kb-spin" />
      <span>{label}</span>
    </div>
  );
}

export function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="kb-pager">
      <button type="button" className="d-btn ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        上一页
      </button>
      <span className="mono">
        PAGE {String(page).padStart(2, '0')} / {String(pages).padStart(2, '0')}
      </span>
      <button type="button" className="d-btn ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        下一页
      </button>
    </div>
  );
}

export function ResourceBadge({ resource }: { resource: Pick<Resource, 'resource_type'> }) {
  return <span className="kb-pill">{typeLabel(resource.resource_type)}</span>;
}

export function ResourceRow({ resource }: { resource: Resource }) {
  return (
    <Link href={'/resources/' + resource.id} className="kb-row">
      <span className="mono kb-index">{resource.resource_type.slice(0, 2).toUpperCase()}</span>
      <div>
        <strong>{resource.title}</strong>
        <p className="kb-meta">
          {resource.course_name || '课程未标注'} · {resource.college_name || '学院未标注'}
        </p>
      </div>
      <span className="kb-pill">{typeLabel(resource.resource_type)}</span>
      <span className="kb-meta" style={{ textAlign: 'right' }}>
        {resource.download_count} 次下载
      </span>
    </Link>
  );
}
