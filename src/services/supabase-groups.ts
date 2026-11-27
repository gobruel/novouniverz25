/**
 * Serviço de grupos com o Supabase: cada ação chama uma função do banco
 * (supabase/migrations/20261127120200_funcoes.sql), que confere permissão e
 * limites. Depois, relê o banco para as telas.
 */
import { getGroup } from "@/data/repository";
import { refreshRemote } from "@/data/remote-store";
import type { JoinBlock } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { dbErrorCode, supabase } from "@/lib/supabase";
import type { GroupService } from "./groups";

const JOIN_BLOCKS: JoinBlock[] = ["already-member", "group-limit", "entries-closed", "group-full"];

async function call(fn: string, args: Record<string, unknown>) {
  const { data, error } = await supabase().rpc(fn, args);
  return { data, code: dbErrorCode(error) };
}

/** Relê o banco e devolve o grupo atualizado. */
async function reloaded(groupId: string): Promise<Group | undefined> {
  await refreshRemote();
  return getGroup(groupId);
}

interface PreviewRow {
  id: string;
  name: string;
  tagline: string | null;
  status: "draft" | "started";
  startDate: string;
  chartSize: 10 | 15 | 25;
  entriesOpen: boolean;
  memberCount: number;
  block: JoinBlock | null;
  slug: string | null;
}

export const supabaseGroupService: GroupService = {
  async previewInvite(code) {
    const { data, code: err } = await call("preview_invite", { p_code: code });
    if (err || !data) return { ok: false, error: "invalid-invite" };
    const p = data as PreviewRow;
    // Prévia: sem membros e sem chart; só o que o banco devolve.
    const group: Group = {
      id: p.id,
      name: p.name,
      tagline: p.tagline ?? undefined,
      slug: p.slug ?? "",
      createdAt: "",
      startDate: p.startDate,
      chartSize: p.chartSize,
      policy: "next-full-week",
      status: p.status,
      entriesOpen: p.entriesOpen,
      inviteCode: code.toUpperCase(),
      memberships: [],
      memberCount: p.memberCount,
    };
    return { ok: true, group, block: p.block };
  },

  async joinGroup(code) {
    const { data, code: err } = await call("join_group", { p_code: code });
    if (err) {
      return { ok: false, error: JOIN_BLOCKS.includes(err as JoinBlock) ? (err as JoinBlock) : "invalid-invite" };
    }
    const joined = data as { id: string; countsFromWeek: string | null };
    const group = await reloaded(joined.id);
    if (!group) return { ok: false, error: "invalid-invite" };
    return { ok: true, group, ...(joined.countsFromWeek ? { countsFromWeekStart: joined.countsFromWeek } : {}) };
  },

  async createGroup(input) {
    const { data, code } = await call("create_group", {
      p_name: input.name,
      p_tagline: input.tagline ?? null,
      p_start_date: input.chosenStartDate,
      p_chart_size: input.chartSize,
    });
    if (code === "group-limit") return { ok: false, error: "group-limit" };
    if (code || !data) throw new Error(`create_group: ${code}`);
    const group = await reloaded((data as { id: string }).id);
    if (!group) throw new Error("create_group: grupo não encontrado depois de criar");
    return { ok: true, group };
  },

  async startGroup(groupId) {
    const { code } = await call("start_group", { p_group: groupId });
    const group = await reloaded(groupId);
    return code || !group ? { ok: false, error: "not-allowed" } : { ok: true, group };
  },

  async updateInfo(groupId, input) {
    const { code } = await call("update_group_info", { p_group: groupId, p_name: input.name, p_tagline: input.tagline ?? null });
    const group = await reloaded(groupId);
    if (code === "invalid") return { ok: false, error: "invalid" };
    return code || !group ? { ok: false, error: "not-allowed" } : { ok: true, group };
  },

  async setEntriesOpen(groupId, open) {
    const { code } = await call("set_entries_open", { p_group: groupId, p_open: open });
    const group = await reloaded(groupId);
    return code || !group ? { ok: false, error: "not-allowed" } : { ok: true, group };
  },

  async transferAdmin(groupId, toUserId) {
    const { code } = await call("transfer_admin", { p_group: groupId, p_to: toUserId });
    const group = await reloaded(groupId);
    if (code === "invalid") return { ok: false, error: "invalid" };
    return code || !group ? { ok: false, error: "not-allowed" } : { ok: true, group };
  },

  async leaveGroup(groupId) {
    const { code } = await call("leave_group", { p_group: groupId });
    await refreshRemote();
    if (code === "admin-must-transfer") return { ok: false, error: "admin-must-transfer" };
    return code ? { ok: false, error: "not-member" } : { ok: true };
  },

  async removeMember(groupId, memberId) {
    const { code } = await call("remove_member", { p_group: groupId, p_member: memberId });
    const group = await reloaded(groupId);
    if (code === "invalid") return { ok: false, error: "invalid" };
    return code || !group ? { ok: false, error: "not-allowed" } : { ok: true, group };
  },

  async deleteGroup(groupId, typedName) {
    const { code } = await call("delete_group", { p_group: groupId, p_typed_name: typedName });
    await refreshRemote();
    if (code === "name-mismatch") return { ok: false, error: "name-mismatch" };
    return code ? { ok: false, error: "not-allowed" } : { ok: true };
  },
};
