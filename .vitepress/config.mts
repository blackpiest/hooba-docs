import { defineConfig, type DefaultTheme, type HeadConfig } from "vitepress";
import { buildLlmsFiles } from "./llms";

// Публичный репозиторий Hooba (то, что ставит install.sh).
const APP_REPO = "https://github.com/blackpiest/hooba-app";

// GitHub Pages без своего домена отдаёт сайт из подпапки (/<repo>/) — её передаёт deploy-workflow.
const base = process.env.DOCS_BASE || "/";

// Полный адрес сайта — для sitemap, canonical, hreflang и llms.txt. Без своего домена задать DOCS_SITE_URL.
const SITE_ROOT = (process.env.DOCS_SITE_URL || "https://docs.hooba.space").replace(/\/+$/, "") + base;

/** "en/start/install.md" → "en/start/install", "index.md" → "", "en/index.md" → "en/". */
const routeOf = (relativePath: string) => relativePath.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1");
/** Та же страница на другом языке: все страницы есть в обоих (правятся вместе). */
const pairOf = (route: string) => (route.startsWith("en/") ? { ru: route.slice(3), en: route } : { ru: route, en: `en/${route}` });
const markdownOf = (route: string) => `${SITE_ROOT}${route === "" || route.endsWith("/") ? `${route}index` : route}.md`;

function seoHead(relativePath: string, title: string, description: string): HeadConfig[] {
  const route = routeOf(relativePath);
  const { ru, en } = pairOf(route);
  const isEn = route.startsWith("en/");
  return [
    ["link", { rel: "canonical", href: SITE_ROOT + route }],
    ["link", { rel: "alternate", hreflang: "ru", href: SITE_ROOT + ru }],
    ["link", { rel: "alternate", hreflang: "en", href: SITE_ROOT + en }],
    ["link", { rel: "alternate", hreflang: "x-default", href: SITE_ROOT + ru }],
    // Чистый Markdown страницы и оглавление для LLM (собирает llms.ts).
    ["link", { rel: "alternate", type: "text/markdown", href: markdownOf(route) }],
    ["link", { rel: "alternate", type: "text/plain", title: "llms.txt", href: `${SITE_ROOT}${isEn ? "en/" : ""}llms.txt` }],
    ["meta", { property: "og:type", content: route === "" || route === "en/" ? "website" : "article" }],
    ["meta", { property: "og:site_name", content: "Hooba" }],
    ["meta", { property: "og:locale", content: isEn ? "en_US" : "ru_RU" }],
    ["meta", { property: "og:url", content: SITE_ROOT + route }],
    ["meta", { property: "og:title", content: title }],
    ["meta", { property: "og:description", content: description }],
    ["meta", { property: "og:image", content: `${SITE_ROOT}hooba-favicon.png` }],
  ];
}

const ruSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: "Установка",
    items: [
      { text: "Установка", link: "/start/install" },
      { text: "Что нужно", link: "/start/requirements" },
      { text: "Подключение к серверу", link: "/start/ssh" },
      { text: "Первый вход и владелец", link: "/start/first-setup" },
    ],
  },
  {
    text: "Обслуживание сервера",
    items: [
      { text: "Команда hooba", link: "/server/hooba-command" },
      { text: "Обновление и откат", link: "/server/update" },
      { text: "Резервные копии", link: "/server/backups" },
      { text: "Переезд на другой сервер", link: "/server/migration" },
      { text: "Адрес и сертификат", link: "/server/certificates" },
      { text: "Порты и брандмауэр", link: "/server/ports" },
      { text: "Место под картинки", link: "/server/storage" },
      { text: "Если что-то сломалось", link: "/server/troubleshooting" },
    ],
  },
  {
    text: "Управление сообществом",
    items: [
      { text: "Панель управления", link: "/community/admin-panel" },
      { text: "Кто что может", link: "/community/permissions" },
      { text: "Приглашения", link: "/community/invites" },
      { text: "Каналы", link: "/community/channels" },
      { text: "Роли", link: "/community/roles" },
      { text: "Модерация", link: "/community/moderation" },
      { text: "Жалобы", link: "/community/reports" },
      { text: "Аватар сервера и реакции", link: "/community/appearance" },
      { text: "Фильтр слов", link: "/community/word-filter" },
      { text: "Объявления", link: "/community/announcements" },
      { text: "Значки, титулы, испытания", link: "/community/cosmetics" },
    ],
  },
  {
    text: "Участникам",
    items: [{ text: "Как подключиться", link: "/community/joining" }],
  },
];

const enSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: "Installation",
    items: [
      { text: "Install", link: "/en/start/install" },
      { text: "Requirements", link: "/en/start/requirements" },
      { text: "Connecting to the server", link: "/en/start/ssh" },
      { text: "First login and owner", link: "/en/start/first-setup" },
    ],
  },
  {
    text: "Server maintenance",
    items: [
      { text: "The hooba command", link: "/en/server/hooba-command" },
      { text: "Update and rollback", link: "/en/server/update" },
      { text: "Backups", link: "/en/server/backups" },
      { text: "Moving to another server", link: "/en/server/migration" },
      { text: "Address and certificate", link: "/en/server/certificates" },
      { text: "Ports and firewall", link: "/en/server/ports" },
      { text: "Image storage", link: "/en/server/storage" },
      { text: "Troubleshooting", link: "/en/server/troubleshooting" },
    ],
  },
  {
    text: "Managing your community",
    items: [
      { text: "Control panel", link: "/en/community/admin-panel" },
      { text: "Who can do what", link: "/en/community/permissions" },
      { text: "Invites", link: "/en/community/invites" },
      { text: "Channels", link: "/en/community/channels" },
      { text: "Roles", link: "/en/community/roles" },
      { text: "Moderation", link: "/en/community/moderation" },
      { text: "Reports", link: "/en/community/reports" },
      { text: "Server avatar and reactions", link: "/en/community/appearance" },
      { text: "Word filter", link: "/en/community/word-filter" },
      { text: "Announcements", link: "/en/community/announcements" },
      { text: "Badges, titles, challenges", link: "/en/community/cosmetics" },
    ],
  },
  {
    text: "For members",
    items: [{ text: "How to join", link: "/en/community/joining" }],
  },
];

