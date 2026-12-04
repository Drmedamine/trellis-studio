/**
 * Une copie du modèle chez 3ddeal, à chaque téléchargement : la page et le lien du modèle 3D généré en ligne, jamais
 * la photo. Envoyée au portail par `dd3Backup` (https://3ddeal.com/nav.js) : c'est la sauvegarde de qui perd son
 * fichier ; la personne en est informée sous les boutons, sans case à cocher. Un modèle ouvert depuis l'ordinateur
 * (blob:) ne part pas : seul son nom est noté. Hors d'un site 3ddeal (localhost, tests), rien ne part.
 */
type Backup = (d: { app: string; kind: "download"; url: string; label?: string; file?: string }) => void;

export function backupModel(label: string, glbUrl: string) {
  try {
    const envoi = (window as unknown as { dd3Backup?: Backup }).dd3Backup;
    if (!envoi) return;
    envoi({
      app: "trellis",
      kind: "download",
      url: window.location.origin + window.location.pathname,
      label,
      file: /^https:\/\//.test(glbUrl) ? glbUrl : undefined,
    });
  } catch {
    // La sauvegarde ne doit jamais gêner le téléchargement.
  }
}
