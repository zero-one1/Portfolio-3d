import React, { useEffect, useMemo, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { SECTION_THEMES, STUDENT_PROFILE } from '../../data/portfolioData';
import { KineticText3D } from '../KineticText3D';
import Lanyard from '../Lanyard';

const PORTRAIT_SRC = '/assets/aistudio/myphoto_5410e7b6.jpg';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderFrontBadgeDataUrl(accentHex: string, photo: HTMLImageElement | null): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean white card base
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1440);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(1, '#F8FAFC');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1440);

  // Top dark & accent header bars (slot clearance preserved below y=38..170)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 1024, 28);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 28, 1024, 10);

  // Availability status
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(96, 200, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#047857';
  ctx.font = '700 25px system-ui, -apple-system, sans-serif';
  ctx.fillText('AVAILABLE FOR FULL-TIME ROLES', 124, 209);

  // Portrait photo frame
  const photoX = 84;
  const photoY = 248;
  const photoW = 856;
  const photoH = 560;
  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 32);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();
  ctx.clip();

  if (photo && photo.width > 0 && photo.height > 0) {
    const scale = Math.max(photoW / photo.width, photoH / photo.height);
    const drawW = photo.width * scale;
    const drawH = photo.height * scale;
    const drawX = photoX + (photoW - drawW) * 0.5;
    // Bias crop upward slightly so face & shoulders frame cleanly
    const drawY = photoY + (photoH - drawH) * 0.18;
    ctx.drawImage(photo, drawX, drawY, drawW, drawH);
  } else {
    const phGrad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    phGrad.addColorStop(0, '#F1F5F9');
    phGrad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = phGrad;
    ctx.fillRect(photoX, photoY, photoW, photoH);
  }
  ctx.restore();

  // Crisp subtle rim around portrait frame
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 32);
  ctx.stroke();

  // Identity & headline role
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 66px system-ui, -apple-system, sans-serif';
  ctx.fillText(STUDENT_PROFILE.name, 84, 892);

  ctx.fillStyle = accentHex;
  ctx.font = '600 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('Full Stack Development', 84, 944);

  // Divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(84, 986);
  ctx.lineTo(940, 986);
  ctx.stroke();

  // Two-column credentials
  ctx.fillStyle = '#64748B';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText('DEGREE', 84, 1044);
  ctx.fillText('STANDING', 540, 1044);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('MCA · 2026 (SPPU)', 84, 1086);
  ctx.fillText('8.94 / 10.0 CGPA', 540, 1086);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText('EXPERIENCE', 84, 1158);
  ctx.fillText('CORE STACK', 540, 1158);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('1 Yr IT Ops · UB Ent.', 84, 1200);
  ctx.fillText('Java · Spring · React', 540, 1200);

  // Bottom dark badge footer
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 1290, 1024, 150);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 24px ui-monospace, monospace';
  ctx.fillText('PUNE, INDIA · OPEN TO RELOCATION', 84, 1354);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 23px system-ui, -apple-system, sans-serif';
  ctx.fillText('Drag to swing · Click card to flip ↻', 84, 1396);

  return canvas.toDataURL('image/png');
}

