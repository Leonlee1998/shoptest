"use client";

import {
  Box,
  Button,
  IconButton,
  Typography,
  createTheme
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import StorefrontIcon from "@mui/icons-material/Storefront";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import {
  AppBar,
  Layout,
  Logout,
  Menu,
  Sidebar,
  UserMenu,
  type AppBarProps,
  type LayoutProps,
  type MenuProps,
  type SidebarProps
} from "react-admin";

function AdminTopBar(props: AppBarProps) {
  return (
    <AppBar
      {...props}
      color="inherit"
      userMenu={
        <UserMenu>
          <Logout />
        </UserMenu>
      }
      sx={{
        height: 52,
        bgcolor: "#FFFFFF",
        color: "#1A2035",
        borderBottom: "1px solid #E4E7EF",
        boxShadow: "0 1px 4px rgba(74,108,247,0.06), 0 1px 2px rgba(0,0,0,0.04)",
        "& .RaAppBar-toolbar": {
          minHeight: "52px !important",
          px: "24px !important",
          gap: 1.5
        },
        "& .RaAppBar-menuButton": {
          color: "#4A6CF7"
        }
      }}
    >
      <Box
        sx={{
          px: 1.5,
          py: 0.6,
          borderRadius: "999px",
          background: "linear-gradient(90deg,#4A6CF7,#6C8BFA)",
          color: "#fff",
          fontSize: 12,
          fontWeight: 600,
          whiteSpace: "nowrap"
        }}
      >
        方案剩餘 29 天 · 前往續約
      </Box>

      <Box sx={{ width: 1, height: 20, bgcolor: "#E4E7EF", mx: 0.5 }} />

      <Button
        size="small"
        startIcon={<StorefrontIcon sx={{ fontSize: 14 }} />}
        sx={{
          border: "1px solid #E4E7EF",
          color: "#4A5270",
          borderRadius: "6px",
          px: 1.5,
          py: 0.6,
          fontSize: 12,
          fontWeight: 500
        }}
      >
        前往商店
      </Button>

      <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1 }}>
        <IconButton
          size="small"
          sx={{
            width: 32,
            height: 32,
            border: "1px solid #E4E7EF",
            color: "#4A5270"
          }}
        >
          <NotificationsNoneIcon sx={{ fontSize: 16 }} />
        </IconButton>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            border: "1px solid #E4E7EF",
            borderRadius: "20px",
            px: 1,
            py: 0.3,
            fontSize: 12,
            color: "#1A2035",
            fontWeight: 600
          }}
        >
          <PersonOutlineIcon sx={{ fontSize: 14 }} />
          Admin
          <KeyboardArrowDownIcon sx={{ fontSize: 14, color: "#8A93B2" }} />
        </Box>
      </Box>
    </AppBar>
  );
}

function AdminMenu(props: MenuProps) {
  return (
    <Menu
      {...props}
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        py: 0,
        "& .RaMenuItemLink-root": {
          borderRadius: "6px",
          margin: "1px 8px",
          minHeight: 36,
          color: "#4A5270",
          fontSize: 13,
          fontWeight: 500
        },
        "& .RaMenuItemLink-root:hover": {
          background: "#EEF2FF",
          color: "#4A6CF7"
        },
        "& .RaMenuItemLink-active": {
          background: "#EEF2FF",
          color: "#4A6CF7",
          fontWeight: 700
        },
        "& .RaMenuItemLink-icon": {
          color: "inherit",
          minWidth: 28
        }
      }}
    >
      <Box sx={{ px: 2.25, pb: 0.5, pt: 1 }}>
        <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#8A93B2", letterSpacing: 1.1 }}>
          OVERVIEW
        </Typography>
      </Box>
      <Menu.DashboardItem />

      <Box sx={{ px: 2.25, pb: 0.5, pt: 1.25 }}>
        <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#8A93B2", letterSpacing: 1.1 }}>
          MANAGEMENT
        </Typography>
      </Box>
      <Menu.ResourceItem name="products" />
      <Menu.ResourceItem name="orders" />
      <Menu.ResourceItem name="inventory" />

      <Box sx={{ px: 2.25, pb: 0.5, pt: 1.25 }}>
        <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#8A93B2", letterSpacing: 1.1 }}>
          MARKETING
        </Typography>
      </Box>
      <Menu.ResourceItem name="coupons" />
      <Menu.ResourceItem name="promotions" />

      <Box sx={{ px: 2.25, pb: 0.5, pt: 1.25 }}>
        <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#8A93B2", letterSpacing: 1.1 }}>
          CONTENT
        </Typography>
      </Box>
      <Menu.ResourceItem name="blog-posts" />
      <Menu.ResourceItem name="banners" />
      <Menu.ResourceItem name="pages" />
    </Menu>
  );
}

function AdminSidebar(props: SidebarProps) {
  return (
    <Sidebar
      {...props}
      size={220}
      sx={{
        "& .RaSidebar-paper": {
          width: 220,
          bgcolor: "#F8F9FC",
          borderRight: "1px solid #E4E7EF"
        }
      }}
    >
      <Box
        sx={{
          px: 2.25,
          py: 1.75,
          borderBottom: "1px solid #E4E7EF",
          display: "flex",
          alignItems: "center",
          gap: 1.2
        }}
      >
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: "8px",
            background: "#4A6CF7",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700
          }}
        >
          S
        </Box>
        <Box>
          <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#1A2035", lineHeight: 1.2 }}>
            ShopAdmin
          </Typography>
          <Typography sx={{ fontSize: 11, color: "#8A93B2", lineHeight: 1.2 }}>
            商店後台
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", pt: 0.5 }}>
        <AdminMenu />
      </Box>

      <Box
        sx={{
          px: 2.25,
          py: 1.5,
          borderTop: "1px solid #E4E7EF",
          display: "flex",
          alignItems: "center",
          gap: 1
        }}
      >
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#4A6CF7,#8B5CF6)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          A
        </Box>
        <Box>
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: "#1A2035", lineHeight: 1.15 }}>
            Admin
          </Typography>
          <Typography sx={{ fontSize: 11, color: "#8A93B2", lineHeight: 1.15 }}>
            超級管理員
          </Typography>
        </Box>
      </Box>
    </Sidebar>
  );
}

export function AdminLayout(props: LayoutProps) {
  return (
    <Layout
      {...props}
      appBar={AdminTopBar}
      sidebar={AdminSidebar}
      sx={{
        "& .RaLayout-content, & .RaLayout-main": {
          background: "#F1F3F8"
        },
        "& .RaLayout-contentWithSidebar": {
          paddingTop: "52px"
        },
        "& .RaLayout-content > .MuiBox-root": {
          padding: "24px"
        }
      }}
    />
  );
}

export const adminTheme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#4A6CF7" },
    secondary: { main: "#4A5270" },
    background: { default: "#F1F3F8", paper: "#FFFFFF" },
    text: { primary: "#1A2035", secondary: "#4A5270" }
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "\"Noto Sans TC\",\"Inter\",\"PingFang TC\",\"Microsoft JhengHei\",sans-serif",
    button: { textTransform: "none", fontWeight: 600 }
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          border: "1px solid #E4E7EF",
          boxShadow: "0 1px 4px rgba(74,108,247,0.06), 0 1px 2px rgba(0,0,0,0.04)"
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 6, textTransform: "none", fontWeight: 600 }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 20, fontSize: 11, fontWeight: 600 }
      }
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontSize: 11,
          fontWeight: 600,
          color: "#8A93B2",
          background: "#F8F9FC",
          letterSpacing: 0.3
        }
      }
    }
  }
});
