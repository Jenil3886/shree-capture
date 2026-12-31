const productionOrigin = 'https://shreecapture.onrender.com';

export function resolveSiteSeo(env: Record<string, string | undefined>) {
  const { RENDER_EXTERNAL_HOSTNAME: hostname, VITE_SITE_ENV: target } = env;
  if (target && target !== 'production' && target !== 'staging') {
    throw new Error('VITE_SITE_ENV must be production or staging.');
  }

  const isPullRequest = env.IS_PULL_REQUEST === 'true';
  const isProduction = hostname
    ? hostname === new URL(productionOrigin).hostname
    : target === 'production';
  if (
    !isPullRequest &&
    hostname &&
    target &&
    (target === 'production') !== isProduction
  ) {
    throw new Error(
      'VITE_SITE_ENV conflicts with the Render website hostname.',
    );
  }
  if (
    (hostname || target) &&
    env.VITE_SITE_URL &&
    env.VITE_SITE_URL.replace(/\/$/, '') !== productionOrigin
  ) {
    throw new Error(
      'VITE_SITE_URL must be ' +
        productionOrigin +
        ' on every public website build.',
    );
  }

  // The website and API deploy separately. A bare Render origin would send
  // /photos and /packages to missing routes, even with a correct canonical.
  if (
    env.VITE_PUBLIC_FALLBACK_CALLING &&
    !/^[1-9]\d{7,14}$/.test(env.VITE_PUBLIC_FALLBACK_CALLING)
  )
    throw new Error(
      'VITE_PUBLIC_FALLBACK_CALLING must contain international digits only.',
    );
  if (
    env.VITE_PUBLIC_FALLBACK_EMAIL &&
    !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
      env.VITE_PUBLIC_FALLBACK_EMAIL,
    )
  )
    throw new Error('Invalid VITE_PUBLIC_FALLBACK_EMAIL.');
  const apiBase = env.VITE_API_BASE_URL?.replace(/\/+$/, '');
  if (apiBase && apiBase !== '/api' && !apiBase.endsWith('/api')) {
    throw new Error('VITE_API_BASE_URL must include the /api path.');
  }

  if (hostname && !isPullRequest) {
    const expected = isProduction
      ? 'https://shreecapture-api.onrender.com/api'
      : 'https://shree-capture-api.onrender.com/api';
    if (apiBase !== expected)
      throw new Error(
        'VITE_API_BASE_URL conflicts with the Render website hostname.',
      );
  }
  return {
    origin: productionOrigin,
    indexable: isProduction && !isPullRequest,
  };
}
