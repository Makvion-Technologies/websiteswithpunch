import net from "node:net";
import tls from "node:tls";
import { guardedLookup, isBlockedIp } from "@/lib/net-guard";
import { describeRequestError } from "@/lib/safe-request";
import { friendlyNetError } from "./messages";
import { diagnoseCertificate, diagnoseHost } from "./diagnose";
import type { Diagnosis } from "./diagnosis";

/** Certificate facts read from one TLS handshake. Shared by the free SSL checker and site checks. */
export type SslDetails = {
  ok: boolean;
  issuer: string | null;
  subject: string | null;
  validFrom: string | null;
  expiresAt: string | null;
  daysLeft: number | null;
  trusted: boolean;
  trustError: string | null;
  /** Node's verification code when the certificate is not trusted (e.g. CERT_HAS_EXPIRED). */
  authCode: string | null;
  protocol: string | null;
  altNames: string[];
  serialNumber: string | null;
  fingerprint256: string | null;
  error: string | null;
};

const empty = (error: string): SslDetails => ({
  ok: false, issuer: null, subject: null, validFrom: null, expiresAt: null, daysLeft: null,
  trusted: false, trustError: null, authCode: null, protocol: null, altNames: [], serialNumber: null,
  fingerprint256: null, error,
});

const TRUST_MESSAGES: Record<string, string> = {
  CERT_HAS_EXPIRED: "The certificate has expired.",
  ERR_TLS_CERT_ALTNAME_INVALID: "The certificate doesn't cover this hostname.",
  DEPTH_ZERO_SELF_SIGNED_CERT: "The certificate is self-signed.",
  SELF_SIGNED_CERT_IN_CHAIN: "The chain contains a self-signed certificate.",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "The intermediate certificate is missing from the server.",
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: "The intermediate certificate is missing from the server.",
  CERT_NOT_YET_VALID: "The certificate isn't valid yet.",
};

const name = (o: unknown): string | null => {
  const r = o as Record<string, string | string[] | undefined> | undefined;
  const v = r?.O ?? r?.CN;
  return (Array.isArray(v) ? v[0] : v) ?? null;
};

/**
 * Read the certificate a host presents. The connection resolves through the SSRF guard (public
 * addresses only) and never sends an HTTP request. `friendly` turns errors into plain English.
 */
export function readCertificate(host: string, port = 443, friendly = true): Promise<SslDetails> {
  const fail = (err: unknown) => empty(friendly ? friendlyNetError(err) : describeRequestError(err));
  if ((port !== 443 && port !== 8443) || (net.isIP(host) && isBlockedIp(host))) {
    return Promise.resolve(empty("Blocked: private or reserved address"));
  }
  return new Promise((resolve) => {
    const socket = tls.connect({
      host, port, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false,
      timeout: 8000, lookup: guardedLookup as never,
    });
    socket.once("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      const protocol = socket.getProtocol();
      const authError = socket.authorizationError ? String(socket.authorizationError) : null;
      socket.end();
      if (!cert?.valid_to) return resolve(empty(friendly ? "The server didn't present a certificate." : "No certificate"));
      const expires = new Date(cert.valid_to);
      const altNames = (cert.subjectaltname ?? "")
        .split(", ").filter((s) => s.startsWith("DNS:")).map((s) => s.slice(4)).slice(0, 50);
      resolve({
        ok: true,
        issuer: name(cert.issuer),
        subject: (cert.subject as { CN?: string } | undefined)?.CN ?? null,
        validFrom: new Date(cert.valid_from).toISOString(),
        expiresAt: expires.toISOString(),
        daysLeft: Math.floor((expires.getTime() - Date.now()) / 86_400_000),
        trusted: !authError,
        trustError: authError ? TRUST_MESSAGES[authError] ?? "Browsers won't trust this certificate." : null,
        authCode: authError,
        protocol,
        altNames,
        serialNumber: cert.serialNumber || null,
        fingerprint256: cert.fingerprint256 || null,
        error: null,
      });
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(empty(friendly ? `The server didn't answer on port ${port} within 8 seconds.` : "SSL timeout"));
    });
    socket.once("error", (err) => {
      socket.destroy();
      resolve(fail(err));
    });
  });
}

/** Free SSL checker: domain names only, port 443. */
export function lookupSsl(host: string): Promise<SslDetails> {
  if (net.isIP(host)) return Promise.resolve(empty("Enter a domain name, not an IP address."));
  return readCertificate(host);
}

export type SslLookup = SslDetails & { diagnosis: Diagnosis | null };

/**
 * The SSL checker's answer plus a diagnosis: why the certificate can't be read (no certificate,
 * DNS or connection problem, handshake failure) or why a presented one is rejected (expired,
 * wrong name, self-signed, incomplete chain). Failures name the site's problem, never "unreachable".
 */
export async function lookupSslDiagnosed(host: string): Promise<SslLookup> {
  const d = await lookupSsl(host);
  if (d.ok) {
    const diagnosis = diagnoseCertificate(host, d.authCode, {
      validFrom: d.validFrom, expiresAt: d.expiresAt, altNames: d.altNames, issuer: d.issuer,
    });
    return { ...d, diagnosis };
  }
  if (net.isIP(host)) return { ...d, diagnosis: null };
  const diagnosis = await diagnoseHost(host, null);
  // The HTTP stage is not this tool's business: keep the plain reason when TLS itself looked fine.
  if (diagnosis.stage === "http") return { ...d, diagnosis: null };
  return { ...d, error: diagnosis.headline, diagnosis };
}
