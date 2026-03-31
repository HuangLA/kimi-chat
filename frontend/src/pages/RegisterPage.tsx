import { useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { register } from "@/api/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { useAuthStore } from "@/stores/authStore";

export default function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <AuthShell
      title="创建账号"
      subtitle="每个账户独立保存对话历史、模型偏好和自动记忆。"
      alternateLabel="已经有账号？"
      alternateTo="/login"
    >
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (password !== confirmPassword) {
            setError("两次输入的密码不一致");
            return;
          }
          setSubmitting(true);
          setError("");
          try {
            const response = await register(username, password);
            setSession(response.access_token, response.user);
            navigate("/", { replace: true });
          } catch (err) {
            setError(isAxiosError(err) ? String(err.response?.data?.detail ?? "注册失败") : "注册失败");
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <GlassInput label="用户名" value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} required />
        <GlassInput
          label="密码"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          required
        />
        <GlassInput
          label="确认密码"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={8}
          required
        />
        {error ? <p className="text-sm text-amber-200">{error}</p> : null}
        <GlassButton className="w-full" disabled={submitting} type="submit">
          {submitting ? "创建中..." : "注册并进入"}
        </GlassButton>
      </form>
    </AuthShell>
  );
}

