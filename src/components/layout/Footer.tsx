import Link from "next/link";

const links = [
  { href: "/privacidade", label: "Política de Privacidade" },
  { href: "/termos", label: "Termos de Uso" },
  { href: "/suporte", label: "Suporte" },
];

/** Rodapé (rodapé.jpeg). */
export function Footer() {
  return (
    <footer className="mt-auto border-t border-primary-700/60 bg-bg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <div className="flex flex-col gap-2">
          <nav aria-label="Links do rodapé" className="-my-1 flex flex-wrap gap-x-4 sm:gap-x-8">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="py-1 text-label2 font-medium text-fg hover:text-secondary-500">
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="text-label2 text-fg-muted">
            © 2026 UNIVER25 <span aria-hidden>•</span> <span className="ml-2 text-fg">beta 1.0</span>
          </p>
          {/* Crédito exigido pelos termos do Last.fm; fotos de artistas vêm do Deezer (regras › Imagens). */}
          <p className="text-label3 text-fg-muted">
            Dados musicais:{" "}
            <a href="https://www.last.fm" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-secondary-500 hover:underline">
              Last.fm
            </a>
            . Fotos de artistas:{" "}
            <a href="https://www.deezer.com" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-secondary-500 hover:underline">
              Deezer
            </a>
            .
          </p>
        </div>
        {/* Link do Discord: endereço do servidor ainda não definido. */}
        <span title="Comunidade no Discord (em breve)" className="text-secondary-500" aria-label="Discord (em breve)" role="img">
          <svg width="32" height="24" viewBox="0 0 32 24" fill="currentColor" aria-hidden>
            <path d="M27.1 2A26 26 0 0 0 20.6 0l-.8 1.7a24 24 0 0 0-7.6 0L11.4 0a26 26 0 0 0-6.5 2C.8 8.1-.3 14.1.2 20a26 26 0 0 0 8 4l1.7-2.8a17 17 0 0 1-2.7-1.3l.7-.5a18.6 18.6 0 0 0 16.2 0l.7.5a17 17 0 0 1-2.7 1.3l1.7 2.8a26 26 0 0 0 8-4c.6-6.9-1.1-12.8-4.7-18ZM10.7 16.4c-1.6 0-2.9-1.4-2.9-3.2s1.3-3.2 2.9-3.2 2.9 1.5 2.9 3.2-1.3 3.2-2.9 3.2Zm10.6 0c-1.6 0-2.9-1.4-2.9-3.2s1.3-3.2 2.9-3.2 2.9 1.5 2.9 3.2-1.3 3.2-2.9 3.2Z" />
          </svg>
        </span>
      </div>
    </footer>
  );
}
