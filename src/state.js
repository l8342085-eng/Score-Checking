import fs from "node:fs/promises";

import { ensureLocalDirs, statePath } from "./paths.js";

const DEFAULT_STATE = {
  baseline: null,
  checks: [],
  notifications: [],
  email: {
    lastTestAt: null,
    lastError: null
  },
  login: {
    lastOpenedAt: null,
    lastSuccessfulCheckAt: null,
    lastExpiredAt: null,
    lastExpiredNoticeAt: null
  },
  schedule: {
    installed: false,
    lastUpdatedAt: null
  },
  lastCheck: null,
  configSavedAt: null
};

export async function loadState(filePath = statePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return mergeDefaults(JSON.parse(raw));
  } catch (error) {
    if (error.code === "ENOENT") return structuredClone(DEFAULT_STATE);
    throw error;
  }
}

export async function saveState(state, filePath = statePath) {
  await ensureLocalDirs();
  await fs.writeFile(filePath, `${JSON.stringify(mergeDefaults(state), null, 2)}\n`, "utf8");
}

export function addCheck(state, check) {
  return {
    ...state,
    checks: [check, ...(state.checks || [])].slice(0, 20),
    lastCheck: check
  };
}

export function addNotifications(state, notifications) {
  if (!notifications.length) return state;
  return {
    ...state,
    notifications: [...notifications, ...(state.notifications || [])].slice(0, 50)
  };
}

export function markLoginOpened(state, at = new Date().toISOString()) {
  const next = mergeDefaults(state);
  return {
    ...next,
    login: {
      ...next.login,
      lastOpenedAt: at
    }
  };
}

export function markLoginCheckSuccess(state, at = new Date().toISOString()) {
  const next = mergeDefaults(state);
  return {
    ...next,
    login: {
      ...next.login,
      lastSuccessfulCheckAt: at
    }
  };
}

export function markLoginExpired(state, at = new Date().toISOString()) {
  const next = mergeDefaults(state);
  return {
    ...next,
    login: {
      ...next.login,
      lastExpiredAt: at
    }
  };
}

export function resetBaseline(state, at = new Date().toISOString()) {
  return addCheck(
    {
      ...state,
      baseline: null,
      notifications: []
    },
    {
      status: "baseline-reset",
      startedAt: at,
      finishedAt: at,
      recordsCount: 0,
      newScoresCount: 0
    }
  );
}

function mergeDefaults(state) {
  return {
    ...structuredClone(DEFAULT_STATE),
    ...state,
    email: { ...DEFAULT_STATE.email, ...(state?.email || {}) },
    login: { ...DEFAULT_STATE.login, ...(state?.login || {}) },
    schedule: { ...DEFAULT_STATE.schedule, ...(state?.schedule || {}) }
  };
}
