import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DICT } from "@/lib/i18n";

// Chaque phrase passée à tr() dans le code doit avoir son anglais et son arabe : sinon elle resterait en français
// pour tout le monde, sans que rien ne le signale.
const SOURCES = ["components", "app", "lib/bust"].flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => join(dir, f)),
);

function phrases(): string[] {
  const out: string[] = [];
  for (const file of SOURCES) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\btr\(\s*"((?:[^"\\]|\\.)*)"/g)) out.push(JSON.parse(`"${m[1]}"`));
  }
  return out;
}

describe("traductions", () => {
  it("chaque phrase de l'interface est traduite en anglais et en arabe", () => {
    const missing = phrases().filter((p) => !DICT[p]);
    expect(missing).toEqual([]);
  });

  it("les variables {0}, {1}… et les balises <c> se retrouvent dans chaque traduction", () => {
    const marks = (t: string) => [...t.matchAll(/\{\d\}|<c>/g)].map((m) => m[0]).sort().join(" ");
    for (const [fr, [en, ar]] of Object.entries(DICT)) {
      expect(marks(en), fr).toBe(marks(fr));
      expect(marks(ar), fr).toBe(marks(fr));
    }
  });

  it("aucune phrase n'est écrite en dur dans un composant : elle resterait en français", () => {
    // Le nom du site et ceux des modèles ne se traduisent pas.
    const NOMS = ["Trellis Studio", "TRELLIS.2", "fal.ai"];
    const bare: string[] = [];
    for (const file of SOURCES.filter((f) => f.endsWith(".tsx"))) {
      const src = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "")
        .replace(/<c>.*?<\/c>/g, ""); // du code, au milieu d'une phrase traduite (cf. Rich)
      for (const m of src.matchAll(/>\s*([^<>{}=;()]*\p{L}{3}[^<>{}=;()]*?)\s*<\//gu)) if (!NOMS.includes(m[1])) bare.push(`${file} : ${m[1]}`);
      for (const m of src.matchAll(/\b(?:aria-label|title|alt|placeholder)="([^"]*\p{L}{3}[^"]*)"/gu)) bare.push(`${file} : ${m[1]}`);
    }
    expect(bare).toEqual([]);
  });

  it("les étapes du buste, nommées hors des composants, sont traduites", () => {
    const steps = [...readFileSync("lib/bust/solidify.ts", "utf8").matchAll(/progress\([^,]+,\s*"([^"]+)"\)/g)].map((m) => m[1]);
    expect(steps.length).toBeGreaterThan(5);
    expect(steps.filter((s) => !DICT[s])).toEqual([]);
  });
});
