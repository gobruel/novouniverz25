/**
 * Catálogo de itens em memória (regras › Identidade dos itens).
 * Reconhece cada item que chega da fonte pelo MBID ou pela grafia; cria o
 * item novo com o nome desta aparição e troca o nome exibido pela grafia mais recente; aprende MBIDs e grafias
 * novas (aliases automáticos). Guarda o que mudou para quem grava no banco.
 * Puro: não lê nem grava nada sozinho.
 *
 * Só fica o que entra num top 25 (regras › Armazenamento: o resto não existe).
 * Por isso a semana é resolvida num lote: `begin()`, `resolve()` de tudo o
 * que foi ouvido, ranking, e `commit(ids do top 25)`. O que ficou de fora é
 * esquecido: itens novos, grafias, MBIDs e imagens aprendidos no lote.
 */
import { buildItemIndex, indexKeysOf, learnIdentifiers, type ItemIndex, type ItemNames, type RawItem, resolveItemId } from "./item-identity";
import type { ItemAlias, ItemMbidLink, MusicItem } from "./types";

export interface CatalogChanges {
  newItems: MusicItem[];
  newAliases: ItemAlias[];
  newMbidLinks: ItemMbidLink[];
  /** Itens já existentes que ganharam imagem agora. */
  newImages: { itemId: string; imageUrl: string }[];
  /** Itens já existentes que apareceram com outra grafia: o nome exibido passa a ser a mais recente. */
  renamedItems: { itemId: string; name: string; artistName?: string }[];
}

export interface ItemCatalog {
  /** Abre um lote (uma semana de uma pessoa). */
  begin(): void;
  /** ID interno do item (no lote, um item novo é provisório até o `commit`). */
  resolve(raw: RawItem, imageUrl: string | null): string;
  /** Fecha o lote guardando só estes itens (e o que foi aprendido sobre eles). */
  commit(keep: Iterable<string>): void;
  names: ItemNames;
}

interface Pending {
  items: Set<string>;
  aliases: ItemAlias[];
  mbidLinks: ItemMbidLink[];
  images: Map<string, string>;
  renames: Map<string, { name: string; artistName?: string }>;
  /** Entradas do índice criadas no lote, para desfazer. */
  keys: { map: Map<string, string>; key: string }[];
}

const emptyChanges = (): CatalogChanges => ({ newItems: [], newAliases: [], newMbidLinks: [], newImages: [], renamedItems: [] });

export class MemoryItemCatalog implements ItemCatalog {
  private readonly index: ItemIndex;
  private readonly items = new Map<string, MusicItem>();
  private changes = emptyChanges();
  private pending: Pending | null = null;

  constructor(
    items: MusicItem[] = [],
    aliases: ItemAlias[] = [],
    mbidLinks: ItemMbidLink[] = [],
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {
    this.index = buildItemIndex(items, aliases, mbidLinks);
    for (const item of items) this.items.set(item.id, item);
  }

  begin() {
    if (this.pending) throw new Error("Lote já aberto.");
    this.pending = { items: new Set(), aliases: [], mbidLinks: [], images: new Map(), renames: new Map(), keys: [] };
  }

  resolve(raw: RawItem, imageUrl: string | null): string {
    const batch = this.pending;
    if (!batch) {
      // Sem lote: guarda na hora.
      this.begin();
      const id = this.resolve(raw, imageUrl);
      this.commit([id]);
      return id;
    }
    let id = resolveItemId(raw, this.index);
    const isNew = !id;
    if (!id) {
      id = this.newId();
      const item: MusicItem = {
        id,
        category: raw.category,
        name: raw.name,
        ...(raw.artistName ? { artistName: raw.artistName } : {}),
        ...(raw.mbid ? { mbid: raw.mbid } : {}),
        imageUrl,
      };
      this.items.set(id, item);
      batch.items.add(id);
    }
    const learned = learnIdentifiers(this.index, raw, id);
    // A grafia da primeira aparição é a do próprio item: não vira alias.
    if (learned.alias && !isNew) batch.aliases.push(learned.alias);
    // O MBID vai para a tabela de MBIDs (no banco, o item não tem coluna de MBID).
    if (learned.mbidLink) batch.mbidLinks.push(learned.mbidLink);
    const keys = indexKeysOf(raw);
    if (learned.alias) batch.keys.push({ map: this.index.byKey, key: keys.key });
    if (learned.mbidLink && keys.mbid) batch.keys.push({ map: this.index.byMbid, key: keys.mbid });

    const item = this.items.get(id);
    // Nome exibido = grafia mais recente (decidido em 27/11/2026). O lote chega em ordem de tempo.
    if (item && !isNew && (item.name !== raw.name || (raw.artistName && item.artistName !== raw.artistName))) {
      batch.renames.set(id, { name: raw.name, ...(raw.artistName ? { artistName: raw.artistName } : {}) });
    }
    if (item && !item.imageUrl && imageUrl && !batch.images.has(id)) batch.images.set(id, imageUrl);
    return id;
  }

  commit(keep: Iterable<string>) {
    const batch = this.pending;
    if (!batch) throw new Error("Nenhum lote aberto.");
    this.pending = null;
    const kept = new Set(keep);
    for (const id of batch.items) {
      if (kept.has(id)) this.changes.newItems.push(this.items.get(id)!);
      else this.items.delete(id);
    }
    for (const a of batch.aliases) if (kept.has(a.itemId)) this.changes.newAliases.push(a);
    for (const m of batch.mbidLinks) if (kept.has(m.itemId)) this.changes.newMbidLinks.push(m);
    for (const [itemId, imageUrl] of batch.images) {
      if (!kept.has(itemId)) continue;
      const item = this.items.get(itemId)!;
      if (batch.items.has(itemId)) {
        item.imageUrl ??= imageUrl;
      } else {
        item.imageUrl = imageUrl;
        this.changes.newImages.push({ itemId, imageUrl });
      }
    }
    for (const [itemId, r] of batch.renames) {
      if (!kept.has(itemId)) continue;
      const item = this.items.get(itemId)!;
      if (item.name === r.name && (!r.artistName || item.artistName === r.artistName)) continue;
      item.name = r.name;
      if (r.artistName) item.artistName = r.artistName;
      this.changes.renamedItems = this.changes.renamedItems.filter((x) => x.itemId !== itemId);
      this.changes.renamedItems.push({ itemId, ...r });
    }
    // Esquece no índice o que foi aprendido sobre itens que ficaram de fora.
    for (const { map, key } of batch.keys) {
      const id = map.get(key);
      if (id && !kept.has(id)) map.delete(key);
    }
  }

  names: ItemNames = (id) => this.items.get(id);

  get(id: string): MusicItem | undefined {
    return this.items.get(id);
  }

  /** O que mudou desde a última chamada (e zera a lista). */
  takeChanges(): CatalogChanges {
    const c = this.changes;
    this.changes = emptyChanges();
    return c;
  }
}

