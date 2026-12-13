import type {
  PersistedWorkspaceChartSlot,
  PersistedWorkspaceTab,
  WorkspaceIndicator,
} from "@erc-chart/contracts";

export type LayoutSize = 1 | 2 | 3 | 4;

export const maximumWorkspaces = 4 as const;
export const maximumIndicatorsPerWorkspace = 5 as const;

export interface ChartSlot {
  readonly id: string;
  readonly persisted?: Omit<PersistedWorkspaceChartSlot, "id">;
}

/**
 * Canonical timeframeId → milliseconds (s|m|h|d|w|M|y). Returns undefined
 * for malformed ids; callers choose their own fallback.
 */
export function timeframeDurationMs(timeframeId: string): number | undefined {
  const match = /^(\d+)(s|m|h|d|w|M|y)$/u.exec(timeframeId);
  if (match === null) return undefined;
  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier =
    unit === "s"
      ? 1_000
      : unit === "m"
        ? 60_000
        : unit === "h"
          ? 3_600_000
          : unit === "d"
            ? 86_400_000
            : unit === "w"
              ? 604_800_000
              : unit === "M"
                ? 2_592_000_000
                : 31_536_000_000;
  const result = amount * multiplier;
  return Number.isSafeInteger(result) && result > 0 ? result : undefined;
}

export interface WorkspaceTab {
  readonly id: string;
  readonly title: string;
  readonly providerProfileId?: string;
  readonly layoutSize: LayoutSize;
  readonly persistedLayout?: PersistedWorkspaceTab["layout"] | undefined;
  readonly slots: readonly ChartSlot[];
  readonly nextWorkspaceNumber: number;
}

export interface WorkspaceState {
  readonly tabs: readonly WorkspaceTab[];
  readonly activeTabId: string;
  readonly nextTabNumber: number;
}

export type WorkspaceAction =
  | { readonly type: "add-tab" }
  | { readonly type: "select-tab"; readonly tabId: string }
  | { readonly type: "close-tab"; readonly tabId: string }
  | { readonly type: "add-workspace"; readonly tabId: string }
  | {
      readonly type: "configure-tab-provider";
      readonly tabId: string;
      readonly providerProfileId: string;
      readonly instrumentId: string;
      readonly timeframeSeconds: number;
      readonly availableTimeframeSeconds?: readonly number[];
    }
  | {
      readonly type: "configure-workspace";
      readonly tabId: string;
      readonly workspaceId: string;
      readonly persisted: Omit<PersistedWorkspaceChartSlot, "id">;
    }
  | {
      readonly type: "add-workspace-indicator";
      readonly tabId: string;
      readonly workspaceId: string;
      readonly indicator: WorkspaceIndicator;
    }
  | {
      readonly type: "update-workspace-indicator";
      readonly tabId: string;
      readonly workspaceId: string;
      readonly indicator: WorkspaceIndicator;
    }
  | {
      readonly type: "set-workspace-indicator-enabled";
      readonly tabId: string;
      readonly workspaceId: string;
      readonly instanceId: string;
      readonly enabled: boolean;
    }
  | {
      readonly type: "remove-workspace-indicator";
      readonly tabId: string;
      readonly workspaceId: string;
      readonly instanceId: string;
    }
  | {
      readonly type: "remove-workspace";
      readonly tabId: string;
      readonly workspaceId: string;
    };

function createTab(tabNumber: number): WorkspaceTab {
  const id = `tab-${tabNumber}`;
  return {
    id,
    title: `Chart ${tabNumber}`,
    layoutSize: 1,
    slots: [{ id: `${id}-chart-1` }],
    nextWorkspaceNumber: 2,
  };
}

export function createInitialWorkspace(): WorkspaceState {
  return {
    tabs: [createTab(1)],
    activeTabId: "tab-1",
    nextTabNumber: 2,
  };
}

function incrementLayoutSize(layoutSize: LayoutSize): LayoutSize | undefined {
  switch (layoutSize) {
    case 1:
      return 2;
    case 2:
      return 3;
    case 3:
      return 4;
    case 4:
      return undefined;
  }
}

function decrementLayoutSize(layoutSize: LayoutSize): LayoutSize | undefined {
  switch (layoutSize) {
    case 4:
      return 3;
    case 3:
      return 2;
    case 2:
    case 1:
      return 1;
  }
}

