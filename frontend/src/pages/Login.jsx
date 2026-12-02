import { safeAppReturn } from "@/auth/appReturn";
import { useEffect, useState } from "react";
import { checkoutReturn, checkoutAuthLink } from "@/auth/checkoutReturn";
import { Link, useNavigate, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { ArrowRight } from "lucide-react";
import PasswordInput from "@/components/PasswordInput";
import { firstAllowedPath } from "@/auth/permissions";
import { affiliateCodeFromSearch, withAffiliateCode } from "@/auth/affiliateSignup";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const location = useLocation();
  const appNext = safeAppReturn(new URLSearchParams(location.search).get("returnTo"));
  const next = checkoutReturn("dapuros");
  const { user, login } = useAuth();
  const linkedCode = affiliateCodeFromSearch(location.search);
  const referralNext = withAffiliateCode(user?.current_module === "dapuros" && user?.store_id ? "/dapuros/app/settings/billing" : "/dapuros/activate", linkedCode);

  useEffect(() => { if (user && !user.must_change_password && next) window.location.replace(next); }, [user, next]);
  if (user && !user.must_change_password && next) return <p role="status">Melanjutkan ke pembayaran…</p>;
  if (user) return <Navigate to={linkedCode ? referralNext : appNext || firstAllowedPath(user.role)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const signedIn = await login(email, password);
      if (!next || signedIn.must_change_password) nav(linkedCode ? withAffiliateCode(signedIn.current_module === "dapuros" && signedIn.store_id ? "/dapuros/app/settings/billing" : "/dapuros/activate", linkedCode) : appNext || firstAllowedPath(signedIn.role));
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || "Email atau kata sandi tidak valid.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="product-public public-dapuros auth-page">
      <header className="auth-header">
        <Link to="/dapuros" className="auth-brand">
          <img src="/assets/brand/dapuros-icon.png" alt="" />
          <b>DapurOS POS</b>
          <small>by DagangOS</small>
        </Link>
        <nav aria-label="Navigasi akun DapurOS">
          <Link to="/dapuros/pricing">Lihat harga</Link>
          <Link to={withAffiliateCode(checkoutAuthLink("dapuros", "register"), linkedCode)}>Mulai gratis</Link>
        </nav>
      </header>

      <main className="auth-main">
        <section className="auth-story" aria-labelledby="dapuros-login-story">
          <span className="auth-kicker">DapurOS · Operasional restoran</span>
          <h2 id="dapuros-login-story">Masuk kembali ke alur toko Anda.</h2>
          <p>Kasir, inventori, pembelian, supplier, pelanggan, dan laporan tetap berada dalam satu ruang kerja yang terhubung.</p>
          <div className="auth-scene" aria-hidden="true">
            <div className="auth-device auth-device--retail">
              <div className="auth-device__bar"><b>DapurOS POS</b><span>Kasir aktif</span></div>
              <div className="auth-device__body">
                <div className="auth-device__catalog"><i /><i /><i /><i /></div>
                <div className="auth-device__total"><small>Total</small><b>Rp 29.000</b><span>Bayar</span></div>
              </div>
            </div>
            <span className="auth-node">POS</span>
            <span className="auth-node">STK</span>
            <span className="auth-node">RPT</span>
          </div>
        </section>

        <section className="auth-form-wrap">
          <form onSubmit={submit} className="auth-form" data-testid="login-form">
            <h1>Masuk ke DapurOS POS</h1>
            <p>Gunakan akun DagangOS yang terhubung dengan toko Anda.</p>

            <div className="auth-field">
              <label htmlFor="dapuros-login-email" data-testid="login-email-label">Alamat email</label>
              <input id="dapuros-login-email" type="email" name="email" autoComplete="email" required data-testid="login-email-input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@toko.com" />
            </div>

            <div className="auth-field">
              <label htmlFor="dapuros-login-password" data-testid="login-password-label">Kata sandi</label>
              <PasswordInput id="dapuros-login-password" toggleTestId="login-password-toggle" name="password" autoComplete="current-password" required data-testid="login-password-input" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" />
            </div>

            {error && <p className="auth-error" role="alert" data-testid="login-error">{error}</p>}

            <button type="submit" disabled={loading} data-testid="login-submit-btn" className="auth-submit">
              {loading ? "Memproses…" : next ? "Masuk & Lanjut Bayar" : "Masuk"} {!loading && <ArrowRight size={17} />}
            </button>

            <p className="auth-switch">Belum punya toko? <Link to={withAffiliateCode(checkoutAuthLink("dapuros", "register"), linkedCode)} data-testid="login-to-register-link">Daftar gratis</Link></p>
          </form>
        </section>
      </main>

      <footer className="public-contact-footer">
        <span>© 2026 DapurOS POS · PT DagangOS Digital Indonesia</span>
        <nav aria-label="Tautan perusahaan"><a href="/sumber-daya">Kontak</a><a href="/">DagangOS</a></nav>
      </footer>
    </div>
  );
}
