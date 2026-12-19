// The two fills from public/thumbs/primary-button.svg, owned by this host.
import { defineCollection } from "@takazudo/zudo-sg/collections";

const reference = { label: "Primary Button", href: "/components/primary-button" };

export const collections = [
  defineCollection({
    slug: "swatches",
    title: "Thumbnail colors",
    items: [
      {
        id: "button",
        label: "Button fill",
        altLabels: [{ lang: "ja", text: "ボタンの塗り" }],
        description: "Fills the pill in the Primary Button thumbnail.",
        hex: "#4f46e5",
        reference,
      },
      {
        id: "canvas",
        label: "背景色",
        altLabels: [{ lang: "en", text: "Canvas" }],
        description: "ボタンの輪郭を見分けやすくするため、サムネイルの背景に使います。",
        hex: "#eef2ff",
        reference,
      },
    ],
    render: ({ hex }) => ({
      html: `<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="4" fill="${hex}"/></svg>`,
    }),
  }),
];
