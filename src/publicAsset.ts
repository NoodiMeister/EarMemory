/** Public-folder URL that follows Vite's base (local `/` or GitHub Pages `/EarMemory/`). */
export function publicAsset(path: string): string {
  if (!path || /^(https?:|data:|blob:)/.test(path)) return path;
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${path.replace(/^\//, '')}`;
}
