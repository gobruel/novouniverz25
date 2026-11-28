import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AccountHeader } from "@/components/layout/AccountHeader";
import { Footer } from "@/components/layout/Footer";
import { buttonClasses } from "@/components/ui/Button";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { ProductPreview } from "@/components/landing/ProductPreview";
import { hero } from "@/data/landing";
import { cn } from "@/lib/cn";

const highlight = {
  green: "bg-gradient-to-r from-secondary-500 to-secondary-50 bg-clip-text text-transparent",
  purple: "bg-gradient-to-r from-primary-200 to-primary-500 bg-clip-text text-transparent",
};

/** Landing page (home.jpeg). */
export default function LandingPage() {
  return (
    <>
      <AccountHeader />
      <main className="flex-1 overflow-x-clip">
        <section className="relative px-4 pt-16 text-center sm:px-8 sm:pt-20">
          {/* Brilho roxo de fundo */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-0 h-[560px] bg-[radial-gradient(60%_70%_at_50%_75%,rgba(121,1,197,0.55),transparent)]"
          />
          <div className="relative">
            <h1 className="mx-auto max-w-5xl font-display text-[2.5rem] leading-[1.05] font-extrabold sm:text-[4.25rem]">
              {hero.titleParts.map((part, i) =>
                part.highlight ? (
                  <em key={i} className={cn("pr-1", highlight[part.highlight])}>
                    {part.text}
                  </em>
                ) : (
                  <span key={i}>{part.text}</span>
                ),
              )}
            </h1>
            <p className="mx-auto mt-8 max-w-lg text-body1 text-fg/90 sm:text-[1.25rem]">{hero.subtitle}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-9">
              <Link href={hero.primaryCta.href} className={buttonClasses("primary", "lg")}>
                {hero.primaryCta.label}
                <ArrowUpRight aria-hidden size={20} />
              </Link>
              <Link href={hero.secondaryCta.href} className={buttonClasses("outline", "lg")}>
                {hero.secondaryCta.label}
              </Link>
            </div>
          </div>
          <div className="relative mt-14">
            <ProductPreview />
          </div>
        </section>
        <HowItWorks />
      </main>
      <Footer />
    </>
  );
}
