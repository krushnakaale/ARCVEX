/// <reference types="vite/client" />
declare module 'virtual:snake-offline' {
  const manifest: import('./distribution/manifest').OfflineManifest | undefined;
  export const windowsBuild: import('./distribution/manifest').GameBuild | undefined;
  export default manifest;
}

declare module 'virtual:arcade-releases' {
  const manifests: Partial<Record<string, import('./distribution/manifest').OfflineManifest>>;
  export const windowsBuilds: Partial<Record<string, import('./distribution/manifest').GameBuild>>;
  export default manifests;
}
