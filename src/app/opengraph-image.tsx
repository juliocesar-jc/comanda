import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

export const alt = `${brand.name}: ${brand.slogan}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ink = "#171a3b";
const line = { display: "flex", justifyContent: "space-between" } as const;
const rule = { borderTop: `3px dashed ${ink}55`, margin: "20px 0" } as const;
const teeth = (color: string) => (
  <div style={{ display: "flex", justifyContent: "space-between", width: 410 }}>
    {Array.from({ length: 13 }, (_, i) => (
      <div key={i} style={{ width: 24, height: 24, borderRadius: 12, background: color }} />
    ))}
  </div>
);

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 80px", background: "#2836c4", color: "#fff" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, marginBottom: 36 }}>{brand.name}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 112, lineHeight: 0.98, letterSpacing: -5 }}>
            <span>Quem</span>
            <span>comanda</span>
            <span style={{ color: "#ffdf6b" }}>é você.</span>
          </div>
          <div style={{ fontSize: 30, marginTop: 36 }}>Sua loja própria, sem comissão por pedido.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", transform: "rotate(3deg)", color: ink }}>
          <div style={{ display: "flex", marginBottom: -12, zIndex: 1 }}>{teeth("#2836c4")}</div>
          <div style={{ display: "flex", flexDirection: "column", width: 410, background: "#fff", padding: "48px 36px", fontSize: 28 }}>
            <div style={line}><span>Nº 0042</span><span>1ª via</span></div>
            <div style={rule} />
            <div style={line}><span>2x Smash duplo</span><span>56,00</span></div>
            <div style={line}><span>1x Batata rústica</span><span>16,00</span></div>
            <div style={line}><span>1x Refri lata</span><span>8,00</span></div>
            <div style={rule} />
            <div style={line}><span>Comissão</span><span>0,00</span></div>
            <div style={{ fontSize: 24, marginTop: 28 }}>Fica com você</div>
            <div style={{ fontSize: 68, letterSpacing: -2 }}>R$ 80,00</div>
          </div>
          <div style={{ display: "flex", marginTop: -12 }}>{teeth("#2836c4")}</div>
        </div>
      </div>
    ),
    size,
  );
}
