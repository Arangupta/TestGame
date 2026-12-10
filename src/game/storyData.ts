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
  waterQuality: 'high',
};

export const SETTINGS_STORAGE_KEY = 'surya_nagar_settings_v1';
export const PROGRESS_STORAGE_KEY = 'surya_nagar_progress_v1';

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
          'Time to weaken Rana’s grip on the inner sector. Ground his orbital gunships and syndicate enforcers at ISRO Plaza.',
        durationSec: 5.2,
        cameraPos: [30, 5.2, -26],
        cameraLookAt: [36, 2.8, -36],
        actorFocus: 'aarav',
        mood: 'determined',
      },
    ],
  },
  m4_briefing: {
    id: 'm4_briefing',
    title: 'Dockyard Contraband',
    beats: [
      {
        id: 'm4b_1',
        speaker: 'Kiran Rao (Encrypted Call)',
        speakerRole: 'Underground Broker',
        dialogue:
          'Vikram Rana survived the plaza ambush and rerouted encrypted drone shipments to Sangam Deep Harbour. Hit Pier A in the southeast docks and seize his cargo telemetry.',
        durationSec: 5.8,
        cameraPos: [310, 14, 370],
        cameraLookAt: [410, 6, 405],
        actorFocus: 'city',
        mood: 'urgent',
      },
    ],
  },
  m4_complete: {
    id: 'm4_complete',
    title: 'Whistleblower Located',
    beats: [
      {
        id: 'm4c_1',
        speaker: 'Kiran Rao (Encrypted Call)',
        speakerRole: 'Underground Broker',
        dialogue:
          'The harbour crates exposed Rana’s launch clearance—his former telemetry engineer is held inside Kala Pani Max Correctional. Time for a breakout.',
        durationSec: 5.4,
        cameraPos: [-560, 12, 340],
        cameraLookAt: [-608, 6, 372],
        actorFocus: 'city',
        mood: 'tense',
      },
    ],
  },
  m5_briefing: {
    id: 'm5_briefing',
    title: 'Kala Pani Breakout',
    beats: [
      {
        id: 'm5b_1',
        speaker: 'Aarav Verma',
        speakerRole: 'Surya Nagar Operative',
        dialogue:
          'Kala Pani Max is swarming with mercenary wardens. Punch through the perimeter defenses, lose the Surya Police lockdown, and regroup at Surya Central Park.',
        durationSec: 5.5,
        cameraPos: [-564, 9, 342],
        cameraLookAt: [-608, 5, 372],
        actorFocus: 'aarav',
        mood: 'determined',
      },
    ],
  },
  m6_briefing: {
    id: 'm6_briefing',
    title: 'Neon Syndicate Run',
    beats: [
      {
        id: 'm6b_1',
        speaker: 'Kiran Rao',
        speakerRole: 'Underground Broker',
        dialogue:
          'Rana’s strike captains are rallying at Maya Club 2099 before sprinting along the Grand Trunk Perimeter Highway. Cut them off in the Neon Mile and intercept the highway relay!',
        durationSec: 5.6,
        cameraPos: [20, 10, -520],
        cameraLookAt: [46, 5, -564],
        actorFocus: 'city',
        mood: 'urgent',
      },
    ],
  },
  m7_briefing: {
    id: 'm7_briefing',
    title: 'Runway Zero: Endgame',
    beats: [
      {
        id: 'm7b_1',
        speaker: 'Vikram Rana',
        speakerRole: 'Syndicate Boss',
        dialogue:
          'My escape shuttle lifts off from Vayu International Runway 09/27 in three minutes, Verma! Try crossing my heavy gunship screen in open airspace!',
        durationSec: 5.6,
        cameraPos: [360, 16, -340],
        cameraLookAt: [472, 10, -395],
        actorFocus: 'vikram',
        mood: 'tense',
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
          'From Chakra Plaza to Vayu Runway, Rana’s syndicate is shattered, Ma’s treatment is paid in full, and the entire 2 km metropolis is open. Free roam unlocked!',
        durationSec: 6.0,
        cameraPos: [0, 28, 42],
        cameraLookAt: [0, 8, -50],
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
        detail: 'Break police pursuit/search and return to Surya Niwas to decode the syndicate relay.',
        action: 'return_safehouse',
        targetX: 24,
        targetY: 0,
        targetZ: 17.8,
        radius: 4.8,
        targetCount: 1,
      },
    ],
  },
  {
    id: 'story_m4',
    code: 'MISSION 04',
    title: 'Dockyard Contraband',
    storyContext:
      'Rana’s automated courier ships have docked at Sangam Deep Harbour. Seize the contraband telemetry on Pier A.',
    rewardCredits: 4800,
    introCutscene: 'm4_briefing',
    steps: [
      {
        id: 'm4_reach_harbour',
        label: 'Drive or Fly to Sangam Harbour Pier A',
        detail: 'Head southeast past the Cyber-Ganga bridge to Sangam Deep Harbour Pier A.',
        action: 'reach_zone',
        targetX: 390,
        targetY: 0,
        targetZ: 405,
        radius: 16,
        targetCount: 1,
      },
      {
        id: 'm4_clear_docks',
        label: 'Eliminate Harbour Security (5 Hostiles)',
        detail: 'Neutralize Rana’s dockside enforcers and overhead patrol gunships between the cranes.',
        action: 'destroy_targets',
        targetX: 460,
        targetY: 4,
        targetZ: 405,
        radius: 36,
        targetCount: 5,
      },
      {
        id: 'm4_seize_crates',
        label: 'Recover 3 Contraband Telemetry Cores',
        detail: 'Grab the 3 glowing syndicate telemetry cores across Pier A and Pier B.',
        action: 'collect_sky_cores',
        targetX: 480,
        targetY: 2,
        targetZ: 500,
        radius: 10,
        targetCount: 3,
        triggerCutsceneOnComplete: 'm4_complete',
      },
    ],
  },
  {
    id: 'story_m5',
    code: 'MISSION 05',
    title: 'Kala Pani Breakout',
    storyContext:
      'Kala Pani Max holds the ISRO whistleblower who knows Vikram Rana’s escape coordinates. Breach the outer SW prison.',
    rewardCredits: 5500,
    introCutscene: 'm5_briefing',
    steps: [
      {
        id: 'm5_reach_prison',
        label: 'Infiltrate Kala Pani Max Correctional',
        detail: 'Travel southwest past Vishwakarma Industrial Belt to Kala Pani Max Correctional.',
        action: 'reach_zone',
        targetX: -572,
        targetY: 0,
        targetZ: 372,
        radius: 18,
        targetCount: 1,
      },
      {
        id: 'm5_clear_wardens',
        label: 'Destroy Warden Squadron (5 Hostiles)',
        detail: 'Clear the mercenary wardens and lockdown gunships guarding the prison yard.',
        action: 'destroy_targets',
        targetX: -608,
        targetY: 4,
        targetZ: 372,
        radius: 34,
        targetCount: 5,
      },
      {
        id: 'm5_evade_cops',
        label: 'Lose Surya Police Lockdown',
        detail: 'Break line of sight or outrun the perimeter search until your wanted level clears.',
        action: 'evade_police',
        targetX: -430,
        targetY: 0,
        targetZ: -486,
        radius: 20,
        targetCount: 1,
      },
      {
        id: 'm5_reach_park',
        label: 'Regroup at Surya Central Park',
        detail: 'Meet the extraction team beside Botanical Hall in Surya Central Park.',
        action: 'reach_zone',
        targetX: -430,
        targetY: 0,
        targetZ: -486,
        radius: 16,
        targetCount: 1,
      },
    ],
  },
  {
    id: 'story_m6',
    code: 'MISSION 06',
    title: 'Neon Syndicate Run',
    storyContext:
      'Syndicate captains are escaping from Maya Club 2099 up the Grand Trunk Perimeter Highway toward the airport.',
    rewardCredits: 6200,
    introCutscene: 'm6_briefing',
    steps: [
      {
        id: 'm6_reach_club',
        label: 'Strike Maya Club 2099 in Nightlife Mile',
        detail: 'Head north up Surya Boulevard past Downtown Financial to Maya Club 2099.',
        action: 'reach_zone',
        targetX: 46,
        targetY: 0,
        targetZ: -540,
        radius: 16,
        targetCount: 1,
      },
      {
        id: 'm6_clear_captains',
        label: 'Defeat Syndicate Strike Captains (4 Hostiles)',
        detail: 'Take down Vikram’s elite captains outside the neon club arcade.',
        action: 'destroy_targets',
        targetX: 46,
        targetY: 2,
        targetZ: -540,
        radius: 28,
        targetCount: 4,
      },
      {
        id: 'm6_perimeter_relay',
        label: 'Intercept Grand Trunk Perimeter Relay',
        detail: 'Race north to the 780m Grand Trunk Perimeter Highway junction before the signal uploads.',
        action: 'reach_zone',
        targetX: 0,
        targetY: 0,
        targetZ: -780,
        radius: 18,
        targetCount: 1,
      },
    ],
  },
  {
    id: 'story_m7',
    code: 'MISSION 07',
    title: 'Runway Zero: Endgame',
    storyContext:
      'Vikram Rana is prepping his orbital shuttle on Runway 09/27 at Vayu International Airport. Ground his fleet.',
    rewardCredits: 9000,
    introCutscene: 'm7_briefing',
    steps: [
      {
        id: 'm7_reach_runway',
        label: 'Storm Vayu International Runway 09/27',
        detail: 'Drive or VTOL-fly northeast to Vayu International Airport runway apron.',
        action: 'reach_zone',
        targetX: 450,
        targetY: 0,
        targetZ: -395,
        radius: 22,
        targetCount: 1,
      },
      {
        id: 'm7_destroy_fleet',
        label: 'Destroy Rana’s Escape Fleet (6 Hostiles)',
        detail: 'Eliminate Vikram’s airborne gunships and runway enforcers across the tarmac.',
        action: 'destroy_targets',
        targetX: 520,
        targetY: 10,
        targetZ: -395,
        radius: 44,
        targetCount: 6,
      },
      {
        id: 'm7_return_home',
        label: 'Evade Pursuit & Return to Surya Niwas',
        detail: 'Clear any remaining police stars and return to Surya Niwas Safehouse for the finale.',
        action: 'return_safehouse',
        targetX: 24,
        targetY: 0,
        targetZ: 17.8,
        radius: 5.0,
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
