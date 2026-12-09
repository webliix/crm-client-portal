import { useState, useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Button from "@mui/material/Button";
import Avatar from "@mui/material/Avatar";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import HourglassTopOutlinedIcon from "@mui/icons-material/HourglassTopOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { tokens } from "../theme/tokens";
import { authService, useClientUser } from "../services/authService";
import { invoiceApi, type ClientInvoice, type ClientInvoiceTemplate } from "../services/invoiceApi";
import { formatClientCurrency, formatClientDate } from "../utils/localization";
import { BrandLoader } from "../components/common/BrandLoader";
import { ClientKpiSkeleton, ClientFadeWebliixLoader } from "../components/common/ClientSkeleton";
import { GeometricBadge } from "../components/common/PortalIllustrations";

function escapeClientHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeClientHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<\/?(?:iframe|object|embed|form)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function resolveTemplateText(
  raw: string | undefined,
  inv: ClientInvoice,
  fallbackCur: string,
  tpl?: ClientInvoiceTemplate | null,
  htmlMode = false
): string {
  if (!raw) return "";
  const esc = (v: string) => (htmlMode ? escapeClientHtml(v) : v);
  const cur = (inv.currency || fallbackCur || "INR").toUpperCase();
  const fmt = (v?: number) => formatClientCurrency(v ?? 0, cur);
  const accent = tpl?.accentColor || "#0f172a";
  const pendingVal = inv.pendingAmount ?? Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0));
  const projectName = inv.projectName || inv.project?.projectName || "Engineering Services";
  const issueDate = inv.issueDate ? formatClientDate(inv.issueDate) : formatClientDate(new Date());
  const dueDate = inv.dueDate ? formatClientDate(inv.dueDate) : "Upon Receipt";

  const itemsRowsHtml =
    inv.items && inv.items.length > 0
      ? inv.items
          .map((item, idx) => {
            const lineTotal = item.totalPrice ?? (item.quantity || 1) * (item.unitPrice || 0);
            return `<tr>
              <td>${item.quantity || 1}</td>
              <td>${idx + 1}</td>
              <td><strong>${escapeClientHtml(item.itemName || "Deliverable")}</strong>${
                item.description ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${escapeClientHtml(item.description)}</div>` : ""
              }</td>
              <td class="text-right">${escapeClientHtml(fmt(item.unitPrice || 0))}</td>
              <td class="text-right"><strong>${escapeClientHtml(fmt(lineTotal))}</strong></td>
            </tr>`;
          })
          .join("\n")
      : `<tr>
          <td>1</td>
          <td>01</td>
          <td><strong>${escapeClientHtml(projectName)}</strong></td>
          <td class="text-right">${escapeClientHtml(fmt(inv.subtotal || inv.totalAmount || 0))}</td>
          <td class="text-right"><strong>${escapeClientHtml(fmt(inv.totalAmount || 0))}</strong></td>
        </tr>`;

  const statusText = (inv.status || "DRAFT").toUpperCase();
  const statusBg = statusText === "PAID" ? "#dcfce7" : statusText === "OVERDUE" ? "#fee2e2" : "#fef3c7";
  const statusFg = statusText === "PAID" ? "#15803d" : statusText === "OVERDUE" ? "#b91c1c" : "#b45309";
  const statusBadgeHtml = `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:800;background:${statusBg};color:${statusFg};">${escapeClientHtml(statusText)}</span>`;

  const map: Record<string, string> = {
    "{{COMPANY_NAME}}": esc(tpl?.companyName || "Webliix Hub"),
    "{{COMPANY_TAGLINE}}": esc(tpl?.companyTagline || ""),
    "{{COMPANY_LOGO_URL}}": esc(tpl?.logoUrl || "https://res.cloudinary.com/vhth8clt/image/upload/v1788210409/logo.png"),
    "{{COMPANY_ADDRESS}}": esc(tpl?.companyAddress || ""),
    "{{COMPANY_EMAIL}}": esc(tpl?.companyEmail || "contact@webliix.com"),
    "{{COMPANY_PHONE}}": esc(tpl?.companyPhone || "+91 93101 81569"),
    "{{COMPANY_WEBSITE}}": esc(tpl?.companyWebsite || "https://webliix.com"),
    "{{TAX_LABEL}}": esc(tpl?.taxLabel || "Tax ID"),
    "{{TAX_NUMBER}}": esc(tpl?.taxRegistrationNumber || ""),
    "{{ACCENT_COLOR}}": accent,
    "{{INVOICE_NUMBER}}": esc(inv.invoiceNumber || "DRAFT"),
    "{{INVOICE_STATUS}}": esc(inv.status || "DRAFT"),
    "{{PROJECT_NAME}}": esc(projectName),
    "{{PROJECT_CODE}}": esc(inv.projectCode || ""),
    "{{CUSTOMER_COMPANY}}": esc(inv.customerCompanyName || inv.customerName || "Webliix Client"),
    "{{CUSTOMER_NAME}}": esc(inv.customerName || inv.customerCompanyName || "Authorized Signatory"),
    "{{CUSTOMER_COUNTRY}}": esc(""),
    "{{CUSTOMER_ID}}": esc(String(inv.customerId || inv.id)),
    "{{CURRENCY}}": esc(cur),
    "{{SUBTOTAL_AMOUNT}}": esc(fmt(inv.subtotal || inv.totalAmount || 0)),
    "{{TAX_AMOUNT}}": esc(fmt(inv.taxAmount || 0)),
    "{{DISCOUNT_AMOUNT}}": esc(fmt(inv.discountAmount || 0)),
    "{{TOTAL_AMOUNT}}": esc(fmt(inv.totalAmount)),
    "{{PAID_AMOUNT}}": esc(fmt(inv.paidAmount)),
    "{{PENDING_AMOUNT}}": esc(fmt(pendingVal)),
    "{{ISSUE_DATE}}": esc(issueDate),
    "{{DUE_DATE}}": esc(dueDate),
    "{{BILL_TO_LABEL}}": esc(tpl?.billToLabel || "Bill to:"),
    "{{SHIP_TO_LABEL}}": esc(tpl?.shipToLabel || "Ship to / Deployment:"),
    "{{DELIVERY_METHOD}}": esc(tpl?.deliveryMethodText || "Digital Delivery / Remote Deployment"),
    "{{PAYMENT_TERMS}}": esc((tpl?.paymentTermsText || "Contractual Schedule ({{CURRENCY}})").split("{{CURRENCY}}").join(cur)),
    "{{PAYMENT_INSTRUCTIONS}}": esc(tpl?.paymentInstructions || inv.notes || ""),
    "{{TERMS_AND_CONDITIONS}}": esc(tpl?.termsAndConditions || ""),
    "{{THANK_YOU_MESSAGE}}": esc(tpl?.thankYouMessage || "Thank you for your business!"),
    "{{SIGNATORY_NAME}}": esc(tpl?.signatoryName || ""),
    "{{FOOTER_TEXT}}": esc(tpl?.footerText || ""),
    "{{ITEMS_ROWS_HTML}}": itemsRowsHtml,
    "{{FX_NOTE_HTML}}": "",
    "{{STATUS_BADGE_HTML}}": statusBadgeHtml,
  };
  let text = raw;
  Object.entries(map).forEach(([k, v]) => {
    text = text.split(k).join(v);
  });
  return text;
}

