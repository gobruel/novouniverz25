/**
 * Os cinco modelos da ideia do Gabriel no Figma (11/12/2026), com as fontes e cores do site:
 * Resumo, Faixas, Capas, Top 10 e Top 5 ×3. Cada um em story (1080×1920) e paisagem (1920×1080).
 */
import { CATEGORY_LABEL, clip, rowHighlight, type ShareRow } from "@/domain/share-image";
import type { Category } from "@/domain/types";
import {
  BG,
  CATS,
  Cover,
  Backdrop,
  Glow,
  LINE,
  Logo,
  MUTED,
  Mono,
  Move,
  People,
  Pill,
  SURFACE,
  Tag,
  Title,
  first,
  landscape,
  plays,
  splitHeading,
  type Ctx,
} from "./share-parts";

const FADE_UP = "linear-gradient(180deg, rgba(15,0,35,0) 30%, rgba(15,0,35,0.94) 100%)";
const FADE_LEFT = "linear-gradient(90deg, rgba(15,0,35,0.96) 20%, rgba(15,0,35,0.25) 100%)";

/** Cabeçalho "Semana #5" com o número na cor de destaque. */
function WeekTitle({ c, size }: { c: Ctx; size: number }) {
  const [word, num] = splitHeading(c.d.heading);
  return (
    <Title size={size}>
      {word}
      {num ? <span style={{ color: c.accent, marginLeft: size * 0.25 }}>{num}</span> : null}
    </Title>
  );
}

function SiteLabel({ c, size }: { c: Ctx; size: number }) {
  return (
    <Mono size={size} color={MUTED} style={{ textTransform: "none" }}>
      {c.site}
    </Mono>
  );
}

// ---------- Resumo ----------
export function Resumo(c: Ctx) {
  const { s, accent, d } = c;
  const wide = landscape(c);
  const pad = 64 * s;
  const card = (cat: Category, big: boolean) => {
    const row = first(c, cat);
    if (wide) {
      // Paisagem (11/12/2026): capa quadrada à esquerda e a cor dela no resto do card.
      const h = (big ? 380 : 300) * s;
      return (
        <div key={cat} style={{ position: "relative", display: "flex", flex: 1, height: h, borderRadius: 32 * s, overflow: "hidden", backgroundColor: SURFACE }}>
          <Glow row={row} />
          <Cover row={row} size={h} radius={0} />
          <div style={{ position: "relative", display: "flex", flex: 1, alignItems: "flex-end", justifyContent: "space-between", padding: `${36 * s}px ${40 * s}px`, gap: 24 * s }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <Mono size={(big ? 34 : 24) * s} color={accent} style={{ fontWeight: 700 }}>{`#1 ${CATEGORY_LABEL[cat].one}`}</Mono>
              <Title size={(big ? 96 : 50) * s}>{clip(row?.name ?? "—", big ? 22 : 16)}</Title>
              {!big && row?.artist && cat !== "artist" ? <div style={{ display: "flex", fontSize: 24 * s, color: "rgba(255,255,255,0.8)" }}>{clip(row.artist, 28)}</div> : null}
              {!big && plays(c, row) ? <Mono size={22 * s} color="#fff" style={{ marginTop: 12 * s }}>{plays(c, row)}</Mono> : null}
            </div>
            {big && plays(c, row) ? <Mono size={30 * s} color="#fff" style={{ fontWeight: 700 }}>{plays(c, row)}</Mono> : null}
          </div>
        </div>
      );
    }
    return (
      <div key={cat} style={{ position: "relative", display: "flex", flex: 1, borderRadius: 32 * s, overflow: "hidden", backgroundColor: SURFACE }}>
        <Backdrop row={row} fade={FADE_UP} />
        <div style={{ position: "absolute", left: 40 * s, right: 40 * s, bottom: 36 * s, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 * s }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <Mono size={(big ? 34 : 26) * s} color={accent} style={{ fontWeight: 700 }}>{`#1 ${CATEGORY_LABEL[cat].one}`}</Mono>
            <Title size={(big ? 104 : 56) * s}>{clip(row?.name ?? "—", big ? 20 : 16)}</Title>
            {!big && row?.artist && cat !== "artist" ? <div style={{ display: "flex", fontSize: 24 * s, color: MUTED }}>{clip(row.artist, 28)}</div> : null}
            {!big && plays(c, row) ? <Mono size={24 * s} color="#fff" style={{ marginTop: 14 * s }}>{plays(c, row)}</Mono> : null}
          </div>
          {big && plays(c, row) ? <Mono size={30 * s} color="#fff" style={{ fontWeight: 700 }}>{plays(c, row)}</Mono> : null}
        </div>
      </div>
    );
  };
  const head = (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>
      <Pill c={c} size={26 * s}>Resumo semanal</Pill>
      <Title size={96 * s}>{clip(d.title, wide ? 30 : 18)}</Title>
      <Mono size={28 * s} color={MUTED}>{`${d.heading} · ${d.range}`}</Mono>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: pad, gap: 28 * s, backgroundColor: BG }}>
      {wide ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {head}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 20 * s }}>
            <Logo size={44 * s} accent={accent} />
            <People people={d.people} size={56 * s} />
          </div>
        </div>
      ) : (
        head
      )}
      <div style={wide ? { display: "flex" } : { display: "flex", flex: 1.6 }}>{card("artist", true)}</div>
      <div style={wide ? { display: "flex", gap: 24 * s } : { display: "flex", flex: 1, gap: 24 * s }}>
        {card("track", false)}
        {card("album", false)}
      </div>
      {wide ? null : (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Logo size={44 * s} accent={accent} />
          <People people={d.people} size={56 * s} />
        </div>
      )}
    </div>
  );
}

