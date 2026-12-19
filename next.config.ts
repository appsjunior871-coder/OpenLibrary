import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Native/WASM packages must not be bundled by the server compiler.
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'pdfjs-dist'],
  poweredByHeader: false,
  // Deux accès disque calculés dynamiquement (dossier PGlite, dossier de
  // stockage local) empêchent l'analyse statique de restreindre le traçage :
  // Next embarque alors tout le projet dans le bundle serveur. Inoffensif
  // avec un disque, mais Vercel plafonne le bundle à 250 Mo. On exclut donc
  // ce qui n'a aucune raison d'y figurer.
  outputFileTracingExcludes: {
    '**/*': ['docs/**', 'tests/**', '.github/**', '**/*.pptx', '**/*.pdf'],
  },
  // L'extraction serveur charge le worker pdf.js par un specifier resolu a
  // l'execution (`GlobalWorkerOptions.workerSrc`, voir src/lib/pdf/extract.ts).
  // Aucune analyse statique ne peut le voir : le fichier etait donc absent du
  // bundle serverless, et toute extraction echouait en production avec
  // « Setting up fake worker failed ». On l'embarque explicitement.
  outputFileTracingIncludes: {
    '**/*': ['./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; " +
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}; ` +
              "style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; font-src 'self' data:; connect-src 'self' https:; form-action 'self'",
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
