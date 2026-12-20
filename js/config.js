/* NUBIRA integration config. Never put private secrets or API keys here. */
window.NUBIRA_CONFIG = {
  // Optional: custom backend proxy (e.g., https://YOUR-WORKER.workers.dev/api/tryon)
  tryOnEndpoint: "",
  // Multi-provider free public virtual try-on Hugging Face Spaces (auto-failover order)
  freeTryOnSpaces: [
    "WeShopAI/WeShopAI-Virtual-Try-On",
    "Kwai-Kolors/Kolors-Virtual-Try-On",
    "franciszzj/Leffa",
    "yisol/IDM-VTON"
  ],
  // Default try-on mode: "auto" (rotates all 4 free Spaces -> graceful fallback), "custom", or "demo"
  tryOnMode: "auto",
  // Optional endpoints for other features
  chatEndpoint: "",
  imageEndpoint: "",
  generatedImageBaseUrl: "",
  contactEndpoint: "",
  currency: "$"
};
