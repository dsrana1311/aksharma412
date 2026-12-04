import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_DIR = path.join(ROOT, 'public', 'images');
const IMAGE_EXT = /\.(jpe?g|png|webp|avif|gif)$/i;
const VIRTUAL_ID = 'virtual:photo-manifest';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/** Every image file under public/images, as paths like "kerala/opening.jpg". */
function listImages(dir = IMAGE_DIR, prefix = ''): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return listImages(path.join(dir, entry.name), rel);
    return IMAGE_EXT.test(entry.name) ? [rel] : [];
  });
}

/**
 * Lets the site know which photographs actually exist, so a missing file shows a
 * labelled placeholder instead of a broken image (and no 404 in the console).
 * Drop a file into public/images with the name used in src/content/photos.ts and
 * it appears — no code changes needed.
 */
function photoManifest(): Plugin {
  return {
    name: 'photo-manifest',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      return `export default ${JSON.stringify(listImages())};`;
    },
    configureServer(server: ViteDevServer) {
      server.watcher.add(IMAGE_DIR);
      const refresh = (file: string) => {
        if (!file.startsWith(IMAGE_DIR)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

export default defineConfig({
  // Relative base: works on GitHub Pages under any repository name, and on a custom domain.
  base: './',
  plugins: [react(), photoManifest()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
