import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface AuthShellProps extends PropsWithChildren {
  title: string;
  subtitle: string;
  alternateLabel: string;
  alternateTo: string;
}

export function AuthShell({
  title,
  subtitle,
  alternateLabel,
  alternateTo,
  children,
}: AuthShellProps) {
  return (
    <div className="app-shell overflow-hidden px-4 py-4 sm:px-6 lg:px-8">
      <div className="ambient-orb left-[-8rem] top-[-5rem] h-56 w-56 bg-tide/30" />
      <div className="ambient-orb bottom-[-4rem] right-[-2rem] h-64 w-64 bg-amber-300/20" />

      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="glass-surface panel-grid relative hidden overflow-hidden rounded-[32px] p-8 lg:flex lg:flex-col lg:justify-between">
          <div className="space-y-8 animate-fade-rise">
            <BrandMark />
            <div className="max-w-xl space-y-5">
              <p className="text-sm uppercase tracking-[0.32em] text-cloud">多用户 / 多模型 / 自动记忆</p>
              <h1 className="font-display text-5xl leading-[1.05] text-gradient">
                安静、克制、适合长时间协作的中文 AI 工作台
              </h1>
              <p className="max-w-lg text-base leading-7 text-cloud">
                登录后，你可以在同一套界面里使用 Kimi 的不同模型，保留会话历史，并让系统自动记住用户偏好。
              </p>
            </div>
          </div>

          <div className="grid max-w-xl grid-cols-2 gap-4">
            <GlassPanel className="bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cloud">History</p>
              <p className="mt-2 text-sm leading-6 text-mist">对话按账户隔离保存，移动端和桌面端共用同一工作区。</p>
            </GlassPanel>
            <GlassPanel className="bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cloud">Memory</p>
              <p className="mt-2 text-sm leading-6 text-mist">从聊天中提取偏好与事实，在下次回答时自然注入上下文。</p>
            </GlassPanel>
          </div>
        </section>

        <section className="flex items-center justify-center">
          <GlassPanel className="w-full max-w-xl rounded-[30px] p-6 sm:p-8">
            <div className="mb-8 animate-fade-rise space-y-4">
              <div className="lg:hidden">
                <BrandMark />
              </div>
              <div>
                <h2 className="font-display text-3xl text-mist">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-cloud">{subtitle}</p>
              </div>
            </div>
            {children}
            <p className="mt-8 text-sm text-cloud">
              {alternateLabel}
              <Link className="ml-2 text-tide transition hover:text-amber-200" to={alternateTo}>
                立即前往
              </Link>
            </p>
          </GlassPanel>
        </section>
      </div>
    </div>
  );
}
