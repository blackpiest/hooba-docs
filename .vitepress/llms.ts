// Файлы для LLM и поисковых роботов, собираются после сборки сайта (buildEnd):
//   /llms.txt, /en/llms.txt                — оглавление по стандарту llmstxt.org (заголовок, суть, ссылки с описаниями);
//   /llms-full.txt, /en/llms-full.txt      — вся документация языка одним файлом;
//   /<страница>.md                         — чистый Markdown каждой страницы рядом с HTML;
//   /robots.txt                            — ссылка на sitemap.xml.
// Порядок страниц и названия разделов берутся из сайдбара, описания — из `description` во frontmatter.
import fs from "node:fs";
import path from "node:path";
import type { DefaultTheme, SiteConfig } from "vitepress";

type Lang = "ru" | "en";

export interface LlmsLocale {
  lang: Lang;
  /** Префикс адресов: "" для русского, "en/" для английского. */
  prefix: "" | "en/";
  title: string;
  summary: string;
  /** Абзацы после summary: что это за продукт и как устроена документация. */
  details: string[];
  sidebar: DefaultTheme.SidebarItem[];
  /** Заголовок раздела со ссылками на ту же документацию на другом языке. */
  otherLanguage: { heading: string; text: string; prefix: "" | "en/" };
  /** Подписи блоков `::: tip` и т. п. без своего заголовка. */
  containerLabels: Record<string, string>;
  fullTitle: string;
}

interface Page {
  /** Адрес без base и расширения: "start/install", "" — главная. */
  route: string;
  title: string;
  description: string;
  body: string;
}

const CONTAINER_RE = /^:::\s*(tip|info|warning|danger|details|note)\s*(.*)$/;

function splitFrontmatter(source: string): { meta: Record<string, string>; body: string } {
  const text = source.replace(/\r\n/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  // Нужны только однострочные ключи верхнего уровня (title, description).
  for (const line of m[1].split("\n")) {
    const kv = /^([a-zA-Z]+):\s*(.+)$/.exec(line);
    if (!kv) continue;
    const raw = kv[2].trim();
    meta[kv[1]] = raw.startsWith('"') ? JSON.parse(raw) : raw.replace(/^'(.*)'$/, "$1");
  }
  return { meta, body: text.slice(m[0].length) };
}

/** VitePress-разметка → обычный Markdown, внутренние ссылки — абсолютные на .md-версии. */
function toPlainMarkdown(body: string, siteRoot: string, labels: Record<string, string>): string {
  const out: string[] = [];
  let fence: string | null = null;
  let inContainer = false;
  for (const line of body.split("\n")) {
    const fenceMatch = /^\s*(```+|~~~+)/.exec(line);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1];
      else if (line.trim().startsWith(fence)) fence = null;
      out.push(inContainer ? `> ${line}` : line);
      continue;
    }
    if (fence === null) {
      const open = CONTAINER_RE.exec(line);
      if (open && !inContainer) {
        inContainer = true;
        out.push(`> **${open[2].trim() || labels[open[1]] || open[1]}**`, ">");
        continue;
      }
      if (inContainer && line.trim() === ":::") {
        inContainer = false;
        continue;
      }
    }
    let next = line;
    if (fence === null) {
      next = next
        .replace(/^(#{1,6} .*?)\s*\{#[\w-]+\}\s*$/, "$1")
        .replace(/\]\(\/([^)\s#]*)(#[^)\s]*)?\)/g, (_, p: string, hash = "") => `](${pageUrl(siteRoot, p, ".md")}${hash})`);
    }
    out.push(inContainer ? (next ? `> ${next}` : ">") : next);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** "start/install" → "<root>start/install.md"; "" или "en/" → главная (index.md). */
function pageUrl(siteRoot: string, route: string, ext: "" | ".md"): string {
  const clean = route.replace(/\.md$/, "").replace(/\/$/, "");
  if (ext === "") return siteRoot + (route.endsWith("/") ? route : clean);
  return siteRoot + (clean === "" || clean === "en" ? `${clean ? clean + "/" : ""}index.md` : clean + ".md");
}

function readPage(srcDir: string, route: string, siteRoot: string, labels: Record<string, string>): Page {
  const file = path.join(srcDir, (route === "" || route.endsWith("/") ? route + "index" : route) + ".md");
  const { meta, body } = splitFrontmatter(fs.readFileSync(file, "utf8"));
  const h1 = /^# (.+)$/m.exec(body)?.[1]?.trim();
  return { route, title: h1 || meta.title || route, description: meta.description || "", body: toPlainMarkdown(body, siteRoot, labels) };
}

function sidebarRoutes(items: DefaultTheme.SidebarItem[]): { group: string; routes: string[] }[] {
  return items.map((group) => ({
    group: group.text ?? "",
    routes: (group.items ?? []).flatMap((i) => (i.link?.startsWith("/") ? [i.link.slice(1)] : [])),
  }));
}

function write(file: string, content: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

export function buildLlmsFiles(config: SiteConfig, siteRoot: string, locales: LlmsLocale[]) {
  const { srcDir, outDir } = config;

  const groupsOf = (locale: LlmsLocale) =>
    sidebarRoutes(locale.sidebar).map(({ group, routes }) => ({
      group,
      pages: routes.map((r) => readPage(srcDir, r, siteRoot, locale.containerLabels)),
    }));
  const linkList = (pages: Page[], withDescription: boolean) =>
    pages.map((p) => `- [${p.title}](${pageUrl(siteRoot, p.route, ".md")})${withDescription && p.description ? `: ${p.description}` : ""}`);

  // .md рядом с каждой страницей (в т.ч. не попавшими в сайдбар); у главной вместо hero — оглавление.
  for (const rel of config.pages) {
    const route = rel.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1");
    const locale = locales.find((l) => l.prefix === (rel.startsWith("en/") ? "en/" : "")) ?? locales[0];
    const page = readPage(srcDir, route, siteRoot, locale.containerLabels);
    let body = page.body;
    if (route === locale.prefix) {
      const toc = groupsOf(locale).flatMap(({ group, pages }) => [`## ${group}`, "", ...linkList(pages, false), ""]);
      body = [`# ${locale.title}`, "", page.description, "", page.body, ...toc].join("\n");
    }
    write(path.join(outDir, rel), body.replace(/\n{3,}/g, "\n\n"));
  }

  for (const locale of locales) {
    const groups = groupsOf(locale);
    const home = siteRoot + locale.prefix;

    const index = [
      `# ${locale.title}`,
      "",
      `> ${locale.summary}`,
      "",
      ...locale.details.flatMap((p) => [p, ""]),
      ...groups.flatMap(({ group, pages }) => [
        `## ${group}`,
        "",
        ...linkList(pages, true),
        "",
      ]),
      `## ${locale.otherLanguage.heading}`,
      "",
      `- [llms.txt](${siteRoot}${locale.otherLanguage.prefix}llms.txt): ${locale.otherLanguage.text}`,
      "",
      "## Optional",
      "",
      `- [llms-full.txt](${home}llms-full.txt): ${locale.fullTitle}`,
      "",
    ].join("\n");
    write(path.join(outDir, locale.prefix, "llms.txt"), index);

    const full = [
      `# ${locale.title}`,
      "",
      `> ${locale.summary}`,
      "",
      ...groups.flatMap(({ pages }) =>
        pages.map((p) => [`<!-- ${pageUrl(siteRoot, p.route, "")} -->`, "", p.body, "---", ""].join("\n")),
      ),
    ].join("\n");
    write(path.join(outDir, locale.prefix, "llms-full.txt"), full);
  }

  write(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteRoot}sitemap.xml\n`);
}

