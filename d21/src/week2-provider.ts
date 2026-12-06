import {activeProviders, activeProviderIds, isActiveProvider} from "./active-providers.ts";
export const week2ProviderOptions=activeProviderIds.map(id=>({id,label:activeProviders[id].label}));
export const isWeek2Provider = isActiveProvider;
export const unsupportedWeek2ProviderMessage = "Select OpenAI or OpenCode Console in chat settings before sending.";
