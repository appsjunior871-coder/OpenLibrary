#!/usr/bin/env node
/**
 * Copie le worker pdf.js depuis node_modules vers public/.
 *
 * Le lecteur (src/components/reader/PdfReader.tsx) charge le worker depuis
 * "/pdf.worker.min.mjs". Ce fichier est volontairement absent du dépôt
 * (voir .gitignore) : il est régénéré à chaque installation, et sa version
 * suit donc toujours celle de pdfjs-dist déclarée dans package.json.
 *
 * Lancé automatiquement par les scripts postinstall / predev / prebuild.
 */

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(projectRoot, "public");
const target = join(publicDir, "pdf.worker.min.mjs");

/** Localise build/pdf.worker.min.mjs dans le paquet pdfjs-dist installé. */
function findWorker() {
  const require = createRequire(import.meta.url);
  let packageJsonPath;
  try {
    packageJsonPath = require.resolve("pdfjs-dist/package.json");
  } catch {
    return null;
  }
  const candidate = join(dirname(packageJsonPath), "build", "pdf.worker.min.mjs");
  return existsSync(candidate) ? candidate : null;
}

const source = findWorker();

if (!source) {
  // Ne jamais faire échouer l'installation : `npm ci --omit=dev` ou une
  // installation partielle peut légitimement ne pas avoir pdfjs-dist.
  console.warn(
    "[copy-pdf-worker] pdfjs-dist/build/pdf.worker.min.mjs introuvable — copie ignorée.\n" +
      "                  Le lecteur PDF ne fonctionnera pas tant que public/pdf.worker.min.mjs est absent.",
  );
  process.exit(0);
}

mkdirSync(publicDir, { recursive: true });
copyFileSync(source, target);
console.log("[copy-pdf-worker] public/pdf.worker.min.mjs à jour.");
