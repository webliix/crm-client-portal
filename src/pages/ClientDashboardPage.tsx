import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

// Icons
import MoreVertIcon from "@mui/icons-material/MoreVert";
import TuneIcon from "@mui/icons-material/Tune";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import FolderSpecialOutlinedIcon from "@mui/icons-material/FolderSpecialOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";

import { tokens } from "../theme/tokens";
import { projectApi, type ClientProject } from "../services/projectApi";
import { invoiceApi, type ClientInvoice } from "../services/invoiceApi";
import { ticketApi, type ClientTicket } from "../services/ticketApi";
import { ClientDashboardSkeleton } from "../components/common/ClientSkeleton";
import { IsometricCubeIllustration, GeometricBadge } from "../components/common/PortalIllustrations";

const PASTEL_PALETTES = [
  { palette: tokens.colors.pastel.mint, badgeType: "cube" as const },
  { palette: tokens.colors.pastel.lilac, badgeType: "hexagon" as const },
  { palette: tokens.colors.pastel.blush, badgeType: "star" as const },
];

export default function ClientDashboardPage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [tickets, setTickets] = useState<ClientTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // 3-dots menu anchor
  const [menuAnchor, setMenuAnchor] = useState<{ el: HTMLElement | null; projectId: number | null }>({
    el: null,
    projectId: null,
  });

  useEffect(() => {
    Promise.all([
      projectApi.getMyProjects(),
      invoiceApi.getMyInvoices(),
      ticketApi.getMyTickets(),
    ])
      .then(([pList, iList, tList]) => {
        setProjects(Array.isArray(pList) ? pList : []);
        setInvoices(Array.isArray(iList) ? iList : []);
        setTickets(Array.isArray(tList) ? tList : []);
      })
      .catch((err) => {
        console.error("Failed to load dashboard metrics:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <ClientDashboardSkeleton />;
  }

  const activeProjects = projects.slice(0, 3);
  const recentTickets = tickets.slice(0, 4);
  const recentInvoices = invoices.slice(0, 4);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3.5, width: "100%" }}>
      {/* 1. TOP HERO SECTION: Active Client Projects or Empty State */}
      {activeProjects.length === 0 ? (
        <Card
          sx={{
            bgcolor: "#ffffff",
            border: `1.5px dashed ${tokens.colors.secondary[300]}`,
            borderRadius: "8px",
            p: 4,
            textAlign: "center",
          }}
        >
          <FolderSpecialOutlinedIcon sx={{ fontSize: 44, color: tokens.colors.secondary[400], mb: 1 }} />
          <Typography variant="h6" fontWeight={800} color="#0f172a" gutterBottom>
            No Active Projects Assigned
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ maxWidth: 480, mx: "auto", mb: 2.5 }}>
            You do not currently have any active development or consulting projects in progress.
            Submit a new service inquiry to kickstart your next project.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={() => navigate("/tickets")}
            startIcon={<AddIcon />}
            sx={{ fontWeight: 800, borderRadius: "6px" }}
          >
            Request New Service
          </Button>
        </Card>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: activeProjects.length === 1 ? "1fr" : "1fr 1fr",
              md: `repeat(${activeProjects.length}, 1fr)`,
            },
            gap: 3,
          }}
        >
          {activeProjects.map((proj, idx) => {
            const styleConf = PASTEL_PALETTES[idx % PASTEL_PALETTES.length];
            const progress = proj.progressPercentage ?? (proj.status === "COMPLETED" ? 100 : 25);
            return (
              <Card
                key={proj.id}
                onClick={() => navigate(`/projects/${proj.id}`)}
                sx={{
                  bgcolor: styleConf.palette.bg,
                  border: `1.5px solid ${styleConf.palette.border}`,
                  borderRadius: "8px",
                  p: 2.75,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                  cursor: "pointer",
                  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  position: "relative",
                  "&:hover": {
                    transform: "translateY(-3px)",
                    boxShadow: "0 10px 24px -4px rgba(0,0,0,0.08)",
                  },
                }}
              >
                {/* Top Row: Geometric Icon Badge & 3-Dots Menu */}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 3 }}>
                  <GeometricBadge type={styleConf.badgeType} size={36} />
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuAnchor({ el: e.currentTarget, projectId: proj.id });
                    }}
                    sx={{ color: "#475569", p: 0.5, borderRadius: "4px" }}
                  >
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                </Box>

                {/* Title */}
                <Typography
                  variant="h6"
                  fontWeight={900}
                  letterSpacing="-0.02em"
                  sx={{ color: styleConf.palette.title, fontSize: "1.15rem", lineHeight: 1.3, mb: 1 }}
                >
                  {proj.projectName}
                </Typography>

                {/* Status & Progress Text */}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.25 }}>
                  <Typography
                    variant="caption"
                    fontWeight={800}
                    sx={{ color: styleConf.palette.text, fontSize: "0.82rem" }}
                  >
                    {proj.status?.replace("_", " ") || "ACTIVE"}
                  </Typography>
                  <Typography
                    variant="caption"
                    fontWeight={900}
                    sx={{ color: styleConf.palette.title, fontSize: "0.82rem" }}
                  >
                    {progress}%
                  </Typography>
                </Box>

                {/* Dark Progress Bar with Square Edges */}
                <Box sx={{ width: "100%", bgcolor: "rgba(0, 0, 0, 0.08)", borderRadius: "4px", height: 5, overflow: "hidden" }}>
                  <Box
                    sx={{
                      width: `${progress}%`,
                      height: "100%",
                      bgcolor: styleConf.palette.bar,
                      borderRadius: "4px",
                    }}
                  />
                </Box>
              </Card>
            );
          })}
        </Box>
      )}

      {/* 2. MAIN BOTTOM GRID: Left (Tickets) | Middle (Widgets & Knowledge) | Right (Invoices) */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "1.05fr 1fr 1.05fr" },
          gap: 3.5,
          alignItems: "start",
        }}
      >
        {/* COLUMN 1: Active Support Tickets & Service Inquiries */}
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          {/* Header */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h6" fontWeight={900} letterSpacing="-0.02em" color="#0f172a">
              Support Inquiries & Requests
            </Typography>
            <IconButton size="small" onClick={() => navigate("/tickets")} sx={{ color: "#64748b", borderRadius: "4px" }}>
              <TuneIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* List of Real Tickets */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            {recentTickets.length === 0 ? (
              <Box
                sx={{
                  p: 3,
                  textAlign: "center",
                  borderRadius: "8px",
                  bgcolor: "#ffffff",
                  border: "1px dashed #cbd5e1",
                }}
              >
                <ConfirmationNumberOutlinedIcon sx={{ fontSize: 32, color: "#94a3b8", mb: 1 }} />
                <Typography variant="body2" fontWeight={700} color="#64748b" gutterBottom>
                  No active support inquiries
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => navigate("/tickets")}
                  sx={{ mt: 1, fontWeight: 700, borderRadius: "4px" }}
                >
                  Create Inquiry
                </Button>
              </Box>
            ) : (
              recentTickets.map((t, idx) => (
                <Box
                  key={t.id}
                  onClick={() => navigate("/tickets")}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    p: 1.75,
                    borderRadius: "8px",
                    bgcolor: "#ffffff",
                    border: "1px solid #e2e8f0",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    "&:hover": {
                      borderColor: "#0f172a",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                    },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.75 }}>
                    <GeometricBadge type={idx % 2 === 0 ? "cube" : "hexagon"} size={38} />
                    <Box sx={{ maxWidth: { xs: 160, sm: 220 } }}>
                      <Typography variant="body2" fontWeight={800} color="#0f172a" noWrap sx={{ lineHeight: 1.25 }}>
                        {t.subject || t.title || `Ticket #${t.ticketNumber}`}
                      </Typography>
                      <Typography variant="caption" color="#64748b" sx={{ fontSize: "0.75rem", fontWeight: 600 }}>
                        #{t.ticketNumber} • {t.category || "General Support"}
                      </Typography>
                    </Box>
                  </Box>

                  <Chip
                    label={t.status?.replace("_", " ") || "OPEN"}
                    size="small"
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.72rem",
                      borderRadius: "4px",
                      bgcolor:
                        t.status === "RESOLVED" || t.status === "CLOSED"
                          ? "#dcfce7"
                          : t.status === "IN_PROGRESS"
                          ? "#e0e7ff"
                          : "#f1f5f9",
                      color:
                        t.status === "RESOLVED" || t.status === "CLOSED"
                          ? "#15803d"
                          : t.status === "IN_PROGRESS"
                          ? "#4338ca"
                          : "#475569",
                    }}
                  />
                </Box>
              ))
            )}
          </Box>
        </Box>

        {/* COLUMN 2: Account Overview Widgets & Knowledge Base */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Typography variant="h6" fontWeight={900} letterSpacing="-0.02em" color="#0f172a">
            Account Status & Overview
          </Typography>

          {/* Mini Widgets Row */}
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            {/* Widget A: Active Projects */}
            <Card
              onClick={() => navigate("/projects")}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                p: 2,
                boxShadow: "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 110,
                cursor: "pointer",
                transition: "all 0.15s ease",
                "&:hover": { borderColor: "#0f172a", boxShadow: "0 4px 12px rgba(0,0,0,0.04)" },
              }}
            >
              <Typography variant="caption" fontWeight={700} color="#64748b" sx={{ fontSize: "0.72rem", textTransform: "uppercase" }}>
                Active Projects
              </Typography>
              <Typography variant="h5" fontWeight={900} color="#0f172a" sx={{ my: 0.5, letterSpacing: "-0.02em" }}>
                {projects.length}
              </Typography>
              <Typography variant="caption" fontWeight={800} color="#10b981" sx={{ fontSize: "0.72rem" }}>
                Delivery in Progress →
              </Typography>
            </Card>

            {/* Widget B: Invoices & Statements */}
            <Card
              onClick={() => navigate("/invoices")}
              sx={{
                bgcolor: "#f8fafc",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                p: 2,
                boxShadow: "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 110,
                cursor: "pointer",
                transition: "all 0.15s ease",
                "&:hover": { bgcolor: "#f1f5f9", borderColor: "#0f172a" },
              }}
            >
              <Typography variant="caption" fontWeight={700} color="#64748b" sx={{ fontSize: "0.72rem", textTransform: "uppercase" }}>
                Billing Records
              </Typography>
              <Typography variant="h5" fontWeight={900} color="#0f172a" sx={{ my: 0.5, letterSpacing: "-0.02em" }}>
                {invoices.length}
              </Typography>
              <Typography variant="caption" fontWeight={800} color="#3b82f6" sx={{ fontSize: "0.72rem" }}>
                View Statements →
              </Typography>
            </Card>
          </Box>

          {/* Widget C: Active Offers & Modernization Perks */}
          <Card
            onClick={() => navigate("/offers")}
            sx={{
              bgcolor: "#f0fdf4",
              border: "1.5px solid #86efac",
              borderRadius: "8px",
              p: 2,
              cursor: "pointer",
              boxShadow: "none",
              transition: "all 0.15s ease",
              "&:hover": {
                bgcolor: "#dcfce7",
                transform: "translateY(-2px)",
              },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <LocalOfferOutlinedIcon sx={{ color: "#16a34a", fontSize: 18 }} />
                <Typography variant="caption" fontWeight={900} color="#15803d" sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Offers & Expansion
                </Typography>
              </Box>
              <ArrowForwardIcon sx={{ fontSize: 14, color: "#16a34a" }} />
            </Box>
            <Typography variant="body2" fontWeight={800} color="#0f172a">
              Partner modernization discounts available
            </Typography>
            <Typography variant="caption" color="#475569" sx={{ fontSize: "0.75rem", display: "block" }}>
              Explore AI, DevOps and mobile upgrade packages →
            </Typography>
          </Card>

          {/* Bottom Featured Banner: Webliix Knowledge Base */}
          <Card
            onClick={() => window.open("https://webliix.com/blog", "_blank", "noopener,noreferrer")}
            sx={{
              bgcolor: "#0f172a",
              color: "#ffffff",
              borderRadius: "8px",
              p: 2.75,
              cursor: "pointer",
              position: "relative",
              overflow: "hidden",
              border: "1px solid #1e293b",
              boxShadow: "0 4px 16px rgba(15,23,42,0.15)",
              transition: "transform 0.2s ease",
              "&:hover": {
                transform: "translateY(-3px)",
              },
            }}
          >
            <Box
              sx={{
                position: "absolute",
                right: -10,
                top: -15,
                width: 170,
                height: 150,
                pointerEvents: "none",
              }}
            >
              <IsometricCubeIllustration width="100%" height="100%" />
            </Box>

            <Box sx={{ position: "relative", zIndex: 2, maxWidth: 190 }}>
              <Typography
                variant="subtitle1"
                fontWeight={900}
                letterSpacing="-0.02em"
                sx={{ color: "#ffffff", lineHeight: 1.25, mb: 0.5 }}
              >
                Engineering Guides
              </Typography>
            </Box>

            <Box sx={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", gap: 0.75, mt: 3 }}>
              <Typography variant="caption" fontWeight={800} sx={{ color: "#f8fafc", fontSize: "0.82rem" }}>
                Read on webliix.com
              </Typography>
              <OpenInNewIcon sx={{ fontSize: 13, color: "#f8fafc" }} />
            </Box>
          </Card>
        </Box>

        {/* COLUMN 3: Recent Invoices & Billing Records */}
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          {/* Header */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h6" fontWeight={900} letterSpacing="-0.02em" color="#0f172a">
              Billing & Invoices
            </Typography>
            <IconButton size="small" onClick={() => navigate("/invoices")} sx={{ color: "#0f172a", borderRadius: "4px" }}>
              <ReceiptLongOutlinedIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Real Invoice Records List */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            {recentInvoices.length === 0 ? (
              <Box
                sx={{
                  p: 3,
                  textAlign: "center",
                  borderRadius: "8px",
                  bgcolor: "#ffffff",
                  border: "1px dashed #cbd5e1",
                }}
              >
                <CalendarMonthIcon sx={{ fontSize: 32, color: "#94a3b8", mb: 1 }} />
                <Typography variant="body2" fontWeight={700} color="#64748b">
                  No billing statements issued yet
                </Typography>
                <Typography variant="caption" color="#94a3b8">
                  Your project milestone invoices will appear here automatically.
                </Typography>
              </Box>
            ) : (
              recentInvoices.map((inv) => (
                <Box
                  key={inv.id}
                  onClick={() => navigate("/invoices")}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    p: 1.5,
                    borderRadius: "6px",
                    bgcolor: "#ffffff",
                    border: "1px solid #e2e8f0",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    "&:hover": { borderColor: "#0f172a" },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: "6px",
                        bgcolor: "#f1f5f9",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#0f172a",
                      }}
                    >
                      <ReceiptLongOutlinedIcon sx={{ fontSize: 20 }} />
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={800} color="#0f172a" sx={{ lineHeight: 1.25 }}>
                        {inv.invoiceNumber}
                      </Typography>
                      <Typography variant="caption" color="#64748b" sx={{ fontSize: "0.75rem", fontWeight: 600 }}>
                        Due: {inv.dueDate || "Upon Receipt"}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="body2" fontWeight={900} color="#0f172a">
                      ${Number(inv.totalAmount || 0).toLocaleString()}
                    </Typography>
                    <Chip
                      label={inv.status || "PENDING"}
                      size="small"
                      sx={{
                        fontSize: "0.68rem",
                        fontWeight: 800,
                        height: 20,
                        borderRadius: "3px",
                        bgcolor: inv.status === "PAID" ? "#dcfce7" : "#fef3c7",
                        color: inv.status === "PAID" ? "#15803d" : "#b45309",
                      }}
                    />
                  </Box>
                </Box>
              ))
            )}
          </Box>
        </Box>
      </Box>

      {/* Menu for Hero Cards */}
      <Menu
        anchorEl={menuAnchor.el}
        open={Boolean(menuAnchor.el)}
        onClose={() => setMenuAnchor({ el: null, projectId: null })}
        PaperProps={{
          sx: { borderRadius: "6px", boxShadow: tokens.shadows.md, border: "1px solid #e2e8f0" },
        }}
      >
        <MenuItem
          onClick={() => {
            const pid = menuAnchor.projectId;
            setMenuAnchor({ el: null, projectId: null });
            if (pid) navigate(`/projects/${pid}`);
          }}
          sx={{ fontSize: "0.85rem", fontWeight: 700 }}
        >
          View Project Details
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenuAnchor({ el: null, projectId: null });
            navigate("/tickets");
          }}
          sx={{ fontSize: "0.85rem", fontWeight: 700 }}
        >
          Open Support Inquiry
        </MenuItem>
      </Menu>
    </Box>
  );
}
