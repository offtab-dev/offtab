import { isDeepStrictEqual } from 'node:util';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import type { AppApproval, AppGrants } from '../shared/app-approval';
import { OfftabError } from '../shared/errors';
import type { HookName } from '../shared/hook-names';
import type { PermissionName } from '../shared/permissions';
import { approvalFor, isCovered } from './app-approval';
import type { AppBackends } from './app-backends';
import type { AppBuilder } from './app-builder';
import type { AppCatalogue, UsableApp } from './app-catalogue';
import { CLOSING_CODE } from './command-runner';
import type { CommandResult } from './command-runner';
import type { HookRunner } from './hook-runner';
import type { InstalledApp, InstalledApps } from './installed-apps';
import type { Logger } from './logger';

const MS_PER_SECOND = 1000;
const INSTALL_TIMEOUT_SECONDS = 300;
const UNINSTALL_TIMEOUT_SECONDS = 120;
const DEFAULT_TIMEOUT_SECONDS = 30;

interface LifecycleDeps {
  readonly backends: Pick<AppBackends, 'hold' | 'release' | 'sync'>;
  readonly builder: Pick<AppBuilder, 'build'>;
  readonly catalogue: Pick<AppCatalogue, 'find' | 'list' | 'refresh'>;
  readonly installedApps: Pick<InstalledApps, 'getAll' | 'set' | 'remove'>;
  readonly deleteData: (name: string) => Promise<void>;
  readonly hooks: Pick<HookRunner, 'run'>;
  readonly logger: Logger;
}

const timeoutSecondsOf = (hook: HookName, { setup }: Manifest): number => {
  if (hook === 'onUninstall') return UNINSTALL_TIMEOUT_SECONDS;
  if (hook === 'onEnable') return setup?.onEnableTimeout ?? DEFAULT_TIMEOUT_SECONDS;
  if (hook === 'onDisable') return setup?.onDisableTimeout ?? DEFAULT_TIMEOUT_SECONDS;
  return INSTALL_TIMEOUT_SECONDS;
};

const failureMessage = (
  name: string,
  hook: HookName,
  seconds: number,
  result: CommandResult,
): string => {
  const log = `See ~/.offtab/logs/apps/${name}.log.`;
  if (result.outcome === 'timeout') {
    return `${hook} took longer than ${String(seconds)} seconds, so Offtab stopped it. ${log}`;
  }
  return `${hook} failed. ${log}`;
};

const isClosing = (error: unknown): boolean =>
  error instanceof OfftabError && error.code === CLOSING_CODE;

/** Whether the user agreed to what an app asks for, either just now or the last time. */
const hasAgreed = (
  asked: AppApproval,
  justApproved: AppApproval | undefined,
  lastApproved: AppApproval | null | undefined,
): boolean => {
  // It must match exactly, in case the app changed while the user was reading the review.
  if (justApproved) return isDeepStrictEqual(justApproved, asked);
  if (lastApproved) return isCovered(lastApproved, asked);
  return false;
};

/** Turns apps on and off, and runs their setup hooks. Only runs commands the user approved. */
export class AppLifecycle {
  private readonly busy = new Set<string>();
  /** What was agreed to for each app being enabled. It's saved once the setup hooks work. */
  private readonly pending = new Map<string, AppApproval>();

  constructor(private readonly deps: LifecycleDeps) {}

  /** Lets setup hooks use what the user just agreed to. */
  readonly findPending = (name: string): AppApproval | undefined => this.pending.get(name);

  /** What the user has to agree to, as it is on disk now. */
  async getReview(name: string): Promise<AppApproval> {
    return approvalFor((await this.findApp(name)).manifest);
  }

  /** What the user agreed to, for an app that's on. For any other app, what it asks for now. */
  getApproval(name: string): AppGrants {
    const saved = this.deps.installedApps.getAll().get(name);
    const revoked = saved?.revoked ?? [];
    if (saved?.isEnabled && saved.approved) return { ...saved.approved, revoked };
    const app = this.deps.catalogue.find(name);
    if (!app) throw new OfftabError('APP_UNAVAILABLE', "Offtab can't use this app.");
    return { ...approvalFor(app.manifest), revoked };
  }

