'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterPage() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);
  const [form, setForm] = useState({ display_name: '', email: '', student_id: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  function update(key: keyof typeof form) {
    return (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: event.target.value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!form.display_name || !form.email || !form.student_id || !form.password) {
      setError('昵称、邮箱、学号和密码都要填。');
      return;
    }
    if (!form.email.endsWith('@njupt.edu.cn')) {
      setError('注册需要 @njupt.edu.cn 邮箱。系统不会向该邮箱发送验证码或索取统一身份认证密码。');
      return;
    }
    if (form.password.length < 6) {
      setError('密码至少 6 位。');
      return;
    }
    if (form.password !== form.confirm) {
      setError('两次输入的密码不一致。');
      return;
    }
    setPending(true);
    try {
      await register({
        display_name: form.display_name.trim(),
        email: form.email.trim(),
        student_id: form.student_id.trim(),
        password: form.password,
      });
      router.replace('/');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail || '注册失败：邮箱可能已注册，或后端服务未启动。');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="kb-auth-split">
      <section className="kb-auth-aside">
        <span className="d3-kicker">NJUPT / KNOWLEDGE ARCHIVE</span>
        <div>
          <p className="d3-kicker">加入 · 上传 · 校对</p>
          <h1 className="kb-auth-title d3-mt-3">
            建
            <br />
            档
          </h1>
          <p className="d3-mt-4">
            注册后可以上传资料、收藏条目、贡献保研经验。昵称和学号只在站内展示，不会用于统一身份认证。
          </p>
        </div>
        <p className="d3-caption">NO SSO / NO CAMPUS PASSWORD</p>
      </section>

      <section className="kb-auth-form">
        <form onSubmit={onSubmit} noValidate>
          <span className="d3-kicker">NEW MEMBER</span>
          <h2>注册账号</h2>
          {error ? (
            <div className="kb-error" role="alert">
              {error}
            </div>
          ) : null}
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="reg-name">
                昵称
              </label>
            </div>
            <input
              id="reg-name"
              className="d3-input"
              value={form.display_name}
              onChange={update('display_name')}
              autoComplete="nickname"
            />
          </div>
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="reg-email">
                南邮邮箱
              </label>
            </div>
            <input
              id="reg-email"
              className="d3-input"
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder="name@njupt.edu.cn"
              autoComplete="email"
            />
          </div>
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="reg-sid">
                学号
              </label>
            </div>
            <input
              id="reg-sid"
              className="d3-input"
              value={form.student_id}
              onChange={update('student_id')}
              placeholder="BXXXXXXXX"
              autoComplete="off"
            />
          </div>
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="reg-password">
                密码
              </label>
            </div>
            <input
              id="reg-password"
              className="d3-input"
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete="new-password"
            />
          </div>
          <div className="d3-field">
            <div className="d3-field__head">
              <label className="d3-label" htmlFor="reg-confirm">
                确认密码
              </label>
            </div>
            <input
              id="reg-confirm"
              className="d3-input"
              type="password"
              value={form.confirm}
              onChange={update('confirm')}
              autoComplete="new-password"
            />
          </div>
          <button type="submit" className="d3-btn d3-btn--primary d3-btn--lg" disabled={pending}>
            <UserPlus aria-hidden="true" style={{ width: 14, height: 14 }} />
            {pending ? '正在创建…' : '创建账号'}
          </button>
          <p className="kb-auth-foot">
            已有账号？
            <Link href="/login">去登录</Link>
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
