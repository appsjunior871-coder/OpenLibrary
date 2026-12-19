import {
  BASE_META,
  actAs,
  call,
  createPublishedDocument,
  pdfFormData,
  provisionStaff,
  registerStudent,
  samplePdf,
} from './helpers';

/**
 * Vignettes de couverture.
 *
 * Le serveur ne sait pas rasteriser un PDF : l'image arrive déjà faite, depuis
 * le navigateur. Il ne lui reste donc qu'un rôle, et c'est celui qu'on teste
 * ici — valider ce qu'on lui envoie, et ne servir que ce qui peut l'être.
 */

/** JPEG minimal : seule la signature compte pour la validation serveur. */
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]);
const NOT_JPEG = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>");

async function routes() {
  return {
    put: (await import('@/app/api/admin/documents/[id]/cover/route')).PUT,
    get: (await import('@/app/api/documents/[id]/cover/route')).GET,
    detail: (await import('@/app/api/admin/documents/[id]/route')).GET,
    missing: (await import('@/app/api/admin/documents/covers/route')).GET,
  };
}

describe('Vignettes de couverture', () => {
  it("n'expose jamais la clé de stockage, seulement l'existence d'une vignette", async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 1.']]);
    const { put, detail } = await routes();

    actAs(admin.token);
    const before = await call(detail, 'GET', `/api/admin/documents/${id}`, { params: { id } });
    expect(before.status).toBe(200);
    expect(before.data.document.hasCover).toBe(false);
    expect(before.data.document).not.toHaveProperty('coverKey');

    const stored = await call(put, 'PUT', `/api/admin/documents/${id}/cover`, {
      params: { id },
      raw: JPEG,
    });
    expect(stored.status).toBe(200);
    expect(stored.data.document.hasCover).toBe(true);
    expect(stored.data.document).not.toHaveProperty('coverKey');
  });

  it("refuse un fichier qui n'est pas un JPEG, quel que soit le type déclaré", async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 2.']]);
    const { put } = await routes();

    actAs(admin.token);
    const res = await call(put, 'PUT', `/api/admin/documents/${id}/cover`, {
      params: { id },
      raw: NOT_JPEG,
      headers: { 'content-type': 'image/jpeg' },
    });
    expect(res.status).toBe(400);
  });

  it("sert la couverture d'un document publié à un visiteur non connecté", async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 3.']]);
    const { put, get } = await routes();

    actAs(admin.token);
    await call(put, 'PUT', `/api/admin/documents/${id}/cover`, { params: { id }, raw: JPEG });

    actAs(null);
    const res = await call(get, 'GET', `/api/documents/${id}/cover`, { params: { id } });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
  });

  it("répond 404 tant qu'aucune vignette n'a été enregistrée", async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 4.']]);
    const { get } = await routes();

    actAs(null);
    const res = await call(get, 'GET', `/api/documents/${id}/cover`, { params: { id } });
    expect(res.status).toBe(404);
  });

  it("interdit le dépôt d'une vignette à un étudiant", async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 5.']]);
    const student = await registerStudent();
    const { put } = await routes();

    actAs(student.token);
    const res = await call(put, 'PUT', `/api/admin/documents/${id}/cover`, {
      params: { id },
      raw: JPEG,
    });
    expect(res.status).toBe(403);
  });

  it("un contributeur ne peut pas modifier la vignette d'un document appartenant à quelqu'un d'autre", async () => {
    const admin = await provisionStaff('admin');
    const contributor = await provisionStaff('contributor');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 5b.']]);
    const { put } = await routes();

    actAs(contributor.token);
    const res = await call(put, 'PUT', `/api/admin/documents/${id}/cover`, {
      params: { id },
      raw: JPEG,
    });
    expect(res.status).toBe(403);
  });

  it("ne cache jamais publiquement la vignette d'un brouillon", async () => {
    const admin = await provisionStaff('admin');
    const { POST } = await import('@/app/api/admin/documents/route');
    const { put, get } = await routes();

    actAs(admin.token);
    const created = await call(POST, 'POST', '/api/admin/documents', {
      formData: pdfFormData(
        { ...BASE_META, title: 'Brouillon couvert' },
        samplePdf([['Texte du brouillon couvert.']]),
        'draft-cover.pdf'
      ),
    });
    expect(created.status).toBe(201);
    const id = created.data.document.id;

    const stored = await call(put, 'PUT', `/api/admin/documents/${id}/cover`, {
      params: { id },
      raw: JPEG,
    });
    expect(stored.status).toBe(200);

    const owner = await call(get, 'GET', `/api/documents/${id}/cover`, { params: { id } });
    expect(owner.status).toBe(200);
    expect(owner.headers.get('cache-control')).toBe('private, no-store');

    actAs(null);
    const visitor = await call(get, 'GET', `/api/documents/${id}/cover`, { params: { id } });
    expect(visitor.status).toBe(401);
  });

  it('liste les documents sans vignette pour le rattrapage, et les retire une fois traités', async () => {
    const admin = await provisionStaff('admin');
    const id = await createPublishedDocument(admin.token, {}, [['Page unique pour le cas 6.']]);
    const { put, missing } = await routes();

    actAs(admin.token);
    const before = await call(missing, 'GET', '/api/admin/documents/covers');
    expect(before.status).toBe(200);
    expect(before.data.documents.some((d: { id: string }) => d.id === id)).toBe(true);

    await call(put, 'PUT', `/api/admin/documents/${id}/cover`, { params: { id }, raw: JPEG });
    const after = await call(missing, 'GET', '/api/admin/documents/covers');
    expect(after.data.documents.some((d: { id: string }) => d.id === id)).toBe(false);
  });
});