export default defineConfig({
  srcDir: "src",
  base,
  title: "Hooba",
  cleanUrls: true,
  lastUpdated: true,
  head: [["link", { rel: "icon", type: "image/png", href: `${base}hooba-favicon.png?v=2` }]],

  transformHead: ({ pageData, title, description }) =>
    pageData.isNotFound ? [] : seoHead(pageData.relativePath, title, description),

  // Страницы на двух языках — в sitemap с взаимными hreflang-ссылками; lastmod из git (lastUpdated).
  sitemap: {
    hostname: SITE_ROOT,
    transformItems: (items) =>
      items.map((item) => {
        const { ru, en } = pairOf(item.url);
        return { ...item, links: [{ lang: "ru", url: ru }, { lang: "en", url: en }, { lang: "x-default", url: ru }] };
      }),
  },

  buildEnd: (siteConfig) =>
    buildLlmsFiles(siteConfig, SITE_ROOT, [
      {
        lang: "ru",
        prefix: "",
        title: "Hooba — документация для владельцев сервера",
        summary:
          "Hooba — self-hosted мессенджер в духе Discord для одного сообщества: текстовые каналы, голос, демонстрация экрана, роли, реакции и оформление профилей. Документация объясняет, как поставить свой сервер Hooba на VPS, обслуживать его и управлять сообществом.",
        details: [
          "Сервер ставится на VPS с Linux (Ubuntu 22.04+ или Debian 12+) одной командой: `bash <(curl -Ls https://raw.githubusercontent.com/blackpiest/hooba-app/main/install.sh)`. После установки сервером управляет команда `hooba` (статус, обновление, откат, резервные копии, починка). Участники заходят в браузере или в приложении для компьютера (https://hooba.space) и регистрируются только по коду приглашения.",
          `Каждая страница доступна как Markdown: добавьте \`.md\` к адресу. Код сервера: ${APP_REPO}.`,
        ],
        sidebar: ruSidebar,
        otherLanguage: { heading: "English", text: "та же документация на английском", prefix: "en/" },
        containerLabels: { tip: "Совет", info: "Важно", warning: "Внимание", danger: "Осторожно", details: "Подробнее", note: "Заметка" },
        fullTitle: "вся документация на русском одним файлом",
      },
      {
        lang: "en",
        prefix: "en/",
        title: "Hooba — documentation for server owners",
        summary:
          "Hooba is a self-hosted, Discord-style messenger for a single community: text channels, voice, screen sharing, roles, reactions and profile cosmetics. This documentation explains how to install your own Hooba server on a VPS, maintain it and manage the community.",
        details: [
          "The server is installed on a Linux VPS (Ubuntu 22.04+ or Debian 12+) with one command: `bash <(curl -Ls https://raw.githubusercontent.com/blackpiest/hooba-app/main/install.sh)`. After installation, the server is managed with the `hooba` command (status, update, rollback, backups, repair). The installer, the `hooba` command and the Hooba interface itself are in Russian. Members join in the browser or in the desktop app (https://hooba.space) and can register only with an invite code.",
          `Every page is available as Markdown: append \`.md\` to its URL. Server code: ${APP_REPO}.`,
        ],
        sidebar: enSidebar,
        otherLanguage: { heading: "Русский", text: "the same documentation in Russian (the original)", prefix: "" },
        containerLabels: { tip: "Tip", info: "Note", warning: "Warning", danger: "Danger", details: "Details", note: "Note" },
        fullTitle: "the whole English documentation in one file",
      },
    ]),

  // Русский — в корне (адреса страниц не меняются), английский — в src/en/ (адреса /en/…).
  // Переключатель языка VitePress показывает сам и ведёт на ту же страницу другого языка.
  locales: {
    root: {
      label: "Русский",
      lang: "ru-RU",
      titleTemplate: ":title — для владельцев сервера Hooba",
      description: "Документация для владельцев сервера Hooba: как поднять свой сервер и управлять сообществом",
      themeConfig: {
        siteTitle: "Hooba · сервер",

        nav: [
          { text: "Установка", link: "/start/install", activeMatch: "/start/" },
          { text: "Обслуживание", link: "/server/hooba-command", activeMatch: "/server/" },
          { text: "Сообщество", link: "/community/admin-panel", activeMatch: "/community/" },
          { text: "Код сервера", link: APP_REPO },
        ],

        sidebar: ruSidebar,

        outline: { level: [2, 3], label: "На этой странице" },
        docFooter: { prev: "Назад", next: "Дальше" },
        lastUpdated: { text: "Обновлено" },
        darkModeSwitchLabel: "Тема",
        lightModeSwitchTitle: "Светлая тема",
        darkModeSwitchTitle: "Тёмная тема",
        sidebarMenuLabel: "Меню",
        returnToTopLabel: "Наверх",
        langMenuLabel: "Язык",
        notFound: {
          title: "Страница не найдена",
          quote: "Возможно, её переименовали. Загляните в меню слева или воспользуйтесь поиском.",
          linkText: "На главную",
        },
      },
    },

    en: {
      label: "English",
      lang: "en-US",
      titleTemplate: ":title — for Hooba server owners",
      description: "Documentation for Hooba server owners: how to run your own server and manage your community",
      themeConfig: {
        siteTitle: "Hooba · server",

        nav: [
          { text: "Install", link: "/en/start/install", activeMatch: "/en/start/" },
          { text: "Maintenance", link: "/en/server/hooba-command", activeMatch: "/en/server/" },
          { text: "Community", link: "/en/community/admin-panel", activeMatch: "/en/community/" },
          { text: "Server code", link: APP_REPO },
        ],

        sidebar: enSidebar,

        outline: { level: [2, 3] },
        notFound: {
          title: "Page not found",
          quote: "It may have been renamed. Check the menu on the left or use the search.",
          linkText: "Back to home",
        },
      },
    },
  },

  themeConfig: {
    logo: "/hooba-favicon-transparent.png",

    search: {
      provider: "local",
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: "Поиск", buttonAriaLabel: "Поиск" },
              modal: {
                displayDetails: "Подробнее",
                resetButtonTitle: "Сбросить",
                backButtonTitle: "Закрыть",
                noResultsText: "Ничего не найдено по запросу",
                footer: { selectText: "открыть", navigateText: "выбрать", closeText: "закрыть" },
              },
            },
          },
        },
      },
    },

    socialLinks: [{ icon: "github", link: APP_REPO }],
  },
});
