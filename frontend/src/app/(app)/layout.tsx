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
  Moon,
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

function isCurrent(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(href));
}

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
      <div className="d3-empty kb-boot" role="status">
        <span className="d3-caption">NJUPT / ARCHIVE</span>
        <strong className="d3-h3">
          {isLoading ? '正在校验本地会话…' : '需要登录，正在跳转…'}
        </strong>
      </div>
    );
  }

  return (
    <div className="d3-app kb-app">
      <a className="d3-skip-link" href="#main">
        跳到主内容
      </a>

      <aside className="d3-rail" aria-label="主导航">
        <Link href="/" className="d3-rail__mark" aria-label="南邮知识库首页">
          知
        </Link>
        <span className="d3-rail__label">NJUPT / KNOWLEDGE ARCHIVE</span>
        <nav className="d3-rail__index" aria-label="页面索引">
          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              title={item.code + ' · ' + item.label}
              aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
            </Link>
          ))}
        </nav>
        <span className="d3-rail__status" aria-hidden="true" />
      </aside>

      <div className="d3-frame">
        <header className="d3-topbar">
          <Link href="/" className="d3-topbar__brand">
            南邮知识库
            <span>NJUPT / ARCHIVE</span>
          </Link>
          <nav className="d3-topbar__nav" aria-label="产品导航">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="d3-topbar__link"
                aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="d3-topbar__spacer" />
          <span className="d3-topbar__meta">数据源 / 后端 API</span>
          <Link
            href="/search"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            aria-label="全库检索"
            data-tooltip="检索"
          >
            <Search size={15} aria-hidden="true" />
          </Link>
          <Link
            href="/upload"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            aria-label="上传资料"
            data-tooltip="上传"
          >
            <Upload size={15} aria-hidden="true" />
          </Link>
          <Link href="/profile" className="d3-btn d3-btn--ghost d3-btn--sm kb-user" aria-label="个人中心">
            <span className="kb-user__mark" aria-hidden="true">
              {(user?.display_name || 'U').slice(0, 1)}
            </span>
            <span className="kb-user__name">{user?.display_name}</span>
          </Link>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            data-theme-toggle
            data-tooltip="切换主题"
            aria-label="切换主题"
          >
            <Moon size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            onClick={logout}
            data-tooltip="退出登录"
            aria-label="退出登录"
          >
            <LogOut size={15} aria-hidden="true" />
          </button>
        </header>

        <main id="main">{children}</main>
      </div>
    </div>
  );
}
