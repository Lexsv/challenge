import { appConfig } from "./app-config.ts";
import { createContext, useContext, useState, type ReactNode } from "react";
import {
  Badge,
  Box,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";
import type { TabProps, TabsProps } from "@mui/material";
import { createPortal } from "react-dom";
import { NotificationCenter } from "./notification-center";
import { styled } from "@mui/material/styles";

const Segments = styled(Tabs)(({ theme }) => ({
  width: "max-content",
  maxWidth: "100%",
  minWidth: 0,
  minHeight: 0,
  padding: theme.spacing(0.375),
  backgroundColor: theme.palette.background.default,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  "& .MuiTabs-indicator": { display: "none" },
  "& .MuiTabs-list": { flexWrap: "wrap", justifyContent: "center" },
  "& .MuiTab-root": {
    flex: "0 0 auto",
    minWidth: 0,
    maxWidth: "none",
    minHeight: 36,
    whiteSpace: "nowrap",
    padding: theme.spacing(0.5, 1.25),
    color: theme.palette.text.secondary,
    borderRadius: theme.shape.borderRadius,
    "& .MuiTab-icon": { marginRight: theme.spacing(0.75), fontSize: 18 },
    "&.Mui-selected": {
      color: theme.palette.primary.dark,
      backgroundColor: theme.palette.action.selected,
    },
  },
}));

export function WorkspaceTabs(props: TabsProps) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        justifyItems: "center",
        minWidth: 0,
        flex: "1 1 auto",
      }}
    >
      <Segments {...props} variant="standard" />
    </Box>
  );
}

export function WorkspaceTab(props: TabProps) {
  return (
    <Tab
      aria-label={typeof props.label === "string" ? props.label : undefined}
      iconPosition="start"
      {...props}
    />
  );
}

function RailTab({ name, ...props }: TabProps & { name: string }) {
  return (
    <Tooltip title={name} placement="right">
      <Tab {...props} aria-label={name} />
    </Tooltip>
  );
}

type HeaderArea = "navigation" | "actions";
const HeaderSlots = createContext<{
  module: string;
  navigation: HTMLDivElement | null;
  actions: HTMLDivElement | null;
} | null>(null);

// Keep controls in their module's React tree so handlers, state and dialogs retain their owner.
export function WorkspaceHeaderSlot({
  module,
  area,
  children,
}: {
  module: string;
  area: HeaderArea;
  children: ReactNode;
}) {
  const slots = useContext(HeaderSlots);
  if (!slots) return <>{children}</>;
  const target = slots[area];
  return slots.module === module && target
    ? createPortal(children, target)
    : null;
}

function WorkspaceHeader({
  name,
  navigationRef,
  actionsRef,
  children,
}: {
  name: string;
  navigationRef: (node: HTMLDivElement | null) => void;
  actionsRef: (node: HTMLDivElement | null) => void;
  children: ReactNode;
}) {
  return (
    <Box
      component="header"
      sx={{
        display: "grid",
        alignItems: "center",
        minHeight: 60,
        bgcolor: "common.white",
        borderRadius: 0,
        borderBottom: 1,
        borderColor: "divider",
        px: { xs: 1.5, sm: 3 },
        py: 0.5,
        gridTemplateColumns: {
          xs: "1fr auto",
          md: "minmax(0,1fr) auto minmax(0,1fr)",
        },
        gridTemplateAreas: {
          xs: '"identity actions" "navigation navigation"',
          md: '"identity navigation actions"',
        },
        columnGap: 1,
      }}
    >
      <Box sx={{ gridArea: "identity" }}>
        <Typography component="h1" variant="h5" sx={{ lineHeight: 1.2 }}>
          {name}
        </Typography>
        <Typography component="div" variant="caption" color="text.secondary">
          {appConfig.edition}
        </Typography>
      </Box>
      <Box
        ref={navigationRef}
        sx={{
          gridArea: "navigation",
          minWidth: 0,
          maxWidth: "100%",
          py: { xs: 0.5, md: 0 },
          "&:empty": { display: "none" },
        }}
      />
      <Box
        sx={{
          gridArea: "actions",
          justifySelf: "end",
          display: "flex",
          alignItems: "center",
        }}
      >
        <Box ref={actionsRef} />
        {children}
      </Box>
    </Box>
  );
}

export function WorkspaceShell<Page extends string>({
  pages,
  selected,
  onSelect,
  providerProblem,
  children,
}: {
  pages: readonly { id: Page; label: string; icon: SvgIconComponent }[];
  selected: Page;
  onSelect: (page: Page) => void;
  providerProblem: boolean;
  children: ReactNode;
}) {
  const [counts, setCounts] = useState({ unread: 0, through: 0 });
  const moduleName = pages.find((page) => page.id === selected)!.label;
  const [navigation, setNavigation] = useState<HTMLDivElement | null>(null);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "48px minmax(0,1fr)",
          sm: "80px minmax(0,1fr)",
        },
        minHeight: "100dvh",
      }}
    >
      <Box
        component="nav"
        aria-label="Application modules"
        sx={{
          position: "sticky",
          top: 0,
          height: "100dvh",
          display: "flex",
          alignItems: "center",
          flexDirection: "column",
          borderRight: 1,
          borderColor: "divider",
          py: { xs: 1, sm: 2 },
        }}
      >
        <Tabs
          orientation="vertical"
          aria-label="Primary navigation"
          value={selected}
          onChange={(_, next: Page) => onSelect(next)}
          variant="scrollable"
          scrollButtons={false}
          sx={{
            minHeight: 0,
            "& .MuiTabs-list": { gap: { xs: 0.5, sm: 2 } },
            "& .MuiTabs-indicator": { display: "none" },
            "& .MuiTab-root": {
              p: 0,
              width: { xs: 40, sm: 46 },
              minWidth: 0,
              minHeight: 44,
              borderRadius: 1.5,
            },
          }}
        >
          {pages.map(({ id, label, icon: Icon }) => (
            <RailTab
              key={id}
              name={label}
              aria-description={
                id === "lab" && counts.unread
                  ? `${counts.unread} unread notifications`
                  : undefined
              }
              value={id}
              id={`tab-${id}`}
              aria-controls={`panel-${id}`}
              icon={
                id === "lab" && counts.unread > 0 ? (
                  <Badge color="error" variant="dot">
                    <Icon />
                  </Badge>
                ) : id === "settings" && providerProblem ? (
                  <Badge color="error" variant="dot">
                    <Icon aria-label="Configured provider needs attention" />
                  </Badge>
                ) : (
                  <Icon />
                )
              }
            />
          ))}
        </Tabs>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <WorkspaceHeader
          name={moduleName}
          navigationRef={setNavigation}
          actionsRef={setActions}
        >
          <NotificationCenter
            showBell={selected === "lab"}
            counts={counts}
            setCounts={setCounts}
          />
        </WorkspaceHeader>
        <Box
          component="main"
          sx={{ px: { xs: 1, sm: 2, md: 3 }, py: 1, minWidth: 0 }}
        >
          <HeaderSlots.Provider
            value={{ module: selected, navigation, actions }}
          >
            {children}
          </HeaderSlots.Provider>
        </Box>
      </Box>
    </Box>
  );
}
