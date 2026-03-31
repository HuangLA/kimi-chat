import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";

function getErrorSummary(error: unknown) {
  if (isRouteErrorResponse(error)) {
    return {
      title: `${error.status} ${error.statusText}`,
      detail: typeof error.data === "string" ? error.data : "页面遇到了一个未处理的问题。",
    };
  }

  if (error instanceof Error) {
    return {
      title: "页面暂时出了点问题",
      detail: error.message,
    };
  }

  return {
    title: "页面暂时出了点问题",
    detail: "请刷新后重试。如果问题持续出现，我可以继续帮你定位。",
  };
}

export default function AppErrorPage() {
  const navigate = useNavigate();
  const error = useRouteError();
  const summary = getErrorSummary(error);

  return (
    <div className="app-shell flex min-h-screen items-center justify-center px-4 py-6">
      <div className="ambient-orb left-[-5rem] top-[-3rem] h-48 w-48 bg-tide/25" />
      <div className="ambient-orb bottom-[-6rem] right-[-2rem] h-56 w-56 bg-amber-300/15" />
      <GlassPanel className="w-full max-w-xl space-y-6 p-6 sm:p-8">
        <BrandMark />
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cloud">Recovery</p>
          <h1 className="font-display text-3xl text-mist">{summary.title}</h1>
          <p className="max-w-lg text-sm leading-7 text-cloud">{summary.detail}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <GlassButton type="button" onClick={() => window.location.reload()}>
            刷新页面
          </GlassButton>
          <GlassButton tone="ghost" type="button" onClick={() => navigate("/", { replace: true })}>
            返回工作台
          </GlassButton>
        </div>
      </GlassPanel>
    </div>
  );
}
