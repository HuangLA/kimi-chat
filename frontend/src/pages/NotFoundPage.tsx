import { Link } from "react-router-dom";
import { GlassPanel } from "@/components/ui/GlassPanel";

export default function NotFoundPage() {
  return (
    <div className="app-shell flex min-h-screen items-center justify-center px-4">
      <GlassPanel className="w-full max-w-lg p-8 text-center">
        <p className="text-xs uppercase tracking-[0.28em] text-cloud">404</p>
        <h1 className="mt-3 font-display text-4xl text-mist">页面没有找到</h1>
        <p className="mt-4 text-sm leading-7 text-cloud">返回工作台继续聊天，或者重新登录你的账号。</p>
        <div className="mt-8">
          <Link
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-tide/90 to-emerald-300/85 px-5 py-3 text-sm font-semibold text-ink shadow-glow transition"
            to="/login"
          >
            回到入口
          </Link>
        </div>
      </GlassPanel>
    </div>
  );
}
