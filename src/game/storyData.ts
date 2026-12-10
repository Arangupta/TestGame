import type {
  CampaignMissionDef,
  CutsceneId,
  CutsceneScript,
  GameSettings,
} from './types';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  timeMode: 'auto',
  weather: 'clear',
  masterVolume: 0.75,
  mouseSensitivity: 1.0,
  shadows: true,
  trafficDensity: 'normal',
};

export const SETTINGS_STORAGE_KEY = 'surya_nagar_settings_v1';

export const STORY_NPCS = {
  kiran: {
    name: 'Kiran Rao',
    role: 'Former ISRO Telemetry Broker',
    x: -14.5,
    z: -34,
    yaw: 0.35,
  },
  vikram: {
    name: 'Vikram Rana',
    role: 'Rana Syndicate Enforcer Boss',
    x: 34,
    z: -34,
    yaw: -2.4,
  },
};

export const VAULT_LOCATION = {
  x: -41,
  z: -36,
  label: 'Syndicate Courier Vault',
};

export const CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  intro_backstory: {
    id: 'intro_backstory',
    title: 'Prologue: Debt Under Neon',
    beats: [
      {
        id: 'intro_1',
        speaker: 'Aarav Verma',
        speakerRole: 'Aerospace Apprentice · Surya Niwas',
        dialogue:
          'Three double shifts repairing thruster manifolds, and the hospital bill still doubled overnight. Ma cannot wait another week for the dialysis nanogel.',
        durationSec: 6.0,
        cameraPos: [20.5, 4.2, 13.5],
        cameraLookAt: [24, 2.2, 23.5],
        actorFocus: 'aarav',
        mood: 'tense',
      },
      {
        id: 'intro_2',
        speaker: 'Vikram Rana (Commlink)',
        speakerRole: 'Loan Syndicate Collector',
        dialogue:
          'Twelve hours left, Verma. Either wire ₹40,000 before midnight or my boys repossess Surya Niwas—with your mother inside it.',
        durationSec: 5.5,
        cameraPos: [14, 7.5, 8],
        cameraLookAt: [0, 8, -32],
        actorFocus: 'city',
        mood: 'urgent',
      },
      {
        id: 'intro_3',
        speaker: 'Aarav Verma',
        speakerRole: 'Aerospace Apprentice',
        dialogue:
          'Honest work got me cornered. Kiran Rao has a dirty courier job behind Spice Bazaar—steal Rana’s own black-ledger crate and clear the debt for good.',
        durationSec: 5.5,
        cameraPos: [21.5, 2.1, 15.8],
        cameraLookAt: [24, 1.5, 19.8],
        actorFocus: 'aarav',
        mood: 'determined',
      },
    ],
  },
  m1_kiran_briefing: {
    id: 'm1_kiran_briefing',
    title: 'Contact Behind Spice Bazaar',
    beats: [
      {
        id: 'kiran_1',
        speaker: 'Kiran Rao',
        speakerRole: 'Underground Broker',
        dialogue:
          'Look sharp, Aarav. Rana’s armored courier drop sits beside the Bazaar alley vault. No reckless gunfire unless you want Surya Police swarming the block.',
        durationSec: 5.5,
        cameraPos: [-11.4, 2.0, -31.2],
        cameraLookAt: [-14.5, 1.45, -34],
        actorFocus: 'kiran',
        mood: 'tense',
      },
      {
        id: 'kiran_2',
        speaker: 'Aarav Verma',
        speakerRole: 'Courier Operative',
        dialogue:
          'I grab the ledger drive, break visual contact if patrols roll in, and vanish back to Surya Niwas. Keep my mother’s clinic voucher ready.',
        durationSec: 5.2,
        cameraPos: [-16.6, 1.9, -35.8],
        cameraLookAt: [-13.2, 1.45, -32.2],
        actorFocus: 'aarav',
        mood: 'determined',
      },
    ],
  },
  m1_complete: {
    id: 'm1_complete',
    title: 'Ledger Secured',
    beats: [
      {
        id: 'm1c_1',
        speaker: 'Kiran Rao (Encrypted Call)',
        speakerRole: 'Underground Broker',
        dialogue:
          'Clinic debt cleared—transfer confirmed. But Vikram Rana just realized his encrypted vault is empty. Get airborne before his interceptors lock down the streets!',
        durationSec: 5.5,
        cameraPos: [20, 3.8, 13],
        cameraLookAt: [24, 2.0, 20],
        actorFocus: 'aarav',
        mood: 'urgent',
      },
    ],
  },
  m2_briefing: {
    id: 'm2_briefing',
    title: 'Skyline Intercept',
    beats: [
      {
        id: 'm2b_1',
        speaker: 'Kiran Rao',
        speakerRole: 'Underground Broker',
        dialogue:
          'Every Surya Nagar chassis carries retrofitted VTOL hover thrusters. Board any car or auto, hit [G] for Flight Mode, and snag the 3 sky-cores above the skyline!',
        durationSec: 5.8,
        cameraPos: [14, 18, 22],
        cameraLookAt: [0, 12, -18],
        actorFocus: 'city',
        mood: 'urgent',
      },
    ],
  },
  m2_complete: {
    id: 'm2_complete',
    title: 'Rana’s Ultimatum',
    beats: [
      {
        id: 'm2c_1',
        speaker: 'Vikram Rana',
        speakerRole: 'Syndicate Enforcer Boss',
        dialogue:
          'You think flying a stolen chassis makes you untouchable, Verma? Meet my aerial gunship squad at ISRO Orbital Plaza—we finish this now.',
        durationSec: 5.5,
        cameraPos: [26, 8.5, -24],
        cameraLookAt: [36, 4.5, -36],
        actorFocus: 'vikram',
        mood: 'tense',
      },
    ],
  },
  m3_briefing: {
    id: 'm3_briefing',
    title: 'Reckoning at Orbital Plaza',
    beats: [
      {
        id: 'm3b_1',
        speaker: 'Aarav Verma',
        speakerRole: 'Surya Nagar Operative',
        dialogue:
          'Time to end Rana’s grip on this sector. Ground his orbital gunships and syndicate enforcers—then lose the police sweep and head home.',
        durationSec: 5.2,
        cameraPos: [30, 5.2, -26],
        cameraLookAt: [36, 2.8, -36],
        actorFocus: 'aarav',
        mood: 'determined',
      },
    ],
  },
  campaign_finale: {
    id: 'campaign_finale',
    title: 'Dawn Over Surya Nagar',
    beats: [
      {
        id: 'fin_1',
        speaker: 'Aarav Verma',
        speakerRole: 'Surya Nagar Free Operator',
        dialogue:
          'Rana’s syndicate is shattered, Ma’s treatment is paid in full, and the skies of Surya Nagar belong to no cartel. Free roam unlocked—the city is yours.',
        durationSec: 6.0,
        cameraPos: [0, 26, 38],
        cameraLookAt: [0, 6, -40],
        actorFocus: 'city',
        mood: 'triumph',
      },
    ],
  },
};