function updateWorkspaceSlot(
  state: WorkspaceState,
  tabId: string,
  workspaceId: string,
  update: (slot: ChartSlot) => ChartSlot | undefined,
): WorkspaceState {
  const tabIndex = state.tabs.findIndex((tab) => tab.id === tabId);
  if (tabIndex === -1) return state;
  const current = state.tabs[tabIndex];
  if (current === undefined) return state;
  const workspaceIndex = current.slots.findIndex(
    (slot) => slot.id === workspaceId,
  );
  if (workspaceIndex === -1) return state;
  const currentSlot = current.slots[workspaceIndex];
  if (currentSlot === undefined) return state;
  const updatedSlot = update(currentSlot);
  if (updatedSlot === undefined || updatedSlot === currentSlot) return state;

  const slots = [...current.slots];
  slots[workspaceIndex] = updatedSlot;
  const tabs = [...state.tabs];
  tabs[tabIndex] = { ...current, slots };
  return { ...state, tabs };
}

export function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  switch (action.type) {
    case "add-tab": {
      const tab = createTab(state.nextTabNumber);
      return {
        tabs: [...state.tabs, tab],
        activeTabId: tab.id,
        nextTabNumber: state.nextTabNumber + 1,
      };
    }
    case "select-tab":
      if (
        action.tabId === state.activeTabId ||
        !state.tabs.some((tab) => tab.id === action.tabId)
      ) {
        return state;
      }
      return { ...state, activeTabId: action.tabId };
    case "close-tab": {
      const index = state.tabs.findIndex((tab) => tab.id === action.tabId);
      if (index === -1 || state.tabs.length === 1) return state;
      const tabs = state.tabs.filter((tab) => tab.id !== action.tabId);
      if (action.tabId !== state.activeTabId) return { ...state, tabs };
      const replacement = tabs[Math.min(index, tabs.length - 1)];
      if (replacement === undefined) return state;
      return { ...state, tabs, activeTabId: replacement.id };
    }
    case "add-workspace": {
      const index = state.tabs.findIndex((tab) => tab.id === action.tabId);
      if (index === -1) return state;
      const current = state.tabs[index];
      if (current === undefined) return state;
      const layoutSize = incrementLayoutSize(current.layoutSize);
      if (layoutSize === undefined) return state;
      const workspaceNumber = current.nextWorkspaceNumber;
      const template = [...current.slots]
        .reverse()
        .find((slot) => slot.persisted !== undefined)?.persisted;
      const newSlot: ChartSlot =
        template === undefined
          ? { id: `${current.id}-chart-${workspaceNumber}` }
          : {
              id: `${current.id}-chart-${workspaceNumber}`,
              persisted: {
                providerProfileId:
                  current.providerProfileId ?? template.providerProfileId,
                instrumentId: template.instrumentId,
                timeframeSeconds: template.timeframeSeconds,
                chartType: template.chartType,
                indicators: [],
              },
            };
      const updated = {
        ...current,
        layoutSize,
        persistedLayout: undefined,
        slots: [...current.slots, newSlot],
        nextWorkspaceNumber: workspaceNumber + 1,
      };
      const tabs = [...state.tabs];
      tabs[index] = updated;
      return { ...state, tabs };
    }
    case "configure-tab-provider": {
      const tabIndex = state.tabs.findIndex((tab) => tab.id === action.tabId);
      if (tabIndex === -1) return state;
      const current = state.tabs[tabIndex];
      if (current === undefined) return state;
      const slots = current.slots.map((slot) => ({
        ...slot,
        persisted:
          slot.persisted === undefined ||
          slot.persisted.instrumentId === "UNCONFIGURED"
            ? {
                providerProfileId: action.providerProfileId,
                instrumentId: action.instrumentId,
                timeframeSeconds: action.timeframeSeconds,
                chartType: "candlestick" as const,
                indicators: [],
              }
            : {
                ...slot.persisted,
                providerProfileId: action.providerProfileId,
                instrumentId: action.instrumentId,
                timeframeSeconds:
                  action.availableTimeframeSeconds === undefined ||
                  action.availableTimeframeSeconds.includes(
                    slot.persisted.timeframeSeconds,
                  )
                    ? slot.persisted.timeframeSeconds
                    : action.timeframeSeconds,
              },
      }));
      const tabs = [...state.tabs];
      tabs[tabIndex] = {
        ...current,
        providerProfileId: action.providerProfileId,
        slots,
      };
      return { ...state, tabs };
    }
    case "configure-workspace": {
      return updateWorkspaceSlot(
        state,
        action.tabId,
        action.workspaceId,
        (slot) => ({
          ...slot,
          persisted: action.persisted,
        }),
      );
    }
    case "add-workspace-indicator": {
      return updateWorkspaceSlot(
        state,
        action.tabId,
        action.workspaceId,
        (slot) => {
          if (slot.persisted === undefined) return undefined;
          if (
            slot.persisted.indicators.length >= maximumIndicatorsPerWorkspace ||
            slot.persisted.indicators.some(
              (indicator) =>
                indicator.instanceId === action.indicator.instanceId,
            )
          ) {
            return undefined;
          }
          return {
            ...slot,
            persisted: {
              ...slot.persisted,
              indicators: [...slot.persisted.indicators, action.indicator],
            },
          };
        },
      );
    }
    case "update-workspace-indicator": {
      return updateWorkspaceSlot(
        state,
        action.tabId,
        action.workspaceId,
        (slot) => {
          if (slot.persisted === undefined) return undefined;
          const indicatorIndex = slot.persisted.indicators.findIndex(
            (indicator) => indicator.instanceId === action.indicator.instanceId,
          );
          if (indicatorIndex === -1) return undefined;
          const indicators = [...slot.persisted.indicators];
          indicators[indicatorIndex] = action.indicator;
          return {
            ...slot,
            persisted: { ...slot.persisted, indicators },
          };
        },
      );
    }
    case "set-workspace-indicator-enabled": {
      return updateWorkspaceSlot(
        state,
        action.tabId,
        action.workspaceId,
        (slot) => {
          if (slot.persisted === undefined) return undefined;
          const indicatorIndex = slot.persisted.indicators.findIndex(
            (indicator) => indicator.instanceId === action.instanceId,
          );
          if (indicatorIndex === -1) return undefined;
          const currentIndicator = slot.persisted.indicators[indicatorIndex];
          if (
            currentIndicator === undefined ||
            currentIndicator.enabled === action.enabled
          ) {
            return undefined;
          }
          const indicators = [...slot.persisted.indicators];
          indicators[indicatorIndex] = {
            ...currentIndicator,
            enabled: action.enabled,
          };
          return {
            ...slot,
            persisted: { ...slot.persisted, indicators },
          };
        },
      );
    }
    case "remove-workspace-indicator": {
      return updateWorkspaceSlot(
        state,
        action.tabId,
        action.workspaceId,
        (slot) => {
          if (slot.persisted === undefined) return undefined;
          if (
            !slot.persisted.indicators.some(
              (indicator) => indicator.instanceId === action.instanceId,
            )
          ) {
            return undefined;
          }
          return {
            ...slot,
            persisted: {
              ...slot.persisted,
              indicators: slot.persisted.indicators.filter(
                (indicator) => indicator.instanceId !== action.instanceId,
              ),
            },
          };
        },
      );
    }
    case "remove-workspace": {
      const tabIndex = state.tabs.findIndex((tab) => tab.id === action.tabId);
      if (tabIndex === -1) return state;
      const current = state.tabs[tabIndex];
      if (current === undefined) return state;
      const workspaceIndex = current.slots.findIndex(
        (slot) => slot.id === action.workspaceId,
      );
      if (workspaceIndex === -1 || current.slots.length <= 1) return state;
      const layoutSize = decrementLayoutSize(current.layoutSize);
      if (layoutSize === undefined) return state;
      const updated = {
        ...current,
        layoutSize,
        persistedLayout: undefined,
        slots: current.slots.filter((slot) => slot.id !== action.workspaceId),
      };
      const tabs = [...state.tabs];
      tabs[tabIndex] = updated;
      return { ...state, tabs };
    }
  }
}

export interface WorkspaceStore {
  readonly getSnapshot: () => WorkspaceState;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispatch: (action: WorkspaceAction) => void;
}

export function createWorkspaceStore(
  initialState: WorkspaceState = createInitialWorkspace(),
): WorkspaceStore {
  let state = initialState;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: (): WorkspaceState => state,
    subscribe: (listener): (() => void) => {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
    dispatch: (action): void => {
      const next = workspaceReducer(state, action);
      if (next === state) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
  };
}
