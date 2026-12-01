import type { ReactNode } from "react";
import {
  Box,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { strategies, type Strategy } from "./knowledge-base-data";

export function KnowledgeCard({
  title,
  icon,
  aside,
  children,
}: {
  title: string;
  icon?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{ minWidth: 0, overflow: "hidden" }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ px: 2.5, py: 1.75, borderBottom: 1, borderColor: "divider" }}
      >
        {icon && (
          <Box sx={{ display: "flex", color: "primary.main" }}>{icon}</Box>
        )}
        <Typography variant="h6" component="h3" flex={1}>
          {title}
        </Typography>
        {aside}
      </Stack>
      <Box sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>{children}</Box>
    </Paper>
  );
}
export function StrategyField({
  value,
  change,
  label = "Chunking strategy",
  disabled = false, fullWidth = false,
}: {
  value: Strategy;
  change: (s: Strategy) => void;
  label?: string;
  disabled?: boolean; fullWidth?: boolean;
}) {
  return (
    <TextField
      select
      disabled={disabled} fullWidth={fullWidth}
      label={label}
      value={value}
      onChange={(e) => change(e.target.value as Strategy)}
    >
      {strategies.map((s) => (
        <MenuItem value={s} key={s}>
          {s}
        </MenuItem>
      ))}
    </TextField>
  );
}
