/*
 * Les deux emplacements que https://3ddeal.com/nav.js remplit : le bouton « 3ddeal » et le pied de page commun.
 *
 * nav.js y ajoute ses éléments quand il arrive, souvent avant que React ait repris la page du serveur (elle arrive en
 * deux temps, cf. cacheComponents). React trouvait alors un enfant qu'il n'avait pas rendu, jetait le HTML du serveur et
 * redessinait tout : erreur 418, presque à chaque visite. `dangerouslySetInnerHTML` lui dit que ce qu'il y a dedans ne
 * le regarde pas : il ne compte plus les enfants de ces éléments, ni en reprenant la page ni ensuite.
 */
const AILLEURS = { suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: "" } } as const;

/** Le bouton qui ouvre la liste des applications 3ddeal. */
export const NavSlot = () => <span data-3ddeal-nav="" {...AILLEURS} />;

/** Le pied de page commun aux sites 3ddeal. */
export const FooterSlot = ({ className }: { className?: string }) => (
  <div data-3ddeal-footer="" className={className} {...AILLEURS} />
);
