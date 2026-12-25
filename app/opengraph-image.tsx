import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #09090b 0%, #1e1b4b 50%, #312e81 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '30px',
              fontWeight: 900,
            }}
          >
            U
          </div>
          <div style={{ fontSize: '34px', fontWeight: 900, letterSpacing: '-0.02em' }}>
            UDANPATH
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '940px' }}>
          <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1.12 }}>
            Competitive Exam Discovery &amp; Rule-Based Eligibility Navigator
          </div>
          <div style={{ fontSize: '26px', color: '#cbd5e1', lineHeight: 1.4 }}>
            UPSC CSE • GATE CS • GPSC Class 1-2 • SSC CGL • IBPS PO • CAT • CDS • JEE Main • NIMCET
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '20px',
            fontSize: '20px',
            color: '#a5b4fc',
            fontWeight: 700,
          }}
        >
          <span>Deterministic Age &amp; Category Rules</span>
          <span>•</span>
          <span>Why? Breakdown Drawer</span>
          <span>•</span>
          <span>What-If Insights</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