// ---------- Faixas ----------
export function Faixas(c: Ctx) {
  const { s, accent, d } = c;
  const wide = landscape(c);
  const band = (cat: Category) => {
    const row = first(c, cat);
    return (
      <div key={cat} style={{ position: "relative", display: "flex", flex: 1, overflow: "hidden", backgroundColor: SURFACE }}>
        <Backdrop row={row} opacity={0.7} fade={wide ? FADE_UP : FADE_LEFT} />
        <div style={{ position: "absolute", right: 24 * s, bottom: -60 * s, display: "flex", fontFamily: "Open Sans", fontSize: 440 * s, fontWeight: 800, color: "rgba(255,255,255,0.16)", lineHeight: 1 }}>1</div>
        <div style={{ position: "absolute", left: 56 * s, right: (wide ? 56 : 200) * s, bottom: 56 * s, display: "flex", flexDirection: "column", gap: 8 * s }}>
          <Tag size={24 * s} color={accent}>{CATEGORY_LABEL[cat].one}</Tag>
          <Title size={(wide ? 60 : 100) * s}>{clip(row?.name ?? "—", wide ? 16 : 16)}</Title>
          {cat !== "artist" && row?.artist ? <div style={{ display: "flex", fontSize: 30 * s, color: MUTED }}>{clip(row.artist, 30)}</div> : null}
          {plays(c, row) ? <Tag size={24 * s} color="#fff">{plays(c, row)}</Tag> : null}
        </div>
      </div>
    );
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: BG }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: `${56 * s}px ${64 * s}px ${36 * s}px` }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 * s }}>
          <Mono size={26 * s} color={MUTED}>{`${d.heading} · ${d.range}`}</Mono>
          <Title size={80 * s}>{clip(d.title, wide ? 30 : 18)}</Title>
        </div>
        {/* Paisagem (11/12/2026): membros no meio, logo na ponta. */}
        <People people={d.people} size={56 * s} />
        {wide ? <Logo size={44 * s} accent={accent} /> : null}
      </div>
      <div style={{ display: "flex", flexDirection: wide ? "row" : "column", flex: 1 }}>{CATS.map(band)}</div>
      {wide ? null : (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: `${40 * s}px ${64 * s}px` }}>
          <Logo size={44 * s} accent={accent} />
          <SiteLabel c={c} size={26 * s} />
        </div>
      )}
    </div>
  );
}

