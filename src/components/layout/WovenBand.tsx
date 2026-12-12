/**
 * Lisiere tissee : rappel du kente, posee en bordure d'une surface indigo.
 *
 * Les largeurs sont volontairement inegales. Une frise reguliere aurait l'air
 * imprimee ; un tissage ne l'est jamais. Purement decorative, donc masquee aux
 * lecteurs d'ecran.
 */
export function WovenBand({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex h-2 ${className}`}>
      <span className="flex-[1] bg-gold-400" />
      <span className="flex-[4] bg-indigo-deep" />
      <span className="flex-[1] bg-gold-600" />
      <span className="flex-[2] bg-indigo-deep" />
      <span className="flex-[1] bg-gold-400" />
      <span className="flex-[5] bg-indigo-deep" />
      <span className="flex-[1] bg-gold-600" />
      <span className="flex-[3] bg-indigo-deep" />
      <span className="flex-[1] bg-gold-400" />
    </div>
  );
}
