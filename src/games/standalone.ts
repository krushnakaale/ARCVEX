import type { GameHost, GameModule } from './sdk';

export async function mountStandalone(module:GameModule, container:HTMLElement, host:GameHost, progress?:unknown) {
  const controller = new AbortController();
  let client: Awaited<ReturnType<GameModule['initialize']>> | undefined;
  let disposed = false;
  let exiting = false;
  async function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    await client?.dispose();
  }
  try {
    const session = await module.initialize(container,{
      ...host,
      exit() { void exit().catch(host.fail); },
    },progress,controller.signal);
    client = session;
    if (disposed) {
      await session.dispose();
      throw new Error('The standalone session exited during initialization.');
    }
    await session.start();
    return { session, exit, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }

  async function exit() {
    if (disposed || exiting) return;
    exiting = true;
    try { await client?.exit(); }
    finally { await dispose();host.exit(); }
  }
}
