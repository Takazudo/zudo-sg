// This deployment consumes the existing ZFB build without rebundling it.
// Pass ./dist explicitly to cf for an assets-only Worker.
export default {
  worker: {
    name: "zudo-sg",
    compatibilityDate: "2024-12-01",
    domains: ["zudo-sg.zudolab.dev", "zudo-sg.takazudomodular.com"],
    workersDev: false,
    previewUrls: true,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
};
