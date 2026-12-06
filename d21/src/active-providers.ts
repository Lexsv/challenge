import definitions from "./active-providers.json" with { type: "json" };

/** Product authorization, shared by UI, orchestration and credential boundaries. */
export const activeProviders = Object.freeze(definitions);
export type ActiveProviderId = keyof typeof activeProviders;
export const activeProviderIds = Object.freeze(Object.keys(activeProviders) as ActiveProviderId[]);
export function isActiveProvider(id: unknown): id is ActiveProviderId {
  return typeof id === "string" && Object.hasOwn(activeProviders, id);
}
export const activeProviderEndpoints = Object.freeze(Object.fromEntries(
  activeProviderIds.map(id => [id, activeProviders[id].endpoint]),
) as Record<ActiveProviderId, string>);