  /** Refuses while the app is being set up, because that saves the app again when it's done. */
  setPermission(name: string, permission: PermissionName, isAllowed: boolean): void {
    this.checkNotBusy(name);
    const saved = this.deps.installedApps.getAll().get(name);
    if (!saved) throw new OfftabError('APP_UNAVAILABLE', 'That app has gone.');
    const others = saved.revoked.filter((each) => each !== permission);
    const revoked = isAllowed ? others : [...others, permission];
    this.deps.installedApps.set(name, { ...saved, revoked });
    this.deps.backends.sync();
  }

  /**
   * Enables an app. `approval` is what the user just agreed to. It's needed for a new app, and
   * when the app asks for more than last time. If a hook or the build fails, the app stays disabled.
   * For an app that's already on, this saves the new approval, runs `onUpdate` if it's due and builds.
   */
  async enable(name: string, approval?: AppApproval): Promise<void> {
    await this.exclusively(name, async () => {
      const app = await this.findApp(name);
      const current = approvalFor(app.manifest);
      const saved = this.deps.installedApps.getAll().get(name);
      if (!hasAgreed(current, approval, saved?.approved)) {
        throw new OfftabError('APP_NEEDS_REVIEW', 'Review this app before you enable it.');
      }

      this.pending.set(name, current);
      const installed = await this.install(app, current, saved);
      // After onInstall, which may install packages.
      await this.deps.builder.build(app);
      if (installed.isEnabled) return;

      await this.runOrThrow(app, 'onEnable', current);
      this.deps.installedApps.set(name, { ...installed, isEnabled: true });
    });
  }

  /** Disables an app, even if `onDisable` fails. */
  async disable(name: string): Promise<void> {
    await this.exclusively(name, () => this.disableNow(name));
  }

  /**
   * Runs `onUpdate` for enabled apps whose version changed. Disabled apps update when they're next
   * enabled, and so does an app whose `onUpdate` command is new and needs a review. Never throws.
   */
  async updateChanged(): Promise<void> {
    const names = [...this.deps.installedApps.getAll().keys()];
    const update = async (name: string): Promise<void> => {
      try {
        await this.update(name);
      } catch (error) {
        this.deps.logger.error("Couldn't update an app", { app: name, error });
      }
    };
    await Promise.all(names.filter((name) => this.canUpdate(name)).map(update));
  }

  /** Forgets an app, after running its hooks if its folder is still there. */
  async uninstall(name: string, shouldKeepData: boolean): Promise<void> {
    await this.exclusively(name, async () => {
      await this.disableNow(name);
      await this.runOrWarn(name, 'onUninstall', { KEEP_DATA: shouldKeepData ? '1' : '0' });
      this.deps.installedApps.remove(name);
    });
  }

  /** Uninstalls every app, or none if one of them is busy. */
  async uninstallAll(names: readonly string[], shouldKeepData: boolean): Promise<void> {
    names.forEach((name) => {
      this.checkNotBusy(name);
    });
    await Promise.all(names.map((name) => this.uninstall(name, shouldKeepData)));
  }

  /** Forgets an app whose folder has gone. Refuses if it's back, so its data can't be lost. */
  async forget(name: string, shouldKeepData: boolean): Promise<void> {
    await this.exclusively(name, async () => {
      await this.deps.catalogue.refresh();
      const app = this.deps.catalogue.list().find((each) => each.name === name);
      if (app?.state !== 'missing') {
        throw new OfftabError('APP_NOT_MISSING', "This app's folder is back, so Offtab kept it.");
      }
      await this.deps.backends.hold(name);
      if (!shouldKeepData) await this.deps.deleteData(name);
      this.deps.installedApps.remove(name);
    });
  }

  private canUpdate(name: string): boolean {
    const saved = this.deps.installedApps.getAll().get(name);
    const manifest = this.deps.catalogue.find(name)?.manifest;
    if (!saved?.isEnabled || !manifest || this.busy.has(name)) return false;
    const isApproved = saved.approved?.hooks.onUpdate === manifest.setup?.onUpdate;
    return isApproved && saved.lastSeenVersion !== manifest.version;
  }