// ---------- Capas ----------
export function Capas(c: Ctx) {
  const { s, accent, on, d } = c;
  const wide = landscape(c);
  const pad = 64 * s;
  const size = wide ? 420 * s : 470 * s;
  // Sem a borda branca (teste de 11/12/2026); só a sombra separa as capas.
  const frame = { boxShadow: "0 24px 48px rgba(15,0,35,.45)" };
  const covers = (
    <div style={{ display: "flex", position: "relative", width: size * 2.05, height: size * 1.45 }}>
      <Cover row={first(c, "track")} size={size} radius={28 * s} style={{ position: "absolute", left: 0, top: size * 0.32, transform: "rotate(-10deg)", ...frame }} />
      <Cover row={first(c, "album")} size={size} radius={28 * s} style={{ position: "absolute", right: 0, top: size * 0.24, transform: "rotate(8deg)", ...frame }} />
      <Cover row={first(c, "artist")} size={size} radius={28 * s} style={{ position: "absolute", left: size * 0.52, top: 0, ...frame }} />
    </div>
  );
  const name = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: 6 * s }}>
      <Mono size={30 * s} color={on} style={{ fontWeight: 700, letterSpacing: 10 * s }}>A semana de</Mono>
      <Title size={100 * s} color={on}>{clip(d.title, wide ? 22 : 18)}</Title>
    </div>
  );
  const table = (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", backgroundColor: BG, borderRadius: 32 * s, padding: `${32 * s}px ${40 * s}px`, gap: 26 * s }}>
      {CATS.map((cat) => {
        const row = first(c, cat);
        return (
          <div key={cat} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24 * s }}>
            <Mono size={26 * s} color={MUTED}>{CATEGORY_LABEL[cat].one}</Mono>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <Title size={42 * s}>{clip(row?.name ?? "—", 22)}</Title>
            </div>
          </div>
        );
      })}
    </div>
  );
  const foot = (
    <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
      <Mono size={28 * s} color={on} style={{ fontWeight: 700 }}>{d.heading}</Mono>
      <Mono size={28 * s} color={on} style={{ fontWeight: 700 }}>{d.range}</Mono>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: pad, backgroundColor: accent }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Logo size={44 * s} accent={on} color={on} />
        <People people={d.people} size={56 * s} ring={accent} />
      </div>
      {wide ? (
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 72 * s }}>
          {covers}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 36 * s }}>
            {name}
            {table}
            {foot}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center", justifyContent: "space-around" }}>
          {covers}
          {name}
          {table}
        </div>
      )}
      {wide ? null : foot}
    </div>
  );
}

// ---------- Top 10 ----------
export function Top10(c: Ctx) {
  const { s, accent, d, o } = c;
  const wide = landscape(c);
  const rows = d.rows[o.category];
  const line = (row: ShareRow, i: number, compact: boolean) => {
    const pos = i + 1;
    const fact = rowHighlight(row, pos);
    return (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: (compact ? 16 : 22) * s, flex: 1, borderBottom: `1px solid ${LINE}` }}>
        <Title size={(compact ? 46 : 60) * s} color={accent} style={{ width: (compact ? 60 : 72) * s, justifyContent: "center" }}>{String(pos)}</Title>
        <Cover row={row} size={(compact ? 84 : 104) * s} radius={12 * s} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <Title size={(compact ? 30 : 40) * s}>{clip(row.name, compact ? 24 : 19)}</Title>
          {o.category !== "artist" && row.artist ? <div style={{ display: "flex", fontSize: 22 * s, color: MUTED }}>{clip(row.artist, 26)}</div> : null}
          {compact && fact ? <Mono size={18 * s} color={accent} style={{ fontWeight: 700, marginTop: 4 * s }}>{fact}</Mono> : null}
        </div>
        {compact ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", width: 124 * s, gap: 4 * s }}>
            {plays(c, row) ? <Mono size={18 * s} color="#fff" style={{ whiteSpace: "nowrap" }}>{plays(c, row)}</Mono> : null}
            <Move row={row} size={22 * s} />
          </div>
        ) : (
          // Story (11/12/2026): sem o destaque; os plays no meio e o movimento na ponta.
          <>
            <div style={{ display: "flex", width: 200 * s }}>
              {plays(c, row) ? <Mono size={20 * s} color="#fff" style={{ whiteSpace: "nowrap" }}>{plays(c, row)}</Mono> : null}
            </div>
            <div style={{ display: "flex", width: 70 * s, justifyContent: "center" }}>
              <Move row={row} size={22 * s} />
            </div>
          </>
        )}
      </div>
    );
  };
  const head = (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 * s }}>
        <Mono size={26 * s} color={MUTED} style={{ textTransform: "none" }}>{clip(d.title, 24)}</Mono>
        <People people={d.people} size={36 * s} />
      </div>
      <WeekTitle c={c} size={(wide ? 84 : 104) * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 24 * s }}>
        <Pill c={c} size={26 * s}>{CATEGORY_LABEL[o.category].many}</Pill>
        <Mono size={26 * s} color={MUTED}>{d.range}</Mono>
      </div>
    </div>
  );
  const empty = <div style={{ display: "flex", flex: 1, alignItems: "center", fontSize: 40 * s, color: MUTED }}>Sem itens nesta semana.</div>;
  if (wide) {
    // Teste de 11/12/2026: sem o card do #1; título em cima e as 10 linhas em duas colunas.
    return (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: `${64 * s}px ${72 * s}px`, gap: 28 * s, backgroundColor: BG }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          {head}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 16 * s }}>
            <Logo size={44 * s} accent={accent} />
            <SiteLabel c={c} size={24 * s} />
          </div>
        </div>
        {rows.length ? (
          <div style={{ display: "flex", flex: 1, gap: 56 * s }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.slice(0, 5).map((r, i) => line(r, i, true))}</div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.slice(5, 10).map((r, i) => line(r, i + 5, true))}</div>
          </div>
        ) : (
          empty
        )}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: `${64 * s}px ${48 * s}px`, gap: 32 * s, backgroundColor: BG }}>
      <div style={{ display: "flex", paddingLeft: 16 * s }}>{head}</div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{rows.length ? rows.map((r, i) => line(r, i, false)) : empty}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingLeft: 16 * s }}>
        <Logo size={44 * s} accent={accent} />
        <SiteLabel c={c} size={26 * s} />
      </div>
    </div>
  );
}

