import { fileURLToPath } from 'node:url'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // Browser tests disable SSR so Playwright can intercept the deterministic API fixtures.
  // Normal development and production builds keep SSR enabled.
  ssr: process.env.NUXT_TEST_MODE !== 'true',
  devtools: { enabled: process.env.NUXT_TEST_MODE !== 'true' },

  runtimeConfig: {
    // Sign-in for the admin tools through the auth server. Off until a client ID, client secret and a session
    // secret of at least 32 characters are set (NUXT_AUTH_CLIENT_ID and so on).
    auth: {
      issuer: 'https://auth.mh-home.net/api/auth',
      clientId: '',
      clientSecret: '',
      sessionSecret: '',
      // The backend's identifier at the auth server. Tokens are issued for it.
      resource: 'https://3b-meals.mh-home.net',
      // Where visitors open this app.
      appUrl: 'https://meals.mh-home.net',
    },
    public: {
      // Set NUXT_PUBLIC_WEB_UI_DISABLED=true to replace the UI with a notice (NUXT_PUBLIC_WEB_UI_DISABLED_MESSAGE).
      webUiDisabled: false,
      // Set NUXT_PUBLIC_WEB_UI_DISABLED_BYPASS=true to let visitors click a falling emoji to open the site anyway.
      webUiDisabledBypass: false,
      webUiDisabledMessage: 'Die Web-Oberfläche ist derzeit deaktiviert.',
      apiBaseUrl: 'https://3b-meals.mh-home.net',
      turnstileSiteKey: '0x4AAAAAADqKcwY5vdT51caz' // Default sitekey, overridden by NUXT_PUBLIC_TURNSTILE_SITE_KEY env variable at runtime
    }
  },

  routeRules: {
    '/': { headers: { 'cache-control': 'private, no-store' } },
    '/__image/**': { headers: { 'cache-control': 'private, no-store' } },
    '/api/meal-plan-image': {
      cors: true,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, HEAD, OPTIONS',
        'access-control-allow-headers': 'x-verification-code, content-type',
        'access-control-expose-headers': 'Content-Disposition, Server-Timing, X-Meal-Plan-Image-Request',
        'cross-origin-resource-policy': 'cross-origin',
      },
    },
    '/icons/**': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
    '/meal_placeholder.webp': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
    '/logo.svg': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
    '/icon.svg': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
    '/icon.png': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
    '/ic_ai.svg': { headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } },
  },

  nitro: {
    // Lets the meal plan image renderer read static icons without an HTTP round trip (not served by event.fetch in dev).
    serverAssets: [{ baseName: 'static', dir: fileURLToPath(new URL('./public', import.meta.url)) }],
  },

  future: {
    compatibilityVersion: 4
  },

  components: [
    { path: '~/components', pathPrefix: false },
  ],

  modules: [
    '@nuxt/eslint',
    '@varlet/nuxt',
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
    '@nuxtjs/plausible'
  ],

  plausible: {
    apiHost: 'https://insights.matix-media.net'
  },

  css: [
    '~/assets/css/theme.css'
  ],

  app: {
    head: {
      title: 'OG Meals',
      script: [
        {
          // Runs synchronously before first paint to avoid flash of wrong theme
          innerHTML: `(function(){try{var dark=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.setAttribute('var-theme',dark?'dark':'light');}catch(e){}})();`
        }
      ],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#FFFBFF', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#201A19', media: '(prefers-color-scheme: dark)' },
        { name: 'description', content: 'Der inoffizielle Speiseplan für die Otto Group Kantinen.' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: 'OG Meals' },
        { name: 'mobile-web-app-capable', content: 'yes' }
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico?v=5', sizes: '48x48' },
        { rel: 'icon', href: '/icon.svg?v=5', sizes: 'any', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon-180x180.png?v=5' }
      ]
    }
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'OG Meals',
      short_name: 'OG Meals',
      description: 'Der inoffizielle Speiseplan für die Otto Group Kantinen.',
      lang: 'de',
      // Installed PWAs take the Android navigation bar color from the manifest, and it can't follow
      // light/dark mode, so use a neutral mid-tone that works with both themes.
      theme_color: '#857B7A',
      background_color: '#201A19',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      scope: '/',
      icons: [
        { src: 'pwa-64x64.png?v=5', sizes: '64x64', type: 'image/png', purpose: 'any' },
        { src: 'pwa-192x192.png?v=5', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'pwa-512x512.png?v=5', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'pwa-1024x1024.png?v=5', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
        { src: 'maskable-icon-512x512.png?v=5', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: 'maskable-icon-1024x1024.png?v=5', sizes: '1024x1024', type: 'image/png', purpose: 'maskable' },
        { src: 'monochrome-icon-512x512.png?v=1', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
        { src: 'monochrome-icon-1024x1024.png?v=1', sizes: '1024x1024', type: 'image/png', purpose: 'monochrome' }
      ]
    },
    workbox: {
      // No precaching, no runtime caching: app requires network.
      // The service worker exists only to satisfy PWA install criteria.
      globPatterns: [],
      navigateFallback: null,
      cleanupOutdatedCaches: true,
      skipWaiting: true,
      clientsClaim: true,
      runtimeCaching: []
    },
    client: {
      installPrompt: true,
      // Re-check for a new service worker every hour while the app is open.
      periodicSyncForUpdates: 3600
    },
    devOptions: {
      enabled: false
    }
  }
})
