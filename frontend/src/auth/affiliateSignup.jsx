import { useEffect, useId, useState } from "react";
import { sessionToken } from "@/auth/session";

const codePattern = /^[A-Z0-9]{8,24}$/;
export function affiliateCodeFromSearch(search) {
  const code = (new URLSearchParams(search).get("affiliate") || "").toUpperCase();
  return codePattern.test(code) ? code : "";
}
export const withAffiliateCode = (path, code) => code ? `${path}${path.includes("?") ? "&" : "?"}affiliate=${encodeURIComponent(code)}` : path;
const pendingKey = (product, owner) => `${product}_affiliate_retry_${owner}`;
function pendingCode(product, owner) {
  if (!owner) return "";
  try {
    const pending = JSON.parse(localStorage.getItem(pendingKey(product, owner)));
    return pending?.expires > Date.now() && codePattern.test(pending.code) ? pending.code : "";
  } catch { return ""; }
}

export function useAffiliateSignup(product, linkedCode = "", ownerId = "") {
  const url = `/api/affiliate/signup?product=${encodeURIComponent(product)}`;
  const [offer, setOffer] = useState(null);
  const [code, setCode] = useState(linkedCode || pendingCode(product, ownerId));
  const [savedCode, setSavedCode] = useState("");
  const [error, setError] = useState("");
  const enteredCode = code.trim().toUpperCase();
  useEffect(() => {
    setCode(linkedCode || pendingCode(product, ownerId));
    setSavedCode(""); setError("");
  }, [product, linkedCode, ownerId]);
  useEffect(() => {
    const request = new AbortController();
    fetch(url, { signal: request.signal })
      .then(response => { if (!response.ok) throw new Error("Referral lookup failed"); return response.json(); })
      .then(setOffer)
      .catch(() => { if (!request.signal.aborted) setOffer({ available: false, unknown: true }); });
    return () => request.abort();
  }, [url]);

  const validate = async () => {
    if (!enteredCode) return;
    if (!codePattern.test(enteredCode)) throw new Error("Kode afiliasi harus berisi 8–24 huruf atau angka.");
    const response = await fetch(url, {
      headers: { "X-Affiliate-Code": enteredCode },
      signal: AbortSignal.timeout(6000),
    }).catch(() => null);
    if (!response?.ok) throw new Error("Kode afiliasi belum dapat diperiksa. Coba lagi.");
    const result = await response.json();
    if (result.code !== enteredCode) throw new Error("Kode afiliasi tidak ditemukan atau sudah tidak berlaku.");
  };

  const save = async (owner = ownerId) => {
    setError("");
    if (!enteredCode && linkedCode) return true;
    if (!enteredCode && (!offer || offer.unknown)) return false;
    if (!enteredCode && !offer.code) return true;
    const candidate = enteredCode || offer?.code;
    // Recovery is scoped to this owner and product. Only the shared API grants attribution.
    try {
      if (owner && codePattern.test(candidate)) localStorage.setItem(pendingKey(product, owner), JSON.stringify({code: candidate, expires: Date.now() + 30 * 86400000}));
    } catch { /* Saving on the server still works when local storage is unavailable. */ }
    try {
      const token = sessionToken();
      if (!token) return false;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(enteredCode ? { "X-Affiliate-Code": enteredCode } : {}),
        },
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json();
      if (!response.ok || !codePattern.test(result.code || "")) {
        setError(result.error || "Kode belum tersimpan. Coba lagi atau masukkan kode saat memilih paket.");
        return false;
      }
      // The first valid referral wins; the server may return the earlier saved code.
      setSavedCode(result.code);
      try { if (owner) localStorage.removeItem(pendingKey(product, owner)); } catch {}
      return true;
    } catch {
      setError("Kode belum tersimpan. Periksa koneksi lalu coba lagi.");
      return false;
    }
  };

  return { offer, code, linkedCode, savedCode, error, setCode, validate, save };
}

export function AffiliateSignupField({ referral, androidProduct }) {
  const id = useId();
  if (referral.savedCode) return <p role="status" className="text-sm">Rujukan DapurOS tersimpan: <strong>{referral.savedCode}</strong>. Kelayakan dan diskon diperiksa kembali saat pembayaran.</p>;
  if (referral.offer?.code && !referral.code && !referral.linkedCode) {
    const code = referral.offer.code;
    const canOpenApp = androidProduct === "dapuros" && /Android/i.test(navigator.userAgent)
      && !/DapurOSAndroid/i.test(navigator.userAgent) && codePattern.test(code);
    const fallback = encodeURIComponent(withAffiliateCode("https://dagangos.com/dapuros/register", code));
    return <div className="space-y-2 text-sm"><p role="status">Kode afiliasi <strong>{code}</strong> akan disimpan.</p>
      {canOpenApp && <a className="btn-outline inline-flex" href={`intent://dagangos.com/dapuros/affiliate-signup/${code}#Intent;scheme=https;package=com.dagangos.dapuros;S.browser_fallback_url=${fallback};end`}>Lanjutkan di aplikasi Android</a>}
    </div>;
  }
  return (
    <details className="text-sm" open={referral.code || referral.linkedCode ? true : undefined}>
      <summary className="cursor-pointer font-semibold">Punya kode afiliasi?</summary>
      <div className="mt-2 space-y-1">
        <label className="block" htmlFor={id}>Kode afiliasi (opsional)</label>
        <input className="w-full rounded-lg border px-3 py-2" id={id} name="affiliate_code"
          value={referral.code} onChange={event => referral.setCode(event.target.value)}
          maxLength={24} autoCapitalize="characters" autoComplete="off" />
      </div>
    </details>
  );
}
