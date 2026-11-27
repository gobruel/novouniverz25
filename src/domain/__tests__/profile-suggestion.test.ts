import { describe, expect, it } from "vitest";
import { suggestHandleFromLastfm, validateHandle } from "../profile-rules";

describe("@ sugerido pelo Last.fm", () => {
  it.each([
    ["perfil1", "perfil1"],
    ["NomeMisto", "nomemisto"], // maiúsculas viram minúsculas
    ["dj-ze_rock", "dj_ze_rock"],
    ["ab", "ab_"], // curto demais: completa até o mínimo
  ])("%s → %s", (lastfm, handle) => {
    expect(suggestHandleFromLastfm(lastfm)).toBe(handle);
    expect(validateHandle(handle, () => false)).toBeNull();
  });
});
