import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildSchema, compareVersions, offlineSchema } from '../../src/distribution/manifest';
import { checkQuota, verifiedResponse } from '../../src/distribution/offline';
import { detectPlatform } from '../../src/distribution/platform';

const asset = {bytes:4,sha256:createHash('sha256').update('test').digest('hex')};
const build = {gameId:'galaxy',version:'1.0.0',platform:'windows',architecture:'x64',format:'msi',...asset,
  releaseDate:'2026-12-10',url:'/game-builds/galaxy/1.0.0/galaxy.msi',requirements:'64-bit system',releaseNotes:'Initial release',availability:'available'};

describe('distribution manifests', () => {
  it('rejects untrusted URLs, traversal, incompatible formats and malformed versions', () => {
    expect(buildSchema.safeParse(build).success).toBe(true);
    for (const url of ['https://unknown.test/x.msi','//unknown.test/x.msi','/game-builds/galaxy/1.0.0/../bad.msi','/game-builds/galaxy/1.0.0/%2e%2e/bad.msi']) {
      expect(buildSchema.safeParse({...build,url}).success).toBe(false);
    }
    expect(buildSchema.safeParse({...build,platform:'android'}).success).toBe(false);
    expect(buildSchema.safeParse({...build,version:'1'}).success).toBe(false);
  });

  it('requires unique assets scoped to the game and version', () => {
    const file = {...asset,url:'/game-assets/galaxy/1.0.0/data.bin'};
    const manifest = {gameId:'galaxy',version:'1.0.0',releaseNotes:'Release',assets:[file]};
    expect(offlineSchema.safeParse(manifest).success).toBe(true);
    expect(offlineSchema.safeParse({...manifest,assets:[file,file]}).success).toBe(false);
    expect(offlineSchema.safeParse({...manifest,version:'2.0.0'}).success).toBe(false);
    expect(compareVersions('1.10.0','1.2.0')).toBeGreaterThan(0);
  });

  it('recognizes Android and Windows and falls back to web', () => {
    expect(detectPlatform('Mozilla Android Linux')).toBe('android');
    expect(detectPlatform('Windows NT')).toBe('windows');
    expect(detectPlatform('Macintosh')).toBe('web');
  });
});

describe('transfer checks', () => {
  it('rejects insufficient remaining storage', async () => {
    await expect(checkQuota(10,async () => ({quota:20,usage:19}))).rejects.toMatchObject({name:'QuotaExceededError'});
    await expect(checkQuota(10,async () => ({quota:20,usage:10}))).resolves.toBeUndefined();
  });
  it('verifies file size, SHA-256 and cancellation', async () => {
    const signal = new AbortController().signal;
    const value = await verifiedResponse(new Response('test'),asset,signal,()=>{});
    expect(await value.text()).toBe('test');
    await expect(verifiedResponse(new Response('fail'),asset,signal,()=>{})).rejects.toThrow('checksum');
    await expect(verifiedResponse(new Response('too long'),asset,signal,()=>{})).rejects.toThrow('size');
    await expect(verifiedResponse(new Response('test'),asset,AbortSignal.abort(),()=>{})).rejects.toMatchObject({name:'AbortError'});
  });
});
