// Page module for the default-locale versions index route.
//
// Default-locale documentation versions page. Static route — no paths()
// export needed. Lists the latest version and any past versions configured
// in settings.versions.
//
// Rendering is shared with the locale-prefixed route via
// pages/lib/_versions-page.tsx (#2010).

import { defaultLocale } from "@/config/i18n";
import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { PageContext } from "@takazudo/zfb/content";
import { VersionsPageView } from "../lib/_versions-page";

export const frontmatter = { title: "Versions" };

export default async function VersionsPage(_props: unknown, { content }: PageContext): Promise<JSX.Element> {
  return VersionsPageView({ locale: defaultLocale, content });
}
