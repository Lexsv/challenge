import { Alert, Button, MenuItem, Stack, TextField } from "@mui/material";
import type { Settings } from "./models";
import { ollamaParameterNames, type OllamaModel } from "./ollama-protocol";

/** Native controls share the existing Settings/ApiParameter persistence contract. */
export function OllamaParameters({
  model,
  settings,
  onChange,
}: {
  model?: OllamaModel;
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  if (!model)
    return (
      <Alert severity="info">
        Refresh Ollama models in Connections and select an installed model.
      </Alert>
    );
  const value = (key: string) =>
    settings.parameters?.find((p) => p.enabled && p.key === key)?.value ?? "";
  const change = (key: string, value: string) =>
    onChange({
      ...settings,
      parameters: [
        ...(settings.parameters ?? []).filter((p) => p.key !== key),
        ...(value === "" ? [] : [{ id: key, key, value, enabled: true }]),
      ],
    });
  return (
    <Stack spacing={2}>
      {(settings.reasoning ||
        settings.parameters?.some(
          (p) => p.enabled && !ollamaParameterNames.includes(p.key),
        )) && (
        <Alert
          severity="warning"
          action={
            <Button
              onClick={() =>
                onChange({
                  ...settings,
                  reasoning: undefined,
                  parameters: settings.parameters?.filter((p) =>
                    ollamaParameterNames.includes(p.key),
                  ),
                })
              }
            >
              Clear incompatible settings
            </Button>
          }
        >
          This configuration contains parameters that Ollama does not support.
          Clear them explicitly before running.
        </Alert>
      )}
      {model.thinking.length > 0 && (
        <TextField
          select
          label="Thinking"
          value={value("think") || "default"}
          onChange={(e) =>
            change("think", e.target.value === "default" ? "" : e.target.value)
          }
          helperText={
            model.thinking.length === 1
              ? "This model supports only the listed thinking mode."
              : undefined
          }
        >
          <MenuItem value="default">
            Model default
            {model.thinkingDefault === undefined
              ? ""
              : model.thinkingDefault
                ? " (enabled)"
                : " (disabled)"}
          </MenuItem>
          {model.thinking.map((v) => (
            <MenuItem key={String(v)} value={String(v)}>
              {v ? "Enabled" : "Disabled"}
            </MenuItem>
          ))}
        </TextField>
      )}
      {(["temperature", "top_p", "top_k", "num_ctx", "seed"] as const).map(
        (key, index) => (
          <TextField
            key={key}
            type="number"
            label={
              ["Temperature", "Top P", "Top K", "Context length", "Seed"][index]
            }
            value={value(key)}
            onChange={(e) => change(key, e.target.value)}
            helperText={
              key === "num_ctx"
                ? `Default ${model.contextWindow}; model maximum ${model.maxContextWindow}`
                : "Leave blank to use the model default."
            }
          />
        ),
      )}
      <TextField
        type="number"
        label="Maximum output tokens"
        value={settings.maxTokens}
        onChange={(e) =>
          onChange({ ...settings, maxTokens: Number(e.target.value) })
        }
        helperText="Includes thinking tokens when enabled. Must be smaller than context length."
      />
    </Stack>
  );
}
