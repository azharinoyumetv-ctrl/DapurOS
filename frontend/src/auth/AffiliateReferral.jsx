import { useState } from "react";
import { useLocation } from "react-router-dom";
import { AffiliateSignupField, affiliateCodeFromSearch, useAffiliateSignup } from "./affiliateSignup";

export default function AffiliateReferral({ ownerId }) {
  const linkedCode = affiliateCodeFromSearch(useLocation().search);
  const referral = useAffiliateSignup("dapuros", linkedCode, ownerId);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const save = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      await referral.validate();
      if (!await referral.save()) setError("Rujukan belum tersimpan. Coba lagi atau masukkan kode saat memilih paket.");
    } catch (e) { setError(e.message || "Kode belum dapat diperiksa. Coba lagi."); }
    finally { setBusy(false); }
  };
  return <div className="rounded-xl border p-4 space-y-3" data-testid="affiliate-referral">
    <h3 className="font-semibold">Rujukan DapurOS</h3>
    <p className="text-sm">Trial gratis 14 hari. Rujukan yang tersimpan berlaku untuk pembelian pertama yang memenuhi syarat sebelum 90 hari sejak awal trial DapurOS. Rujukan Geraina diperiksa terpisah.</p>
    <AffiliateSignupField referral={referral} />
    {!referral.savedCode && <button type="button" className="btn-outline" disabled={busy || (!referral.code.trim() && !referral.offer?.code)} onClick={save}>{busy ? "Menyimpan…" : "Simpan kode afiliasi"}</button>}
    {(referral.error || error) && <p role="alert" className="text-sm text-red-700">{referral.error || error}</p>}
    <p className="text-sm">Diskon dan kelayakan ditampilkan sebelum pembayaran. <a href="/affiliate-program/ketentuan">Ketentuan afiliasi</a> · <a href="/kebijakan-refund">Refund &amp; pembatalan</a></p>
  </div>;
}
