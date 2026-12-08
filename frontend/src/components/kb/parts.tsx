'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, Inbox } from 'lucide-react';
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
    <header className="d3-page-head">
      <p className="d3-kicker">{kicker}</p>
      <h1 className="d3-page-title">{title}</h1>
      {lede ? <p className="d3-lede d3-page-lede">{lede}</p> : null}
      {aside ? <div className="d3-mt-4">{aside}</div> : null}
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
    <div className="d3-section-head">
      <div className="d3-stack d3-stack--sm">
        <span className="d3-caption">{label}</span>
        <h2 className="d3-section-title">{title}</h2>
      </div>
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
    <div className="d3-empty">
      <Inbox aria-hidden="true" style={{ width: 22, height: 22 }} />
      <strong className="d3-h3">{title}</strong>
      <p className="d3-small">{description}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="d3-btn d3-btn--outline d3-btn--sm">
          {actionLabel}
          <ArrowRight aria-hidden="true" style={{ width: 12, height: 12 }} />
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
        <button type="button" onClick={onRetry} className="d3-btn d3-btn--ghost d3-btn--xs">
          重试
        </button>
      ) : null}
    </div>
  );
}

export function Loading({ label = '正在读取…' }: { label?: string }) {
  return (
    <div className="kb-loading" role="status">
      <span className="d3-status d3-status--live">读取中</span>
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
      <button
        type="button"
        className="d3-btn d3-btn--ghost d3-btn--sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        上一页
      </button>
      <span className="d3-mono">
        PAGE {String(page).padStart(2, '0')} / {String(pages).padStart(2, '0')}
      </span>
      <button
        type="button"
        className="d3-btn d3-btn--ghost d3-btn--sm"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        下一页
      </button>
    </div>
  );
}

export function ResourceBadge({ resource }: { resource: Pick<Resource, 'resource_type'> }) {
  return <span className="d3-badge">{typeLabel(resource.resource_type)}</span>;
}

export function ResourceRow({ resource }: { resource: Resource }) {
  return (
    <Link href={'/resources/' + resource.id} className="d3-list__item">
      <span className="d3-list__index">{resource.resource_type.slice(0, 2).toUpperCase()}</span>
      <span className="d3-list__main">
        <span className="d3-list__title">{resource.title}</span>
        <span className="d3-list__meta">
          {(resource.course_name || '课程未标注') + ' · ' + (resource.college_name || '学院未标注')}
        </span>
      </span>
      <span className="d3-badge">{typeLabel(resource.resource_type)}</span>
      <span className="d3-list__end">{resource.download_count} 次下载</span>
    </Link>
  );
}
