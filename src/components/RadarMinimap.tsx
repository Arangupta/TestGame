import React, { useEffect, useRef } from 'react';
import type { MinimapBlip, PoliceAlertStage } from '../game/types';
import {
  CITY_BUILDINGS,
  ENTERABLE_VENUES,
  MID_HIGHWAY_RADIUS,
  OUTER_HIGHWAY_RADIUS,
  PERIMETER_HIGHWAY_RADIUS,
} from '../game/worldData';
import {
  AIRPORT_ZONE,
  CENTRAL_PARK_ZONE,
  HARBOUR_BASIN,
  HARBOUR_PIERS,
} from '../game/worldExpansion';

interface RadarMinimapProps {
  playerX: number;
  playerY?: number;
  playerZ: number;
  playerHeading: number;
  blips: MinimapBlip[];
  searchCenterX?: number | null;
  searchCenterZ?: number | null;
  searchRadius?: number;
  searchIntensity?: number;
  policeWithdrawing?: boolean;
  policeStage?: PoliceAlertStage;
  waypointX?: number;
  waypointY?: number;
  waypointZ?: number;
  waypointIsAirborne?: boolean;
  isFreeRoam?: boolean;
  size?: number;
}

const VENUE_BADGES: Record<string, { color: string; letter: string }> = {
  weapon_shop: { color: '#f43f5e', letter: 'W' },
  gym: { color: '#38bdf8', letter: 'G' },
  food_store: { color: '#f59e0b', letter: 'F' },
  safehouse: { color: '#10b981', letter: 'H' },
};

