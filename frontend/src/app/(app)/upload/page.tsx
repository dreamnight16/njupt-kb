'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Check, FileUp, Search, UploadCloud } from 'lucide-react';
import api from '@/lib/api';
import type { Course } from '@/types';
import { formatFileSize, RESOURCE_TYPES } from '@/lib/format';
import { ErrorNote, PageHead } from '@/components/kb/parts';

interface UploadedFile {
  file_name: string;
  original_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
}

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState('');
  const [courseQuery, setCourseQuery] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [courseLoading, setCourseLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    resource_type: 'exam',
    year: String(new Date().getFullYear()),
    semester_season: '',
    page_count: '',
  });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (!courseQuery.trim()) {
        setCourses([]);
        return;
      }
      setCourseLoading(true);
      try {
        const response = await api.get('/courses', { params: { search: courseQuery.trim(), page_size: 8 } });
        if (!cancelled) setCourses(Array.isArray(response.data?.items) ? response.data.items : []);
      } catch {
        if (!cancelled) setCourses([]);
      } finally {
        if (!cancelled) setCourseLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [courseQuery]);

  async function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    setFileError('');
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', picked);
      const response = await api.post('/upload', body);
      setFile(response.data);
      if (!form.title) {
        setForm((prev) => ({ ...prev, title: picked.name.replace(/\.[^.]+$/, '') }));
      }
      window.DNDL?.toast?.('文件已保存，填写资料信息后发布');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setFileError(detail || '文件上传失败：文件可能超过大小限制，或登录状态已失效。');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!file) {
      setError('请先上传文件。');
      return;
    }
    if (!course) {
      setError('请从课程搜索结果中选择课程。课程不存在时不能发布资料。');
      return;
    }
    if (!form.title.trim()) {
      setError('资料标题不能为空。');
      return;
    }
    setPending(true);
    try {
      const response = await api.post('/resources', {
        course_id: course.id,
        title: form.title.trim(),
        description: form.description.trim() || null,
        resource_type: form.resource_type,
        file_path: 'uploads/' + file.file_name,
        file_name: file.original_name,
        file_size: file.file_size,
        file_type: file.file_type,
        page_count: form.page_count ? Number(form.page_count) : null,
        year: form.year ? Number(form.year) : null,
        semester_season: form.semester_season || null,
      });
      window.DNDL?.toast?.('资料已发布');
      router.replace('/resources/' + response.data.id);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : '发布失败。请检查必填字段后重试。');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="d3-page">
      <Link href="/resources" className="kb-back">
        <ArrowLeft aria-hidden="true" /> RESOURCE INDEX
      </Link>
      <PageHead
        kicker="UPLOAD / 贡献资料"
        title="上传课程资料"
        lede="文件先保存到本地上传目录，再以 JSON 元数据创建资料记录。只有上传成功的文件和已存在的课程才能发布；发布后获得积分。"
        aside={<span className="d3-mono">TWO STEPS / FILE + RECORD</span>}
      />

      <div className="kb-upload-grid">
        <section className="d3-panel">
          <div className="d3-panel__head">
            <span className="d3-panel__title">STEP 01 / FILE</span>
          </div>
          <div className="d3-panel__body">
            <h2 className="d3-h3">选择文件</h2>
            <label className={'kb-dropzone' + (file ? ' is-done' : '')}>
              <input type="file" onChange={onPickFile} disabled={uploading} hidden />
              {uploading ? (
                <>
                  <UploadCloud aria-hidden="true" />
                  <strong>正在上传…</strong>
                </>
              ) : file ? (
                <>
                  <Check aria-hidden="true" />
                  <strong>{file.original_name}</strong>
                  <span className="d3-small">{formatFileSize(file.file_size)} · 已保存</span>
                </>
              ) : (
                <>
                  <FileUp aria-hidden="true" />
                  <strong>点击选择文件</strong>
                  <span className="d3-small">单个文件；大小限制由后端 MAX_UPLOAD_SIZE 决定</span>
                </>
              )}
            </label>
            {fileError ? <ErrorNote message={fileError} /> : null}
            <p className="kb-note d3-mt-3">
              文件保存在后端上传目录，资料记录只引用路径；不会提交到第三方服务。
            </p>
          </div>
        </section>

        <form className="d3-panel" onSubmit={onSubmit}>
          <div className="d3-panel__head">
            <span className="d3-panel__title">STEP 02 / METADATA</span>
          </div>
          <div className="d3-panel__body kb-form">
            <h2 className="d3-h3">资料信息</h2>
            {error ? <ErrorNote message={error} /> : null}
            <div className="d3-field">
              <div className="d3-field__head">
                <label className="d3-label" htmlFor="course-search">
                  课程（必填）
                </label>
              </div>
              <div className="kb-search kb-search--inline">
                <Search aria-hidden="true" />
                <input
                  id="course-search"
                  value={course ? course.name : courseQuery}
                  onChange={(event) => {
                    setCourse(null);
                    setCourseQuery(event.target.value);
                  }}
                  placeholder="搜索课程名或课程代码"
                  autoComplete="off"
                />
              </div>
              {course ? (
                <div className="kb-selected">
                  <BookOpen aria-hidden="true" />
                  <span>
                    {course.name}
                    {course.course_code ? ' · ' + course.course_code : ''}
                  </span>
                  <button
                    type="button"
                    className="d3-btn d3-btn--ghost d3-btn--xs"
                    onClick={() => {
                      setCourse(null);
                      setCourseQuery('');
                    }}
                  >
                    更换
                  </button>
                </div>
              ) : null}
              {!course && courseQuery.trim() ? (
                <div className="kb-suggest">
                  {courseLoading ? (
                    <p className="d3-small d3-p-3">正在搜索课程…</p>
                  ) : courses.length === 0 ? (
                    <p className="d3-small d3-p-3">没有匹配课程。课程需要先由管理员建立，不能在这里新建。</p>
                  ) : (
                    courses.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setCourse(item);
                          setCourseQuery(item.name);
                          setCourses([]);
                        }}
                      >
                        <strong>{item.name}</strong>
                        <span>
                          {item.course_code || '无课程代码'} · {item.teacher || '教师未标注'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>

            <div className="d3-field">
              <div className="d3-field__head">
                <label className="d3-label" htmlFor="title">
                  标题（必填）
                </label>
              </div>
              <input
                id="title"
                className="d3-input"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              />
            </div>

            <div className="kb-grid-2">
              <div className="d3-field">
                <div className="d3-field__head">
                  <label className="d3-label" htmlFor="type">
                    类型（必填）
                  </label>
                </div>
                <span className="d3-select">
                  <select
                    id="type"
                    value={form.resource_type}
                    onChange={(event) => setForm((prev) => ({ ...prev, resource_type: event.target.value }))}
                  >
                    {RESOURCE_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </span>
              </div>
              <div className="d3-field">
                <div className="d3-field__head">
                  <label className="d3-label" htmlFor="year">
                    年份
                  </label>
                </div>
                <input
                  id="year"
                  className="d3-input"
                  type="number"
                  value={form.year}
                  onChange={(event) => setForm((prev) => ({ ...prev, year: event.target.value }))}
                />
              </div>
            </div>

            <div className="kb-grid-2">
              <div className="d3-field">
                <div className="d3-field__head">
                  <label className="d3-label" htmlFor="semester">
                    学期
                  </label>
                </div>
                <span className="d3-select">
                  <select
                    id="semester"
                    value={form.semester_season}
                    onChange={(event) => setForm((prev) => ({ ...prev, semester_season: event.target.value }))}
                  >
                    <option value="">未标注</option>
                    <option value="spring">春季学期</option>
                    <option value="autumn">秋季学期</option>
                    <option value="summer">暑期</option>
                  </select>
                </span>
              </div>
              <div className="d3-field">
                <div className="d3-field__head">
                  <label className="d3-label" htmlFor="pages">
                    页数
                  </label>
                </div>
                <input
                  id="pages"
                  className="d3-input"
                  type="number"
                  min="1"
                  value={form.page_count}
                  onChange={(event) => setForm((prev) => ({ ...prev, page_count: event.target.value }))}
                />
              </div>
            </div>

            <div className="d3-field">
              <div className="d3-field__head">
                <label className="d3-label" htmlFor="description">
                  描述
                </label>
              </div>
              <textarea
                id="description"
                className="d3-textarea"
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="说明这份资料包含哪些章节、适合哪次考试。不要填写个人隐私。"
              />
            </div>

            <button type="submit" className="d3-btn d3-btn--primary" disabled={pending || !file || !course}>
              <UploadCloud aria-hidden="true" style={{ width: 13, height: 13 }} />
              {pending ? '正在发布…' : '发布资料'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
