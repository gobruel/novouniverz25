import type { CSSProperties } from "react";
import { Avatar, type AvatarPerson } from "@/components/ui/Avatar";
import { formatLongDate } from "@/lib/format";

/** Avatar, "Membro desde", nome e @ do topo do perfil (próprio e visitado). */
export function ProfileIdentity({
  user,
  titleId,
  showMemberSince = true,
  ringStyle,
}: {
  user: AvatarPerson & { handle: string; memberSince?: string };
  /** Anel na cor de destaque (personalização). */
  ringStyle?: CSSProperties;
  titleId: string;
  showMemberSince?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-4 sm:gap-7">
      <Avatar person={user} size="lg" style={ringStyle} className="size-20 shrink-0 text-2xl ring-0 sm:size-32 sm:text-4xl" />
      <div className="min-w-0">
        {showMemberSince && user.memberSince ? (
          <p className="font-mono text-label2 text-fg/90">Membro desde {formatLongDate(user.memberSince)}</p>
        ) : null}
        <h1
          id={titleId}
          title={user.displayName}
          className="mt-1 line-clamp-2 font-display text-[2rem] leading-[1.05] font-extrabold break-words sm:text-[3rem] lg:text-[4rem]"
        >
          {user.displayName}
        </h1>
        {user.handle ? (
          <p title={`@${user.handle}`} className="mt-1 truncate text-body1 text-fg/80">
            @{user.handle}
          </p>
        ) : null}
      </div>
    </div>
  );
}