export default function ClientInvoicesPage() {
  const user = useClientUser();
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [template, setTemplate] = useState<ClientInvoiceTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<ClientInvoice | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    Promise.all([
      invoiceApi.getMyInvoices(),
      invoiceApi.getInvoiceTemplate(),
    ]).then(([data, tpl]) => {
      setInvoices(data);
      if (tpl) setTemplate(tpl);
      setLoading(false);
    });
  }, []);

  const handleViewInvoice = async (inv: ClientInvoice) => {
    setLoadingDetails(true);
    setSelectedInvoice(inv);
    try {
      const details = await invoiceApi.getInvoiceDetails(inv.id);
      if (details) {
        setSelectedInvoice(details);
      }
    } catch {
      // Keep existing invoice data
    } finally {
      setLoadingDetails(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const totalBilling = invoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0);
  const totalPaid = invoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0);
  const totalPending = invoices.reduce((sum, i) => sum + (i.pendingAmount || 0), 0);
  const summaryCurrency = user?.preferredCurrency || invoices[0]?.currency || "INR";
  const formatAmount = (amt: number | undefined | null, invCurrency?: string) =>
    formatClientCurrency(amt, invCurrency || user?.preferredCurrency || "INR");

  return (
    <Box sx={{ p: { xs: 2.5, md: 4 } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} color={tokens.colors.secondary[900]} gutterBottom>
          Your billing, all in one place.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Review invoices, track payments and access your billing history.
        </Typography>
      </Box>

      {/* KPI Cards in Webliix Modern Style */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 3, mb: 4 }}>
        {loading ? (
          <>
            <ClientKpiSkeleton />
            <ClientKpiSkeleton />
            <ClientKpiSkeleton />
          </>
        ) : (
          <>
            <Card
              sx={{
                borderRadius: "12px",
                bgcolor: "#ffffff",
                border: `1px solid ${tokens.colors.secondary[200]}`,
                boxShadow: tokens.shadows.card,
                transition: "transform 0.15s ease",
                "&:hover": { transform: "translateY(-2px)", boxShadow: tokens.shadows.cardHover },
              }}
            >
              <CardContent sx={{ p: 3, display: "flex", alignItems: "center", gap: 2.5 }}>
                <Avatar
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: "#f0f9ff",
                    color: tokens.colors.info.main,
                    borderRadius: "10px",
                  }}
                >
                  <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 24 }} />
                </Avatar>
                <Box>
                  <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                    Total Contract Billed
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="#0f172a">
                    {formatClientCurrency(totalBilling, summaryCurrency)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {invoices.length} invoices generated
                  </Typography>
                </Box>
              </CardContent>
            </Card>

            <Card
              sx={{
                borderRadius: "12px",
                bgcolor: "#ffffff",
                border: `1px solid ${tokens.colors.secondary[200]}`,
                boxShadow: tokens.shadows.card,
                transition: "transform 0.15s ease",
                "&:hover": { transform: "translateY(-2px)", boxShadow: tokens.shadows.cardHover },
              }}
            >
              <CardContent sx={{ p: 3, display: "flex", alignItems: "center", gap: 2.5 }}>
                <Avatar
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: "#ecfdf5",
                    color: tokens.colors.success.main,
                    borderRadius: "10px",
                  }}
                >
                  <CheckCircleOutlinedIcon sx={{ fontSize: 24 }} />
                </Avatar>
                <Box>
                  <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                    Total Paid Amount
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color={tokens.colors.success.main}>
                    {formatClientCurrency(totalPaid, summaryCurrency)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Settled payments
                  </Typography>
                </Box>
              </CardContent>
            </Card>

            <Card
              sx={{
                borderRadius: "12px",
                bgcolor: "#ffffff",
                border: `1px solid ${tokens.colors.secondary[200]}`,
                boxShadow: tokens.shadows.card,
                transition: "transform 0.15s ease",
                "&:hover": { transform: "translateY(-2px)", boxShadow: tokens.shadows.cardHover },
              }}
            >
              <CardContent sx={{ p: 3, display: "flex", alignItems: "center", gap: 2.5 }}>
                <Avatar
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: totalPending > 0 ? "#fffbeb" : "#f1f5f9",
                    color: totalPending > 0 ? tokens.colors.warning.main : "#64748b",
                    borderRadius: "10px",
                  }}
                >
                  <HourglassTopOutlinedIcon sx={{ fontSize: 24 }} />
                </Avatar>
                <Box>
                  <Typography variant="caption" fontWeight={600} color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                    Outstanding Balance
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color={totalPending > 0 ? tokens.colors.warning.dark : "text.secondary"}>
                    {formatClientCurrency(totalPending, summaryCurrency)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {invoices.filter((i) => (i.status || "").toUpperCase() !== "PAID").length} invoices pending
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </>
        )}
      </Box>

      {/* Invoice Table */}
      {loading ? (
        <Box sx={{ py: 6, textAlign: "center" }}>
          <ClientFadeWebliixLoader message="Loading invoices & financial records..." size="medium" />
        </Box>
      ) : invoices.length === 0 ? (
        <Card sx={{ p: 6, textAlign: "center", borderRadius: tokens.borderRadius.lg, border: `1px solid ${tokens.colors.secondary[200]}` }}>
          <ReceiptLongOutlinedIcon sx={{ fontSize: 56, color: tokens.colors.secondary[300], mb: 2 }} />
          <Typography variant="h6" fontWeight={800} color={tokens.colors.secondary[800]} gutterBottom>
            No Invoices Found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            You currently have no billed invoices on record.
          </Typography>
        </Card>
      ) : (
        <Card sx={{ borderRadius: tokens.borderRadius.lg, overflow: "hidden", border: `1px solid ${tokens.colors.secondary[200]}`, boxShadow: tokens.shadows.sm }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: tokens.colors.secondary[50] }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Project / Service</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Issue Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Total Billed</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Paid</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Pending Due</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: "right" }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: tokens.colors.primary.main }}>
                      {inv.invoiceNumber}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {inv.projectName || inv.project?.projectName || "Webliix Software Services"}
                    </TableCell>
                    <TableCell>{formatClientDate(inv.issueDate, user?.timezone)}</TableCell>
                    <TableCell>{formatClientDate(inv.dueDate, user?.timezone)}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{formatAmount(inv.totalAmount, inv.currency)}</TableCell>
                    <TableCell sx={{ color: tokens.colors.success[700], fontWeight: 600 }}>
                      {formatAmount(inv.paidAmount, inv.currency)}
                    </TableCell>
                    <TableCell sx={{ color: (inv.pendingAmount || 0) > 0 ? tokens.colors.warning[700] : "text.secondary", fontWeight: 600 }}>
                      {formatAmount(inv.pendingAmount, inv.currency)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={inv.status || "PAID"}
                        color={
                          inv.status === "PAID"
                            ? "success"
                            : inv.status === "PARTIALLY_PAID"
                            ? "info"
                            : inv.status === "OVERDUE"
                            ? "error"
                            : "warning"
                        }
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell sx={{ textAlign: "right" }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                        onClick={() => handleViewInvoice(inv)}
                        sx={{
                          textTransform: "none",
                          fontWeight: 700,
                          borderRadius: `${tokens.borderRadius.sm}px`,
                          fontSize: "0.75rem",
                        }}
                      >
                        View & Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* OFFICIAL INVOICE STATEMENT MODAL / PRINTABLE VIEW                         */}
      {/* ========================================================================= */}
      <Dialog
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          id: "printable-invoice-modal",
          sx: {
            borderRadius: `${tokens.borderRadius.lg}px`,
            "@media print": {
              boxShadow: "none",
              margin: 0,
              maxWidth: "100%",
              width: "100%",
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            p: 3,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: `1px solid ${tokens.colors.secondary[200]}`,
            "@media print": { display: "none" },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <ReceiptLongOutlinedIcon color="primary" />
            <Typography variant="h6" fontWeight={800}>
              Invoice Statement — {selectedInvoice?.invoiceNumber}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<PrintOutlinedIcon />}
              onClick={handlePrint}
              sx={{ fontWeight: 700, textTransform: "none" }}
            >
              Print / Save PDF
            </Button>
            <Button onClick={() => setSelectedInvoice(null)} sx={{ textTransform: "none" }}>
              Close
            </Button>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          {loadingDetails ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : selectedInvoice ? (
            template?.useCustomHtml && template?.customHtmlBody?.trim() ? (
              <Box sx={{ bgcolor: "#ffffff" }}>
                {template.customCss && (
                  <style>
                    {`.webliix-client-invoice-scope {\n${resolveTemplateText(template.customCss.replace(/<\/style>/gi, ""), selectedInvoice, summaryCurrency, template, false)}\n}`}
                  </style>
                )}
                <div
                  className="webliix-client-invoice-scope"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeClientHtml(
                      resolveTemplateText(template.customHtmlBody, selectedInvoice, summaryCurrency, template, true)
                    ),
                  }}
                />
              </Box>
            ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {/* Printable Header */}
              {/* ========================================================= */}
              {/* EXACT WEBLIIX OFFICIAL INVOICE TEMPLATE (PDF MATCH)        */}
              {/* ========================================================= */}
              {/* Header: Logo, Template Info and Invoice Date */}
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", pb: 1.5, borderBottom: `2px solid ${template?.accentColor || "#0f172a"}` }}>
                <Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                    <Box
                      component="img"
                      src={template?.logoUrl || "https://res.cloudinary.com/vhth8clt/image/upload/v1788210409/logo.png"}
                      alt={template?.companyName || "Webliix Logo"}
                      sx={{ height: 46, maxWidth: 180, objectFit: "contain" }}
                    />
                    {template?.companyName && (
                      <Box>
                        <Typography variant="subtitle1" fontWeight={900} color={template?.accentColor || "#0f172a"}>
                          {template.companyName}
                        </Typography>
                        {template.companyTagline && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {template.companyTagline}
                          </Typography>
                        )}
                      </Box>
                    )}
                  </Box>
                  {template?.showTaxRegistration !== false && template?.taxRegistrationNumber && (
                    <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: "block", mt: 0.75 }}>
                      {template.taxLabel || "Tax ID"}: {template.taxRegistrationNumber}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  <Typography variant="body2" fontWeight={800} color={template?.accentColor || "#0f172a"}>
                    DATE: {formatClientDate(selectedInvoice.issueDate || new Date(), user?.timezone)}
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    CURRENCY: {(selectedInvoice.currency || summaryCurrency).toUpperCase()}
                  </Typography>
                </Box>
              </Box>

              {/* Invoice Title */}
              <Box sx={{ textAlign: "center", my: 1 }}>
                <Typography variant="h4" fontWeight={900} letterSpacing="0.05em" sx={{ color: template?.accentColor || "#0f172a" }}>
                  {resolveTemplateText(template?.titleText || "INVOICE #{{INVOICE_NUMBER}}", selectedInvoice, summaryCurrency)}
                </Typography>
                {template?.headerNote && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {resolveTemplateText(template.headerNote, selectedInvoice, summaryCurrency)}
                  </Typography>
                )}
              </Box>

              {/* Bill to / Ship to Grid */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 3, border: "1px solid #cbd5e1", borderRadius: 1.5, p: 2, bgcolor: "#f8fafc" }}>
                <Box>
                  <Typography variant="subtitle2" fontWeight={900} color="#0f172a" sx={{ borderBottom: "1px solid #cbd5e1", pb: 0.5, mb: 1 }}>
                    {template?.billToLabel || "Bill to:"}
                  </Typography>
                  <Typography variant="body2"><strong>Client / Company:</strong> {selectedInvoice.customerCompanyName || selectedInvoice.customerName || "Webliix Client"}</Typography>
                  <Typography variant="body2"><strong>Contact Person:</strong> {selectedInvoice.customerName || selectedInvoice.customerCompanyName || "Authorized Signatory"}</Typography>
                  <Typography variant="body2"><strong>Client ID#:</strong> #{selectedInvoice.customerId || selectedInvoice.id}</Typography>
                  <Typography variant="body2">
                    <strong>Project Name:</strong> {selectedInvoice.projectName || selectedInvoice.project?.projectName || "Engineering Services"}
                    {selectedInvoice.projectCode ? ` (${selectedInvoice.projectCode})` : ""}
                  </Typography>
                  {selectedInvoice.projectId && (
                    <Typography variant="body2"><strong>Project Ref ID:</strong> #{selectedInvoice.projectId}</Typography>
                  )}
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={900} color="#0f172a" sx={{ borderBottom: "1px solid #cbd5e1", pb: 0.5, mb: 1 }}>
                    {template?.shipToLabel || "Ship to / Deployment:"}
                  </Typography>
                  <Typography variant="body2"><strong>Recipient:</strong> {selectedInvoice.customerCompanyName || selectedInvoice.customerName || "Webliix Client"}</Typography>
                  <Typography variant="body2"><strong>Delivery:</strong> {template?.deliveryMethodText || "Digital Delivery / Remote Deployment"}</Typography>
                  <Typography variant="body2"><strong>Status:</strong> {selectedInvoice.status || "DRAFT"}</Typography>
                  <Typography variant="body2"><strong>Portal:</strong> login.webliix.com</Typography>
                </Box>
              </Box>

              {/* Sub-grid: Payment Due, Salesperson, Terms, Status */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }, gap: 1.5, border: "1px solid #cbd5e1", borderRadius: 1, p: 1.5, bgcolor: "#f1f5f9", textAlign: "center" }}>
                <Box>
                  <Typography variant="caption" fontWeight={800} color="text.secondary">PAYMENT DUE</Typography>
                  <Typography variant="body2" fontWeight={800}>{selectedInvoice.dueDate ? formatClientDate(selectedInvoice.dueDate, user?.timezone) : "Upon Receipt"}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" fontWeight={800} color="text.secondary">ASSOCIATED PROJECT</Typography>
                  <Typography variant="body2" fontWeight={800} sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {selectedInvoice.projectName || selectedInvoice.project?.projectName || "Webliix Project"}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" fontWeight={800} color="text.secondary">PAYMENT TERMS</Typography>
                  <Typography variant="body2" fontWeight={800}>{resolveTemplateText(template?.paymentTermsText || "Contractual Schedule ({{CURRENCY}})", selectedInvoice, summaryCurrency, template)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" fontWeight={800} color="text.secondary">PAYMENT STATE</Typography>
                  <Typography variant="body2" fontWeight={800} color={selectedInvoice.status === "PAID" ? "success.main" : "warning.main"}>
                    Paid: {formatAmount(selectedInvoice.paidAmount, selectedInvoice.currency)}
                  </Typography>
                </Box>
              </Box>

              {/* Itemized Table */}
              <TableContainer sx={{ border: "1px solid #cbd5e1", borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: "#0f172a" }}>
                    <TableRow>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800 }}>Qty.</TableCell>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800 }}>Item#</TableCell>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800 }}>Description</TableCell>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800, textAlign: "right" }}>Unit price</TableCell>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800, textAlign: "right" }}>Discount</TableCell>
                      <TableCell sx={{ color: "#ffffff", fontWeight: 800, textAlign: "right" }}>Line total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedInvoice.items && selectedInvoice.items.length > 0 ? (
                      selectedInvoice.items.map((item, idx) => (
                        <TableRow key={idx} sx={{ "&:nth-of-type(even)": { bgcolor: "#f8fafc" } }}>
                          <TableCell sx={{ fontWeight: 600 }}>{item.quantity || 1}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{idx + 1}</TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{item.itemName}</Typography>
                            {item.description && <Typography variant="caption" color="text.secondary">{item.description}</Typography>}
                          </TableCell>
                          <TableCell sx={{ textAlign: "right", fontWeight: 600 }}>{formatAmount(item.unitPrice, selectedInvoice.currency)}</TableCell>
                          <TableCell sx={{ textAlign: "right", fontWeight: 600 }}>{formatAmount(0, selectedInvoice.currency)}</TableCell>
                          <TableCell sx={{ textAlign: "right", fontWeight: 800 }}>{formatAmount(item.totalPrice || (item.quantity * item.unitPrice), selectedInvoice.currency)}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>1</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>01</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>
                            {selectedInvoice.projectName || "Software Development & Architecture Services"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Delivery milestones, cloud deployment & engineering sprint
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ textAlign: "right", fontWeight: 600 }}>{formatAmount(selectedInvoice.totalAmount, selectedInvoice.currency)}</TableCell>
                        <TableCell sx={{ textAlign: "right", fontWeight: 600 }}>{formatAmount(selectedInvoice.discountAmount, selectedInvoice.currency)}</TableCell>
                        <TableCell sx={{ textAlign: "right", fontWeight: 800 }}>{formatAmount(selectedInvoice.totalAmount, selectedInvoice.currency)}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Financial Totals Block & Invoice Notes */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr auto" }, gap: 3, alignItems: "start" }}>
                {/* Notes and Instructions */}
                <Box sx={{ border: "1px solid #cbd5e1", borderRadius: 1.5, p: 2, bgcolor: "#f8fafc" }}>
                  <Typography variant="subtitle2" fontWeight={900} color="#0f172a" sx={{ borderBottom: "1px solid #cbd5e1", pb: 0.5, mb: 1 }}>
                    Notes & Terms of Service:
                  </Typography>
                  <Typography variant="body2" color="#334155" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {selectedInvoice.notes ||
                      resolveTemplateText(template?.paymentInstructions, selectedInvoice, summaryCurrency) ||
                      "Payment is due per project milestone delivery. For wire transfers or queries, contact billing at contact@webliix.com."}
                  </Typography>
                  {template?.termsAndConditions && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1, whiteSpace: "pre-wrap" }}>
                      {resolveTemplateText(template.termsAndConditions, selectedInvoice, summaryCurrency)}
                    </Typography>
                  )}
                  {selectedInvoice.projectName && (
                    <Box sx={{ mt: 1.5, pt: 1, borderTop: "1px dashed #cbd5e1" }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        <strong>Project Reference:</strong> {selectedInvoice.projectName} {selectedInvoice.projectCode ? `[${selectedInvoice.projectCode}]` : ""}
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Financial Totals */}
                <Box sx={{ width: { xs: "100%", sm: 360 }, border: "1px solid #cbd5e1", borderRadius: 1.5, p: 2, bgcolor: "#f8fafc", display: "flex", flexDirection: "column", gap: 1 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary" fontWeight={600}>Total Discount:</Typography>
                    <Typography variant="body2" fontWeight={700}>{formatAmount(selectedInvoice.discountAmount, selectedInvoice.currency)}</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary" fontWeight={600}>Subtotal:</Typography>
                    <Typography variant="body2" fontWeight={700}>{formatAmount(selectedInvoice.subtotal || selectedInvoice.totalAmount, selectedInvoice.currency)}</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="success.main" fontWeight={700}>Paid Amount:</Typography>
                    <Typography variant="body2" fontWeight={800} color="success.main">{formatAmount(selectedInvoice.paidAmount, selectedInvoice.currency)}</Typography>
                  </Box>
                  
                  {/* Status: Remaining Payment Pill Bar or Paid Settlement Block */}
                  {selectedInvoice.status === "PAID" || (selectedInvoice.pendingAmount !== undefined && selectedInvoice.pendingAmount <= 0) ? (
                    <Box sx={{ p: 1.5, bgcolor: "#dcfce7", borderRadius: 1.5, border: "1px solid #16a34a", textAlign: "left" }}>
                      <Typography variant="subtitle2" fontWeight={900} color="#15803d" sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 0.5 }}>
                        ✓ Paid & Settled in Full
                      </Typography>
                      <Typography variant="caption" sx={{ display: "block", color: "#166534", fontWeight: 700 }}>
                        Txn Ref: {selectedInvoice.transactionReference || `TXN-${selectedInvoice.invoiceNumber || selectedInvoice.id}`}
                      </Typography>
                      <Typography variant="caption" sx={{ display: "block", color: "#166534" }}>
                        Method: {selectedInvoice.paymentMethod || "Bank Transfer"} {selectedInvoice.paidDate ? `• ${formatClientDate(selectedInvoice.paidDate, user?.timezone)}` : ""}
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ p: 1.25, bgcolor: "#fef3c7", borderRadius: 1, border: "1px solid #f59e0b", textAlign: "center" }}>
                      <Typography variant="subtitle2" fontWeight={900} color="#b45309">
                        Status: Remaining Payment of {formatAmount(selectedInvoice.pendingAmount ?? Math.max(0, (selectedInvoice.totalAmount || 0) - (selectedInvoice.paidAmount || 0)), selectedInvoice.currency)}
                      </Typography>
                    </Box>
                  )}

                  <Divider />
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="h6" fontWeight={900}>Total:</Typography>
                    <Typography variant="h5" fontWeight={900} color="primary.main">
                      {formatAmount(selectedInvoice.totalAmount, selectedInvoice.currency)}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Official Thank you & Authorized Signatory */}
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", pt: 2, borderTop: "1px dashed #cbd5e1" }}>
                <Box>
                  <Typography variant="h6" fontWeight={800} sx={{ fontStyle: "italic", color: "#0f172a" }}>
                    {resolveTemplateText(template?.thankYouMessage || "Thank you for your business!", selectedInvoice, summaryCurrency, template)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                    {template?.signatoryName ? `${template.signatoryName} • ` : ""}For billing support or payment confirmation: {template?.companyEmail || "contact@webliix.com"} | {template?.companyPhone || "+91 93101 81569"}
                  </Typography>
                </Box>
                
              </Box>

              {/* Official Footer */}
              <Box sx={{ textAlign: "center", pt: 1, borderTop: `2px solid ${template?.accentColor || "#0f172a"}` }}>
                <Typography variant="caption" fontWeight={700} color="#334155" sx={{ display: "block" }}>
                  {resolveTemplateText(template?.footerText, selectedInvoice, summaryCurrency, template) ||
                    `${template?.companyAddress || "B-34, Galaxy Blue Sapphire Plaza, Greater Noida West Sector 4, Uttar Pradesh 201305"} | ${template?.companyEmail || "contact@webliix.com"} | ${template?.companyPhone || "+91 93101 81569"} | ${template?.companyWebsite || "webliix.com"}`}
                </Typography>
              </Box>
            </Box>
            )
          ) : null}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, "@media print": { display: "none" } }}>
          <Button onClick={() => setSelectedInvoice(null)} sx={{ textTransform: "none" }}>Close</Button>
          <Button
            variant="contained"
            startIcon={<PrintOutlinedIcon />}
            onClick={handlePrint}
            sx={{ fontWeight: 700, textTransform: "none" }}
          >
            Print / Save as PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