export const RadarMinimap: React.FC<RadarMinimapProps> = ({
  playerX,
  playerY = 0,
  playerZ,
  playerHeading,
  blips,
  searchCenterX = null,
  searchCenterZ = null,
  searchRadius = 0,
  searchIntensity = 1,
  policeWithdrawing = false,
  policeStage = 'none',
  waypointX,
  waypointY = 0,
  waypointZ,
  waypointIsAirborne = false,
  isFreeRoam = false,
  size = 156,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pixelSize = Math.round(size * dpr);
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const half = size / 2;
    const scaleFactor = size / 156;
    const scale = 0.72 * scaleFactor;
    const cullRange = half / scale + 12;

    ctx.clearRect(0, 0, size, size);

    // Circular radar mask
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2.5, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0a0f1a';
    ctx.fillRect(0, 0, size, size);

    const toRadar = (wx: number, wz: number): [number, number] => [
      half + (wx - playerX) * scale,
      half + (wz - playerZ) * scale,
    ];

    const [cx, cz] = toRadar(0, 0);

    // Surya Central Park Lawn & Botanical Lake
    const [pkX, pkZ] = toRadar(CENTRAL_PARK_ZONE.minX, CENTRAL_PARK_ZONE.minZ);
    ctx.fillStyle = '#143326';
    ctx.fillRect(
      pkX,
      pkZ,
      (CENTRAL_PARK_ZONE.maxX - CENTRAL_PARK_ZONE.minX) * scale,
      (CENTRAL_PARK_ZONE.maxZ - CENTRAL_PARK_ZONE.minZ) * scale,
    );
    const [plX, plZ] = toRadar(CENTRAL_PARK_ZONE.lakeX, CENTRAL_PARK_ZONE.lakeZ);
    ctx.fillStyle = '#0c5973';
    ctx.beginPath();
    ctx.arc(plX, plZ, CENTRAL_PARK_ZONE.lakeRadius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Vayu International Airport Tarmac & Runway 09/27
    const [apX, apZ] = toRadar(AIRPORT_ZONE.minX, AIRPORT_ZONE.minZ);
    ctx.fillStyle = '#182132';
    ctx.fillRect(
      apX,
      apZ,
      (AIRPORT_ZONE.maxX - AIRPORT_ZONE.minX) * scale,
      (AIRPORT_ZONE.maxZ - AIRPORT_ZONE.minZ) * scale,
    );
    const [rwX, rwZ] = toRadar(
      AIRPORT_ZONE.runwayMinX,
      AIRPORT_ZONE.runwayCenterZ - AIRPORT_ZONE.runwayHalfW,
    );
    ctx.fillStyle = '#273247';
    ctx.fillRect(
      rwX,
      rwZ,
      (AIRPORT_ZONE.runwayMaxX - AIRPORT_ZONE.runwayMinX) * scale,
      AIRPORT_ZONE.runwayHalfW * 2 * scale,
    );
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.setLineDash([5 * scale, 5 * scale]);
    ctx.beginPath();
    ctx.moveTo(rwX + 4 * scale, rwZ + AIRPORT_ZONE.runwayHalfW * scale);
    ctx.lineTo(
      rwX + (AIRPORT_ZONE.runwayMaxX - AIRPORT_ZONE.runwayMinX - 4) * scale,
      rwZ + AIRPORT_ZONE.runwayHalfW * scale,
    );
    ctx.stroke();
    ctx.restore();

    // Sangam Beach Sand Waterfront (x = 138..204)
    const [bx0, bz0] = toRadar(138, -600);
    ctx.fillStyle = '#3d301d';
    ctx.fillRect(bx0, bz0, 66 * scale, 820 * scale);

    // Cyber-Ganga River along East corridor (x = 70..108, z = -920..920)
    const [gx, gz] = toRadar(70, -920);
    ctx.fillStyle = '#0e4c63';
    ctx.fillRect(gx, gz, 38 * scale, 1840 * scale);

    // Sangam Deep Harbour Basin + Concrete Piers
    const [hbX, hbZ] = toRadar(HARBOUR_BASIN.minX, HARBOUR_BASIN.minZ);
    ctx.fillStyle = '#0e4c63';
    ctx.fillRect(
      hbX,
      hbZ,
      (HARBOUR_BASIN.maxX - HARBOUR_BASIN.minX) * scale,
      (HARBOUR_BASIN.maxZ - HARBOUR_BASIN.minZ) * scale,
    );
    ctx.fillStyle = '#475569';
    for (const pier of HARBOUR_PIERS) {
      const [px, pz] = toRadar(pier.minX, pier.minZ);
      ctx.fillRect(px, pz, (pier.maxX - pier.minX) * scale, (pier.maxZ - pier.minZ) * scale);
    }

    // Dal Lake Oasis in SW Quadrant (center -40, 44)
    const [dx, dz] = toRadar(-40, 44);
    ctx.fillStyle = '#0c5973';
    ctx.beginPath();
    ctx.ellipse(dx, dz, 11 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Secondary Cross-City Avenues (±240, ±520)
    ctx.strokeStyle = '#172130';
    ctx.lineWidth = 8 * scale;
    ctx.beginPath();
    for (const lane of [-520, -240, 240, 520]) {
      const [vx, vz0] = toRadar(lane, -900);
      const [, vz1] = toRadar(lane, 900);
      ctx.moveTo(vx, vz0);
      ctx.lineTo(vx, vz1);
      const [hx0, hz] = toRadar(-900, lane);
      const [hx1] = toRadar(900, lane);
      ctx.moveTo(hx0, hz);
      ctx.lineTo(hx1, hz);
    }
    ctx.stroke();

    // Main Arterial Boulevards (N/S keeping Taj Sanctuary gap [-215..-134], E/W -940..940)
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, cz - 940 * scale);
    ctx.lineTo(cx, cz - 215 * scale);
    ctx.moveTo(cx, cz - 134 * scale);
    ctx.lineTo(cx, cz + 940 * scale);
    ctx.moveTo(cx - 940 * scale, cz);
    ctx.lineTo(cx + 940 * scale, cz);
    ctx.stroke();

    // Inner Ring Road (r = 61)
    ctx.lineWidth = 7 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, 61 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Surya Ring (122m), Mid Highway Ring (420m), and Perimeter Highway (780m)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, OUTER_HIGHWAY_RADIUS * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 13 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, MID_HIGHWAY_RADIUS * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 15 * scale;
    ctx.beginPath();
    ctx.arc(cx, cz, PERIMETER_HIGHWAY_RADIUS * scale, 0, Math.PI * 2);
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

    // City Buildings + Civic Landmark Color Coding (spatially culled to visible radar window)
    for (const b of CITY_BUILDINGS) {
      if (
        Math.abs(b.x - playerX) > cullRange + b.w * 0.5 ||
        Math.abs(b.z - playerZ) > cullRange + b.d * 0.5
      ) {
        continue;
      }
      const [bx, bz] = toRadar(b.x, b.z);
      ctx.fillStyle =
        b.style === 'police_hq'
          ? '#2563eb'
          : b.style === 'hospital'
            ? '#e11d48'
            : b.style === 'prison'
              ? '#c2410c'
              : b.style === 'airport_tower' || b.style === 'airport_hangar'
                ? '#0284c7'
                : b.style === 'mall' || b.style === 'nightclub'
                  ? '#9333ea'
                  : b.style === 'fuel_station' || b.style === 'garage'
                    ? '#d97706'
                    : '#334155';
      ctx.fillRect(
        bx - b.w * 0.5 * scale,
        bz - b.d * 0.5 * scale,
        b.w * scale,
        b.d * scale,
      );
      if (b.style === 'police_hq' || b.style === 'hospital' || b.style === 'airport_tower') {
        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold ${Math.max(7, Math.round(8 * scaleFactor))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          b.style === 'police_hq' ? 'P' : b.style === 'hospital' ? '+' : 'A',
          bx,
          bz,
        );
      }
    }

    // Enterable Venue Footprints
    for (const v of ENTERABLE_VENUES) {
      if (
        Math.abs(v.x - playerX) > cullRange + v.w * 0.5 ||
        Math.abs(v.z - playerZ) > cullRange + v.d * 0.5
      ) {
        continue;
      }
      const [vx, vz] = toRadar(v.x, v.z);
      ctx.fillStyle = '#475569';
      ctx.fillRect(
        vx - v.w * 0.5 * scale,
        vz - v.d * 0.5 * scale,
        v.w * scale,
        v.d * scale,
      );
    }

    // Police Search / Investigation Zone Circle (fades cleanly as searchIntensity decays)
    if (
      (policeStage === 'searching' || policeStage === 'investigating') &&
      searchCenterX !== null &&
      searchCenterZ !== null &&
      searchRadius > 0
    ) {
      const [sx, sz] = toRadar(searchCenterX, searchCenterZ);
      const rPx = searchRadius * scale;
      const intensity = policeWithdrawing ? Math.min(0.25, searchIntensity) : Math.max(0.08, searchIntensity);
      const fillAlpha = (policeStage === 'investigating' ? 0.2 : 0.24) * intensity;
      const strokeAlpha = Math.max(0.18, intensity);
      ctx.save();
      ctx.fillStyle =
        policeStage === 'investigating'
          ? `rgba(245, 158, 11, ${fillAlpha.toFixed(3)})`
          : `rgba(244, 63, 94, ${fillAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sz, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle =
        policeStage === 'investigating'
          ? `rgba(251, 191, 36, ${strokeAlpha.toFixed(3)})`
          : `rgba(251, 113, 133, ${strokeAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }

    // Helper: draw crisp elevation arrow (▲ airborne above, ▼ below) on radar markers
    const drawElevationArrow = (ax: number, ay: number, deltaY: number, color: string) => {
      if (Math.abs(deltaY) < 3.5) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#060a14';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (deltaY > 0) {
        // Upward arrow above target
        ctx.moveTo(ax, ay - 9.5);
        ctx.lineTo(ax + 3.4, ay - 5.2);
        ctx.lineTo(ax - 3.4, ay - 5.2);
      } else {
        // Downward arrow below target
        ctx.moveTo(ax, ay + 9.5);
        ctx.lineTo(ax + 3.4, ay + 5.2);
        ctx.lineTo(ax - 3.4, ay + 5.2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // GPS Route Line + Directional Arrow toward Active Mission Waypoint
    if (
      !isFreeRoam &&
      waypointX !== undefined &&
      waypointZ !== undefined
    ) {
      const [wx, wz] = toRadar(waypointX, waypointZ);
      const dxW = wx - half;
      const dyW = wz - half;
      const distW = Math.hypot(dxW, dyW);
      const maxR = half - 10;
      const drawX = distW > maxR ? half + (dxW / distW) * maxR : wx;
      const drawY = distW > maxR ? half + (dyW / distW) * maxR : wz;
      const airDelta = waypointY - playerY;
      const routeIsAir = waypointIsAirborne || airDelta >= 3.5;
      const gpsColor = routeIsAir ? '#fbbf24' : '#22d3ee';

      ctx.save();
      ctx.strokeStyle = routeIsAir ? 'rgba(251, 191, 36, 0.28)' : 'rgba(34, 211, 238, 0.28)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(drawX, drawY);
      ctx.stroke();

      ctx.strokeStyle = gpsColor;
      ctx.lineWidth = 1.9;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(drawX, drawY);
      ctx.stroke();
      ctx.restore();

      // Directional arrowhead pointing toward the GPS objective
      const dirAng = distW > 1 ? Math.atan2(dyW, dxW) : -Math.PI / 2;
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(dirAng);
      ctx.fillStyle = gpsColor;
      ctx.strokeStyle = '#060a14';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(6.2, 0);
      ctx.lineTo(-3.6, -4.4);
      ctx.lineTo(-1.5, 0);
      ctx.lineTo(-3.6, 4.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Airborne / altitude arrow indicator on the GPS waypoint itself
      if (routeIsAir) {
        drawElevationArrow(drawX, drawY, Math.max(4, airDelta), '#fbbf24');
      } else if (airDelta <= -3.5) {
        drawElevationArrow(drawX, drawY, airDelta, '#38bdf8');
      }
    }

    // Blips (venues first, then dynamic units so police/enemies stay legible on top)
    for (const blip of blips) {
      const venueBadge = VENUE_BADGES[blip.kind];
      if (!venueBadge) continue;
      const [rx, rz] = toRadar(blip.x, blip.z);
      const bs = Math.max(8, 11 * scaleFactor);
      ctx.fillStyle = venueBadge.color;
      ctx.fillRect(rx - bs * 0.5, rz - bs * 0.5, bs, bs);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx - bs * 0.5, rz - bs * 0.5, bs, bs);
      ctx.fillStyle = '#090d16';
      ctx.font = `bold ${Math.max(6.5, 8 * scaleFactor)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(venueBadge.letter, rx, rz + 0.5);
    }

    for (const blip of blips) {
      if (VENUE_BADGES[blip.kind]) continue;
      const [rx, rz] = toRadar(blip.x, blip.z);
      if (blip.kind === 'vehicle') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(rx - 2.3, rz - 2.3, 4.6, 4.6);
      } else if (blip.kind === 'witness') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(rx, rz, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (blip.kind === 'roadblock') {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(rx - 3.6, rz - 1.4, 7.2, 2.8);
      } else if (blip.kind === 'enemy') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(rx, rz, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (blip.kind === 'enemy_vehicle') {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 3.6);
        ctx.lineTo(rx + 3.6, rz);
        ctx.lineTo(rx, rz + 3.6);
        ctx.lineTo(rx - 3.6, rz);
        ctx.closePath();
        ctx.fill();
      } else if (blip.kind === 'police') {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(rx, rz, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (blip.kind === 'police_air') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 4);
        ctx.lineTo(rx + 3.6, rz + 3.2);
        ctx.lineTo(rx - 3.6, rz + 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (blip.kind === 'core') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(rx, rz - 3.6);
        ctx.lineTo(rx + 3.6, rz);
        ctx.lineTo(rx, rz + 3.6);
        ctx.lineTo(rx - 3.6, rz);
        ctx.closePath();
        ctx.fill();
      } else if (blip.kind === 'beacon' || blip.kind === 'waypoint') {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx, rz, 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (
        blip.altitude !== undefined &&
        (blip.kind === 'core' ||
          blip.kind === 'enemy' ||
          blip.kind === 'enemy_vehicle' ||
          blip.kind === 'police_air' ||
          blip.kind === 'vehicle')
      ) {
        const delta = blip.altitude - playerY;
        if (Math.abs(delta) >= 3.5) {
          drawElevationArrow(
            rx,
            rz,
            delta,
            blip.kind === 'enemy_vehicle' || blip.kind === 'enemy'
              ? '#fb7185'
              : blip.kind === 'core'
                ? '#fbbf24'
                : '#22d3ee',
          );
        }
      }
    }

    // Player heading arrow at center
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(Math.PI - playerHeading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -6.5 * scaleFactor);
    ctx.lineTo(4.6 * scaleFactor, 4.6 * scaleFactor);
    ctx.lineTo(0, 1.8 * scaleFactor);
    ctx.lineTo(-4.6 * scaleFactor, 4.6 * scaleFactor);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Sleek tactical outer bezel
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(half, half, half - 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // North Badge
    const nR = Math.max(6.5, 8 * scaleFactor);
    ctx.fillStyle = '#0a0f1a';
    ctx.beginPath();
    ctx.arc(half, nR + 1, nR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = `bold ${Math.max(8, Math.round(10 * scaleFactor))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', half, nR + 1.5);
  }, [
    playerX,
    playerY,
    playerZ,
    playerHeading,
    blips,
    searchCenterX,
    searchCenterZ,
    searchRadius,
    searchIntensity,
    policeWithdrawing,
    policeStage,
    waypointX,
    waypointY,
    waypointZ,
    waypointIsAirborne,
    isFreeRoam,
    size,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-label="Surya Nagar radar minimap"
      className="block rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
    />
  );
};
