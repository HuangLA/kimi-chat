import { GlassButton } from "@/components/ui/GlassButton";
import type { ProviderGroup } from "@/types";

interface ModelPickerProps {
  groups: ProviderGroup[];
  selectedProvider: string;
  selectedModelName: string;
  onChange: (provider: string, modelName: string) => void;
  onOpenSettings: () => void;
}

export function ModelPicker({
  groups,
  selectedProvider,
  selectedModelName,
  onChange,
  onOpenSettings,
}: ModelPickerProps) {
  if (groups.length === 0) {
    return (
      <section className="space-y-4 rounded-[28px] border border-white/10 bg-slate-950/25 p-5">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-cloud">Kimi</p>
          <h3 className="mt-1 font-display text-xl text-mist">还没有可用模型</h3>
        </div>

        <div className="rounded-2xl bg-white/5 p-4 text-sm leading-6 text-cloud">
          先去设置页补上 Kimi 接入方式。保存后，这里只会显示当前账号自己可用的 Kimi 模型。
        </div>

        <GlassButton className="w-full" tone="accent" type="button" onClick={onOpenSettings}>
          前往设置
        </GlassButton>
      </section>
    );
  }

  const currentGroup = groups.find((group) => group.provider === selectedProvider) ?? groups[0];
  const currentModel = currentGroup?.models.find((item) => item.id === selectedModelName) ?? currentGroup?.models[0];

  return (
    <section className="space-y-4 rounded-[28px] border border-white/10 bg-slate-950/25 p-5">
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-cloud">Kimi</p>
        <h3 className="mt-1 font-display text-xl text-mist">模型切换</h3>
      </div>

      <div className="space-y-3">
        {groups.length > 1 ? (
          <label className="block text-sm text-cloud">
            Provider
            <select
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-mist outline-none"
              value={selectedProvider}
              onChange={(event) => {
                const nextGroup = groups.find((group) => group.provider === event.target.value);
                if (nextGroup?.models[0]) {
                  onChange(nextGroup.provider, nextGroup.models[0].id);
                }
              }}
            >
              {groups.map((group) => (
                <option key={group.provider} value={group.provider}>
                  {group.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="block text-sm text-cloud">
          Model
          <select
            className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-mist outline-none"
            value={selectedModelName}
            onChange={(event) => onChange(selectedProvider, event.target.value)}
          >
            {(currentGroup?.models ?? []).map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-2xl bg-white/5 p-4">
        <p className="text-sm font-medium text-mist">{currentModel?.label ?? "选择模型"}</p>
        <p className="mt-2 text-sm leading-6 text-cloud">{currentModel?.description ?? "选择合适的模型开始对话。"}</p>
      </div>

      <GlassButton className="w-full" tone="ghost" type="button" onClick={onOpenSettings}>
        管理 Kimi 接入
      </GlassButton>
    </section>
  );
}
