import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { listProviderSettings, removeProviderMode, saveProviderMode } from "@/api/settings";
import { BrandMark } from "@/components/ui/BrandMark";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/stores/authStore";

function draftKey(provider: string, mode: string) {
  return `${provider}:${mode}`;
}

function secretLabel(mode: { mode: string; kind: string }) {
  if (mode.mode === "kimi_code_cli") {
    return "Kimi Code Key";
  }
  if (mode.kind === "local_cli") {
    return "连接密钥";
  }
  return "API Key";
}

function modeModelHint(modeId: string) {
  if (modeId === "kimi_code_cli") {
    return "解锁模型：Kimi for Coding";
  }
  if (modeId === "moonshot_api_key") {
    return "解锁模型：Kimi K2.5 / Kimi K2 / Kimi K2 Thinking";
  }
  return "";
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  const providerSettingsQuery = useQuery({
    queryKey: ["provider-settings"],
    queryFn: listProviderSettings,
  });

  const saveMutation = useMutation({
    mutationFn: ({
      provider,
      mode,
      apiKey,
      useServerFallback,
    }: {
      provider: string;
      mode: string;
      apiKey?: string | null;
      useServerFallback?: boolean;
    }) => saveProviderMode(provider, mode, { api_key: apiKey, use_server_fallback: useServerFallback }),
    onSuccess: async (_, variables) => {
      setDrafts((current) => ({ ...current, [draftKey(variables.provider, variables.mode)]: "" }));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["provider-settings"] }),
        queryClient.invalidateQueries({ queryKey: ["models"] }),
      ]);
    },
  });

  const removeMutation = useMutation({
    mutationFn: ({ provider, mode }: { provider: string; mode: string }) => removeProviderMode(provider, mode),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["provider-settings"] }),
        queryClient.invalidateQueries({ queryKey: ["models"] }),
      ]);
    },
  });

  useEffect(() => {
    if (!providerSettingsQuery.data) {
      return;
    }
    setDrafts((current) => {
      const next = { ...current };
      for (const group of providerSettingsQuery.data) {
        for (const mode of group.auth_modes) {
          next[draftKey(group.provider, mode.mode)] ??= "";
        }
      }
      return next;
    });
  }, [providerSettingsQuery.data]);

  const connectedModes = useMemo(
    () => providerSettingsQuery.data?.flatMap((group) => group.auth_modes).filter((mode) => mode.connected).length ?? 0,
    [providerSettingsQuery.data],
  );
  const availableModelCount = useMemo(
    () => providerSettingsQuery.data?.flatMap((group) => group.models).filter((model) => model.available).length ?? 0,
    [providerSettingsQuery.data],
  );
  const kimiGroup = providerSettingsQuery.data?.[0] ?? null;

  function handleSignOut() {
    queryClient.clear();
    clearSession();
  }

  return (
    <div className="app-shell overflow-x-clip px-3 py-3 sm:px-4 sm:py-4">
      <div className="ambient-orb left-[-6rem] top-[-3rem] h-48 w-48 bg-tide/25" />
      <div className="ambient-orb bottom-[-7rem] right-[-3rem] h-64 w-64 bg-amber-300/15" />

      <div className="mx-auto flex min-h-[calc(100dvh-1.5rem-env(safe-area-inset-top))] max-w-[1560px] flex-col gap-3 pt-[env(safe-area-inset-top)]">
        <GlassPanel className="p-3 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <GlassButton className="px-3 py-2 text-xs sm:text-sm" tone="ghost" type="button" onClick={() => navigate("/")}>
                  返回聊天
                </GlassButton>
                <BrandMark />
              </div>
              <div className="max-w-3xl">
                <p className="text-xs uppercase tracking-[0.28em] text-cloud">Kimi Settings</p>
                <h1 className="mt-2 font-display text-3xl text-mist sm:text-4xl">把 Kimi 接入方式收在一个地方</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-cloud sm:text-base">
                  每个账号都可以单独保存自己的 Kimi 接入方式。保存后，聊天页只会显示当前账号自己可用的 Kimi 模型。
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
              <div className="rounded-[26px] border border-white/10 bg-white/5 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.22em] text-cloud">User</p>
                <p className="mt-2 text-lg font-medium text-mist">{user?.username ?? "未登录"}</p>
              </div>
              <div className="rounded-[26px] border border-white/10 bg-white/5 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.22em] text-cloud">Modes</p>
                <p className="mt-2 text-lg font-medium text-mist">{connectedModes}</p>
              </div>
              <div className="rounded-[26px] border border-white/10 bg-white/5 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.22em] text-cloud">Models</p>
                <p className="mt-2 text-lg font-medium text-mist">{availableModelCount}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <GlassButton className="px-3 py-2 text-xs sm:text-sm" tone="subtle" type="button" onClick={() => providerSettingsQuery.refetch()}>
              刷新状态
            </GlassButton>
            <GlassButton className="px-3 py-2 text-xs sm:text-sm" tone="ghost" type="button" onClick={handleSignOut}>
              退出登录
            </GlassButton>
          </div>
        </GlassPanel>

        <div className="mx-auto w-full max-w-[980px]">
          {kimiGroup ? (
            <GlassPanel className="flex min-h-[520px] flex-col p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-cloud">Single Provider</p>
                  <h2 className="mt-1 font-display text-3xl text-mist">{kimiGroup.title}</h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-cloud">{kimiGroup.description}</p>
                </div>
                <div
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.22em]",
                    kimiGroup.configured ? "bg-tide/15 text-tide" : "bg-white/8 text-cloud",
                  )}
                >
                  {kimiGroup.configured ? "已连接" : "未连接"}
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {kimiGroup.auth_modes.map((mode) => {
                  const key = draftKey(kimiGroup.provider, mode.mode);
                  const isSaving =
                    saveMutation.isPending &&
                    saveMutation.variables?.provider === kimiGroup.provider &&
                    saveMutation.variables?.mode === mode.mode;
                  const isRemoving =
                    removeMutation.isPending &&
                    removeMutation.variables?.provider === kimiGroup.provider &&
                    removeMutation.variables?.mode === mode.mode;
                  return (
                    <div key={mode.mode} className="rounded-[26px] border border-white/10 bg-slate-950/24 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-medium text-mist">{mode.label}</h3>
                          <p className="mt-2 text-sm leading-6 text-cloud">{mode.description}</p>
                          {modeModelHint(mode.mode) ? (
                            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-cloud/80">{modeModelHint(mode.mode)}</p>
                          ) : null}
                        </div>
                        <div
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.2em]",
                            mode.available ? "bg-emerald-400/15 text-emerald-200" : "bg-white/8 text-cloud",
                          )}
                        >
                          {mode.available ? "可用" : "待连接"}
                        </div>
                      </div>

                      <div className="mt-4 rounded-2xl border border-white/8 bg-white/5 px-3 py-3 text-sm leading-6 text-cloud">
                        {mode.status_text}
                        {mode.masked_secret ? ` 当前已保存：${mode.masked_secret}` : ""}
                      </div>

                      {mode.requires_secret ? (
                        <div className="mt-4 space-y-3">
                          <GlassInput
                            type="password"
                            label={secretLabel(mode)}
                            placeholder={mode.placeholder ?? "sk-..."}
                            value={drafts[key] ?? ""}
                            autoComplete="off"
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [key]: event.target.value,
                              }))
                            }
                          />
                          <div className="flex gap-2">
                            <GlassButton
                              className="flex-1"
                              disabled={isSaving}
                              type="button"
                              onClick={() =>
                                saveMutation.mutate({
                                  provider: kimiGroup.provider,
                                  mode: mode.mode,
                                  apiKey: drafts[key],
                                })
                              }
                            >
                              {isSaving ? "保存中..." : "保存"}
                            </GlassButton>
                            <GlassButton
                              className="flex-1"
                              disabled={!mode.configured_by_user || isRemoving}
                              tone="ghost"
                              type="button"
                              onClick={() => removeMutation.mutate({ provider: kimiGroup.provider, mode: mode.mode })}
                            >
                              {isRemoving ? "移除中..." : "移除"}
                            </GlassButton>
                          </div>
                          {mode.connected && !mode.configured_by_user ? (
                            <GlassButton
                              className="w-full"
                              disabled={isSaving}
                              tone="subtle"
                              type="button"
                              onClick={() =>
                                saveMutation.mutate({
                                  provider: kimiGroup.provider,
                                  mode: mode.mode,
                                  apiKey: undefined,
                                  useServerFallback: true,
                                })
                              }
                            >
                              {isSaving ? "启用中..." : "使用服务器内置 Key"}
                            </GlassButton>
                          ) : null}
                          {mode.kind === "local_cli" ? (
                            <GlassButton className="w-full" tone="subtle" type="button" onClick={() => providerSettingsQuery.refetch()}>
                              检查 CLI 状态
                            </GlassButton>
                          ) : null}
                          {mode.connected && !mode.configured_by_user ? (
                            <p className="text-xs leading-6 text-cloud">
                              当前模式来自服务器环境变量。你可以直接启用服务器内置 Key，也可以在这里保存自己的 Key 覆盖它。
                            </p>
                          ) : null}
                          {mode.using_server_fallback && mode.configured_by_user ? (
                            <p className="text-xs leading-6 text-cloud">当前账号正在使用服务器内置 Key。</p>
                          ) : null}
                        </div>
                      ) : (
                        <div className="mt-4 flex gap-2">
                          <GlassButton
                            className="flex-1"
                            disabled={isSaving || isRemoving}
                            type="button"
                            onClick={() => {
                              if (mode.configured_by_user) {
                                removeMutation.mutate({ provider: kimiGroup.provider, mode: mode.mode });
                                return;
                              }
                              saveMutation.mutate({ provider: kimiGroup.provider, mode: mode.mode });
                            }}
                          >
                            {mode.configured_by_user ? "停用" : "启用"}
                          </GlassButton>
                          <GlassButton className="flex-1" tone="subtle" type="button" onClick={() => providerSettingsQuery.refetch()}>
                            检查状态
                          </GlassButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-white/10 pt-6">
                <p className="text-xs uppercase tracking-[0.24em] text-cloud">Kimi Models</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kimiGroup.models.map((model) => (
                    <div
                      key={model.id}
                      className={cn(
                        "rounded-full border px-3 py-2 text-xs leading-5 sm:text-sm",
                        model.available
                          ? "border-tide/30 bg-tide/10 text-mist"
                          : "border-white/10 bg-white/5 text-cloud/80",
                      )}
                    >
                      {model.label}
                    </div>
                  ))}
                </div>
              </div>
            </GlassPanel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
