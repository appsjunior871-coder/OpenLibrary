/**
 * Fabrication de la vignette de couverture, côté navigateur.
 *
 * Le serveur ne peut pas rasteriser un PDF : pdf.js a besoin d'un canevas, et
 * la fonction serverless n'embarque pas `@napi-rs/canvas`. Le navigateur, lui,
 * en a un et charge déjà pdf.js pour le lecteur. On y rend donc la première
 * page, et on envoie le JPEG obtenu.
 */

/** Largeur de la vignette. Au-delà, le gain visuel ne paie plus les octets. */
const COVER_WIDTH = 600;
const JPEG_QUALITY = 0.82;

/** Rend la première page d'un PDF en JPEG. `source` : un fichier local ou une URL de même origine. */
export async function renderCoverJpeg(source: File | string): Promise<Blob> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const task =
    typeof source === 'string'
      ? pdfjs.getDocument({ url: source, withCredentials: true })
      : pdfjs.getDocument({ data: new Uint8Array(await source.arrayBuffer()) });

  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: COVER_WIDTH / base.width });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canevas indisponible.');
    // Les PDF sans fond opaque rendraient un JPEG noir : on peint le blanc d'abord.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    );
    if (!blob) throw new Error('Vignette illisible.');
    return blob;
  } finally {
    // pdfjs-dist 6 : c'est la tâche qu'on détruit, pas le document.
    await task.destroy().catch(() => undefined);
  }
}

/** Rend la vignette et l'envoie. Jamais bloquant : un échec laisse le document sans couverture. */
export async function uploadCover(documentId: string, source: File | string): Promise<boolean> {
  try {
    const blob = await renderCoverJpeg(source);
    const res = await fetch(`/api/admin/documents/${documentId}/cover`, {
      method: 'PUT',
      headers: { 'content-type': 'image/jpeg' },
      body: blob,
    });
    return res.ok;
  } catch {
    return false;
  }
}
