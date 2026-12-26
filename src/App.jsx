import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IN_PLACE, RESTORE_AND_EXPAND, cancelOperation, check, isDesktop, loadDevices, loadStatus, operationStatus, start,
} from './api.js';
import Header from './components/Header.jsx';
import LogDialog from './components/LogDialog.jsx';
import { translateBackendMessage } from './errors.js';
import { formatBytes } from './format.js';
import { initialLocale, locales, rememberLocale, translate } from './i18n.js';
import Review from './views/Review.jsx';
import Setup from './views/Setup.jsx';
import Write from './views/Write.jsx';

const POLL_MS = 750;
const LOG_LIMIT = 100;
const EMPTY_JOB = { mode: RESTORE_AND_EXPAND, backup: null, keyset: null, boot0: null, boot1: null, targetPath: '' };

export default function App() {
  const [locale, setLocale] = useState(initialLocale);
  const [runtime, setRuntime] = useState(null);
  const [job, setJob] = useState(EMPTY_JOB);
  const [devices, setDevices] = useState({ devices: [], loading: true, error: null });
  const [pending, setPending] = useState(null); // 'check' | 'start'
  const [report, setReport] = useState(null);
  const [operation, setOperation] = useState(null);
  const [error, setError] = useState(null);
  const [connectionLost, setConnectionLost] = useState(false);
  const [log, setLog] = useState([]);
  const [logOpen, setLogOpen] = useState(false);
  const main = useRef(null);

  const { intl } = locales[locale];
  const t = useMemo(() => (key, values) => translate(locale, key, values), [locale]);
  const format = (value) => formatBytes(value, intl);
  // Accepts a UiError or a failed operation status ({ error }).
  const describeError = (failure) => (
    failure.key ? t(failure.key) : translateBackendMessage(locale, failure.message ?? failure.error));

  const state = operation?.status.state;
  const running = state === 'running';
  const step = operation ? 'write' : report ? 'review' : 'setup';
  const customWindow = isDesktop && (runtime ? runtime.edition === 'windows' : navigator.platform.startsWith('Win'));

  const record = useCallback((key, tone = 'info', failure = null) => {
    setLog((entries) => [...entries, { id: (entries.at(-1)?.id ?? 0) + 1, time: new Date(), key, tone, error: failure }].slice(-LOG_LIMIT));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    rememberLocale(locale);
  }, [locale]);

  const refreshDevices = useCallback(async () => {
    setDevices((current) => ({ ...current, loading: true, error: null }));
    try {
      const list = await loadDevices();
      setDevices({ devices: list, loading: false, error: null });
      setJob((current) => (
        list.some((device) => device.path === current.targetPath && !device.is_read_only) ? current : { ...current, targetPath: '' }));
    } catch (failure) {
      setDevices({ devices: [], loading: false, error: failure });
      setJob((current) => ({ ...current, targetPath: '' }));
    }
  }, []);

  useEffect(() => {
    loadStatus().then(setRuntime).catch(() => { /* The device list reports a missing backend. */ });
    refreshDevices();
  }, [refreshDevices]);

  useEffect(() => {
    document.documentElement.classList.toggle('mica', customWindow && runtime?.mica_enabled === true);
  }, [customWindow, runtime]);

  // A new screen starts at the top, with focus on its heading.
  const screen = `${step}/${state ?? ''}`;
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    main.current.querySelector('.content').scrollTop = 0;
    main.current.querySelector('h1').focus({ preventScroll: true });
  }, [screen]);

  useEffect(() => {
    if (!running) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  useEffect(() => {
    if (!running) return undefined;
    let active = true;
    let timer;
    const poll = async () => {
      try {
        const next = await operationStatus(operation.id);
        if (!active) return;
        setOperation(next);
        setConnectionLost(false);
      } catch {
        if (active) setConnectionLost(true);
      }
      if (active) timer = window.setTimeout(poll, POLL_MS);
    };
    timer = window.setTimeout(poll, POLL_MS);
    return () => { active = false; window.clearTimeout(timer); };
  }, [operation?.id, running]);

  const phase = operation?.status.progress?.phase;
  useEffect(() => { if (phase) record(`phase.${phase}`); }, [phase, record]);
  useEffect(() => {
    if (state === 'failed') record('log.failed', 'error', operation.status);
    if (state === 'finished') {
      const completed = operation.status.report.status === 'completed';
      record(completed ? 'log.completed' : 'log.cancelled', completed ? 'success' : 'info');
    }
  }, [state, record]);

  function changeJob(change) {
    setError(null);
    setJob((current) => ({ ...current, ...change }));
  }

  // The check never sees files that the chosen mode does not use.
  const request = job.mode === IN_PLACE ? { ...job, backup: null, boot0: null, boot1: null } : job;

  async function runCheck() {
    setOperation(null);
    setReport(null);
    setError(null);
    setPending('check');
    record('log.checkStarted');
    try {
      setReport(await check(request));
      record('log.checkPassed', 'success');
    } catch (failure) {
      setError(failure);
      record('log.checkFailed', 'error', failure);
    } finally {
      setPending(null);
    }
  }

  async function runStart(typedPath) {
    setError(null);
    setConnectionLost(false);
    setPending('start');
    record('log.startRequested');
    try {
      setOperation(await start(request, typedPath));
      record('log.started');
    } catch (failure) {
      setError(failure);
      record('log.startFailed', 'error', failure);
    } finally {
      setPending(null);
    }
  }

  async function runCancel() {
    record('log.cancelRequested');
    try {
      setOperation(await cancelOperation(operation.id));
    } catch {
      setConnectionLost(true);
    }
  }

  async function checkAgain() {
    setOperation(null);
    setReport(null);
    // The write changed the device, so its previous description is outdated.
    await refreshDevices();
    await runCheck();
  }

  function backToSetup() {
    setOperation(null);
    setReport(null);
    setError(null);
    refreshDevices();
  }

  const shared = { format, describeError, intl, t };
  return (
    <div className="app">
      <Header step={step} locale={locale} onLocale={setLocale} onLog={() => setLogOpen(true)} customWindow={customWindow} locked={running || pending !== null} t={t} />
      <main ref={main}>
        {step === 'setup' && <Setup job={job} onJob={changeJob} devices={{ ...devices, onRefresh: refreshDevices }} onCheck={runCheck} checking={pending === 'check'} error={error} {...shared} />}
        {step === 'review' && <Review mode={job.mode} report={report} onBack={backToSetup} onStart={runStart} starting={pending === 'start'} error={error} {...shared} />}
        {step === 'write' && <Write mode={job.mode} report={report} operation={operation} connectionLost={connectionLost} onCancel={runCancel} onAgain={checkAgain} onNew={backToSetup} {...shared} />}
      </main>
      <LogDialog open={logOpen} onClose={() => setLogOpen(false)} entries={log} runtime={runtime} {...shared} />
    </div>
  );
}
