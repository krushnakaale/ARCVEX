import type { GameRelease } from '../../src/games/registry';
import type { GameModule } from '../../src/games/sdk';
import { installGame } from '../../src/distribution/offline';

export const contents = 'ARCVEX browser test fixture.';
export function fixtureRelease(bytes:number,sha256:string): GameRelease {
  const runtime: GameModule = {
    version:'1.0.0',
    async initialize(container,host) {
      if (sessionStorage.getItem('fail-once') === 'yes') {
        sessionStorage.removeItem('fail-once');
        throw new Error('Fixture initialization failed.');
      }
      host.loading(.5);
      const dirty = document.createElement('button');
      dirty.textContent = 'Change fixture progress';
      dirty.onclick = () => host.setDirty(true);
      container.append(dirty);
      return {
        start() { host.loading(1); },
        pause() {}, resume() {}, restart() {}, exit() {},
        input:{keyboard:true,touch:true},
        dispose() { dirty.remove(); },
      };
    },
  };
  const common = {gameId:'galaxy',version:'1.0.0',bytes,sha256,releaseDate:'2026-12-10',requirements:'Fixture requirements',releaseNotes:'Fixture release notes',availability:'available'} as const;
  const release: GameRelease = {
    runtime:{version:'1.0.0',load:async () => runtime,supports:() => sessionStorage.getItem('unsupported') !== 'yes'},
    offline:{gameId:'galaxy',version:'1.0.0',releaseNotes:'Fixture release notes',assets:[{url:'/game-assets/galaxy/1.0.0/payload.txt',bytes,sha256}]},
    builds:[
      {...common,platform:'windows',architecture:'x64',format:'msi',url:'/game-builds/galaxy/1.0.0/galaxy.msi'},
      {...common,platform:'android',architecture:'arm64',format:'apk',url:'/game-builds/galaxy/1.0.0/galaxy.apk'},
    ],
  };
  Object.assign(window,{fixtureInstallPrevious:() => installGame({
    ...release.offline!,version:'0.9.0',assets:[{url:'/game-assets/galaxy/0.9.0/payload.txt',bytes,sha256}],
  },new AbortController().signal,()=>{})});
  return release;
}