function createBackAndStrapAssets(accentHex: string) {
  const safeName = escapeXml(STUDENT_PROFILE.name);
  const safeEmail = escapeXml(STUDENT_PROFILE.email);

  const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1440" viewBox="0 0 1024 1440">
    <rect width="1024" height="1440" fill="#FFFFFF"/>
    <rect x="0" y="0" width="1024" height="36" fill="${accentHex}"/>
    <text x="80" y="245" font-family="monospace" font-size="26" font-weight="700" letter-spacing="2.5" fill="${accentHex}">DIRECT CONTACT &amp; CREDENTIALS</text>
    <text x="80" y="330" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="800" fill="#0F172A">${safeName}</text>
    <line x1="80" y1="385" x2="944" y2="385" stroke="#E2E8F0" stroke-width="3"/>

    <text x="80" y="470" font-family="monospace" font-size="24" font-weight="700" letter-spacing="2" fill="#64748B">DIRECT EMAIL</text>
    <text x="80" y="520" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="700" fill="#0F172A">${safeEmail}</text>

    <text x="80" y="630" font-family="monospace" font-size="24" font-weight="700" letter-spacing="2" fill="#64748B">TARGET ROLES</text>
    <text x="80" y="680" font-family="system-ui, -apple-system, sans-serif" font-size="33" font-weight="600" fill="#0F172A">Full Stack Development</text>

    <text x="80" y="790" font-family="monospace" font-size="24" font-weight="700" letter-spacing="2" fill="#64748B">EDUCATION TRACK</text>
    <text x="80" y="840" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="600" fill="#1E293B">MCA 8.94 CGPA · BCA 8.68 First Class</text>

    <text x="80" y="950" font-family="monospace" font-size="24" font-weight="700" letter-spacing="2" fill="#64748B">SYSTEMS &amp; TOOLING</text>
    <text x="80" y="1000" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="600" fill="#1E293B">REST APIs · Linux · Docker · JUnit 5 · Git</text>

    <rect x="80" y="1115" width="864" height="170" rx="20" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="120" y="1182" font-family="monospace" font-size="24" font-weight="700" fill="#0F172A">PASS ID · KG-2026-MCA</text>
    <text x="120" y="1232" font-family="system-ui, -apple-system, sans-serif" font-size="26" fill="#475569">Replies within 24 hours · Open to Relocation</text>

    <rect x="0" y="1350" width="1024" height="90" fill="#0F172A"/>
    <text x="80" y="1406" font-family="monospace" font-size="24" font-weight="600" fill="#94A3B8">CLICK CARD TO RETURN TO FRONT ↻</text>
  </svg>`;

  const strapSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="120" viewBox="0 0 800 120">
    <rect width="800" height="120" fill="#111111"/>
    <line x1="0" y1="12" x2="800" y2="12" stroke="#27272A" stroke-width="2" stroke-dasharray="10 6"/>
    <line x1="0" y1="108" x2="800" y2="108" stroke="#27272A" stroke-width="2" stroke-dasharray="10 6"/>
    <text x="40" y="70" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" letter-spacing="4" fill="#F8FAFC">KARUNA GAWAI  ·  FULL-TIME DEV  ·  2026</text>
  </svg>`;

  return {
    backImage: svgToDataUrl(backSvg),
    strapImage: svgToDataUrl(strapSvg),
  };
}

type ScopeOption =
  | 'Full-Time Software Role'
  | 'Java Full-Stack Position'
  | 'IT Operations / DevOps'
  | 'Project Collaboration';
type TimelineOption = 'Immediate' | 'Next 30 Days' | '2026 Grad Cohort';

const SCOPES: ScopeOption[] = [
  'Full-Time Software Role',
  'Java Full-Stack Position',
  'IT Operations / DevOps',
  'Project Collaboration',
];

const TIMELINES: TimelineOption[] = ['Immediate', 'Next 30 Days', '2026 Grad Cohort'];

function isWeb3FormsSuccess(result: unknown): boolean {
  return (
    typeof result === 'object' &&
    result !== null &&
    'success' in result &&
    result.success === true
  );
}

function getWeb3FormsError(result: unknown): string | null {
  if (
    typeof result === 'object' &&
    result !== null &&
    'message' in result &&
    typeof result.message === 'string'
  ) {
    return result.message;
  }
  return null;
}

interface ContactSectionProps {
  onOpenResume: () => void;
}

