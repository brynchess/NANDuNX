// The only place that knows whether the UI talks to Tauri or to the local
// HTTP server. Views receive the same structures from both.

export const isDesktop = '__TAURI_INTERNALS__' in window;

export const IN_PLACE = 'expand_user_in_place';
export const RESTORE = 'restore';
export const RESTORE_AND_EXPAND = 'restore_and_expand_user';

/** `key` names a catalog message; without it the text comes from the backend. */
export class UiError extends Error {
  constructor(message, key = null) {
    super(message);
    this.key = key;
  }
}

async function invoke(command, args) {
  const { invoke: call } = await import('@tauri-apps/api/core');
  try {
    return await call(command, args);
  } catch (error) {
    throw new UiError(typeof error === 'string' ? error : String(error?.message ?? error));
  }
}

async function http(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new UiError('', 'errors.offline');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new UiError(data?.error ?? '', data?.error ? null : 'errors.request');
  return data;
}

function operationRequest(job) {
  if (job.mode === IN_PLACE) return { keysetId: job.keyset.id, targetPath: job.targetPath };
  return {
    mode: job.mode,
    backupId: job.backup.id,
    keysetId: job.keyset?.id ?? null,
    boot0Id: job.boot0?.id ?? null,
    boot1Id: job.boot1?.id ?? null,
    targetPath: job.targetPath,
  };
}

export const loadStatus = () => (isDesktop ? invoke('status') : http('/status'));

export const loadDevices = () => (isDesktop ? invoke('list_desktop_block_devices') : http('/devices'));

/** Read-only: validates the files, the keys, the device and the whole plan. */
export function check(job) {
  const inPlace = job.mode === IN_PLACE;
  const body = operationRequest(job);
  if (isDesktop) return invoke(inPlace ? 'preflight_desktop_in_place_operation' : 'preflight_desktop_operation', body);
  return http(inPlace ? '/operations/in-place/preflight' : '/operations/preflight', { method: 'POST', body });
}

/**
 * Starts writing. BOOT0/BOOT1 only take part in the check: the engine never
 * writes them, so they are left out of the write request.
 */
export function start(job, typedConfirmation) {
  const inPlace = job.mode === IN_PLACE;
  const body = { ...operationRequest({ ...job, boot0: null, boot1: null }), typedConfirmation };
  if (isDesktop) return invoke(inPlace ? 'start_desktop_in_place_expansion' : 'start_desktop_restore', body);
  return http(inPlace ? '/operations/in-place' : '/operations/restore', { method: 'POST', body });
}

export const operationStatus = (id) => (
  isDesktop ? invoke('desktop_operation_status', { id }) : http(`/operations/${id}`));

export const cancelOperation = (id) => (
  isDesktop ? invoke('cancel_desktop_operation', { id }) : http(`/operations/${id}/cancel`, { method: 'POST' }));

const fileName = (path) => path.split(/[\\/]/).pop();

/** Resolves to `null` when the user closes the system dialog. */
export async function pickDesktopFile(kind) {
  let path;
  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    path = await open({ multiple: false, directory: false });
  } catch (error) {
    throw new UiError(String(error?.message ?? error));
  }
  if (!path) return null;
  const receipt = await invoke('register_desktop_artifact', { path, kind });
  return { ...receipt, name: fileName(path), parts: 1 };
}

function sendPart(url, file) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url);
    request.responseType = 'json';
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.onerror = () => reject(new UiError('', 'errors.uploadInterrupted'));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new UiError(request.response?.error ?? '', request.response?.error ? null : 'errors.upload'));
    };
    request.send(file);
  });
}

/** Sends the parts one after another and reports bytes the server has stored. */
export async function uploadFiles(kind, fileList, onProgress) {
  const files = [...fileList].sort((left, right) => (
    left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' })));
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const session = await http('/uploads', {
    method: 'POST', body: { kind, partCount: files.length, totalBytes: total },
  });

  let active = true;
  let timer;
  const poll = async () => {
    // A missed poll is harmless: failed parts reject their own request.
    const state = await http(`/uploads/${session.id}`).catch(() => null);
    if (!active) return;
    if (state) onProgress({ received: state.received_bytes, total, part: Math.min(state.received_parts + 1, files.length), parts: files.length });
    timer = window.setTimeout(poll, 500);
  };
  onProgress({ received: 0, total, part: 1, parts: files.length });
  poll();
  try {
    for (const [index, file] of files.entries()) {
      await sendPart(`/api/v1/uploads/${session.id}/parts/${index}`, file);
    }
    const receipt = await http(`/uploads/${session.id}/complete`, { method: 'POST' });
    return { ...receipt, name: files[0].name, parts: files.length };
  } finally {
    active = false;
    window.clearTimeout(timer);
  }
}

export async function controlWindow(action) {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow()[action]();
}
