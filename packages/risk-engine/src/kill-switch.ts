import type { KillSwitchState } from "./risk.js";

export interface KillSwitchStore {
  readonly read: () => Promise<readonly KillSwitchState[]>;
  readonly write: (switches: readonly KillSwitchState[]) => Promise<void>;
}

export class KillSwitchEngine {
  constructor(private readonly store: KillSwitchStore) {}

  private cache: readonly KillSwitchState[] | null = null;

  async list(): Promise<readonly KillSwitchState[]> {
    if (this.cache === null) this.cache = await this.store.read();
    return this.cache;
  }

  async activate(
    scope: "global" | "strategy",
    target: string,
    reason?: string,
  ): Promise<void> {
    const now = Date.now();
    const current = await this.list();
    const entry: KillSwitchState =
      reason === undefined
        ? { scope, target, active: true, armedAtMs: now }
        : { scope, target, active: true, armedAtMs: now, reason };
    const next = [
      ...current.filter((s) => !(s.scope === scope && s.target === target)),
      entry,
    ];
    await this.store.write(next);
    this.cache = next;
  }

  async deactivate(
    scope: "global" | "strategy",
    target: string,
  ): Promise<void> {
    const current = await this.list();
    const next = current.map((s) =>
      s.scope === scope && s.target === target ? { ...s, active: false } : s,
    );
    await this.store.write(next);
    this.cache = next;
  }

  async isActive(
    scope: "global" | "strategy",
    target: string,
  ): Promise<boolean> {
    const switches = await this.list();
    return switches.some(
      (s) => s.scope === scope && s.target === target && s.active,
    );
  }
}
