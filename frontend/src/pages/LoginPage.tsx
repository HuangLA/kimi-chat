import { useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { login } from "@/api/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { useAuthStore } from "@/stores/authStore";

export default function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <AuthShell
      title="欢迎回来"
      subtitle="使用你的账号进入工作台，继续之前的对话和偏好记忆。"
      alternateLabel="还没有账号？"
      alternateTo="/register"
    >
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setSubmitting(true);
          setError("");
          try {
            const response = await login(username, password);
            setSession(response.access_token, response.user);
            navigate("/", { replace: true });
          } catch (err) {
            setError(isAxiosError(err) ? String(err.response?.data?.detail ?? "登录失败") : "登录失败");
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <GlassInput label="用户名" value={username} onChange={(event) => setUsername(event.target.value)} required />
        <GlassInput
          label="密码"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          required
        />
        {error ? <p className="text-sm text-amber-200">{error}</p> : null}
        <GlassButton className="w-full" disabled={submitting} type="submit">
          {submitting ? "登录中..." : "登录"}
        </GlassButton>
      </form>
    </AuthShell>
  );
}

