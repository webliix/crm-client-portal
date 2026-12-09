import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";

// Icons
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import SpeedOutlinedIcon from "@mui/icons-material/SpeedOutlined";

import { tokens } from "../theme/tokens";
import { authService } from "../services/authService";

export default function ClientLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialResetEmail = searchParams.get("email") || "";
  const initialResetToken = searchParams.get("resetToken") || "";

  const [email, setEmail] = useState(initialResetEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot Password Modal State
  const [forgotModalOpen, setForgotModalOpen] = useState(Boolean(initialResetEmail && initialResetToken));
  const [resetEmail, setResetEmail] = useState(initialResetEmail);
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetToken, setResetToken] = useState(initialResetToken);
  const [resetStep, setResetStep] = useState<"EMAIL" | "OTP">(initialResetEmail && initialResetToken ? "OTP" : "EMAIL");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both your client email and password.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      await authService.login(email.trim(), password);
      navigate("/dashboard");
    } catch {
      setError("Invalid credentials. Please verify your client email and password.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetLoading(true);
    setResetMsg(null);
    try {
      const res = await authService.forgotPassword(resetEmail.trim());
      setResetStep("OTP");
      setResetMsg({
        type: "success",
        text: res.message || "A 6-digit verification code has been dispatched to your email.",
      });
    } catch (err: any) {
      setResetMsg({
        type: "error",
        text: err.response?.data?.message || err.message || "Failed to dispatch verification code.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleVerifyOtpAndReset = async (e: FormEvent) => {
    e.preventDefault();
    if ((!resetToken && !otpCode.trim()) || !newPassword) return;
    if (newPassword.length < 6) {
      setResetMsg({ type: "error", text: "New password must be at least 6 characters long." });
      return;
    }
    setResetLoading(true);
    setResetMsg(null);
    try {
      let currentToken = resetToken;
      if (!currentToken) {
        const verifyRes = await authService.verifyResetOtp(resetEmail.trim(), otpCode.trim());
        currentToken = verifyRes.resetToken;
        setResetToken(currentToken);
      }
      const resetRes = await authService.resetPassword(resetEmail.trim(), currentToken, newPassword);
      setResetMsg({
        type: "success",
        text: resetRes.message || "Password reset successfully! You can now log in.",
      });
      setTimeout(() => {
        setForgotModalOpen(false);
        setResetStep("EMAIL");
        setResetEmail("");
        setOtpCode("");
        setNewPassword("");
        setResetToken("");
        setResetMsg(null);
      }, 2000);
    } catch (err: any) {
      setResetMsg({
        type: "error",
        text: err.response?.data?.message || err.message || "Verification code is invalid or has expired.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f8fafc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, sm: 3, md: 4 },
      }}
    >
      <Card
        sx={{
          width: "100%",
          maxWidth: 960,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 10px 30px -10px rgba(15, 23, 42, 0.08)",
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr" },
          overflow: "hidden",
          bgcolor: "#ffffff",
        }}
      >
        {/* Left Side: Login Form */}
        <Box sx={{ p: { xs: 3.5, sm: 5 }, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          {/* Brand Logo & Tag */}
          <Box sx={{ mb: 3.5, display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              component="img"
              src="https://res.cloudinary.com/vhth8clt/image/upload/v1788210409/logo.png"
              alt="Webliix Client Portal"
              sx={{ height: 42, maxWidth: 170, objectFit: "contain" }}
            />
            <Chip
              label="Client Portal"
              size="small"
              sx={{
                bgcolor: "#eef2ff",
                color: "#4f46e5",
                fontWeight: 700,
                fontSize: "0.6875rem",
                height: 24,
                borderRadius: "6px",
              }}
            />
          </Box>

          <Typography variant="h5" fontWeight={800} letterSpacing="-0.02em" color="#0f172a" gutterBottom>
            Welcome to your Webliix workspace
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ mb: 3 }}>
            Track your projects, manage billing and stay connected with our team.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: "8px", fontSize: "0.8125rem" }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ display: "grid", gap: 2 }}>
            <Box>
              <Typography variant="caption" fontWeight={600} color="#334155" sx={{ mb: 0.75, display: "block" }}>
                Client Email Address
              </Typography>
              <TextField
                type="email"
                fullWidth
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlinedIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.75 }}>
                <Typography variant="caption" fontWeight={600} color="#334155">
                  Password
                </Typography>
                <Button
                  size="small"
                  onClick={() => {
                    setForgotModalOpen(true);
                    setResetMsg(null);
                    setResetStep("EMAIL");
                  }}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.8125rem",
                    color: tokens.colors.primary.main,
                    p: 0,
                    minWidth: "auto",
                    "&:hover": { bgcolor: "transparent", textDecoration: "underline" },
                  }}
                >
                  Forgot Password?
                </Button>
              </Box>

              <TextField
                type={showPassword ? "text" : "password"}
                fullWidth
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                        aria-label="toggle password visibility"
                      >
                        {showPassword ? (
                          <VisibilityOffOutlinedIcon sx={{ fontSize: 18, color: "#94a3b8" }} />
                        ) : (
                          <VisibilityOutlinedIcon sx={{ fontSize: 18, color: "#94a3b8" }} />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              endIcon={!loading && <ArrowForwardIcon sx={{ fontSize: 18 }} />}
              sx={{
                py: 1.4,
                mt: 1,
                bgcolor: tokens.colors.primary.main,
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.9375rem",
                borderRadius: "8px",
                "&:hover": { bgcolor: tokens.colors.primary.dark },
              }}
            >
              {loading ? <CircularProgress size={22} sx={{ color: "#ffffff" }} /> : "Sign In to Workspace"}
            </Button>
          </Box>
        </Box>

        {/* Right Side: Showcase Banner */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            justifyContent: "space-between",
            p: 4.5,
            bgcolor: "#0f172a",
            color: "#ffffff",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Top Branding Pill */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: "#10b981",
              }}
            />
            <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Enterprise Client Portal
            </Typography>
          </Box>

          {/* Center feature highlights */}
          <Box sx={{ my: "auto", display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
              <SpeedOutlinedIcon sx={{ color: "#818cf8", fontSize: 24, mt: 0.2 }} />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} color="#ffffff">
                  Real-Time Project Tracking
                </Typography>
                <Typography variant="caption" color="#94a3b8" lineHeight={1.5}>
                  Monitor sprint milestones, deliverables, and team comments in real-time.
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
              <ShieldOutlinedIcon sx={{ color: "#34d399", fontSize: 24, mt: 0.2 }} />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} color="#ffffff">
                  Unified Financial Workspace
                </Typography>
                <Typography variant="caption" color="#94a3b8" lineHeight={1.5}>
                  Access your complete billing ledger, paid receipts, and pending invoices anytime.
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
              <CheckCircleOutlineIcon sx={{ color: "#38bdf8", fontSize: 24, mt: 0.2 }} />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} color="#ffffff">
                  Priority Client Support
                </Typography>
                <Typography variant="caption" color="#94a3b8" lineHeight={1.5}>
                  Direct communications and ticketing with dedicated Webliix specialists.
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Bottom security assurance */}
          <Box sx={{ pt: 2, borderTop: "1px solid rgba(255, 255, 255, 0.08)" }}>
            <Typography variant="caption" sx={{ color: "#64748b", display: "block" }}>
              Protected by TLS 1.3 & enterprise role-based access control.
            </Typography>
          </Box>
        </Box>
      </Card>

      {/* Forgot Password Dialog */}
      <Dialog
        open={forgotModalOpen}
        onClose={() => setForgotModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: { borderRadius: "12px", p: 1 },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Reset Workspace Password</DialogTitle>
        <DialogContent dividers>
          {resetMsg && (
            <Alert severity={resetMsg.type} sx={{ mb: 2, borderRadius: "8px", fontSize: "0.8125rem" }}>
              {resetMsg.text}
            </Alert>
          )}

          {resetStep === "EMAIL" ? (
            <Box component="form" onSubmit={handleSendOtp} sx={{ display: "grid", gap: 2, pt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Enter your registered client email to receive a 6-digit verification code.
              </Typography>
              <TextField
                label="Registered Email"
                type="email"
                fullWidth
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@company.com"
              />
              <Button
                type="submit"
                variant="contained"
                disabled={resetLoading || !resetEmail.trim()}
                sx={{
                  py: 1.2,
                  bgcolor: tokens.colors.primary.main,
                  fontWeight: 700,
                  "&:hover": { bgcolor: tokens.colors.primary.dark },
                }}
              >
                {resetLoading ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : "Dispatch Verification Code"}
              </Button>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleVerifyOtpAndReset} sx={{ display: "grid", gap: 2, pt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {resetToken
                  ? `Direct reset link verified for ${resetEmail}. Choose a new password below.`
                  : <>Enter the 6-digit verification code sent to <strong>{resetEmail}</strong> and specify your new password.</>}
              </Typography>
              {!resetToken && (
                <TextField
                  label="6-Digit OTP Code"
                  fullWidth
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                />
              )}
              <TextField
                label="New Password"
                type="password"
                fullWidth
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
              <Button
                type="submit"
                variant="contained"
                disabled={resetLoading || (!resetToken && !otpCode.trim()) || !newPassword}
                sx={{
                  py: 1.2,
                  bgcolor: tokens.colors.primary.main,
                  fontWeight: 700,
                  "&:hover": { bgcolor: tokens.colors.primary.dark },
                }}
              >
                {resetLoading ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : "Verify Code & Update Password"}
              </Button>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setForgotModalOpen(false)}
            sx={{ fontWeight: 600, color: "#64748b" }}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
