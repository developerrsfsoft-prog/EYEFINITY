import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';

export default function PhoneQrTryOnModal({
  open,
  onClose,
  session,
  loading,
  error,
  onRefreshSession,
  onChangeBaseUrl,
  onClearSession,
}) {
  const [copied, setCopied] = useState(false);
  const [customHost, setCustomHost] = useState('');
  const [updatingQr, setUpdatingQr] = useState(false);

  useEffect(() => {
    if (session?.recommendedBaseUrl) {
      setCustomHost(session.recommendedBaseUrl);
    }
  }, [session?.recommendedBaseUrl]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const status = session?.status || 'waiting';
  const phoneConnected = Boolean(session?.phoneConnected);
  const hasPhoto = Boolean(session?.hasPhoto);

  const handleCopy = async () => {
    if (!session?.mobileUrl) return;
    try {
      await navigator.clipboard.writeText(session.mobileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS clipboard restrictions
      const ta = document.createElement('textarea');
      ta.value = session.mobileUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleApplyHost = async (targetBaseUrl) => {
    if (!targetBaseUrl || !onChangeBaseUrl) return;
    setUpdatingQr(true);
    try {
      await onChangeBaseUrl(targetBaseUrl);
      setCustomHost(targetBaseUrl);
    } finally {
      setUpdatingQr(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(12, 18, 22, 0.72)',
        backdropFilter: 'blur(4px)',
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="card-box"
        style={{
          width: '100%',
          maxWidth: 760,
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#fff',
          borderRadius: 10,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.28)',
          position: 'relative',
          padding: 0,
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            background: 'var(--bg-ivory)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'var(--accent)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <QrCode size={20} />
            </div>
            <div>
              <span className="eyebrow" style={{ fontSize: 10 }}>
                PHONE CAMERA HANDOFF • LIVE SYNC
              </span>
              <h2
                id="phone-qr-modal-title"
                className="h-card"
                style={{ fontSize: '1.35rem', margin: 0, lineHeight: 1.2 }}
              >
                Scan QR Code With Your Phone
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close Phone QR modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '22px' }}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16, fontSize: 13 }}>
              {error}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 24,
              alignItems: 'start',
            }}
          >
            {/* Left: Crisp QR Code Card + Live Connection Status */}
            <div
              style={{
                background: 'var(--bg-ivory)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 20,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  background: '#fff',
                  borderRadius: 8,
                  padding: 14,
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 236,
                  minHeight: 236,
                  boxShadow: '0 6px 20px rgba(17, 24, 28, 0.06)',
                }}
              >
                {loading || updatingQr ? (
                  <div style={{ color: 'var(--ink-muted)', fontSize: 13 }}>
                    <RefreshCw
                      size={24}
                      style={{
                        margin: '0 auto 8px',
                        display: 'block',
                        color: 'var(--accent)',
                      }}
                    />
                    Generating QR code...
                  </div>
                ) : session?.qrDataUrl ? (
                  <img
                    src={session.qrDataUrl}
                    alt="Scan this QR code with your phone camera to open EYEFINITY Virtual Try-On"
                    style={{ width: 224, height: 224, display: 'block', imageRendering: 'pixelated' }}
                  />
                ) : (
                  <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    Unable to generate QR code.
                  </span>
                )}
              </div>

              {/* Live Pairing Status Pill */}
              <div style={{ marginTop: 14 }}>
                {hasPhoto ? (
                  <span
                    className="badge"
                    style={{
                      background: '#dcfce7',
                      color: '#166534',
                      border: '1px solid #86efac',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                    }}
                  >
                    <CheckCircle2 size={14} /> Selfie Synced Live to Desktop!
                  </span>
                ) : phoneConnected ? (
                  <span
                    className="badge"
                    style={{
                      background: '#ccfbf1',
                      color: '#0f766e',
                      border: '1px solid #5eead4',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                    }}
                  >
                    <span className="admin-live-dot" style={{ width: 8, height: 8 }} />
                    Phone Connected — Take Selfie Now
                  </span>
                ) : (
                  <span
                    className="badge badge-teal"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 12px',
                    }}
                  >
                    <span className="admin-live-dot" style={{ width: 8, height: 8 }} />
                    {status === 'waiting' ? 'Waiting for phone to scan...' : 'Connecting...'}
                  </span>
                )}
              </div>

              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 10 }}>
                Session auto-expires in 15 min • Stored in temporary RAM only
              </div>
            </div>

            {/* Right: 3-Step Guide + Wi-Fi / LAN Selector + Quick Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px', letterSpacing: '0.02em' }}>
                  How Phone Try-On Works
                </h3>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    fontSize: 13,
                    color: 'var(--ink-soft)',
                    lineHeight: 1.45,
                  }}
                >
                  <li>
                    Open your phone&apos;s <strong>Camera app</strong> and scan the QR code.
                  </li>
                  <li>
                    Tap <strong>&ldquo;Open Phone Camera &amp; Take Selfie&rdquo;</strong> to snap a
                    front-facing photo (works over local Wi-Fi too!).
                  </li>
                  <li>
                    Your selfie &amp; frame choices sync <strong>automatically to this screen</strong>{' '}
                    with real 468-point AR eyewear fitting.
                  </li>
                </ol>
              </div>

              {/* Wi-Fi / LAN IP Selector */}
              {session?.lanCandidates?.length > 0 && (
                <div
                  style={{
                    padding: '10px 12px',
                    background: 'var(--bg-ivory)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: 'var(--accent)',
                      marginBottom: 8,
                    }}
                  >
                    <Wifi size={13} /> SAME WI-FI NETWORK ADDRESS
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                    {session.lanCandidates.slice(0, 4).map((lan) => {
                      const active = session.mobileUrl?.startsWith(lan.baseUrl);
                      return (
                        <button
                          key={lan.address}
                          type="button"
                          onClick={() => handleApplyHost(lan.baseUrl)}
                          style={{
                            fontSize: 11.5,
                            padding: '4px 9px',
                            borderRadius: 999,
                            border: active ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                            background: active ? 'var(--accent-soft)' : '#fff',
                            color: 'var(--ink)',
                            fontWeight: active ? 600 : 500,
                            cursor: 'pointer',
                          }}
                          title={lan.interfaceName}
                        >
                          {lan.address}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="url"
                      className="input"
                      value={customHost}
                      onChange={(e) => setCustomHost(e.target.value)}
                      placeholder="http://192.168.x.x:5055 or https://..."
                      style={{ minHeight: 34, fontSize: 12, flex: 1 }}
                      aria-label="Custom phone base URL"
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={updatingQr || !customHost.trim()}
                      onClick={() => handleApplyHost(customHost.trim())}
                    >
                      <Link2 size={12} /> Update QR
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 6 }}>
                    Make sure your phone is connected to the same Wi-Fi network as this computer (or
                    paste a public HTTPS tunnel URL above).
                  </div>
                </div>
              )}

              {/* Quick Action Buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleCopy}
                  disabled={!session?.mobileUrl}
                >
                  {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                  {copied ? 'Link Copied!' : 'Copy Phone Link'}
                </button>

                {session?.localTestUrl && (
                  <a
                    href={session.localTestUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    <Smartphone size={13} /> Open Phone Mode (Test Tab) <ExternalLink size={12} />
                  </a>
                )}

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={onRefreshSession}
                  disabled={loading}
                >
                  <RefreshCw size={13} /> New QR
                </button>

                {session?.token && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={onClearSession}
                    style={{ color: '#991b1b', borderColor: '#fecaca' }}
                  >
                    <Trash2 size={13} /> End Session
                  </button>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  fontSize: 11.5,
                  color: 'var(--ink-muted)',
                  paddingTop: 6,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <ShieldCheck size={15} style={{ flexShrink: 0, color: 'var(--accent)', marginTop: 1 }} />
                <span>
                  Your captured photo is transferred directly in temporary session memory and never
                  saved to any database or disk.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
