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
    <div className="kb-auth-split">
      <section className="kb-auth-aside">
        <span className="d3-kicker">NJUPT / KNOWLEDGE ARCHIVE</span>
        <div>
          <p className="d3-kicker">开放 · 可检索 · 有来源</p>
          <h1 className="kb-auth-title d3-mt-3">
            知
            <br />
            库
          </h1>
          <p className="d3-mt-4">
            课程试卷、保研政策、竞赛信息与转专业记录。每条数据都标明来源；没有数据时显示为空，不用占位内容冒充统计。
          </p>
        </div>
        <p className="d3-caption">FORK BOUNDARY / LOCAL ONLY</p>
      </section>

      <section className="kb-auth-form">
        <form onSubmit={onSubmit} noValidate>
          <span className="d3-kicker">MEMBER ACCESS</span>
          <h2>登录知识库</h2>
          <p className="d3-small">使用本站注册的账号。系统不保存南邮统一身份认证凭据。</p>
          {error ? (
            <div className="kb-error" role="alert">
              {error}
            </div>
          ) : null}
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="login-email">
                邮箱
              </label>
            </div>
            <input
              id="login-email"
              className="d3-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@njupt.edu.cn"
            />
          </div>
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="login-password">
                密码
              </label>
            </div>
            <input
              id="login-password"
              className="d3-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="至少 6 位"
            />
          </div>
          <button type="submit" className="d3-btn d3-btn--primary d3-btn--lg" disabled={pending}>
            <LockKeyhole aria-hidden="true" style={{ width: 14, height: 14 }} />
            {pending ? '正在校验…' : '进入知识库'}
          </button>
          <p className="kb-auth-foot">
            还没有账号？
            <Link href="/register">注册</Link>
            <span> · </span>
            <Link href="/">
              返回公开首页 <ArrowUpRight style={{ display: 'inline', width: 12, height: 12 }} />
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
