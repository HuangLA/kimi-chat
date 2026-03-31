import { useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import type { Memory } from "@/types";

interface MemoryPanelProps {
  memories: Memory[];
  onCreate: (content: string) => void;
  onDelete: (memoryId: string) => void;
}

export function MemoryPanel({ memories, onCreate, onDelete }: MemoryPanelProps) {
  const [content, setContent] = useState("");

  return (
    <section className="space-y-4 rounded-[28px] border border-white/10 bg-slate-950/25 p-5">
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-cloud">Memory</p>
        <h3 className="mt-1 font-display text-xl text-mist">用户记忆</h3>
      </div>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const value = content.trim();
          if (!value) {
            return;
          }
          onCreate(value);
          setContent("");
        }}
      >
        <GlassInput value={content} onChange={(event) => setContent(event.target.value)} placeholder="例如：用户偏好简洁回答" />
        <GlassButton className="w-full" type="submit">
          添加记忆
        </GlassButton>
      </form>

      <div className="space-y-3">
        {memories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-sm leading-6 text-cloud">
            记忆会在用户表达偏好时自动生成，也可以手动补充。
          </div>
        ) : null}
        {memories.map((memory) => (
          <div key={memory.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm leading-6 text-mist">{memory.content}</p>
                <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-cloud">{memory.category}</p>
              </div>
              <button className="text-xs text-cloud transition hover:text-amber-200" onClick={() => onDelete(memory.id)} type="button">
                删除
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

