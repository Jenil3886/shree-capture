import {
  useEffect,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { requestJson } from '../studio/request';
import {
  outageContact,
  ContactContext,
  type BusinessContact,
} from './businessContact';

export default function ContactProvider({ children }: { children: ReactNode }) {
  const [contact, setContact] = useState<BusinessContact>();
  const request = useRef<AbortController | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(() => {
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
        const phone = /^[1-9]\d{7,14}$/;
        if (
          typeof value.calling !== 'string' ||
          typeof value.whatsapp !== 'string' ||
          typeof value.email !== 'string' ||
          !phone.test(value.calling) ||
          !phone.test(value.whatsapp) ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email) ||
          (value.template !== undefined && typeof value.template !== 'string')
        )
          throw Error('Invalid contact');
        // Accept only the public fields. Missing template means follow-up is off.
        const { calling, email, whatsapp, template } = value;
        setContact({
          calling,
          email,
          ...(template?.trim() && { whatsapp, template }),
        });
      })
      .catch(() => {
        if (!signal.aborted) setContact(outageContact);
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
    if (document.readyState === 'complete') refresh();
    else window.addEventListener('load', refresh, { once: true });
    window.addEventListener('online', refresh);
    const onFocus = () => {
      if (document.readyState === 'complete' && !request.current) refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      request.current?.abort();
      window.removeEventListener('load', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);
  function refreshAfterSubmission() {
    // Never offer an old destination while confirming the current Owner preference.
    setRefreshing(true);
    refresh();
  }
  return (
    <ContactContext.Provider
      value={{ contact, refresh: refreshAfterSubmission, refreshing }}
    >
      {children}
    </ContactContext.Provider>
  );
}
