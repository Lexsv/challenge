import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

export function ExecutionTable({
  title,
  rows,
  basis = 260,
}: {
  title: string;
  rows: { label: string; value: string; note?: string }[];
  basis?: number;
}) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ flex: `1 1 ${basis}px`, minWidth: 0 }}
    >
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      <Table
        size="small"
        aria-label={`${title} execution metrics`}
        sx={{
          tableLayout: "fixed",
          "& th,& td": {
            px: 1,
            py: 0.5,
            fontSize: 12,
            verticalAlign: "top",
            overflowWrap: "anywhere",
            borderColor: "divider",
          },
          "& tbody tr:last-child th,& tbody tr:last-child td": {
            borderBottom: 0,
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell
              sx={{
                width: "52%",
                color: "text.secondary",
                bgcolor: "action.hover",
              }}
            >
              Metric
            </TableCell>
            <TableCell
              sx={{ color: "text.secondary", bgcolor: "action.hover" }}
            >
              Value
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.label}>
              <TableCell
                component="th"
                scope="row"
                sx={{ fontWeight: 400, color: "text.secondary" }}
              >
                {row.label}
              </TableCell>
              <TableCell
                sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
              >
                {row.value}
                {row.note && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ fontWeight: 400, lineHeight: 1.35 }}
                  >
                    {row.note}
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
