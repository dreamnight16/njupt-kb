import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "登录 | 南邮知识库",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="kb-auth-app">
      <a className="d3-skip-link" href="#main">
        跳到主内容
      </a>
      <main id="main">{children}</main>
    </div>
  );
}
