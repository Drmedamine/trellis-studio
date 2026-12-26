import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FooterSlot, NavSlot } from "@/components/NavSlots";

const read = (file: string) => readFileSync(file, "utf8");

describe("ce que la page partage avec nav.js", () => {
  it("les deux emplacements sont vides, et leur contenu n'est pas à React", () => {
    expect(renderToStaticMarkup(<NavSlot />)).toBe('<span data-3ddeal-nav=""></span>');
    expect(renderToStaticMarkup(<FooterSlot className="x" />)).toBe('<div data-3ddeal-footer="" class="x"></div>');
    // Sans ces deux propriétés, React retrouve le bouton posé par nav.js, le prend pour une erreur et redessine la page.
    for (const slot of [NavSlot(), FooterSlot({})]) {
      expect(slot.props.dangerouslySetInnerHTML).toEqual({ __html: "" });
      expect(slot.props.suppressHydrationWarning).toBe(true);
    }
  });

  it("personne d'autre ne pose ces emplacements à la main", () => {
    for (const file of ["components/HomePage.tsx", "components/Intro.tsx"]) expect(read(file)).not.toMatch(/data-3ddeal-(nav|footer)/);
  });
});

describe("la visionneuse", () => {
  it("se lit de gauche à droite dans les trois langues : en arabe, le modèle sortait de son cadre", () => {
    expect(read("components/ModelViewer.tsx")).toMatch(/<model-viewer[^>]*\bdir="ltr"/);
  });
});
