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
    <div className="kb-split">
      <section className="kb-auth-side">
        <div className="kb-top-name">
          <strong style={{ fontFamily: 'var(--type-mono)', fontSize: 11, letterSpacing: '.14em' }}>
            NJUPT / KNOWLEDGE ARCHIVE
          </strong>
        </div>
        <div>
          <p className="kb-kicker" style={{ color: 'var(--sys-bg)' }}>加入 · 上传 · 校对</p>
          <h1>建<br />档</h1>
          <p>
            注册后可以上传资料、收藏条目、贡献保研经验。昵称和学号只在站内展示，
            不会用于统一身份认证。
          </p>
        </div>
        <p className="mono" style={{ opacity: 0.55 }}>NO SSO / NO CAMPUS PASSWORD</p>
      </section>

      <section className="kb-auth-form">
        <form onSubmit={onSubmit} noValidate>
          <span className="mono">NEW MEMBER</span>
          <h2>注册账号</h2>
          {error ? <div className="kb-error" role="alert">{error}</div> : null}
          <div className="kb-field">
            <label htmlFor="reg-name">昵称</label>
            <input id="reg-name" className="kb-input" value={form.display_name} onChange={update('display_name')} autoComplete="nickname" />
          </div>
          <div className="kb-field">
            <label htmlFor="reg-email">南邮邮箱</label>
            <input id="reg-email" className="kb-input" type="email" value={form.email} onChange={update('email')} placeholder="name@njupt.edu.cn" autoComplete="email" />
          </div>
          <div className="kb-field">
            <label htmlFor="reg-sid">学号</label>
            <input id="reg-sid" className="kb-input" value={form.student_id} onChange={update('student_id')} placeholder="BXXXXXXXX" autoComplete="off" />
          </div>
          <div className="kb-field">
            <label htmlFor="reg-password">密码</label>
            <input id="reg-password" className="kb-input" type="password" value={form.password} onChange={update('password')} autoComplete="new-password" />
          </div>
          <div className="kb-field">
            <label htmlFor="reg-confirm">确认密码</label>
            <input id="reg-confirm" className="kb-input" type="password" value={form.confirm} onChange={update('confirm')} autoComplete="new-password" />
          </div>
          <button type="submit" className="d-btn" disabled={pending}>
            <UserPlus aria-hidden="true" />
            {pending ? '正在创建…' : '创建账号'}
          </button>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--sys-muted)' }}>
            已有账号？<Link href="/login" style={{ color: 'var(--sys-primary)', fontWeight: 800 }}>去登录</Link>
            <span style={{ margin: '0 8px' }}>·</span>
            <Link href="/" style={{ fontWeight: 700 }}>返回公开首页 <ArrowUpRight style={{ display: 'inline', width: 12, height: 12 }} /></Link>
          </p>
        </form>
      </section>
    </div>
  );
}
