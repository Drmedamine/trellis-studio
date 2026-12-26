import { Suspense } from "react";
import { connection } from "next/server";
import Generator from "@/components/Generator";
import ThemeToggle from "@/components/ThemeToggle";
import LangSwitch from "@/components/LangSwitch";
import { Credits, Lede } from "@/components/Intro";
import { NavSlot } from "@/components/NavSlots";
import { accessState, type AccessState } from "@/lib/access";
import { falConfigured } from "@/lib/fal";
import LangProvider from "@/components/LangProvider";
import type { Lang } from "@/lib/i18n";

/** La page de l'outil, dans une langue imposée par l'adresse (/en, /ar), ou à la racine celle que la personne a choisie. */
export function HomePage({ lang }: { lang: Lang | null }) {
  return (
    <LangProvider lang={lang}>
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Trellis Studio</h1>
          <Lede />
        </div>
        {/* Clair ou sombre, et les autres applications 3ddeal (https://3ddeal.com/nav.js). */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 self-end sm:self-auto">
          <LangSwitch />
          <ThemeToggle />
          <NavSlot />
        </div>
      </header>
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-zinc-900" />}>
        <GeneratorWithConfig />
      </Suspense>
      <Credits />
    </main>
    </LangProvider>
  );
}


// Lu à la requête : changer FAL_KEY ou ACCESS_CODE dans Vercel ne demande pas de reconstruire.
async function GeneratorWithConfig() {
  await connection();
  const state = accessState();
  // needsCode reste envoyé à côté d'accessState : il en est tiré, les deux ne
  // peuvent pas se contredire.
  const props: { accessState: AccessState; needsCode: boolean; configured: boolean } = {
    accessState: state,
    needsCode: state === "required",
    configured: falConfigured(),
  };
  return <Generator {...props} />;
}
