import React, { useEffect, useRef } from 'react';
import type { MinimapBlip, PoliceAlertStage } from '../game/types';
import { CITY_BUILDINGS, ENTERABLE_VENUES, OUTER_HIGHWAY_RADIUS } from '../game/worldData';

interface RadarMinimapProps {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  blips: MinimapBlip[];
  searchCenterX?: number | null;
  searchCenterZ?: number | null;
  searchRadius?: number;
  policeStage?: PoliceAlertStage;
  waypointX?: number;
  waypointZ?: number;
  isFreeRoam?: boolean;
}

const VENUE_BADGES: Record<string, { color: string; letter: string }> = {
  weapon_shop: { color: '#f43f5e', letter: 'W' },
  gym: { color: '#38bdf8', letter: 'G' },
  food_store: { color: '#f59e0b', letter: 'F' },
  safehouse: { color: '#10b981', letter: 'H' },
};

export const RadarMinimap: React.FC<RadarMinimapProps> = ({
  playerX,
  playerZ,
  playerHeading,
  blips,
  searchCenterX = null,
  searchCenterZ = null,
  searchRadius = 0,
  policeStage = 'none',
  waypointX,
  waypointZ,
  isFreeRoam = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 156;
    const half = size / 2;
    const scale = 0.72;

    ctx.clearRect(0, 0, size, size);

    // Circular radar mask
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0a0f1a';
    ctx.fillRect(0, 0, size, size);

    const toRadar = (wx: number, wz: number): [number, number] => [
      half + (wx - playerX) * scale,
      half + (wz - playerZ) * scale,
    ];

    const [cx, cz] = toRadar(0, 0);

    // Sangam Beach Sand Waterfront (x = 138..184)
    const [bx0, bz0] = toRadar(138, -135);
    ctx.fillStyle = '#3d301d';
    ctx.fillRect(bx0, bz0, 48 * scale, 270 * scale);

    // Cyber-Ganga River along East edge (x = 70..108)
    const [gx, gz] = toRadar(70, -200);
    ctx.fillStyle = '#0e4c63';
    ctx.fillRect(gx, gz, 38 * scale, 400 * scale);

    // Dal Lake Oasis in SW Quadrant (center -40, 44)
    const [dx, dz] = toRadar(-40, 44);
    ctx.fillStyle = '#0c5973';
    ctx.beginPath();
    ctx.ellipse(dx, dz, 11 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Extended Arterial Boulevards & Ganga Bridges
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, cz - 134 * scale);
    ctx.lineTo(cx, cz + 180 * scale);
    ctx.moveTo(cx - 180 * scale, cz);
    ctx.lineTo(cx + 162 * scale, cz);
    ctx.stroke();

    // Inner Ring Road (r = 61)
    ctx.lineWidth = 7 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, 61 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Outer 4-Lane Surya Ring Expressway (r = 122)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, OUTER_HIGHWAY_RADIUS * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Central Chakra Plaza
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cz, 16.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Sci-Fi Taj Mahal Sanctuary at North Horizon (0, -176)
    const [tx, tz] = toRadar(0, -176);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(tx - 15 * scale, tz - 11 * scale, 30 * scale, 22 * scale);

    // City Buildings + Civic Landmark Color Coding
    for (const b of CITY_BUILDINGS) {
      const [bx, bz] = toRadar(b.x, b.z);
      ctx.fillStyle =
        b.style === 'police_hq'
          ? '#2563eb'
          : b.style === 'hospital'
            ? '#e11d48'
            : b.style === 'prison'
              ? '#c2410c'
              : '#334155';
      ctx.fillRect(
        bx - b.w * 0.5 * scale,
        bz - b.d * 0.5 * scale,
        b.w * scale,
        b.d * scale,
      );
      if (b.style === 'police_hq' || b.style === 'hospital') {
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.style === 'police_hq' ? 'P' : '+', bx, bz);
      }
    }

    // Enterable Venue Footprints
    for (const v of ENTERABLE_VENUES) {
      const [vx, vz] = toRadar(v.x, v.z);
      ctx.fillStyle = '#475569';
      ctx.fillRect(
        vx - v.w * 0.5 * scale,
        vz - v.d * 0.5 * scale,
        v.w * scale,
        v.d * scale,
      );
    }

    // Police Search / Investigation Zone Circle
    if (
      (policeStage === 'searching' || policeStage === 'investigating') &&
      searchCenterX !== null &&
      searchCenterZ !== null &&
      searchRadius > 0
    ) {
      const [sx, sz] = toRadar(searchCenterX, searchCenterZ);
      const rPx = searchRadius * scale;
      ctx.save();
      ctx.fillStyle =
        policeStage === 'investigating'
          ? 'rgba(245, 158, 11, 0.2)'
          : 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath();
      ctx.arc(sx, sz, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle =
        policeStage === 'investigating' ? '#fbbf24' : '#fb7185';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }

    // GPS Route Line toward Active Mission Waypoint
    if (
      !isFreeRoam &&
      waypointX !== undefined &&
      waypointZ !== undefined
    ) {
      const [wx, wz] = toRadar(waypointX, waypointZ);
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(wx, wz);
      ctx.stroke();
      ctx.restore();

      // Clamped edge indicator if waypoint is outside radar circle
      const dxW = wx - half;
      const dyW = wz - half;
      const distW = Math.hypot(dxW, dyW);
      const maxR = half - 10;
      const drawX = distW > maxR ? half + (dxW / distW) * maxR : wx;
      const drawY = distW > maxR ? half + (dyW / distW) * maxR : wz;

      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(drawX, drawY - 4.5);
      ctx.lineTo(drawX + 4.5, drawY);
      ctx.lineTo(drawX, drawY + 4.5);
      ctx.lineTo(drawX - 4.5, drawY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Blips (venues first, then dynamic units so police/enemies stay legible on top)
    for (const blip of blips) {
      const venueBadge = VENUE_BADGES[blip.kind];
      if (!venueBadge) continue;
      const [rx, rz] = toRadar(blip.x, blip.z);
      ctx.fillStyle = venueBadge.color;
      ctx.fillRect(rx - 5.5, rz - 5.5, 11, 11);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx - 5.5, rz - 5.5, 11, 11);
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(venueBadge.letter, rx, rz + 0.5);
    }

    for (const blip of blips) {
      if (VENUE_BADGES[blip.kind]) continue;
      const [rx, rz] = toRadar(blip.x, blip.z);
      if (blip.kind === 'vehicle') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(rx - 2.5, rz - 2.5, 5, 5);
      } else if (blip.kind === 'witness') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(rx, rz, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (blip.kind === 'roadblock') {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(rx - 4, rz - 1.6, 8, 3.2);
      } else if (blip.kind === 'enemy') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(rx, rz, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (blip.kind === 'enemy_vehicle') {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 4);
        ctx.lineTo(rx + 4, rz);
        ctx.lineTo(rx, rz + 4);
        ctx.lineTo(rx - 4, rz);
        ctx.closePath();
        ctx.fill();
      } else if (blip.kind === 'police') {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(rx, rz, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (blip.kind === 'police_air') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 4.5);
        ctx.lineTo(rx + 4, rz + 3.5);
        ctx.lineTo(rx - 4, rz + 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (blip.kind === 'core') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 4);
        ctx.lineTo(rx + 4, rz);
        ctx.lineTo(rx, rz + 4);
        ctx.lineTo(rx - 4, rz);
        ctx.closePath();
        ctx.fill();
      } else if (blip.kind === 'beacon' || blip.kind === 'waypoint') {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, rz, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Player heading arrow at center
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(Math.PI - playerHeading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Sleek tactical outer bezel
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.stroke();

    // North Badge
    ctx.fillStyle = '#0a0f1a';
    ctx.beginPath();
    ctx.arc(half, 9, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', half, 9.5);
  }, [
    playerX,
    playerZ,
    playerHeading,
    blips,
    searchCenterX,
    searchCenterZ,
    searchRadius,
    policeStage,
    waypointX,
    waypointZ,
    isFreeRoam,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={156}
      height={156}
      aria-label="Surya Nagar radar minimap"
      className="block rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
    />
  );
};
