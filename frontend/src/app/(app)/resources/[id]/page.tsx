'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  Download,
  ExternalLink,
  MessageSquare,
  Star,
  Trash2,
} from 'lucide-react';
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

  if (loading) return <div className="kb-page"><Loading label="正在读取资料…" /></div>;
  if (error || !resource) {
    return (
      <div className="kb-page">
        <ErrorNote message={error || '资料不存在'} onRetry={load} />
        <EmptyState title="无法打开资料" description="条目可能已删除，或接口不可用。" actionHref="/resources" actionLabel="返回资料库" />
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
    <div className="kb-page">
      <Link href="/resources" className="kb-back mono"><ArrowLeft aria-hidden="true" /> RESOURCE INDEX</Link>
      <div className="kb-detail">
        <article className="kb-detail-main">
          <div className="kb-article">
            <div className="kb-card-top">
              <span className="kb-pill">{typeLabel(resource.resource_type)}</span>
              <span className="mono">{resource.is_verified ? 'VERIFIED' : 'UNVERIFIED'}</span>
            </div>
            <h1>{resource.title}</h1>
            <p className="kb-meta">
              {resource.course_name || '课程未标注'} · {resource.college_name || '学院未标注'} · 上传于 {formatDate(resource.created_at)}
            </p>
            <div className="kb-prose">
              <p>{resource.description || '上传者没有填写描述。'}</p>
            </div>
            <div className="kb-actions">
              <button type="button" className="d-btn" onClick={onDownload} disabled={action === 'download'}>
                <Download aria-hidden="true" />
                {action === 'download' ? '正在记录…' : '下载资料（扣 2 积分）'}
              </button>
              <button type="button" className="d-btn soft" onClick={onFavorite} disabled={action === 'favorite'}>
                <Bookmark aria-hidden="true" />
                {favorited ? '已收藏' : '收藏'}
              </button>
              {fileHref ? (
                <a href={fileHref} target="_blank" rel="noreferrer" className="d-btn ghost">
                  <ExternalLink aria-hidden="true" /> 打开文件
                </a>
              ) : (
                <span className="kb-meta">未记录文件路径</span>
              )}
              {canDelete ? (
                <button type="button" className="d-btn ghost" onClick={onDelete}>
                  <Trash2 aria-hidden="true" /> 删除
                </button>
              ) : null}
            </div>
            <p className="kb-note">
              下载接口会扣除积分并返回记录，但当前不代理文件传输；文件能否打开取决于上传时保存的路径。
            </p>
          </div>

          <section className="kb-comments">
            <div className="kb-section-head">
              <span className="mono">COMMENTS</span>
              <h2>评论与评分</h2>
              <span className="kb-meta">{comments.length} 条</span>
            </div>
            <form onSubmit={onSubmitComment} className="kb-form">
              {commentError ? <div className="kb-error">{commentError}</div> : null}
              <div className="kb-field">
                <label htmlFor="comment-text">写下你的使用感受</label>
                <textarea
                  id="comment-text"
                  className="kb-textarea"
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="这条资料对哪门课、哪次考试有帮助？"
                />
              </div>
              <div className="kb-inline">
                <label className="kb-field" style={{ margin: 0 }}>
                  <span>评分</span>
                  <select className="kb-select" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                    {[5, 4, 3, 2, 1].map((value) => (
                      <option key={value} value={value}>{value} 星</option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="d-btn soft"><MessageSquare aria-hidden="true" /> 发表评论</button>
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
                      <span className="kb-meta"> · {formatDate(comment.created_at)}</span>
                    </div>
                    {comment.rating ? (
                      <span className="kb-stars" aria-label={comment.rating + ' 星'}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star key={index} aria-hidden="true" fill={index < comment.rating! ? 'currentColor' : 'none'} />
                        ))}
                      </span>
                    ) : null}
                    <p>{comment.content || '（无文字评论）'}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </article>

        <aside className="kb-aside">
          <div className="kb-panel">
            <span className="mono">FILE / METADATA</span>
            <dl className="kb-facts">
              <div><dt>文件大小</dt><dd>{formatFileSize(resource.file_size)}</dd></div>
              <div><dt>页码</dt><dd>{resource.page_count ?? '—'}</dd></div>
              <div><dt>学年</dt><dd>{resource.year ?? '—'}</dd></div>
              <div><dt>学期</dt><dd>{resource.semester_season || '—'}</dd></div>
              <div><dt>下载</dt><dd>{resource.download_count}</dd></div>
              <div><dt>浏览</dt><dd>{resource.view_count}</dd></div>
              <div><dt>收藏</dt><dd>{resource.favorite_count}</dd></div>
              <div><dt>评分</dt><dd>{resource.avg_rating ? resource.avg_rating.toFixed(1) + ' / 5' : '暂无'}</dd></div>
            </dl>
          </div>
          <div className="kb-panel">
            <span className="mono">UPLOADER</span>
            <strong>{resource.uploader_name || '匿名上传'}</strong>
            <p className="kb-meta">上传者信息来自账号资料，不展示邮箱与学号。</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
