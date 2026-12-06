import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native/WASM packages must not be bundled by the server compiler.
  serverExternalPackages: ["@electric-sql/pglite", "pg", "pdfjs-dist"],
  poweredByHeader: false,
  // Deux accès disque calculés dynamiquement (dossier PGlite, dossier de
  // stockage local) empêchent l'analyse statique de restreindre le traçage :
  // Next embarque alors tout le projet dans le bundle serveur. Inoffensif
  // avec un disque, mais Vercel plafonne le bundle à 250 Mo. On exclut donc
  // ce qui n'a aucune raison d'y figurer.
  outputFileTracingExcludes: {
    "**/*": ["docs/**", "tests/**", ".github/**", "**/*.pptx", "**/*.pdf"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
