import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  extends: ['docus'],
  runtimeConfig: {
    // Keycloak server-side secrets
    keycloak: {
      issuer: process.env.KEYCLOAK_ISSUER || '',
      clientId: process.env.KEYCLOAK_CLIENT_ID || 'workspace-docs',
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET || '',
      realm: process.env.KEYCLOAK_REALM || 'master',
    },
    public: {
      keycloak: {
        enabled: Boolean(process.env.NUXT_PUBLIC_KEYCLOAK_URL || process.env.KEYCLOAK_ISSUER),
        url: process.env.NUXT_PUBLIC_KEYCLOAK_URL || '',
        realm: process.env.NUXT_PUBLIC_KEYCLOAK_REALM || 'master',
        clientId: process.env.NUXT_PUBLIC_KEYCLOAK_CLIENT_ID || 'workspace-docs',
      }
    }
  },
  routeRules: {
    // Начало работы
    '/introduction': { redirect: '/nachalo-raboty/introduction' },
    '/obzor': { redirect: '/nachalo-raboty/obzor' },
    '/onboarding': { redirect: '/nachalo-raboty/onboarding' },
    '/onboarding/**': { redirect: '/nachalo-raboty/onboarding/**' },
    // Инструменты
    '/ii-platforma': { redirect: '/instrumenty/ii-platforma' },
    '/ii-platforma/**': { redirect: '/instrumenty/ii-platforma/**' },
    '/vayb-koding': { redirect: '/instrumenty/vayb-koding' },
    '/vayb-koding/**': { redirect: '/instrumenty/vayb-koding/**' },
    '/excel': { redirect: '/instrumenty/excel' },
    '/excel/**': { redirect: '/instrumenty/excel/**' },
    '/n8n': { redirect: '/instrumenty/n8n' },
    '/n8n/**': { redirect: '/instrumenty/n8n/**' },
    // Практики
    '/luchshie-praktiki': { redirect: '/praktiki' },
    '/luchshie-praktiki/**': { redirect: '/praktiki/**' },
    // Справочник
    '/spravochnik/faq': { redirect: '/faq' },
    '/spravochnik/faq/**': { redirect: '/faq' },
    '/modeli': { redirect: '/spravochnik/modeli' },
  },
  site: {
    name: 'База знаний Ареал Девелопмент'
  },
  css: ['~/assets/css/main.css', '~/assets/css/custom.css'],
  icon: {
    provider: 'server',
    serverBundle: {
      collections: ['heroicons', 'lucide', 'logos']
    }
  },
  app: {
    head: {
      link: [
        { rel: 'alternate', type: 'application/json', href: '/datapackage.json' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ]
    }
  },
  // Public Sans (Nuxt UI default) is served by Google; other providers only add
  // network lookups that time out behind restricted networks and stall SSR in dev.
  fonts: {
    providers: {
      bunny: false,
      fontshare: false,
      fontsource: false,
      adobe: false,
      npm: false
    }
  },
  experimental: {
    payloadExtraction: false
  },
  content: {
    highlight: {
      langs: ['yaml']
    }
  },
  // AREA-190: dark code theme. Nuxt UI defaults to material-theme-palenight (bluish,
  // clashes with the warm stone palette, comments 3.3:1). github-dark-default keeps
  // comments ≥ 5:1 on the code-block surface. Light/default themes are left as is.
  mdc: {
    highlight: {
      theme: {
        dark: 'github-dark-default'
      }
    }
  },
  docus: {
    assistant: {
      enabled: true,
      apiPath: '/api/assistant',
      mcpServer: '/mcp',
      model: 'anthropic/claude-haiku-5-5'
    }
  },
  vite: {
    server: {
      allowedHosts: true
    },
    build: {
      minify: 'esbuild',
      rollupOptions: {
        onwarn(warning, warn) {
          if (warning.code === 'INEFFECTIVE_DYNAMIC_IMPORT') return
          warn(warning)
        }
      }
    },
    optimizeDeps: {
      include: ['defu', 'ufo', 'pathe', '@vercel/oidc', 'ai', '@ai-sdk/vue']
    }
  },
  hooks: {
    'components:extend'(components) {
      const panel = components.find(c => c.name === 'AssistantPanel')
      if (panel) {
        panel.filePath = fileURLToPath(new URL('./components/AssistantPanel.vue', import.meta.url))
      }
      const comark = components.find(c => c.name === 'AssistantComark')
      if (comark) {
        comark.filePath = fileURLToPath(new URL('./components/AssistantComark.ts', import.meta.url))
      }
    }
  }
})
