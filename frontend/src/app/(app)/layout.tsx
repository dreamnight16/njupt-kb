'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Library,
  GraduationCap,
  Trophy,
  ArrowRightLeft,
  FileText,
  Bot,
  User,
  LogOut,
  Search,
  Upload,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

const navItems = [
  { href: '/', label: '首页', code: 'HOME', icon: Home },
  { href: '/resources', label: '资源', code: 'RES', icon: Library },
  { href: '/baoyan', label: '保研', code: 'BY', icon: GraduationCap },
  { href: '/competitions', label: '竞赛', code: 'CMP', icon: Trophy },
  { href: '/transfer', label: '转专业', code: 'TRF', icon: ArrowRightLeft },
  { href: '/kaoyan', label: '考研', code: 'KY', icon: FileText },
  { href: '/ai', label: '知识问答', code: 'ASK', icon: Bot },
  { href: '/profile', label: '我的', code: 'ME', icon: User },
];

const mobileNavItems = navItems.filter((item) =>
  ['/', '/resources', '/baoyan', '/ai', '/profile'].includes(item.href)
);

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuthStore();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (!isAuthenticated) {
    return (
      <div className="kb-boot" role="status">
        <span className="mono">NJUPT / ARCHIVE</span>
        <strong>{isLoading ? '正在校验本地会话…' : '需要登录，正在跳转…'}</strong>
      </div>
    );
  }

  return (
    <div className="kb-app d-shell">
      <aside className="d-rail kb-rail" aria-label="主导航">
        <Link href="/" className="kb-rail-mark" aria-label="南邮知识库首页">
          <span className="d-mark" aria-hidden="true" />
          <strong>南邮知识库</strong>
        </Link>
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={'d-rbtn' + (active ? ' on' : '')}
              aria-current={active ? 'page' : undefined}
              title={item.label}
            >
              <Icon aria-hidden="true" />
              <span>{item.code}</span>
            </Link>
          );
        })}
        <div className="d-rfoot">
          <Link href="/profile" className="d-rbtn" title="个人中心">
            <User aria-hidden="true" />
            <span>ME</span>
          </Link>
          <button type="button" className="d-rbtn" title="退出登录" onClick={logout}>
            <LogOut aria-hidden="true" />
            <span>OUT</span>
          </button>
        </div>
      </aside>

      <div className="d-stage">
        <header className="d-top">
          <div className="kb-top-name">
            <strong>南邮知识库</strong>
            <span>NJUPT / KNOWLEDGE ARCHIVE</span>
          </div>
          <div className="d-topact">
            <Link href="/search" className="d-mini" aria-label="搜索">
              <Search aria-hidden="true" /> <span className="kb-mini-label">搜索</span>
            </Link>
            <Link href="/upload" className="d-mini" aria-label="上传资料">
              <Upload aria-hidden="true" /> <span className="kb-mini-label">上传</span>
            </Link>
            <Link href="/profile" className="kb-user" aria-label="个人中心">
              <span className="kb-avatar" aria-hidden="true">
                {(user?.display_name || 'U').slice(0, 1)}
              </span>
              <span>{user?.display_name}</span>
            </Link>
          </div>
        </header>
        <main className="kb-main">{children}</main>
      </div>

      <nav className="kb-mobile-rail" aria-label="移动端导航">
        {mobileNavItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
              <Icon aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
