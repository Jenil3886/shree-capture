import {
  useEffect,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { requestJson } from '../studio/request';
import {
  parsePublicContact,
  validBackup,
  type BackupContact,
  ContactContext,
  type BusinessContact,
} from './businessContact';

export default function ContactProvider({ children }: { children: ReactNode }) {
  const [contact, setContact] = useState<BusinessContact>();
  const [fallback, setFallback] = useState(false);
  const backup = useRef<BackupContact | undefined>(undefined);
  const lastAttempt = useRef(0);
  const request = useRef<AbortController | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(() => {
    lastAttempt.current = Date.now();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    void requestJson<BusinessContact>(
      '/enquiries/contact',
      { signal, cache: 'no-store' },
      { anonymous: true, timeout: 3500 },
    )
      .then((value) => {
        if (signal.aborted) return;
        const confirmed = parsePublicContact(value);
        backup.current = confirmed.backup;
        setFallback(false);
        setContact(confirmed);
      })
      .catch(() => {
        if (signal.aborted) return;
        const available = validBackup(backup.current);
        setFallback(true);
        setContact(
          available && { calling: available.calling, email: available.email },
        );
      })
      .finally(() => {
        if (!signal.aborted) {
          request.current = null;
          setRefreshing(false);
        }
      });
  }, []);
  useEffect(() => {
    // Start after the initial document so the hero does not wait for contact data.
    let startTimer: number | undefined;
    const start = () => {
      startTimer = window.setTimeout(() => {
        if (!request.current && !lastAttempt.current) refresh();
      }, 0);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    const onFocus = () => {
      if (
        document.readyState === 'complete' &&
        !request.current &&
        Date.now() - lastAttempt.current >= 15_000
      )
        refresh();
    };
    window.addEventListener('online', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearTimeout(startTimer);
      request.current?.abort();
      request.current = null;
      lastAttempt.current = 0;
      window.removeEventListener('load', start);
      window.removeEventListener('online', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);
  useEffect(() => {
    if (!fallback || !contact || !backup.current) return;
    const expires = Date.parse(backup.current.expiresAt);
    const timer = window.setTimeout(
      () => setContact(undefined),
      Math.min(2_147_483_647, Math.max(0, expires - Date.now())),
    );
    return () => window.clearTimeout(timer);
  }, [fallback, contact]);

  function refreshAfterSubmission() {
    // Never offer an old destination while confirming the current Owner preference.
    setRefreshing(true);
    refresh();
  }
  return (
    <ContactContext.Provider
      value={{ contact, refresh: refreshAfterSubmission, refreshing, fallback }}
    >
      {children}
    </ContactContext.Provider>
  );
}
