"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImageOff, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Spinner } from "@/components/ui/Spinner";
import { Switch } from "@/components/ui/Switch";
import { authorizedFetch } from "@/services/authorized-fetch";
import {
  CATEGORY_LABEL,
  DEFAULT_FORMAT,
  SHARE_ACCENTS,
  SHARE_ACCENT_PICKER,
  SHARE_FORMATS,
  SHARE_TEMPLATES,
  SINGLE_CATEGORY,
  TEMPLATE_FORMATS,
  type ShareAccent,
  type ShareImageData,
  type ShareImageOptions,
  type ShareTemplate,
} from "@/domain/share-image";
import type { Category } from "@/domain/types";
import { cn } from "@/lib/cn";

type State = { status: "loading" } | { status: "ready"; url: string; blob: Blob } | { status: "error" };

const fileName = (d: ShareImageData, o: ShareImageOptions) =>
  `univer25-${(d.handle ?? d.title).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${d.heading.toLowerCase().replace(/[^a-z0-9]+/g, "")}-${o.template}.png`;

/**
 * Exportar como imagem: escolhe o modelo, o formato (os do modelo), a cor, a categoria (top 10 e post)
 * e se mostra os plays; a prévia é o próprio PNG gerado em /api/exportar.
 */
export function ImageExporter({ data }: { data: ShareImageData }) {
  const [opts, setOpts] = useState<ShareImageOptions>({ template: "resumo", format: "story", accent: "lima", category: "artist", showPlays: true });
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const urlRef = useRef<string | null>(null);
  const dataKey = JSON.stringify(data);

  useEffect(() => {
    const ctrl = new AbortController();
    // Pequena espera: trocar várias opções seguidas gera só a última imagem.
    const t = setTimeout(async () => {
      setState({ status: "loading" });
      try {
        const res = await authorizedFetch("/api/exportar", {
          method: "POST",
          body: JSON.stringify({ options: opts, data: JSON.parse(dataKey) }),
          signal: ctrl.signal,
        });
        if (!res?.ok) throw new Error(String(res?.status ?? "network"));
        const blob = await res.blob();
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setState({ status: "ready", url, blob });
      } catch {
        if (!ctrl.signal.aborted) setState({ status: "error" });
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [opts, dataKey, retry]);

  useEffect(() => () => void (urlRef.current && URL.revokeObjectURL(urlRef.current)), []);

  const set = <K extends keyof ShareImageOptions>(k: K, v: ShareImageOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));
  const pickTemplate = (t: ShareTemplate) => setOpts((o) => ({ ...o, template: t, format: DEFAULT_FORMAT[t] }));
  const { width, height } = SHARE_FORMATS[opts.format];
  const file = state.status === "ready" ? new File([state.blob], fileName(data, opts), { type: "image/png" }) : null;
  const canShare = Boolean(file && typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] }));

  function download() {
    if (state.status !== "ready") return;
    const a = document.createElement("a");
    a.href = state.url;
    a.download = fileName(data, opts);
    a.click();
  }

  async function share() {
    if (!file) return;
    await navigator.share({ files: [file], title: `UNIVER25 · ${data.title}` }).catch(() => undefined);
  }

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Prévia: o PNG de verdade, no formato escolhido. */}
      <div className="flex items-start justify-center">
        <div
          className="relative w-full max-w-[18rem] overflow-hidden rounded-xl border border-white/10 bg-bg md:max-w-none"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {state.status === "ready" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.url} alt={`Prévia da imagem: modelo ${opts.template}`} className="size-full object-contain" />
          ) : null}
          {state.status === "loading" ? (
            <div className="absolute inset-0 flex items-center justify-center bg-bg/60">
              <Spinner label="Gerando a imagem…" />
            </div>
          ) : null}
          {state.status === "error" ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <ImageOff aria-hidden size={28} className="text-fg-muted" />
              <p className="text-label2 text-fg-muted">Não deu para gerar a imagem.</p>
              <Button size="sm" variant="ghost" onClick={() => setRetry((n) => n + 1)}>
                Tentar de novo
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <fieldset>
          <legend className="mb-2 text-label2 font-bold text-fg-muted">Modelo</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SHARE_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={opts.template === t.id}
                onClick={() => pickTemplate(t.id)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  opts.template === t.id ? "border-secondary-500 bg-secondary-500/10" : "border-white/10 hover:border-white/30",
                )}
              >
                <span className="block text-body3 font-bold">{t.label}</span>
                <span className="block text-xs leading-snug text-fg-muted">{t.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-label2 font-bold text-fg-muted">Formato</legend>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_FORMATS[opts.template].map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={opts.format === f}
                onClick={() => set("format", f)}
                className={cn(
                  "rounded-full border px-3 py-1 text-label2 transition-colors",
                  opts.format === f ? "border-secondary-500 bg-secondary-500/10 text-fg" : "border-white/10 text-fg-muted hover:border-white/30",
                )}
              >
                {SHARE_FORMATS[f].label}
              </button>
            ))}
          </div>
        </fieldset>

        {SHARE_ACCENT_PICKER ? (
        <fieldset>
          <legend className="mb-2 text-label2 font-bold text-fg-muted">Cor de destaque</legend>
          <div className="flex gap-3">
            {(Object.keys(SHARE_ACCENTS) as ShareAccent[]).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={opts.accent === a}
                aria-label={SHARE_ACCENTS[a].label}
                title={SHARE_ACCENTS[a].label}
                onClick={() => set("accent", a)}
                className={cn("size-8 rounded-full ring-offset-2 ring-offset-surface", opts.accent === a ? "ring-2 ring-fg" : "")}
                style={{ backgroundColor: SHARE_ACCENTS[a].color }}
              />
            ))}
          </div>
        </fieldset>
        ) : null}

        {SINGLE_CATEGORY.has(opts.template) ? (
          <SegmentedControl<Category>
            label="Categoria da imagem"
            size="sm"
            value={opts.category}
            onChange={(c) => set("category", c)}
            options={(["artist", "track", "album"] as Category[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c].many }))}
          />
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <span className="text-label2 font-bold text-fg-muted">Mostrar plays</span>
          <Switch checked={opts.showPlays} onChange={(v) => set("showPlays", v)} label="Mostrar plays" />
        </div>

        <div className="mt-1 flex flex-wrap gap-2">
          <Button className="flex-1" icon={<Download aria-hidden size={16} />} disabled={state.status !== "ready"} onClick={download}>
            Baixar PNG
          </Button>
          {canShare ? (
            <Button variant="ghost" className="flex-1" icon={<Share2 aria-hidden size={16} />} onClick={share}>
              Compartilhar
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
