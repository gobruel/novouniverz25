"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Headphones, LogOut, Settings, UserRound, UsersRound } from "lucide-react";
import { AVATAR_HOVER, Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import { Popover } from "@/components/ui/Popover";
import type { User } from "@/domain/types";
import { signOut } from "@/services/profile";
import { startPageLoading } from "./PageLoadingBar";

const LINKS = [
  { href: "/perfil", label: "Exibir perfil", icon: UserRound },
  { href: "/dashboard#grupos", label: "Meus grupos", icon: UsersRound },
  { href: "/perfil?aba=configuracao", label: "Configurações", icon: Settings },
  { href: "/suporte", label: "Suporte", icon: Headphones },
];

/** Avatar do cabeçalho (menu do Figma): Exibir perfil, Meus grupos, Configurações, Suporte e Sair. */
export function UserMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label="Menu da conta"
      width="w-56"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={`Menu da conta de ${user.displayName}`}
          className="group flex rounded-full"
        >
          <Avatar person={user} size="md" className={cn("ring-0 sm:size-14", AVATAR_HOVER)} />
        </button>
      )}
    >
      <ul className="-m-3 flex flex-col">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={() => {
                setOpen(false);
                startPageLoading();
              }}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-label1 hover:bg-white/5"
            >
              <l.icon aria-hidden size={16} className="text-fg-muted" /> {l.label}
            </Link>
          </li>
        ))}
        <li className="mt-1 border-t border-white/10 pt-1">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              signOut();
              startPageLoading();
              router.push("/");
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-label1 hover:bg-white/5"
          >
            <LogOut aria-hidden size={16} className="text-fg-muted" /> Sair
          </button>
        </li>
      </ul>
    </Popover>
  );
}