export const CAMPAIGN_MISSIONS: CampaignMissionDef[] = [
  {
    id: 'story_m1',
    code: 'MISSION 01',
    title: 'The First Job',
    storyContext:
      'Aarav needs ₹40,000 overnight for his mother’s treatment and Vikram’s loan deadline. Meet Kiran Rao behind Spice Bazaar.',
    rewardCredits: 1800,
    introCutscene: 'intro_backstory',
    steps: [
      {
        id: 'm1_meet_kiran',
        label: 'Meet Kiran Rao behind Spice Bazaar',
        detail: 'Follow the cyan GPS route north-west to Kiran Rao in the Bazaar alley.',
        action: 'reach_contact',
        targetX: STORY_NPCS.kiran.x,
        targetY: 0,
        targetZ: STORY_NPCS.kiran.z,
        radius: 3.4,
        targetCount: 1,
        triggerCutsceneOnComplete: 'm1_kiran_briefing',
      },
      {
        id: 'm1_steal_vault',
        label: 'Crack Syndicate Courier Vault [E]',
        detail: 'Slip behind the Bazaar tower, crack the courier vault, and grab the black ledger.',
        action: 'steal_vault_ledger',
        targetX: VAULT_LOCATION.x,
        targetY: 0,
        targetZ: VAULT_LOCATION.z,
        radius: 3.6,
        targetCount: 1,
      },
      {
        id: 'm1_evade_cops',
        label: 'Break Line of Sight & Evade Police',
        detail: 'Lose pursuing Surya Police patrols or escape their search zone until heat clears.',
        action: 'evade_police',
        targetX: 24,
        targetY: 0,
        targetZ: 19,
        radius: 5,
        targetCount: 1,
      },
      {
        id: 'm1_return_home',
        label: 'Return to Surya Niwas Safehouse',
        detail: 'Head back to Surya Niwas (SE Quadrant) to stash the ledger and secure the payout.',
        action: 'return_safehouse',
        targetX: 24,
        targetY: 0,
        targetZ: 17.8,
        radius: 4.5,
        targetCount: 1,
        triggerCutsceneOnComplete: 'm1_complete',
      },
    ],
  },
  {
    id: 'story_m2',
    code: 'MISSION 02',
    title: 'Skyline Intercept',
    storyContext:
      'Rana’s syndicate has scrambled sky-couriers carrying encrypted telemetry cores across Surya Nagar rooftops.',
    rewardCredits: 2600,
    introCutscene: 'm2_briefing',
    steps: [
      {
        id: 'm2_takeoff',
        label: 'Enter Any Vehicle [F] & Toggle Flight [G]',
        detail: 'Every vehicle in Surya Nagar is VTOL-capable. Board one and lift off!',
        action: 'board_flying_vehicle',
        targetX: 0,
        targetY: 16,
        targetZ: 0,
        radius: 80,
        targetCount: 1,
      },
      {
        id: 'm2_sky_cores',
        label: 'Collect 3 Aerial Telemetry Cores',
        detail: 'Fly between the towers (`Space` Ascend, `C` Descend) and intercept 3 floating sky-cores.',
        action: 'collect_sky_cores',
        targetX: 0,
        targetY: 22,
        targetZ: -20,
        radius: 5.5,
        targetCount: 3,
        triggerCutsceneOnComplete: 'm2_complete',
      },
    ],
  },
  {
    id: 'story_m3',
    code: 'MISSION 03',
    title: 'Reckoning at Orbital Plaza',
    storyContext:
      'Vikram Rana has deployed armed gunships and heavy syndicate enforcers near ISRO Spire. End his threat.',
    rewardCredits: 4000,
    introCutscene: 'm3_briefing',
    steps: [
      {
        id: 'm3_reach_isro',
        label: 'Advance to ISRO Orbital Plaza',
        detail: 'Drive or fly to the NE Orbital Plaza near ISRO Spire.',
        action: 'reach_zone',
        targetX: 35,
        targetY: 0,
        targetZ: -35,
        radius: 10,
        targetCount: 1,
      },
      {
        id: 'm3_eliminate',
        label: 'Destroy Rana’s Syndicate Squad (4 Hostiles)',
        detail: 'Use firearms or vehicle autocannons (`LMB`) to neutralize Vikram’s gunships and enforcers.',
        action: 'destroy_targets',
        targetX: 36,
        targetY: 12,
        targetZ: -36,
        radius: 18,
        targetCount: 4,
      },
      {
        id: 'm3_clear_heat',
        label: 'Escape Surya Police & Reach Surya Niwas',
        detail: 'Break police pursuit/search and return to Surya Niwas to close the campaign.',
        action: 'return_safehouse',
        targetX: 24,
        targetY: 0,
        targetZ: 17.8,
        radius: 4.8,
        targetCount: 1,
        triggerCutsceneOnComplete: 'campaign_finale',
      },
    ],
  },
  {
    id: 'free_roam',
    code: 'FREE ROAM',
    title: 'Surya Nagar Open City',
    storyContext:
      'Explore Surya Nagar freely by street or sky, visit shops/gym/dhaba, or challenge high-heat police pursuits.',
    rewardCredits: 1000,
    steps: [
      {
        id: 'freeroam_open',
        label: 'Explore Surya Nagar · Ground & Sky',
        detail: 'Visit Armory, Gym, Dhaba, Taj-2099, Cyber-Ganga & Dal Lake, or fly any vehicle with [G].',
        action: 'free_roam',
        targetX: 0,
        targetY: 0,
        targetZ: 0,
        radius: 12,
        targetCount: 1,
      },
    ],
  },
];

export function getMissionByIndex(idx: number): CampaignMissionDef {
  return CAMPAIGN_MISSIONS[Math.min(idx, CAMPAIGN_MISSIONS.length - 1)];
}

export function distance3D(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  return Math.hypot(bx - ax, by - ay, bz - az);
}
