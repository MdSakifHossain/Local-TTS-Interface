// The registry is the source of truth for which TTS models exist.
// It indexes validated model definitions for lookup. Adding a model is
// a config change; only add code here (or adapters) when a model needs
// runtime logic that config alone cannot express.

export function createModelRegistry(models) {
  const byId = new Map(models.map((model) => [model.id, model]));

  return {
    /** All model definitions, in config order. */
    list() {
      return [...byId.values()];
    },
    /** Look up one model. Throws if the id is unknown. */
    get(id) {
      const model = byId.get(id);
      if (!model) {
        throw new Error(`Unknown model id: ${id}`);
      }
      return model;
    },
    has(id) {
      return byId.has(id);
    },
  };
}