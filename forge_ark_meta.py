#!/usr/bin/env python3
"""
ARK SYSTEMS · Social Meta Tags Forge (SVG puro, cero dependencias)
------------------------------------------------------------------
Reproduce el cubo isométrico de circuito (logo ARK) y genera:
  public/og-image.svg        1200×630 (safe zone 100px)
  public/twitter-image.svg   1200×630 (idéntico)
  public/favicon.svg         64×64
  public/logo-cube.svg       256×256 (cubo suelto, fondo claro)
  public/logo-lockup.svg     640×160 (cubo + wordmark Inter)
  public/manifest.json       auditoría de pesos

Uso:
    python forge_ark_meta.py --out public
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

# UTF-8 Windows nativo
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

# --------------------------------------------------------------------------
# DESIGN SYSTEM ARK — Sistema A (tokens "Target" de tailwind.config.js)
# --------------------------------------------------------------------------
INK          = "#1F2933"   # texto principal
INK_2        = "#3E4C59"   # texto secundario
MUTED        = "#5F6B7A"   # texto apagado
LINE         = "#E3E6EA"   # línea / divisor
CANVAS       = "#F4F5F7"   # lienzo
WHITE        = "#FFFFFF"   # fondo
PRIMARY      = "#0B5CD6"   # acento único
PRIMARY_DARK = "#0848A8"   # hover / oscuro
PRIMARY_TINT = "#E8F0FE"   # tinte

FONT_SANS = "'Inter', system-ui, sans-serif"

COS30 = math.cos(math.radians(30))


def n(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


# ==========================================================================
#  FORGE
# ==========================================================================
class ArkForge:

    # ---------------- CUBO ISOMÉTRICO DE CIRCUITO ----------------
    def cube(self, x: float, y: float, S: float,
             edge: str, trace: str, node: str, ring: str) -> str:
        """Cubo iso con aristas quebradas, grillas, trazas y nodos."""
        R, w = S * 0.47, S * 0.47 * COS30
        cx, cy = x + S / 2, y + S / 2
        T  = (cx, cy - R);  UR = (cx + w, cy - R / 2)
        LR = (cx + w, cy + R / 2); B = (cx, cy + R)
        LL = (cx - w, cy + R / 2); UL = (cx - w, cy - R / 2)
        C  = (cx, cy)

        ew = max(1.1, S * 0.060)          # grosor arista
        tw = ew * 0.42                    # grosor traza/grilla
        nr = max(1.5, S * 0.048)          # radio de nodo
        out = []

        def seg(p, q, t0=0.0, t1=1.0):
            a, b = lerp(p, q, t0), lerp(p, q, t1)
            out.append(f'<line x1="{n(a[0])}" y1="{n(a[1])}" x2="{n(b[0])}" '
                       f'y2="{n(b[1])}" stroke="{edge}" stroke-width="{n(ew)}" '
                       f'stroke-linecap="round"/>')

        def line(p, q, wdt, col):
            out.append(f'<line x1="{n(p[0])}" y1="{n(p[1])}" x2="{n(q[0])}" '
                       f'y2="{n(q[1])}" stroke="{col}" stroke-width="{n(wdt)}" '
                       f'stroke-linecap="round"/>')

        # caras en coordenadas (a,b) ∈ [0,1]²
        def top(a, b):   return (T[0] + a*(UR[0]-T[0]) + b*(UL[0]-T[0]),
                                 T[1] + a*(UR[1]-T[1]) + b*(UL[1]-T[1]))
        def left(a, b):  return (UL[0] + a*(C[0]-UL[0]) + b*(LL[0]-UL[0]),
                                 UL[1] + a*(C[1]-UL[1]) + b*(LL[1]-UL[1]))
        def right(a, b): return (C[0] + a*(UR[0]-C[0]) + b*(B[0]-C[0]),
                                 C[1] + a*(UR[1]-C[1]) + b*(B[1]-C[1]))

        def ladder(face, a0, a1, b0, b1, rungs):
            for i in range(rungs):
                a = a0 + (a1 - a0) * i / (rungs - 1)
                line(face(a, b0), face(a, b1), tw, edge)
            line(face(a0, b0), face(a1, b0), tw, edge)
            line(face(a0, b1), face(a1, b1), tw, edge)

        # (antes se llamaba trace y tapaba el parámetro de color `trace`)
        def trace_path(face, pts):
            P = [face(a, b) for a, b in pts]
            out.append('<polyline points="' +
                       " ".join(f"{n(p[0])},{n(p[1])}" for p in P) +
                       f'" fill="none" stroke="{trace}" stroke-width="{n(tw)}" '
                       f'stroke-linecap="round" stroke-linejoin="round"/>')

        def node_at(face, a, b, core=True):
            px, py = face(a, b)
            out.append(f'<circle cx="{n(px)}" cy="{n(py)}" r="{n(nr)}" '
                       f'fill="{node}" stroke="{ring}" stroke-width="{n(tw)}"/>')
            if core:
                out.append(f'<circle cx="{n(px)}" cy="{n(py)}" r="{n(nr*0.38)}" '
                           f'fill="{ring}" opacity="0.6"/>')

        # --- hexágono exterior con dos quiebres (firma del logo) ---
        seg(T, UR); seg(UR, LR)
        seg(LR, B, 0.00, 0.55); seg(LR, B, 0.72, 1.0)
        seg(B, LL); seg(LL, UL)
        seg(UL, T, 0.00, 0.45); seg(UL, T, 0.62, 1.0)
        # --- aristas interiores ---
        seg(C, UL); seg(C, UR)
        seg(C, B, 0.00, 0.42); seg(C, B, 0.58, 1.0)

        # --- grillas tipo ventilación ---
        ladder(top,  0.08, 0.34, 0.58, 0.94, 6)
        ladder(left, 0.12, 0.42, 0.08, 0.34, 5)
        ladder(left, 0.52, 0.88, 0.58, 0.94, 5)
        # --- paneles ---
        line(right(0.35, 0.08), right(0.35, 0.52), tw, edge)
        line(top(0.58, 0.06),  top(0.58, 0.48),  tw, edge)
        line(top(0.58, 0.48),  top(0.92, 0.48),  tw, edge)

        # --- trazas de circuito + nodos ---
        trace_path(top,  [(0.50, 0.10), (0.50, 0.45), (0.68, 0.45)])
        node_at(top, 0.68, 0.45)
        trace_path(top,  [(0.84, 0.16), (0.84, 0.40)])
        node_at(top, 0.84, 0.16); node_at(top, 0.84, 0.40)
        trace_path(right,[(0.18, 0.12), (0.18, 0.62)])
        node_at(right, 0.18, 0.12)
        trace_path(right,[(0.52, 0.30), (0.80, 0.30), (0.80, 0.74)])
        node_at(right, 0.80, 0.74); node_at(right, 0.92, 0.52)
        trace_path(left, [(0.70, 0.14), (0.70, 0.50), (0.54, 0.50)])
        node_at(left, 0.70, 0.14)
        node_at(left, 0.20, 0.78); node_at(right, 0.30, 0.86)

        return "<g>" + "".join(out) + "</g>"

    # ---------------- FAVICON 64×64 ----------------
    def favicon(self) -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
                f'<rect width="64" height="64" rx="14" fill="{PRIMARY}"/>'
                f'{self.cube(9, 8, 46, WHITE, PRIMARY_TINT, WHITE, PRIMARY)}'
                f'</svg>')

    # ---------------- CUBO SUELTO 256 (fondo claro) ----------------
    def logo_cube(self) -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '
                f'viewBox="0 0 256 256">'
                f'{self.cube(10, 10, 236, INK, PRIMARY, PRIMARY, WHITE)}'
                f'</svg>')

    # ---------------- LOCKUP 640×160 (cubo + wordmark Inter) ----------------
    def logo_lockup(self) -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="160" '
                f'viewBox="0 0 640 160">'
                f'{self.cube(18, 26, 108, INK, PRIMARY, PRIMARY, WHITE)}'
                f'<text x="152" y="96" font-family="{FONT_SANS}" font-size="46" '
                f'font-weight="600" fill="{INK}">ARK SYSTEMS</text>'
                f'</svg>')

    # ---------------- OG / TWITTER 1200×630 ----------------
    def og_image(self) -> str:
        W, H = 1200, 630
        desc = [
            "Suite pericial de cálculo financiero y fiscal",
            "para contadores en México. Papel de trabajo",
            "con Folio de Integridad (hash SHA-256 determinista",
            "en navegador; no sellado fiscal) y QR de referencia.",
        ]
        desc_xml = "".join(
            f'<text x="100" y="{300 + i*38}" font-family="{FONT_SANS}" font-size="24" '
            f'fill="{INK_2}">{t}</text>' for i, t in enumerate(desc))

        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
            f'viewBox="0 0 {W} {H}">'
            # fondo blanco liso
            f'<rect width="{W}" height="{H}" fill="{WHITE}"/>'
            # fila superior: cubo 64 + título + subtítulo
            f'{self.cube(100, 116, 64, INK, PRIMARY, PRIMARY, WHITE)}'
            f'<text x="186" y="152" font-family="{FONT_SANS}" font-size="42" '
            f'font-weight="700" fill="{INK}">ARK LEDGER</text>'
            f'<text x="187" y="182" font-family="{FONT_SANS}" font-size="19" '
            f'font-weight="400" fill="{MUTED}">El Sistema Operativo de la Defensa Fiscal</text>'
            # divisor
            f'<line x1="100" y1="236" x2="1100" y2="236" stroke="{LINE}" stroke-width="2"/>'
            # descripción (safe zone)
            f'{desc_xml}'
            # pie: firma + dominio
            f'<text x="100" y="506" font-family="{FONT_SANS}" font-size="16" '
            f'font-weight="400" fill="{MUTED}">Ark Systems · Defensa fiscal</text>'
            f'<text x="1100" y="506" text-anchor="end" font-family="{FONT_SANS}" '
            f'font-size="20" font-weight="500" fill="{PRIMARY}">ledger.arksystems.site</text>'
            f'</svg>'
        )

    # ---------------- BUILD ----------------
    def build(self, out: Path) -> list[dict]:
        out.mkdir(parents=True, exist_ok=True)
        og = self.og_image()
        files = {
            "og-image.svg":       og,
            "twitter-image.svg":  og,                      # idéntico por spec
            "favicon.svg":        self.favicon(),
            "logo-cube.svg":      self.logo_cube(),
            "logo-lockup.svg":    self.logo_lockup(),
        }
        manifest = []
        for name, content in files.items():
            p = out / name
            p.write_text(content, encoding="utf-8")
            kb = round(p.stat().st_size / 1024, 2)
            manifest.append({"file": name, "kb": kb,
                             "dims": "1200x630" if "image" in name else "auto"})
            print(f"  ✓ {name:<22} {kb:>7.2f} KB")

        mp = out / "manifest.json"
        mp.write_text(json.dumps(
            {"system": "ARK", "client": "ARK Systems · Tools",
             "meta": {"og": "1200x630", "safe_zone": "100px", "ratio": "1.91:1"},
             "assets": manifest}, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8", newline="\n")
        print(f"  ✓ {'manifest.json':<22} {round(mp.stat().st_size/1024, 2):>7.2f} KB")
        return manifest


def main():
    ap = argparse.ArgumentParser(description="ARK Systems · Social Meta Tags Forge")
    ap.add_argument("--out", default="public", help="carpeta de salida")
    a = ap.parse_args()
    print(f"\n🧊  ARK SYSTEMS · Meta Tags Forge (SVG puro, cero dependencias)\n")
    ArkForge().build(Path(a.out))
    print(f"\n  ✔ og-image + twitter-image + favicon + lockup → {a.out}/\n")


if __name__ == "__main__":
    main()