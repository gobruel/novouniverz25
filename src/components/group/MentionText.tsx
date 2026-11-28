import Link from "next/link";
import { splitMentions } from "@/domain/feed-rules";

/** Texto de post ou comentário com as @menções em destaque, levando ao perfil. */
export function MentionText({ body }: { body: string }) {
  return (
    <>
      {splitMentions(body).map((part, i) =>
        part.handle ? (
          <Link key={i} href={`/perfil/${encodeURIComponent(part.handle)}`} className="font-bold text-primary-200 hover:text-secondary-500">
            {part.text}
          </Link>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}
