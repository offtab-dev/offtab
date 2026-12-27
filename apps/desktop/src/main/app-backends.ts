import type { BackendStatus } from '../shared/backend-status';
import { OfftabError } from '../shared/errors';
import type { AppCatalogue, UsableApp } from './app-catalogue';
import type { Backends } from './backends';
import type { InstalledApps } from './installed-apps';
import type { Logger } from './logger';

interface AppBackendsDeps {
  readonly backends: Pick<Backends, 'names' | 'run' | 'stop' | 'statusOf'>;
  readonly catalogue: Pick<AppCatalogue, 'find' | 'list'>;
  readonly installedApps: Pick<InstalledApps, 'getAll'>;
  readonly logger: Logger;
}

/** Warns about each app once, or the log would repeat itself at every scan. */
const createReviewWarning = (logger: Logger) => {
  const warned = new Set<string>();
  return (name: string, isApproved: boolean): void => {
    if (isApproved) warned.delete(name);
    if (isApproved || warned.has(name)) return;
    warned.add(name);
    logger.warn("A backend can't run until its app is reviewed. Go to its page in Manage apps.", {
      app: name,
    });
  };
};

interface EnabledApp {
  readonly name: string;
  /** `undefined` without a usable `app.json`, such as during an edit. */
  readonly app: UsableApp | undefined;
}

/** Runs the backends of the apps that are on. */
export class AppBackends {
  /** Stopped while their hooks run. */
  private readonly held = new Set<string>();
  /** Stopped by the user. */
  private readonly stopped = new Set<string>();
  private readonly warnIfUnreviewed: ReturnType<typeof createReviewWarning>;

  constructor(private readonly deps: AppBackendsDeps) {
    this.warnIfUnreviewed = createReviewWarning(deps.logger);
  }

  /** Starts and stops backends to match the apps. Call after anything about them may have changed. */
  sync(): void {
    const { backends, catalogue } = this.deps;
    // The apps directory is missing, which doesn't mean the apps were turned off.
    if (catalogue.list().length === 0) return;

    const enabled = this.enabledApps();
    const names = new Set(enabled.map(({ name }) => name));
    for (const name of [...backends.names(), ...this.stopped]) {
      if (names.has(name)) continue;
      this.stopped.delete(name);
      void backends.stop(name);
    }
    for (const { name, app } of enabled) {
      if (app && !this.held.has(name) && !this.stopped.has(name)) this.runOrStop(name, app);
    }
  }

  /** Stops an app's backend, and keeps it stopped until `release`, while its hooks run. */
  async hold(name: string): Promise<void> {
    this.held.add(name);
    await this.deps.backends.stop(name);
  }

  release(name: string): void {
    this.held.delete(name);
    this.sync();
  }

  /** Starts a backend the user stopped. */
  start(name: string): void {
    this.checkUsable(name);
    this.stopped.delete(name);
    this.sync();
  }

  /** Stops a backend until `start`, `restart`, or its app is turned off and on. */
  async stop(name: string): Promise<void> {
    this.stopped.add(name);
    await this.deps.backends.stop(name);
  }

  /** Starts it again now, even if it was waiting to retry. */
  restart(name: string): void {
    this.checkUsable(name);
    void this.deps.backends.stop(name);
    this.start(name);
  }

  /** Every app that's on and has a backend it may run. */
  statuses(): ReadonlyMap<string, BackendStatus> {
    const statuses = new Map<string, BackendStatus>();
    for (const enabledApp of this.enabledApps()) {
      const status = this.statusOf(enabledApp);
      if (status) statuses.set(enabledApp.name, status);
    }
    return statuses;
  }

  private statusOf({ name, app }: EnabledApp): BackendStatus | undefined {
    const status = this.deps.backends.statusOf(name);
    if (status) return status;
    if (this.isRevoked(name)) return undefined;
    if (this.stopped.has(name)) return 'stopped';
    if (!app?.manifest.backend) return undefined;
    return this.isApproved(name) ? 'starting' : 'needs-review';
  }

  private enabledApps(): readonly EnabledApp[] {
    const { catalogue } = this.deps;
    return catalogue.list().flatMap(({ name, isEnabled }) => {
      if (name === null || !isEnabled) return [];
      return [{ name, app: catalogue.find(name) }];
    });
  }

  private runOrStop(name: string, { path, manifest }: UsableApp): void {
    const { backend: config, version } = manifest;
    const isApproved = this.isApproved(name);
    if (config) this.warnIfUnreviewed(name, isApproved);
    if (config && isApproved && !this.isRevoked(name))
      this.deps.backends.run({ name, path, config }, version);
    else void this.deps.backends.stop(name);
  }

  /** Whether the user agreed to an app's backend, which may be newer than the last review. */
  private isApproved(name: string): boolean {
    const app = this.deps.installedApps.getAll().get(name);
    return app?.approved?.permissions.backend === true;
  }

  /** Whether the user has taken back the backend permission. */
  private isRevoked(name: string): boolean {
    return this.deps.installedApps.getAll().get(name)?.revoked.includes('backend') ?? false;
  }

  private checkUsable(name: string): void {
    if (this.deps.catalogue.find(name)) return;
    throw new OfftabError('APP_UNAVAILABLE', "Offtab can't use this app. Check its app.json.");
  }
}
