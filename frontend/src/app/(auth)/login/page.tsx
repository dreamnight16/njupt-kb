'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!email || !password) {
      setError('邮箱和密码都要填。');
      return;
    }
    setPending(true);
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      if (detail === 'Invalid email or password') {
        setError('邮箱或密码不正确。');
      } else if (detail === 'Too many login attempts. Try again later.') {
        setError('尝试次数过多，请稍后再试。');
      } else {
        setError(detail || '登录失败：邮箱或密码不正确，或后端服务未启动。');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="kb-split">
      <section className="kb-auth-side">
        <div className="kb-top-name">
          <strong style={{ fontFamily: 'var(--type-mono)', fontSize: 11, letterSpacing: '.14em' }}>
            NJUPT / KNOWLEDGE ARCHIVE
          </strong>
        </div>
        <div>
          <p className="kb-kicker" style={{ color: 'var(--sys-bg)' }}>开放 · 可检索 · 有来源</p>
          <h1>知<br />库</h1>
          <p>
            课程试卷、保研政策、竞赛信息与转专业记录。每条数据都标明来源；
            没有数据时显示为空，不用占位内容冒充统计。
          </p>
        </div>
        <p className="mono" style={{ opacity: 0.55 }}>FORK BOUNDARY / LOCAL ONLY</p>
      </section>

      <section className="kb-auth-form">
        <form onSubmit={onSubmit} noValidate>
          <span className="mono">MEMBER ACCESS</span>
          <h2>登录知识库</h2>
          <p style={{ margin: 0, color: 'var(--sys-muted)', fontSize: 13 }}>
            使用本站注册的账号。系统不保存南邮统一身份认证凭据。
          </p>
          {error ? <div className="kb-error" role="alert">{error}</div> : null}
          <div className="kb-field">
            <label htmlFor="login-email">邮箱</label>
            <input
              id="login-email"
              className="kb-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@njupt.edu.cn"
            />
          </div>
          <div className="kb-field">
            <label htmlFor="login-password">密码</label>
            <input
              id="login-password"
              className="kb-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="至少 6 位"
            />
          </div>
          <button type="submit" className="d-btn" disabled={pending}>
            <LockKeyhole aria-hidden="true" />
            {pending ? '正在校验…' : '进入知识库'}
          </button>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--sys-muted)' }}>
            还没有账号？<Link href="/register" style={{ color: 'var(--sys-ink)', fontWeight: 800, textDecoration: 'underline', textUnderlineOffset: '3px' }}>注册</Link>
            <span style={{ margin: '0 8px' }}>·</span>
            <Link href="/" style={{ fontWeight: 700 }}>返回公开首页 <ArrowUpRight style={{ display: 'inline', width: 12, height: 12 }} /></Link>
          </p>
        </form>
      </section>
    </div>
  );
}