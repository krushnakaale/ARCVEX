import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(64);
const version = z.string().regex(/^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);
const bytes = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const safePath = z.string().max(512).regex(/^\/(?:[a-zA-Z0-9_-][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/);

export const buildSchema = z.object({
  gameId: id, version, platform: z.enum(['windows','android','web']),
  architecture: z.enum(['x64','arm64','universal']),
  format: z.enum(['exe','msi','apk','zip']),
  bytes, releaseDate: z.iso.date(), url: safePath, sha256,
  requirements: z.string().trim().min(1).max(2000),
  releaseNotes: z.string().trim().min(1).max(4000),
  availability: z.enum(['available','unavailable']),
}).refine(build => {
  const compatible = {windows:['exe','msi'],android:['apk'],web:['zip']};
  return compatible[build.platform].includes(build.format) &&
    build.url.startsWith(`/game-builds/${build.gameId}/${build.version}/`) &&
    build.url.toLowerCase().endsWith(`.${build.format}`);
}, 'Package platform, format, or trusted path is invalid.');

export const offlineSchema = z.object({
  gameId: id, version,
  releaseNotes: z.string().trim().min(1).max(4000),
  assets: z.array(z.object({url:safePath, bytes:bytes.max(64 * 1024 * 1024), sha256})).min(1).max(2000),
}).refine(manifest => {
  const paths = manifest.assets.map(asset => asset.url);
  return paths.every(path => path.startsWith(`/game-assets/${manifest.gameId}/${manifest.version}/`) && !path.endsWith('/.installed')) &&
    new Set(paths).size === paths.length &&
    Number.isSafeInteger(manifest.assets.reduce((size,asset) => size + asset.bytes,0));
}, 'Offline assets must have unique, versioned game paths.');

export const buildManifestSchema = z.array(buildSchema).refine(builds =>
  new Set(builds.map(build => build.url)).size === builds.length, 'Build URLs must be unique.');

export type GameBuild = z.infer<typeof buildSchema>;
export type OfflineManifest = z.infer<typeof offlineSchema>;
export function compareVersions(left: string, right: string) {
  const parts = right.split('.').map(Number);
  return left.split('.').map((part,index) => Number(part) - parts[index]).find(Boolean) ?? 0;
}
