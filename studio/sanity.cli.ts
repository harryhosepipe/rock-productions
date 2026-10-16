import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: "youin7wv",
    dataset: "production",
  },
  deployment: {
    appId: "ldnsrnhy66oq40k702r0j2w9",
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
});
