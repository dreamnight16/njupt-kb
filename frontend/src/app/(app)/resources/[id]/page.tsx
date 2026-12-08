'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Bookmark, Download, ExternalLink, MessageSquare, Star, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import type { Resource } from '@/types';
import { formatDate, formatFileSize, typeLabel } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { EmptyState, ErrorNote, Loading } from '@/components/kb/parts';

interface CommentItem {
  id: string;
  content: string | null;
  rating: number | null;
  created_at: string;
  user_display_name: string | null;
}

export default function ResourceDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [resource, setResource] = useState<Resource | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [action, setAction] = useState('');
  const [favorited, setFavorited] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [commentError, setCommentError] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [resourceRes, commentRes] = await Promise.all([
        api.get('/resources/' + id),
        api.get('/resources/' + id + '/comments'),
      ]);
      setResource(resourceRes.data);
      setComments(Array.isArray(commentRes.data) ? commentRes.data : []);
    } catch {
      setError('资料不存在，或后端没有启动。');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function onFavorite() {
    if (!id) return;
    setAction('favorite');
    try {
      const response = await api.post('/resources/' + id + '/favorite', {});
      setFavorited(Boolean(response.data?.favorited));
      window.DNDL?.toast?.(response.data?.message || '收藏状态已更新');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      window.DNDL?.toast?.(detail || '收藏失败');
    } finally {
      setAction('');
    }
  }

  async function onDownload() {
    if (!id) return;
    setAction('download');
    try {
      const response = await api.post('/resources/' + id + '/download');
      window.DNDL?.toast?.(response.data?.message || '已记录下载');
      setResource((prev) => (prev ? { ...prev, download_count: prev.download_count + 1 } : prev));
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      window.DNDL?.toast?.(detail || '下载失败：积分不足或未登录');
    } finally {
      setAction('');
    }
  }

  async function onSubmitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    if (!commentText.trim()) {
      setCommentError('评论内容不能为空。');
      return;
    }
    setCommentError('');
    try {
      await api.post('/resources/' + id + '/comments', { content: commentText.trim(), rating });
      setCommentText('');
      window.DNDL?.toast?.('评论已发表');
      await load();
    } catch {
      setCommentError('评论发表失败。');
    }
  }

  async function onDelete() {
    if (!id || !window.confirm('确认删除这份资料？此操作不可撤销。')) return;
    try {
      await api.delete('/resources/' + id);
      router.replace('/resources');
    } catch {
      window.DNDL?.toast?.('删除失败：只有上传者或管理员可以删除');
    }
  }

  if (loading) {
    return (
      <div className="d3-page">
        <Loading label="正在读取资料…" />
      </div>
    );
  }
  if (error || !resource) {
    return (
      <div className="d3-page d3-stack">
        <ErrorNote message={error || '资料不存在'} onRetry={load} />
        <EmptyState
          title="无法打开资料"
          description="条目可能已删除，或接口不可用。"
          actionHref="/resources"
          actionLabel="返回资料库"
        />
      </div>
    );
  }

  const canDelete = user?.role === 'admin' || user?.id === resource.uploader_id;
  const fileHref = resource.file_path
    ? resource.file_path.startsWith('/') || resource.file_path.startsWith('http')
      ? resource.file_path
      : '/' + resource.file_path.replace(/^\.?\//, '')
    : '';

  return (
    <div className="d3-page">
      <Link href="/resources" className="kb-back">
        <ArrowLeft aria-hidden="true" /> RESOURCE INDEX
      </Link>
      <div className="kb-detail">
        <article className="kb-article">
          <div className="kb-card-top">
            <span className="d3-badge d3-badge--signal">{typeLabel(resource.resource_type)}</span>
            <span className="d3-caption">{resource.is_verified ? 'VERIFIED' : 'UNVERIFIED'}</span>
          </div>
          <h1 className="d3-h2">{resource.title}</h1>
          <p className="d3-small">
            {resource.course_name || '课程未标注'} · {resource.college_name || '学院未标注'} · 上传于{' '}
            {formatDate(resource.created_at)}
          </p>
          <div className="kb-prose">
            <p>{resource.description || '上传者没有填写描述。'}</p>
          </div>
          <div className="kb-article-row">
            <button
              type="button"
              className="d3-btn d3-btn--primary d3-btn--sm"
              onClick={onDownload}
              disabled={action === 'download'}
            >
              <Download aria-hidden="true" style={{ width: 12, height: 12 }} />
              {action === 'download' ? '正在记录…' : '下载资料（扣 2 积分）'}
            </button>
            <button
              type="button"
              className="d3-btn d3-btn--outline d3-btn--sm"
              onClick={onFavorite}
              disabled={action === 'favorite'}
            >
              <Bookmark aria-hidden="true" style={{ width: 12, height: 12 }} />
              {favorited ? '已收藏' : '收藏'}
            </button>
            {fileHref ? (
              <a href={fileHref} target="_blank" rel="noreferrer" className="d3-btn d3-btn--ghost d3-btn--sm">
                <ExternalLink aria-hidden="true" style={{ width: 12, height: 12 }} /> 打开文件
              </a>
            ) : (
              <span className="d3-small">未记录文件路径</span>
            )}
            {canDelete ? (
              <button type="button" className="d3-btn d3-btn--ghost d3-btn--sm" onClick={onDelete}>
                <Trash2 aria-hidden="true" style={{ width: 12, height: 12 }} /> 删除
              </button>
            ) : null}
          </div>
          <p className="kb-note">
            下载接口会扣除积分并返回记录，但当前不代理文件传输；文件能否打开取决于上传时保存的路径。
          </p>
        </article>

        <aside className="d3-stack">
          <div className="d3-panel">
            <div className="d3-panel__head">
              <span className="d3-panel__title">FILE / METADATA</span>
            </div>
            <div className="d3-panel__body">
              <dl className="kb-facts">
                <div>
                  <dt>文件大小</dt>
                  <dd>{formatFileSize(resource.file_size)}</dd>
                </div>
                <div>
                  <dt>页码</dt>
                  <dd>{resource.page_count ?? '—'}</dd>
                </div>
                <div>
                  <dt>学年</dt>
                  <dd>{resource.year ?? '—'}</dd>
                </div>
                <div>
                  <dt>学期</dt>
                  <dd>{resource.semester_season || '—'}</dd>
                </div>
                <div>
                  <dt>下载</dt>
                  <dd>{resource.download_count}</dd>
                </div>
                <div>
                  <dt>浏览</dt>
                  <dd>{resource.view_count}</dd>
                </div>
                <div>
                  <dt>收藏</dt>
                  <dd>{resource.favorite_count}</dd>
                </div>
                <div>
                  <dt>评分</dt>
                  <dd>{resource.avg_rating ? resource.avg_rating.toFixed(1) + ' / 5' : '暂无'}</dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="d3-panel">
            <div className="d3-panel__head">
              <span className="d3-panel__title">UPLOADER</span>
            </div>
            <div className="d3-panel__body d3-stack d3-stack--sm">
              <strong>{resource.uploader_name || '匿名上传'}</strong>
              <p className="d3-small">上传者信息来自账号资料，不展示邮箱与学号。</p>
            </div>
          </div>
        </aside>
      </div>

      <section className="kb-comments">
        <div className="d3-section-head">
          <div className="d3-stack d3-stack--sm">
            <span className="d3-caption">COMMENTS</span>
            <h2 className="d3-section-title">评论与评分</h2>
          </div>
          <span className="d3-mono">{comments.length} 条</span>
        </div>
        <form onSubmit={onSubmitComment} className="kb-form">
          {commentError ? (
            <div className="kb-error" role="alert">
              {commentError}
            </div>
          ) : null}
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="comment-text">
                写下你的使用感受
              </label>
            </div>
            <textarea
              id="comment-text"
              className="d3-textarea"
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="这条资料对哪门课、哪次考试有帮助？"
            />
          </div>
          <div className="kb-inline">
            <div className="d3-field">
              <div className="d3-field__head">
                <label className="d3-label" htmlFor="comment-rating">
                  评分
                </label>
              </div>
              <span className="d3-select">
                <select
                  id="comment-rating"
                  value={rating}
                  onChange={(event) => setRating(Number(event.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>
                      {value} 星
                    </option>
                  ))}
                </select>
              </span>
            </div>
            <button type="submit" className="d3-btn d3-btn--outline d3-btn--sm">
              <MessageSquare aria-hidden="true" style={{ width: 12, height: 12 }} /> 发表评论
            </button>
          </div>
        </form>
        {comments.length === 0 ? (
          <p className="kb-empty-note">还没有评论。第一条评论会显示在这里。</p>
        ) : (
          <div className="kb-comment-list">
            {comments.map((comment) => (
              <div key={comment.id} className="kb-comment">
                <div>
                  <strong>{comment.user_display_name || '匿名用户'}</strong>
                  <span className="d3-small"> · {formatDate(comment.created_at)}</span>
                </div>
                {comment.rating ? (
                  <span className="kb-stars" aria-label={comment.rating + ' 星'}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star key={index} aria-hidden="true" fill={index < comment.rating! ? 'currentColor' : 'none'} />
                    ))}
                  </span>
                ) : null}
                <p className="d3-body">{comment.content || '（无文字评论）'}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