  /** Saves the version even if `onUpdate` fails, or it would run again on every scan. */
  private async update(name: string): Promise<void> {
    await this.exclusively(name, async () => {
      const version = this.deps.catalogue.find(name)?.manifest.version;
      await this.deps.backends.hold(name);
      await this.runOrWarn(name, 'onUpdate');
      const saved = this.deps.installedApps.getAll().get(name);
      if (!saved || version === undefined) return;
      this.deps.installedApps.set(name, { ...saved, lastSeenVersion: version });
    });
  }

  /** Runs `onInstall` for a new app, or `onUpdate` for a changed version, then saves what was approved. */
  private async install(
    app: UsableApp,
    approved: AppApproval,
    saved: InstalledApp | undefined,
  ): Promise<InstalledApp> {
    const { version } = app.manifest;
    // Saved only once the hook works, so a failed install is still a new app.
    if (!saved?.approved) await this.runOrThrow(app, 'onInstall', approved);
    else if (saved.lastSeenVersion !== version) {
      await this.deps.backends.hold(app.manifest.name);
      await this.runOrThrow(app, 'onUpdate', approved);
    }
    const installed: InstalledApp = {
      isEnabled: saved?.isEnabled ?? false,
      folder: app.folder,
      lastSeenVersion: version,
      approved,
      revoked: saved?.revoked ?? [],
    };
    this.deps.installedApps.set(app.manifest.name, installed);
    return installed;
  }

  private async disableNow(name: string): Promise<void> {
    const saved = this.deps.installedApps.getAll().get(name);
    if (!saved?.isEnabled) return;
    await this.deps.backends.hold(name);
    await this.runOrWarn(name, 'onDisable');
    this.deps.installedApps.set(name, { ...saved, isEnabled: false });
  }

  private async findApp(name: string): Promise<UsableApp> {
    await this.deps.catalogue.refresh();
    const app = this.deps.catalogue.find(name);
    if (app) return app;
    throw new OfftabError(
      'APP_UNAVAILABLE',
      "Offtab can't use this app. Check its folder and app.json.",
    );
  }

  private checkNotBusy(name: string): void {
    if (!this.busy.has(name)) return;
    throw new OfftabError('APP_BUSY', `${name} is still being set up. Try again in a moment.`);
  }

  /** Two changes to one app at once could run its hooks in the wrong order. */
  private async exclusively(name: string, action: () => Promise<void>): Promise<void> {
    this.checkNotBusy(name);
    this.busy.add(name);
    try {
      await action();
    } finally {
      this.busy.delete(name);
      this.pending.delete(name);
      this.deps.backends.release(name);
    }
  }

  private async runOrThrow(
    app: UsableApp,
    hook: HookName,
    approval: AppApproval,
    env: Readonly<Record<string, string>> = {},
  ): Promise<void> {
    const command = approval.hooks[hook];
    if (command === undefined) return;

    const { name } = app.manifest;
    const seconds = timeoutSecondsOf(hook, app.manifest);
    const timeoutMs = seconds * MS_PER_SECOND;
    const run = { appName: name, hook, command, cwd: app.path, timeoutMs, env };
    const result = await this.deps.hooks.run(run);
    if (result.outcome === 'ok') return;

    const cause = result.outcome === 'not-started' ? { cause: result.cause } : {};
    throw new OfftabError('APP_HOOK_FAILED', failureMessage(name, hook, seconds, result), cause);
  }

  /**
   * Runs a hook as it was approved, for steps that must finish whatever the hook does. Throws only if
   * Offtab is closing, so that nothing is saved as done and the hook runs again next time.
   */
  private async runOrWarn(
    name: string,
    hook: HookName,
    env?: Readonly<Record<string, string>>,
  ): Promise<void> {
    const app = this.deps.catalogue.find(name);
    const approved = this.deps.installedApps.getAll().get(name)?.approved;
    if (!app || !approved) return;
    try {
      await this.runOrThrow(app, hook, approved, env);
    } catch (error) {
      if (isClosing(error)) throw error;
      this.deps.logger.warn('A setup hook failed', { app: name, hook, error });
    }
  }
}
