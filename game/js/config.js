// config.js — every tuning number for Not on the Menu in one place.
// Distances are in metres on the HUD; the world itself runs in pixels and
// METRES_PER_PIXEL converts the scroll into the distance the player sees.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;            // top edge of the ground band
export const METRES_PER_PIXEL = 0.055;  // scroll speed -> metres per second
export const ESCAPE_DISTANCE = 1500;    // metres: the kitchen window

export const STAGE_ENDS = [500, 1000, ESCAPE_DISTANCE];
export const STAGE_NAMES = ['THE FARMYARD', 'BARNYARD GATE', 'THE KITCHEN'];
export const STAGE_SUBTITLES = [
  'Out of the pen, past the fences!',
  'Hank is throwing knives now!',
  'Dodge the ovens — the window is close!',
];

export const TURKEY_X = 232;            // the turkey's fixed screen anchor
export const TURKEY_W = 62;
export const TURKEY_H = 54;
export const TURKEY_DUCK_H = 34;
export const GRAVITY = 2400;
export const JUMP_VELOCITY = -900;
export const FLAP_VELOCITY = -770;      // the one mid-air second jump
export const FAST_FALL = 980;
export const BASE_SPEED = 252;          // world scroll, px per second
export const RAMP_SPEED = 148;          // extra scroll by the kitchen door
export const CORN_BURST_SPEED = 74;     // corn sugar-rush, px per second
export const CORN_BURST_TIME = 2.4;
export const MUD_SLOW = 0.52;           // speed multiplier inside a puddle
export const STUMBLE_TIME = 0.9;
export const STUMBLE_SPEED = 0.38;
export const INVINCIBLE_TIME = 1.6;
export const START_HEARTS = 3;

export const FARMER_W = 58;
export const FARMER_H = 96;
export const FARMER_START_GAP = 350;    // px behind the turkey at the start
export const FARMER_CATCH_GAP = 44;     // closer than this and he grabs
export const FARMER_TRAIL = 7;          // he runs this much slower, base
export const FARMER_LUNGE_EVERY = 7.2;  // seconds between lunges
export const FARMER_LUNGE_TIME = 1.05;
export const FARMER_LUNGE_BOOST = 128;  // extra px/s while lunging
export const SEARCH_TIME = 1.6;         // how long he searches a hiding spot
export const SEARCH_RECOVER_GAP = 330;  // he falls back to this after a search
export const SPOTTED_BOOST = 55;        // dash after he spots a hidden turkey
export const KNIFE_EVERY_MIN = 3.1;     // stage 2+: seconds between throws
export const KNIFE_EVERY_MAX = 4.6;

export const SCORE_PER_METRE = 1;
export const SCORE_PER_CORN = 25;
export const SCORE_CLOSE_CALL = 15;
export const HEART_BONUS = 100;         // per heart left at the escape

export const STEP = 1 / 60;             // fixed simulation step, seconds
