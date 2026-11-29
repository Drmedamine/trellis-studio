// Annonce les nouveautés 3ddeal dans le salon #annonces du Discord « 3D Print Maroc ».
//
// Lancé par .github/workflows/discord.yml, de trois façons :
// - un envoi sur main : compare le dépôt avant et après — un article de plus dans BLOG (lib/blog/index.ts),
//   une application de plus dans NAV (portail/nav.js) ;
// - une demande de fusion fusionnée avec l'étiquette « annonce » : « Mise à jour de <application> », l'application
//   étant trouvée d'après les fichiers changés (APPS : une ligne « dossier/|Nom|adresse » par application, la
//   dernière sans dossier servant par défaut). Le texte est la section « ## Annonce » de la description si elle
//   existe, sinon son premier paragraphe ;
// - à la main (« Run workflow ») : une annonce libre.
// Un message par nouveauté, via le webhook « Nouveautés 3ddeal ».
// Sans le secret DISCORD_WEBHOOK_NOUVEAUTES, il ne fait rien. Aucune dépendance.
import { execSync } from "node:child_process";

const { DISCORD_WEBHOOK: hook, BEFORE, AFTER = "HEAD", SITE, BLOG, NAV, ROLE, MANUAL_TITLE, MANUAL_TEXT, MANUAL_URL,
  PR_TITLE, PR_BODY = "", PR_BASE, PR_HEAD, APPS = "" } = process.env;
if (!hook) {
  console.log("Secret DISCORD_WEBHOOK_NOUVEAUTES absent : rien à annoncer.");
  process.exit(0);
}

const show = (rev, path) => {
  try {
    return execSync(`git show ${rev}:${path}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
};
const fr = (bloc, champ) => new RegExp(`${champ}:\\s*\\{[^}]*?fr:\\s*"((?:[^"\\\\]|\\\\.)*)"`, "s").exec(bloc)?.[1]?.replace(/\\"/g, '"');

function articles(src) {
  const out = new Map();
  for (const bloc of src.split(/\n\s*slug:\s*"/).slice(1)) {
    const slug = bloc.slice(0, bloc.indexOf('"'));
    out.set(slug, { title: fr(bloc, "title") ?? slug, excerpt: fr(bloc, "excerpt") ?? "" });
  }
  return out;
}
function applications(src) {
  const out = new Map();
  for (const bloc of src.split("{ id: '").slice(1)) {
    const id = bloc.slice(0, bloc.indexOf("'"));
    const host = /host: '([^']+)'/.exec(bloc)?.[1];
    const url = /url: '([^']+)'/.exec(bloc)?.[1] ?? (host && `https://${host}/`);
    const nom = /name: '([^']+)'/.exec(bloc)?.[1] ?? /name: \{ fr: '([^']+)'/.exec(bloc)?.[1] ?? id;
    const d = /d: \{ fr: '([^']+)'/.exec(bloc)?.[1] ?? "";
    out.set(id, { nom, url, d });
  }
  return out;
}

/** Le texte annoncé d'une demande de fusion : sa section « ## Annonce », sinon son premier paragraphe. */
function texteAnnonce(corps) {
  const propre = corps.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const section = /^#{1,3}\s*Annonce\s*$([\s\S]*?)(?=^#{1,3}\s|$(?![\s\S]))/im.exec(propre)?.[1];
  const texte = (section ?? propre.split(/\n\s*\n/).find((p) => p.trim() && !p.trim().startsWith("#")) ?? "").trim();
  return texte.length > 600 ? texte.slice(0, 597) + "…" : texte;
}
function applicationDe(fichiers) {
  const lignes = APPS.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split("|"));
  for (const [dossier, nom, url] of lignes) {
    if (dossier && fichiers.some((f) => f.startsWith(dossier))) return { nom, url };
  }
  const [, nom, url] = lignes.find(([dossier]) => !dossier) ?? [];
  return nom ? { nom, url } : null;
}

const nouveautes = [];
if (PR_TITLE) {
  let fichiers = [];
  try {
    fichiers = execSync(`git diff --name-only ${PR_BASE} ${PR_HEAD}`, { encoding: "utf8" }).split("\n").filter(Boolean);
  } catch {}
  const app = applicationDe(fichiers);
  nouveautes.push({ title: PR_TITLE, description: texteAnnonce(PR_BODY), url: app?.url,
    entete: `🆕 **Mise à jour${app ? ` de ${app.nom}` : ""}** · تحديث جديد` });
} else if (MANUAL_TITLE) {
  nouveautes.push({ title: MANUAL_TITLE, description: MANUAL_TEXT || "", url: MANUAL_URL || undefined, entete: "📣 **Nouveauté 3ddeal**" });
} else {
  if (!BEFORE || /^0+$/.test(BEFORE)) {
    console.log("Pas de version précédente à comparer : rien à annoncer.");
    process.exit(0);
  }
  if (BLOG) {
    const avant = articles(show(BEFORE, BLOG));
    for (const [slug, a] of articles(show(AFTER, BLOG))) {
      if (avant.size && !avant.has(slug)) {
        nouveautes.push({ title: a.title, description: a.excerpt, url: `${SITE}/fr/blog/${slug}`,
          entete: "📝 **Nouvel article sur le blog** · مقال جديد" });
      }
    }
  }
  if (NAV) {
    const avant = applications(show(BEFORE, NAV));
    for (const [id, a] of applications(show(AFTER, NAV))) {
      if (avant.size && !avant.has(id) && a.url) {
        nouveautes.push({ title: a.nom, description: a.d, url: a.url,
          entete: "🧰 **Nouvelle application 3ddeal** · تطبيق جديد" });
      }
    }
  }
}

if (!nouveautes.length) {
  console.log("Aucune nouveauté dans cet envoi.");
  process.exit(0);
}
for (const n of nouveautes) {
  const r = await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: `${n.entete}${ROLE ? ` <@&${ROLE}>` : ""}`,
      allowed_mentions: { roles: ROLE ? [ROLE] : [] },
      embeds: [{ title: n.title, description: n.description, url: n.url, color: 0xc1272d }],
    }),
  });
  console.log(`${r.status} — ${n.title}`);
  if (!r.ok) process.exitCode = 1;
}
