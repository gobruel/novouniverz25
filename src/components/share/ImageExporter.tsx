"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ImageOff, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Spinner } from "@/components/ui/Spinner";
import { Switch } from "@/components/ui/Switch";
import { authorizedFetch } from "@/services/authorized-fetch";
import {
  CATEGORY_LABEL,
  SHARE_ACCENTS,
  SHARE_FORMATS,
  SHARE_TEMPLATES,
  SINGLE_CATEGORY,
  type ShareAccent,
  type ShareFormat,
  type ShareImageData,
  type ShareImageOptions,
  type ShareTemplate,
} from "@/domain/share-image";
import type { Category } from "@/domain/types";
import { cn } from "@/lib/cn";

type Ready = { status: "ready"; url: string; blob: Blob };
/** Carregando, a imagem anterior continua na tela (`previous`), meio apagada. */
type State = { status: "loading"; previous?: string } | Ready | { status: "error" };

const fileName = (d: ShareImageData, o: ShareImageOptions) =>
  `univer25-${(d.handle ?? d.title).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${d.heading.toLowerCase().replace(/[^a-z0-9]+/g, "")}-${o.template}.png`;

/**
 * Exportar como imagem: escolhe o modelo, o formato (story ou paisagem), a cor, a categoria (top 10)
 * e se mostra os plays; a prévia é o próprio PNG gerado em /api/exportar.
 */
export function ImageExporter({ data }: { data: ShareImageData }) {
  const [opts, setOpts] = useState<ShareImageOptions>({ template: "resumo", format: "story", accent: "lima", category: "artist", showPlays: true });
  const [state, setState] = useState<State>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const dataKey = JSON.stringify(data);
  // Prévia rápida (12/12/2026): cada imagem gerada fica guardada enquanto a janela está aberta
  // (voltar a uma opção é na hora) e, depois da primeira, os outros modelos do mesmo formato
  // e cor são gerados em segundo plano, um de cada vez, para o clique já achar a imagem pronta.
  const cache = useRef(new Map<string, Ready>());
  const inflight = useRef(new Map<string, Promise<Ready>>());

  const load = useCallback(
    (o: ShareImageOptions): Promise<Ready> => {
      const key = dataKey + JSON.stringify(o);
      const done = cache.current.get(key);
      if (done) return Promise.resolve(done);
      let p = inflight.current.get(key);
      if (!p) {
        p = authorizedFetch("/api/exportar", { method: "POST", body: JSON.stringify({ options: o, data: JSON.parse(dataKey) }) })
          .then(async (res) => {
            if (!res?.ok) throw new Error(String(res?.status ?? "network"));
            const blob = await res.blob();
            const ready: Ready = { status: "ready", url: URL.createObjectURL(blob), blob };
            cache.current.set(key, ready);
            return ready;
          })
          .finally(() => inflight.current.delete(key));
        inflight.current.set(key, p);
      }
      return p;
    },
    [dataKey],
  );

  // A chave inclui os dados (semana, grupo): ao fechar a janela, as imagens guardadas são liberadas.
  useEffect(() => {
    const saved = cache.current;
    return () => {
      for (const r of saved.values()) URL.revokeObjectURL(r.url);
      saved.clear();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const ready = cache.current.get(dataKey + JSON.stringify(opts));
    if (ready) {
      setState(ready);
    } else {
      setState((st) => (st.status === "ready" ? { ...st, status: "loading", previous: st.url } : { status: "loading" }));
      load(opts)
        .then((r) => alive && setState(r))
        .catch(() => alive && setState({ status: "error" }));
    }
    // Em segundo plano: os outros modelos no mesmo formato, cor, categoria e plays.
    const rest = SHARE_TEMPLATES.map((t) => ({ ...opts, template: t.id })).filter((o) => o.template !== opts.template);
    (async () => {
      await load(opts).catch(() => undefined);
      for (const o of rest) {
        if (!alive) return;
        await load(o).catch(() => undefined);
      }
    })();
    return () => {
      alive = false;
    };
  }, [opts, load, retry, dataKey]);

  const set = <K extends keyof ShareImageOptions>(k: K, v: ShareImageOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));
  const pickTemplate = (t: ShareTemplate) => setOpts((o) => ({ ...o, template: t }));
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
      {/* Prévia: o PNG de verdade, no formato escolhido. No celular (12/12/2026) ela fica menor e presa
          no alto enquanto a pessoa rola as opções, para ver a troca de modelo na hora. */}
      <div className="sticky top-0 z-10 -mx-1 flex items-start justify-center bg-bg px-1 pb-3 md:static md:mx-0 md:bg-transparent md:px-0 md:pb-0">
        <div
          className={cn(
            "relative overflow-hidden rounded-xl border border-white/10 bg-bg",
            height > width ? "h-[38vh] max-h-80 md:h-auto md:max-h-none md:w-full" : "w-full",
          )}
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {state.status === "ready" || (state.status === "loading" && state.previous) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={state.status === "ready" ? state.url : state.previous}
              alt={`Prévia da imagem: modelo ${opts.template}`}
              className={cn("size-full object-contain transition-opacity", state.status === "loading" && "opacity-40")}
            />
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
            {(Object.keys(SHARE_FORMATS) as ShareFormat[]).map((f) => (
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
