import { useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { JsonView } from "./json-view";
import type { ProviderSnapshot } from "./knowledge-history-details";
export function SnapshotJson({
  title,
  snapshot,
  expanded = false,
}: {
  title: string;
  snapshot?: unknown;
  expanded?: boolean;
}) {
  const [notice, setNotice] = useState("");
  const json = snapshot ? JSON.stringify(snapshot, null, 2) : null;
  return (
    <Box
      component={expanded ? "section" : "details"}
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        p: 1,
        minWidth: 0,
        maxWidth: "100%",
      }}
    >
      <Box
        component={expanded ? "div" : "summary"}
        sx={{ cursor: "pointer", fontWeight: 600 }}
      >
        {title}
      </Box>
      {json ? (
        <>
          <Typography variant="caption">
            {(snapshot as ProviderSnapshot | null)?.representation === "stream-collected"
              ? "Collected streaming response"
              : "Captured JSON body (authentication data redacted)"}
          </Typography>
          <Button
            size="small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(json);
                setNotice("JSON copied.");
              } catch {
                setNotice(
                  "Could not copy JSON. Select and copy the text below.",
                );
              }
            }}
          >
            Copy JSON
          </Button>
          {notice && (
            <Typography role="status" variant="caption">
              {notice}
            </Typography>
          )}
          <JsonView value={snapshot} editor />
        </>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Unavailable — no captured payload was recorded for this execution.
        </Typography>
      )}
    </Box>
  );
}
