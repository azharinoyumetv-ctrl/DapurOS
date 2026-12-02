import { useState } from "react";
import { checkoutReturn, checkoutAuthLink } from "@/auth/checkoutReturn";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { ArrowRight } from "lucide-react";
import PasswordInput from "@/components/PasswordInput";
import { toast } from "@/components/ui/sonner";
import { AffiliateSignupField, affiliateCodeFromSearch, useAffiliateSignup, withAffiliateCode } from "@/auth/affiliateSignup";

export default function Register() {
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const next = checkoutReturn("dapuros");
  const { register, user, loading: sessionLoading } = useAuth();
  const linkedCode = affiliateCodeFromSearch(useLocation().search);
  const referral = useAffiliateSignup("dapuros", linkedCode);
  const loginLink = withAffiliateCode(checkoutAuthLink("dapuros", "login"), linkedCode);
  if (sessionLoading) return <p role="status">Memuat sesi…</p>;
  if (user && linkedCode && !loading) return <Navigate to={withAffiliateCode(user.current_module === "dapuros" && user.store_id ? "/dapuros/app/settings/billing" : "/dapuros/activate", linkedCode)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await referral.validate();
      const owner = await register(email, password, storeName);
      if (!await referral.save(owner.id)) toast.warning("Trial aktif. Coba simpan rujukan kembali di Langganan & Tagihan atau masukkan kode saat memilih paket.");
      if (next) window.location.assign(next);
      else nav("/dapuros/app/dashboard");
    } catch (requestError) {
      const detail = requestError?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : requestError?.response ? "Periksa kembali email dan data pendaftaran Anda." : requestError?.message || "Gagal mendaftar.");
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
        <nav aria-label="Navigasi pendaftaran DapurOS">
          <Link to="/dapuros/pricing">Lihat harga</Link>
          <Link to={loginLink}>Masuk</Link>
        </nav>
      </header>

      <main className="auth-main auth-main--register">
        <section className="auth-story" aria-labelledby="dapuros-register-story">
          <span className="auth-kicker">DapurOS · Retail operations</span>
          <h2 id="dapuros-register-story">Mulai alur toko yang terhubung.</h2>
          <p>Buat ruang kerja retail untuk kasir, inventori, pembelian, supplier, pelanggan, dan laporan dalam satu sistem.</p>
          <div className="auth-scene" aria-hidden="true">
            <div className="auth-device auth-device--retail">
              <div className="auth-device__bar"><b>DapurOS POS</b><span>Toko baru</span></div>
              <div className="auth-device__body">
                <div className="auth-device__catalog"><i /><i /><i /><i /></div>
                <div className="auth-device__total"><small>SIAP DIGUNAKAN</small><b>1 toko</b><span>Mulai</span></div>
              </div>
            </div>
            <span className="auth-node">POS</span>
            <span className="auth-node">STK</span>
            <span className="auth-node">RPT</span>
          </div>
        </section>

        <section className="auth-form-wrap">
          <form onSubmit={submit} className="auth-form" data-testid="register-form">
            <h1>Buat akun DapurOS POS</h1>
            <p>{next ? "Buat akun untuk melanjutkan pembelian paket yang Anda pilih." : "Mulai trial 14 hari tanpa kartu kredit."}</p>

            <div className="auth-field">
              <label htmlFor="dapuros-register-store" data-testid="register-store-label">Nama toko</label>
              <input id="dapuros-register-store" name="organization" autoComplete="organization" required data-testid="register-store-input" value={storeName} onChange={(event) => setStoreName(event.target.value)} placeholder="Kopi Senja Bandung" />
            </div>

            <div className="auth-field">
              <label htmlFor="dapuros-register-email" data-testid="register-email-label">Email pemilik</label>
              <input id="dapuros-register-email" type="email" name="email" autoComplete="email" required data-testid="register-email-input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@toko.com" />
            </div>

            <div className="auth-field">
              <label htmlFor="dapuros-register-password" data-testid="register-password-label">Kata sandi</label>
              <PasswordInput id="dapuros-register-password" toggleTestId="register-password-toggle" name="new-password" autoComplete="new-password" required minLength={6} data-testid="register-password-input" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 6 karakter" />
            </div>

            <AffiliateSignupField referral={referral} androidProduct="dapuros" />
            {error && <p className="auth-error" role="alert" data-testid="register-error">{error}</p>}

            <button type="submit" disabled={loading} data-testid="register-submit-btn" className="auth-submit">
              {loading ? "Memproses..." : next ? "Daftar & Lanjut Bayar" : "Mulai Trial 14 Hari"} {!loading && <ArrowRight size={17} />}
            </button>

            <p className="auth-switch">Sudah punya akun? <Link to={loginLink} data-testid="register-to-login-link">Masuk</Link></p>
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
