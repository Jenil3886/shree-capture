import { useLocation } from 'react-router-dom';
import { portfolioEditorBase } from './deployment';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SavedPhoto } from '../../data/photoPlacements';
import { readWithRetry, studioApi, type StudioSession } from './api';
import { StudioContext, type StudioState } from './studioContext';
import { isSessionIdentity, useSession } from './useSession';
import { useSiteContent } from '../../cms/content';

const publicPhotoFreshnessMs = 60_000;

function isPortfolioSession(value: unknown): value is StudioSession {
  return (
    isSessionIdentity(value) &&
    (value.role === 'owner' || value.role === 'portfolio-editor')
  );
}

export default function StudioProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<StudioState['photos']>({});
  const { preview } = useSiteContent();
  const lastPublicPhotoRead = useRef(0);
  const { search, pathname } = useLocation();
  const packagesPage = /^\/packages(?:\/|$)/.test(pathname);
  const wantsEditor = new URLSearchParams(search).get('edit') === '1';
  // Stay signed in when a standalone editor switches to preview mode.
  // Ordinary visitors never need a protected session probe.
  const [editorActive, setEditorActive] = useState(wantsEditor);
  const [editing, setEditingMode] = useState(wantsEditor);
  function setEditing(value: boolean) {
    if (value) setEditorActive(true);
    setEditingMode(value);
  }
  const editorRoute = pathname.replace(/\/+$/, '') === '/studio/login';
  const { session, status, refresh, update } = useSession(
    '/studio/session',
    isPortfolioSession,
    !portfolioEditorBase &&
      !packagesPage &&
      (import.meta.env.BASE_URL !== '/' ||
        editorRoute ||
        editorActive ||
        wantsEditor),
  );
  const authenticated = !packagesPage && status === 'authenticated';
  const sessionKey = session
    ? [session.email, session.role, session.expiresAt].join(':')
    : '';
  function updateSession(value: StudioSession | null) {
    setEditorActive(Boolean(value));
    if (!value) setEditing(false);
    update(value);
  }

  useEffect(() => {
    if (packagesPage || preview) return;
    const controller = new AbortController();
    const { signal } = controller;
    const isPublicWebsite = import.meta.env.BASE_URL === '/';
    let pending = false;
    const load = (force = false) => {
      if (
        signal.aborted ||
        pending ||
        (!force &&
          isPublicWebsite &&
          Date.now() - lastPublicPhotoRead.current < publicPhotoFreshnessMs)
      )
        return;
      pending = true;
      void readWithRetry(
        () => studioApi<SavedPhoto[]>('/photos', { signal }),
        signal,
      )
        .then((placements) => {
          if (controller.signal.aborted || !Array.isArray(placements)) return;
          if (isPublicWebsite) lastPublicPhotoRead.current = Date.now();
          setPhotos((current) => {
            let next = current;
            for (const photo of placements) {
              if ((next[photo.id]?.revision ?? -1) < photo.revision) {
                if (next === current) next = { ...current };
                next[photo.id] = photo;
              }
            }
            return next;
          });
        })
        .catch(() => {
          // Bundled photos remain available if the API is offline.
        })
        .finally(() => {
          pending = false;
        });
    };
    const initialRead = () => load();
    const onReconnect = () => load(true);
    if (!isPublicWebsite || document.readyState === 'complete')
      queueMicrotask(initialRead);
    else window.addEventListener('load', initialRead, { once: true });
    window.addEventListener('online', onReconnect);
    return () => {
      window.removeEventListener('load', initialRead);
      window.removeEventListener('online', onReconnect);
      controller.abort();
    };
  }, [packagesPage, preview]);

  async function savePhoto(id: string, data: FormData) {
    if (!authenticated) throw new Error('Verify Studio access before saving.');
    const saved = await studioApi<SavedPhoto>(
      `/photos/${encodeURIComponent(id)}`,
      { method: 'PUT', body: data },
    );
    setPhotos((previous) => ({ ...previous, [id]: saved }));
  }

  return (
    <StudioContext.Provider
      value={{
        photos,
        authenticated,
        editing: authenticated && editing,
        setEditing,
        setSession: updateSession,
        sessionKey,
        sessionStatus: status,
        editingRequested: editing,
        refreshSession: refresh,
        savePhoto,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}
