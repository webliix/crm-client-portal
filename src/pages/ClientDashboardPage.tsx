import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Tooltip from "@mui/material/Tooltip";
import Divider from "@mui/material/Divider";
import Avatar from "@mui/material/Avatar";

// Icons
import FolderSpecialOutlinedIcon from "@mui/icons-material/FolderSpecialOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AddIcon from "@mui/icons-material/Add";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import { tokens } from "../theme/tokens";
import { authService } from "../services/authService";
import { projectApi, type ClientProject } from "../services/projectApi";
import { invoiceApi, type ClientInvoice } from "../services/invoiceApi";
import { ticketApi, type ClientTicket } from "../services/ticketApi";
import { offerApi, type ClientOffer } from "../services/offerApi";
import { articleApi, type ClientArticle, getExternalArticleUrl } from "../services/articleApi";
import { formatClientCurrency, formatClientDate } from "../utils/localization";
import { ClientDashboardSkeleton } from "../components/common/ClientSkeleton";

export default function ClientDashboardPage() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const clientName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : user?.name || "Valued Client";

  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [tickets, setTickets] = useState<ClientTicket[]>([]);
  const [offers, setOffers] = useState<ClientOffer[]>([]);
  const [articles, setArticles] = useState<ClientArticle[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    Promise.all([
      projectApi.getMyProjects(),
      invoiceApi.getMyInvoices(),
      ticketApi.getMyTickets(),
      offerApi.getActiveOffers(),
      articleApi.getPublishedArticles(),
    ])
      .then(([pList, iList, tList, oList, aList]) => {
        setProjects(Array.isArray(pList) ? pList : []);
        setInvoices(Array.isArray(iList) ? iList : []);
        setTickets(Array.isArray(tList) ? tList : []);
        setOffers(Array.isArray(oList) ? oList : []);
        setArticles(Array.isArray(aList) ? aList : []);
      })
      .catch((err) => {
        console.error("Failed to load dashboard metrics:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  if (loading) {
    return <ClientDashboardSkeleton />;
  }

  // Financial calculations
  const totalBilled = invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + (inv.paidAmount || 0), 0);
  const pendingBalance = invoices.reduce((acc, inv) => acc + (inv.pendingAmount ?? (inv.totalAmount - (inv.paidAmount || 0))), 0);
  const pendingInvoicesCount = invoices.filter((inv) => (inv.status || "").toUpperCase() !== "PAID").length;

  const activeProjects = projects.filter((p) => (p.status || "").toUpperCase() !== "COMPLETED");
  const displayProjects = activeProjects.length > 0 ? activeProjects.slice(0, 3) : projects.slice(0, 3);
  const recentTickets = tickets.slice(0, 3);
  const recentInvoices = invoices.slice(0, 4);
  const activeOffers = offers.filter((o) => o.active !== false).slice(0, 2);
  const latestArticles = articles.slice(0, 3);

  const getStatusColor = (status?: string) => {
    const s = (status || "").toUpperCase();
    if (s.includes("COMPLETE") || s === "PAID") return { bg: "#ecfdf5", text: "#059669", border: "#a7f3d0" };
    if (s.includes("PROGRESS") || s.includes("REVIEW")) return { bg: "#eff6ff", text: "#2563eb", border: "#bfdbfe" };
    if (s.includes("PENDING") || s.includes("HOLD")) return { bg: "#fffbeb", text: "#d97706", border: "#fde68a" };
    return { bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" };
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3.5, width: "100%", pb: 4 }}>
      {/* 1. WELCOME HERO SECTION */}
      <Box
        sx={{
          bgcolor: "#ffffff",
          borderRadius: "12px",
          border: `1px solid ${tokens.colors.secondary[200]}`,
          p: { xs: 2.5, sm: 3.5 },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2.5,
          boxShadow: tokens.shadows.card,
          backgroundImage: "linear-gradient(135deg, rgba(255,255,255,1) 0%, rgba(248,250,252,0.8) 100%)",
        }}
      >
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 0.75 }}>
            <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ letterSpacing: "-0.02em" }}>
              Welcome back, {clientName} 👋
            </Typography>
          </Box>
          <Typography variant="body2" color="#64748b" sx={{ fontSize: "0.9375rem" }}>
            Here's an overview of your projects, updates and account activity.
          </Typography>
        </Box>

        {/* Quick Action Buttons */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => navigate("/projects")}
            startIcon={<FolderSpecialOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              borderRadius: "8px",
              borderColor: tokens.colors.secondary[200],
              color: tokens.colors.secondary[700],
              fontWeight: 600,
              bgcolor: "#ffffff",
              "&:hover": { bgcolor: tokens.colors.secondary[50], borderColor: tokens.colors.secondary[300] },
            }}
          >
            View My Projects
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => navigate("/invoices")}
            startIcon={<ReceiptLongOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              borderRadius: "8px",
              borderColor: tokens.colors.secondary[200],
              color: tokens.colors.secondary[700],
              fontWeight: 600,
              bgcolor: "#ffffff",
              "&:hover": { bgcolor: tokens.colors.secondary[50], borderColor: tokens.colors.secondary[300] },
            }}
          >
            Make a Payment
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => navigate("/tickets")}
            startIcon={<ForumOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              borderRadius: "8px",
              borderColor: tokens.colors.secondary[200],
              color: tokens.colors.secondary[700],
              fontWeight: 600,
              bgcolor: "#ffffff",
              "&:hover": { bgcolor: tokens.colors.secondary[50], borderColor: tokens.colors.secondary[300] },
            }}
          >
            Contact Support
          </Button>

          <Button
            variant="contained"
            size="small"
            onClick={() => navigate("/offers")}
            startIcon={<LocalOfferOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              borderRadius: "8px",
              bgcolor: tokens.colors.primary.main,
              color: "#ffffff",
              fontWeight: 600,
              "&:hover": { bgcolor: tokens.colors.primary.dark },
            }}
          >
            View Offers
          </Button>
        </Box>
      </Box>

      {/* 2. STATS & METRICS CARDS */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: 2.5,
        }}
      >
        {/* Metric 1: Active Projects */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}` }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}>
              <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                Active Projects
              </Typography>
              <Avatar sx={{ width: 36, height: 36, bgcolor: "#eff6ff", color: tokens.colors.primary.main, borderRadius: "8px" }}>
                <FolderSpecialOutlinedIcon sx={{ fontSize: 20 }} />
              </Avatar>
            </Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ letterSpacing: "-0.02em" }}>
              {activeProjects.length}
            </Typography>
            <Typography variant="caption" color="#64748b" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <span>{projects.length} total across all contracts</span>
            </Typography>
          </CardContent>
        </Card>

        {/* Metric 2: Outstanding Balance */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}` }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}>
              <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                Outstanding Balance
              </Typography>
              <Avatar sx={{ width: 36, height: 36, bgcolor: "#fef3c7", color: "#d97706", borderRadius: "8px" }}>
                <ReceiptLongOutlinedIcon sx={{ fontSize: 20 }} />
              </Avatar>
            </Box>
            <Typography variant="h4" fontWeight={800} color={pendingBalance > 0 ? "#b45309" : "#059669"} sx={{ letterSpacing: "-0.02em" }}>
              {formatClientCurrency(pendingBalance, user?.preferredCurrency || invoices[0]?.currency)}
            </Typography>
            <Typography variant="caption" color="#64748b" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <span>{pendingInvoicesCount} pending invoices due</span>
            </Typography>
          </CardContent>
        </Card>

        {/* Metric 3: Total Paid */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}` }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}>
              <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                Settled Payments
              </Typography>
              <Avatar sx={{ width: 36, height: 36, bgcolor: "#ecfdf5", color: "#059669", borderRadius: "8px" }}>
                <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
              </Avatar>
            </Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ letterSpacing: "-0.02em" }}>
              {formatClientCurrency(totalPaid, user?.preferredCurrency || invoices[0]?.currency)}
            </Typography>
            <Typography variant="caption" color="#64748b" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <TrendingUpIcon sx={{ fontSize: 15, color: "#10b981" }} />
              <span>Out of {formatClientCurrency(totalBilled, user?.preferredCurrency || invoices[0]?.currency)} billed</span>
            </Typography>
          </CardContent>
        </Card>

        {/* Metric 4: Support Tickets */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}` }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}>
              <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                Active Inquiries
              </Typography>
              <Avatar sx={{ width: 36, height: 36, bgcolor: "#f3e8ff", color: "#7c3aed", borderRadius: "8px" }}>
                <ForumOutlinedIcon sx={{ fontSize: 20 }} />
              </Avatar>
            </Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ letterSpacing: "-0.02em" }}>
              {tickets.filter((t) => (t.status || "").toUpperCase() !== "RESOLVED" && (t.status || "").toUpperCase() !== "CLOSED").length}
            </Typography>
            <Typography variant="caption" color="#64748b" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <span>{tickets.length} total tickets logged</span>
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* 3. ACTIVE PROJECTS SECTION */}
      <Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="#0f172a">
              Active Projects & Workspaces
            </Typography>
            <Typography variant="body2" color="#64748b">
              Real-time progress, sprint milestones, and deliverables.
            </Typography>
          </Box>
          <Button
            size="small"
            onClick={() => navigate("/projects")}
            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
            sx={{ fontWeight: 600, color: tokens.colors.primary.main }}
          >
            View All ({projects.length})
          </Button>
        </Box>

        {displayProjects.length === 0 ? (
          <Card sx={{ borderRadius: "12px", border: `1px dashed ${tokens.colors.secondary[300]}`, p: 4, textAlign: "center" }}>
            <FolderSpecialOutlinedIcon sx={{ fontSize: 40, color: "#94a3b8", mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
              No Projects Assigned Yet
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ maxWidth: 440, mx: "auto", mb: 2 }}>
              Your dedicated development workspaces will appear here once initiated by your account manager.
            </Typography>
            <Button
              variant="contained"
              size="small"
              onClick={() => navigate("/tickets")}
              startIcon={<AddIcon />}
              sx={{ bgcolor: tokens.colors.primary.main, borderRadius: "8px" }}
            >
              Request New Service
            </Button>
          </Card>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: `repeat(${Math.min(displayProjects.length, 3)}, 1fr)` }, gap: 2.5 }}>
            {displayProjects.map((proj) => {
              const progress = proj.progressPercentage ?? (proj.status === "COMPLETED" ? 100 : 35);
              const statusStyle = getStatusColor(proj.status);
              return (
                <Card
                  key={proj.id}
                  onClick={() => navigate(`/projects/${proj.id}`)}
                  sx={{
                    borderRadius: "12px",
                    border: `1px solid ${tokens.colors.secondary[200]}`,
                    p: 2.75,
                    cursor: "pointer",
                    boxShadow: tokens.shadows.card,
                    transition: "all 0.2s ease",
                    "&:hover": {
                      transform: "translateY(-3px)",
                      boxShadow: tokens.shadows.cardHover,
                      borderColor: tokens.colors.primary[200],
                    },
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                    <Chip
                      label={proj.status?.replace("_", " ") || "ACTIVE"}
                      size="small"
                      sx={{
                        bgcolor: statusStyle.bg,
                        color: statusStyle.text,
                        border: `1px solid ${statusStyle.border}`,
                        fontWeight: 700,
                        fontSize: "0.72rem",
                        height: 22,
                        borderRadius: "6px",
                      }}
                    />
                    <Typography variant="caption" color="#94a3b8" fontWeight={600}>
                      {proj.projectCode || `PRJ-${proj.id}`}
                    </Typography>
                  </Box>

                  <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.3, mb: 0.5 }} noWrap>
                    {proj.projectName}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="#64748b"
                    sx={{
                      fontSize: "0.8125rem",
                      mb: 2.5,
                      minHeight: 38,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                    }}
                  >
                    {proj.description || "Active software deliverable managed under Webliix engineering scope."}
                  </Typography>

                  {/* Progress bar */}
                  <Box sx={{ mb: 2.5 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.75 }}>
                      <Typography variant="caption" fontWeight={600} color="#475569">
                        Sprint Completion
                      </Typography>
                      <Typography variant="caption" fontWeight={800} color="#0f172a">
                        {progress}%
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{
                        height: 6,
                        borderRadius: 3,
                        bgcolor: "#e2e8f0",
                        "& .MuiLinearProgress-bar": {
                          borderRadius: 3,
                          bgcolor: progress === 100 ? "#10b981" : tokens.colors.primary.main,
                        },
                      }}
                    />
                  </Box>

                  <Divider sx={{ my: 1.5, borderColor: "#f1f5f9" }} />

                  {/* Metadata Row */}
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                      <CalendarMonthOutlinedIcon sx={{ fontSize: 16, color: "#94a3b8" }} />
                      <Typography variant="caption" color="#64748b" fontWeight={500}>
                        Due {proj.expectedEndDate || proj.dueDate || "Ongoing"}
                      </Typography>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: tokens.colors.primary.main }}>
                      <Typography variant="caption" fontWeight={700}>
                        Details
                      </Typography>
                      <ArrowForwardIcon sx={{ fontSize: 14 }} />
                    </Box>
                  </Box>
                </Card>
              );
            })}
          </Box>
        )}
      </Box>

      {/* 4. TWO-COLUMN WORKSPACE: Recent Invoices & Available Offers */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.2fr 1fr" }, gap: 3 }}>
        {/* Left Column: Recent Invoices & Payments */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}`, p: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2.5 }}>
            <Box>
              <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                Recent Invoices & Billing Ledger
              </Typography>
              <Typography variant="caption" color="#64748b">
                Track payments and download invoice receipts.
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={() => navigate("/invoices")}
              endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
              sx={{ fontWeight: 600, color: tokens.colors.primary.main }}
            >
              All Invoices
            </Button>
          </Box>

          {recentInvoices.length === 0 ? (
            <Box sx={{ p: 3, textAlign: "center", color: "#64748b" }}>
              <ReceiptLongOutlinedIcon sx={{ fontSize: 32, color: "#cbd5e1", mb: 1 }} />
              <Typography variant="body2">No invoices recorded on file.</Typography>
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {recentInvoices.map((inv) => {
                const isPaid = (inv.status || "").toUpperCase() === "PAID";
                return (
                  <Box
                    key={inv.id}
                    onClick={() => navigate("/invoices")}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      p: 1.75,
                      borderRadius: "8px",
                      border: "1px solid #f1f5f9",
                      bgcolor: "#f8fafc",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      "&:hover": { bgcolor: "#f1f5f9", borderColor: "#e2e8f0" },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: "8px",
                          bgcolor: isPaid ? "#ecfdf5" : "#fffbeb",
                          color: isPaid ? "#059669" : "#d97706",
                        }}
                      >
                        <ReceiptLongOutlinedIcon sx={{ fontSize: 18 }} />
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={700} color="#0f172a">
                          {inv.invoiceNumber}
                        </Typography>
                        <Typography variant="caption" color="#64748b">
                          Due {inv.dueDate || "On Receipt"} • {inv.projectName || "General Services"}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ textAlign: "right" }}>
                      <Typography variant="body2" fontWeight={800} color="#0f172a">
                        {formatClientCurrency(inv.totalAmount, inv.currency || user?.preferredCurrency)}
                      </Typography>
                      <Chip
                        label={inv.status || "PENDING"}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: "0.6875rem",
                          fontWeight: 700,
                          bgcolor: isPaid ? "#ecfdf5" : "#fffbeb",
                          color: isPaid ? "#059669" : "#d97706",
                          borderRadius: "4px",
                        }}
                      />
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Card>

        {/* Right Column: Exclusive Client Offers */}
        <Card sx={{ borderRadius: "12px", border: `1px solid ${tokens.colors.secondary[200]}`, p: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2.5 }}>
            <Box>
              <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                Exclusive Offers & Perks
              </Typography>
              <Typography variant="caption" color="#64748b">
                Special savings available for your account.
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={() => navigate("/offers")}
              endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
              sx={{ fontWeight: 600, color: tokens.colors.primary.main }}
            >
              All Perks
            </Button>
          </Box>

          {activeOffers.length === 0 ? (
            <Box sx={{ p: 3, textAlign: "center", color: "#64748b" }}>
              <LocalOfferOutlinedIcon sx={{ fontSize: 32, color: "#cbd5e1", mb: 1 }} />
              <Typography variant="body2">No special promotions active currently.</Typography>
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {activeOffers.map((offer) => (
                <Box
                  key={offer.id}
                  sx={{
                    p: 2,
                    borderRadius: "10px",
                    border: `1px solid #e0e7ff`,
                    bgcolor: "#fdfefe",
                    background: "linear-gradient(135deg, #ffffff 0%, #f5f8ff 100%)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                      {offer.title}
                    </Typography>
                    <Chip
                      label={offer.discount || "SPECIAL OFFER"}
                      size="small"
                      sx={{
                        bgcolor: "#eef2ff",
                        color: "#4f46e5",
                        fontWeight: 800,
                        fontSize: "0.72rem",
                        height: 22,
                        borderRadius: "6px",
                      }}
                    />
                  </Box>

                  <Typography variant="caption" color="#64748b" sx={{ lineHeight: 1.4 }}>
                    {offer.description}
                  </Typography>

                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 0.5 }}>
                    {offer.code && (
                      <Box
                        onClick={() => handleCopyCode(offer.code)}
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 1,
                          px: 1.5,
                          py: 0.5,
                          borderRadius: "6px",
                          border: "1px dashed #6366f1",
                          bgcolor: "#ffffff",
                          cursor: "pointer",
                          "&:hover": { bgcolor: "#f5f3ff" },
                        }}
                      >
                        <Typography variant="caption" fontWeight={800} color="#4f46e5" sx={{ letterSpacing: "0.05em" }}>
                          {offer.code}
                        </Typography>
                        <Tooltip title={copiedCode === offer.code ? "Copied!" : "Copy Code"}>
                          <ContentCopyIcon sx={{ fontSize: 13, color: "#6366f1" }} />
                        </Tooltip>
                      </Box>
                    )}

                    <Button
                      size="small"
                      onClick={() => navigate("/tickets")}
                      sx={{
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        textTransform: "none",
                        color: "#4f46e5",
                      }}
                    >
                      Apply to Service →
                    </Button>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Card>
      </Box>

      {/* 5. LATEST ARTICLES & INSIGHTS */}
      {latestArticles.length > 0 && (
        <Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#0f172a">
                Insights, Updates & Ideas
              </Typography>
              <Typography variant="body2" color="#64748b">
                Explore useful insights, website tips, technology updates and ideas to help your business grow.
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={() => navigate("/articles")}
              endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
              sx={{ fontWeight: 600, color: tokens.colors.primary.main }}
            >
              View All Insights
            </Button>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {latestArticles.map((art) => (
              <Card
                key={art.id}
                onClick={() => navigate("/articles")}
                sx={{
                  borderRadius: "12px",
                  border: `1px solid ${tokens.colors.secondary[200]}`,
                  cursor: "pointer",
                  overflow: "hidden",
                  boxShadow: tokens.shadows.card,
                  transition: "all 0.2s ease",
                  display: "flex",
                  flexDirection: "column",
                  "&:hover": {
                    transform: "translateY(-3px)",
                    boxShadow: tokens.shadows.cardHover,
                  },
                }}
              >
                {art.coverImage && (
                  <Box
                    component="img"
                    src={art.coverImage}
                    alt={art.title}
                    sx={{ width: "100%", height: 140, objectFit: "cover" }}
                  />
                )}
                <CardContent sx={{ p: 2.5, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                      <Chip
                        label={art.category || "TECH"}
                        size="small"
                        sx={{
                          bgcolor: "#f1f5f9",
                          color: "#334155",
                          fontWeight: 700,
                          fontSize: "0.6875rem",
                          height: 20,
                          borderRadius: "4px",
                        }}
                      />
                      <Typography variant="caption" color="#94a3b8">
                        {art.readTimeMinutes ? `${art.readTimeMinutes} min read` : "Insight"}
                      </Typography>
                    </Box>

                    <Typography
                      variant="subtitle2"
                      fontWeight={800}
                      color="#0f172a"
                      sx={{
                        lineHeight: 1.35,
                        mb: 0.75,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {art.title}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="#64748b"
                      sx={{
                        lineHeight: 1.4,
                        display: "-webkit-box",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {art.excerpt || art.content?.slice(0, 90) || "Read the latest update from Webliix engineering."}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 2, pt: 1.5, borderTop: "1px solid #f1f5f9" }}>
                    <Typography variant="caption" color="#94a3b8">
                      {art.publishedAt ? formatClientDate(art.publishedAt, user?.timezone) : "Recently published"}
                    </Typography>
                    <Typography variant="caption" fontWeight={700} color={tokens.colors.primary.main} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      Read Article <OpenInNewIcon sx={{ fontSize: 13 }} />
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}