// ---------- Top 5 ×3 ----------
export function Top5(c: Ctx) {
  const { s, accent, d } = c;
  const wide = landscape(c);
  const small = (row: ShareRow, pos: number) => (
    <div key={pos} style={{ display: "flex", alignItems: "center", gap: 18 * s, flex: 1 }}>
      <Title size={44 * s} color={accent} style={{ width: 40 * s, justifyContent: "center" }}>{String(pos)}</Title>
      <Cover row={row} size={(wide ? 92 : 100) * s} radius={10 * s} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <Title size={32 * s}>{clip(row.name, wide ? 15 : 14)}</Title>
        {row.artist && row.artist !== row.name ? <div style={{ display: "flex", fontSize: 20 * s, color: MUTED }}>{clip(row.artist, 24)}</div> : null}
        {plays(c, row) ? <Mono size={18 * s} color="#fff">{plays(c, row)}</Mono> : null}
      </div>
      <div style={{ display: "flex", width: 56 * s, justifyContent: "center" }}>
        <Move row={row} size={20 * s} />
      </div>
    </div>
  );
  const block = (cat: Category) => {
    const rows = d.rows[cat];
    const hero = rows[0];
    const heroInfo = (
      <div style={{ display: "flex", alignItems: "center", gap: 18 * s, flex: 1 }}>
        <Title size={(wide ? 110 : 120) * s} color={accent}>1</Title>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <Title size={(wide ? 34 : 38) * s}>{clip(hero?.name ?? "—", wide ? 12 : 13)}</Title>
          {cat !== "artist" && hero?.artist ? <div style={{ display: "flex", fontSize: 20 * s, color: MUTED }}>{clip(hero.artist, 22)}</div> : null}
          {plays(c, hero) ? <Mono size={18 * s} color="#fff">{plays(c, hero)}</Mono> : null}
        </div>
        <div style={{ display: "flex", width: 56 * s, justifyContent: "center" }}>
          <Move row={hero} size={20 * s} />
        </div>
      </div>
    );
    if (wide) {
      return (
        <div key={cat} style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 * s }}>
          <Pill c={c} size={26 * s}>{CATEGORY_LABEL[cat].many}</Pill>
          <div style={{ display: "flex", alignItems: "center", gap: 20 * s }}>
            <Cover row={hero} size={150 * s} radius={16 * s} />
            {heroInfo}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 8 * s }}>{rows.slice(1, 5).map((r, i) => small(r, i + 2))}</div>
        </div>
      );
    }
    return (
      <div key={cat} style={{ display: "flex", flex: 1, gap: 40 * s, padding: `${28 * s}px 0`, borderBottom: cat === "album" ? "none" : `1px solid ${LINE}` }}>
        <div style={{ display: "flex", flexDirection: "column", width: 380 * s, gap: 14 * s }}>
          <div style={{ position: "relative", display: "flex" }}>
            <Cover row={hero} size={370 * s} radius={24 * s} />
            <div style={{ position: "absolute", top: 18 * s, left: 18 * s, display: "flex" }}>
              <Pill c={c} size={26 * s}>{CATEGORY_LABEL[cat].many}</Pill>
            </div>
          </div>
          {heroInfo}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>{rows.slice(1, 5).map((r, i) => small(r, i + 2))}</div>
      </div>
    );
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: `${56 * s}px ${64 * s}px`, gap: 24 * s, backgroundColor: BG }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 * s }}>
            <Mono size={24 * s} color={MUTED} style={{ textTransform: "none" }}>{clip(d.title, 24)}</Mono>
            <People people={d.people} size={34 * s} />
          </div>
          <WeekTitle c={c} size={92 * s} />
          <Mono size={24 * s} color={MUTED}>{d.range}</Mono>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 * s }}>
          <Logo size={44 * s} accent={accent} />
          {wide ? <SiteLabel c={c} size={24 * s} /> : null}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: wide ? "row" : "column", flex: 1, gap: wide ? 56 * s : 0 }}>{CATS.map(block)}</div>
    </div>
  );
}