export const ContactSection: React.FC<ContactSectionProps> = () => {
  const theme = SECTION_THEMES.contact;

  const backAndStrap = useMemo(() => createBackAndStrapAssets(theme.accentHex), [theme.accentHex]);
  const [frontImage, setFrontImage] = useState<string>(() =>
    renderFrontBadgeDataUrl(theme.accentHex, null),
  );

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (!cancelled) {
        setFrontImage(renderFrontBadgeDataUrl(theme.accentHex, img));
      }
    };
    img.src = PORTRAIT_SRC;
    return () => {
      cancelled = true;
    };
  }, [theme.accentHex]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState<ScopeOption>('Full-Time Software Role');
  const [timeline, setTimeline] = useState<TimelineOption>('Immediate');
  const [brief, setBrief] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedBrief = brief.trim();

    if (!trimmedName) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (trimmedBrief.length < 15) {
      setErrorMsg('Please share a brief note about the role or project (at least 15 characters).');
      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY?.trim();
    if (!accessKey) {
      setErrorMsg('Contact form is not configured. Please try again later.');
      return;
    }

    setErrorMsg(null);
    setIsSending(true);
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          name: trimmedName,
          email: trimmedEmail,
          subject: `Portfolio inquiry: ${scope}`,
          message: [
            `Inquiry type: ${scope}`,
            `Start window: ${timeline}`,
            '',
            trimmedBrief,
          ].join('\n'),
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok || !isWeb3FormsSuccess(result)) {
        throw new Error(
          getWeb3FormsError(result) ?? 'Unable to send your message. Please try again.',
        );
      }

      setSubmitted(true);
    } catch (error) {
      setErrorMsg(
        error instanceof Error && error.message !== 'Failed to fetch'
          ? error.message
          : 'Unable to reach the email service. Please try again later.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-2.5 pb-2 pt-16 sm:pt-18">
      <section>
        <p className="font-mono-tabular text-[11px] font-semibold" style={{ color: theme.accentText }}>
          04 · Recruiting &amp; Collaborations
        </p>
        <KineticText3D
          as="h1"
          text="Let's connect for full-stack development."
          accentWord="full-stack"
          accentColor={theme.accentHex}
          className="mt-0.5 font-display text-xl sm:text-2xl font-semibold leading-[1.12] tracking-tight text-slate-950 max-w-4xl"
        />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left Interactive 3D Lanyard Card Only (No Surrounding Box) */}
        <div className="lg:col-span-5 w-full h-[380px] sm:h-[420px] lg:h-[430px] xl:h-[460px]">
          <Lanyard
            frontImage={frontImage}
            backImage={backAndStrap.backImage}
            strapImage={backAndStrap.strapImage}
            imageFit="cover"
            cardColor="#ffffff"
            orientation="portrait"
            finish="glossy"
            cornerRadius={0.3}
            size={0.72}
            anchor="center"
            strapLength={0.28}
            strapColor="#111111"
            strapWidth={0.65}
            metal="silver"
            gravity={1}
            damping={0.5}
            elasticity={0.5}
            breeze={0.5}
            interactive
            intro
          />
        </div>

        {/* Right Interactive Inquiry Form */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.08)]">
          {submitted ? (
            <div className="py-5 space-y-3.5">
              <div
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200"
                style={{ backgroundColor: theme.accentSoft }}
              >
                <Check className="h-5 w-5" style={{ color: theme.accentHex }} />
              </div>
              <h2 className="font-display text-xl font-semibold text-slate-950">
                Message sent, {name}.
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 max-w-lg">
                Thank you for reaching out regarding <strong className="text-slate-900">{scope}</strong>{' '}
                ({timeline}). You can also reach Karuna directly at{' '}
                <a
                  href={`mailto:${STUDENT_PROFILE.email}`}
                  className="underline font-medium text-slate-900"
                >
                  {STUDENT_PROFILE.email}
                </a>
                .
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setBrief('');
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 hover:border-slate-300 transition-colors"
                >
                  Send Another Note
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hiring Manager / Tech Lead"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="team@company.com"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Inquiry Type</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {SCOPES.map((item) => {
                    const active = scope === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setScope(item)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-transparent text-white font-semibold shadow-xs'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 hover:border-slate-300'
                        }`}
                        style={active ? { backgroundColor: theme.accentHex } : undefined}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Start Window</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {TIMELINES.map((tier) => {
                    const active = timeline === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTimeline(tier)}
                        className={`font-mono-tabular rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 hover:border-slate-300'
                        }`}
                      >
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="contact-brief" className="block text-xs font-semibold text-slate-700">
                  Role or Project Note
                </label>
                <textarea
                  id="contact-brief"
                  rows={2}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Share team focus, Java/frontend stack details, or interview availability..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center justify-between gap-4 pt-0.5">
                <span className="text-xs text-slate-500">Replies within 24 hours</span>
                <button
                  type="submit"
                  disabled={isSending}
                  aria-busy={isSending}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:opacity-92 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
                  style={{ backgroundColor: theme.accentHex }}
                >
                  <span>{isSending ? 'Sending...' : 'Send Message'}</span>
                  {!isSending && <Send className="h-3.5 w-3.5" />}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
