import { computed } from "vue";
import type { ComputedRef } from "vue";
import { useData } from "vitepress";
import type { DefaultTheme } from "vitepress/theme";

interface UseLangsOptions {
  correspondingLink?: boolean;
}

interface CurrentLang {
  label: string;
  link: string;
}

interface LocaleLink {
  text: string;
  link: string;
}

interface LocaleConfigEntry {
  label: string;
  link?: string;
}

interface LocaleLinkOptions {
  correspondingLink: boolean;
  i18nRouting: boolean | undefined;
  cleanUrls: boolean | undefined;
  hash: string;
}

interface LocaleLinkContext {
  key: string;
  locale: LocaleConfigEntry;
  currentLang: CurrentLang;
  relativePath: string;
  shared: boolean;
  options: LocaleLinkOptions;
}

function ensureStartingSlash(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

function normalizeLink(link: string, path: string, addExt: boolean): string {
  const suffix = ensureStartingSlash(
    path
      .replace(/(^|\/)index\.md$/, "$1")
      .replace(/\.md$/, addExt ? ".html" : ""),
  );

  return `${link.replace(/\/$/, "")}${suffix}`;
}

function getLocaleRoot(key: string, locale: LocaleConfigEntry): string {
  return locale.link ?? (key === "root" ? "/" : `/${key}/`);
}

function getLocalizedLink(
  targetLink: string,
  context: LocaleLinkContext,
): string {
  const addPath =
    context.options.i18nRouting !== false && context.options.correspondingLink;

  if (!addPath) {
    return `${targetLink}${context.options.hash}`;
  }

  const path = context.relativePath.slice(context.currentLang.link.length - 1);
  const normalized = normalizeLink(
    targetLink,
    path,
    context.options.cleanUrls !== true,
  );

  return `${normalized}${context.options.hash}`;
}

function resolveLocaleLink(context: LocaleLinkContext): LocaleLink | null {
  if (context.currentLang.label === context.locale.label) {
    return null;
  }

  const targetLink = getLocaleRoot(context.key, context.locale);

  // Shared pages have no localized counterpart, so go to the locale home.
  if (context.shared) {
    return { text: context.locale.label, link: targetLink };
  }

  return {
    text: context.locale.label,
    link: getLocalizedLink(targetLink, context),
  };
}

export function useLangs({
  correspondingLink = false,
}: UseLangsOptions = {}): {
  localeLinks: ComputedRef<LocaleLink[]>;
  currentLang: ComputedRef<CurrentLang>;
} {
  const { site, localeIndex, page, theme, hash } =
    useData<DefaultTheme.Config>();

  const currentLang = computed<CurrentLang>(() => {
    const locale = site.value.locales[localeIndex.value];

    return {
      label: locale.label,
      link:
        locale.link ??
        (localeIndex.value === "root" ? "/" : `/${localeIndex.value}/`),
    };
  });

  // AST pages are shared by every locale, so there is no localized counterpart
  // to link to. Send language switches to the target locale's home instead.
  const localeLinks = computed<LocaleLink[]>((): LocaleLink[] => {
    const options: LocaleLinkOptions = {
      correspondingLink,
      i18nRouting: theme.value.i18nRouting,
      cleanUrls: site.value.cleanUrls,
      hash: hash.value,
    };
    const relativePath = page.value.relativePath;
    const shared = relativePath.startsWith("ast/");

    return Object.entries(site.value.locales)
      .map(([key, locale]) =>
        resolveLocaleLink({
          key,
          locale,
          currentLang: currentLang.value,
          relativePath,
          shared,
          options,
        }),
      )
      .filter((link): link is LocaleLink => link !== null);
  });

  return { localeLinks, currentLang };
}
