// AURELIA DRIFT — gameplay constants. One place for every number the rules use,
// so tuning never means hunting through the physics, the scan or the mining code.
export const STEP = 1 / 60;
export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;
export const DEFAULT_SEED = 20261204;

export const SHIP_RADIUS = 14;
export const SHIP_THRUST = 260;
export const SHIP_MAX_SPEED = 360;
export const SHIP_FUEL_MAX = 100;
export const SHIP_FUEL_BURN = 5.5;
export const SHIP_HULL_MAX = 100;
export const SHIP_DAMPING = 0.1;
export const COLLISION_DAMAGE = 10;
export const COLLISION_COOLDOWN = 0.6;
export const SAFE_TOUCH_SPEED = 70;
export const STAR_BURN_RADIUS = 92;
export const STAR_BURN_DAMAGE = 14;
// Dry tanks never strand the skiff: the reserve thrusters still push, weakly.
export const RESERVE_THRUST_FRACTION = 0.22;
export const ASTEROID_DAMAGE = 4;

export const SCAN_RADIUS = 720;
export const SCAN_COOLDOWN = 3;
export const SCAN_FUEL_COST = 1;
export const SCAN_SPEED = 1500;
export const DISCOVERY_REWARD = 30;
export const FAR_FIND_BONUS_PER_1000 = 10;
export const TOAST_SECONDS = 2.8;

export const MINE_RANGE = 70;
export const MINE_SECONDS = 2.2;
export const CARGO_MAX = 12;
export const ORE_PRICE = 9;
// Relay K-7 sits far from the port and pays more for the haul: distance is a decision.
export const ORE_PRICE_FAR = 14;
export const DOCK_RANGE = 250;
export const REFUEL_FULL_COST = 30;
export const EMERGENCY_FUEL = 30;
export const REPAIR_UNIT_COST = 15;
export const REPAIR_UNIT_HULL = 30;

export const BEST_KEY = 'aurelia-drift-best';
export const MEDALS_KEY = 'aurelia-drift-medals';

export const MAX_ACTIVE_CONTRACTS = 3;
export const GATE_RANGE = 130;
export const JUMP_FUEL_COST = 10;
export const BELT_HULL_DRAIN = 3.5;
export const SQUALL_FUEL_DRAIN = 5;
export const SQUALL_PUSH = 1.6;
export const FLYBY_RANGE = 320;
// The storm front starts this many sector-widths east of the west edge.
export const STORM_FRONT_LEAD = 1.6;
export const STORM_FRONT_HULL_DRAIN = 4;
// A run that ends without a filed log keeps this share of its credits.
export const UNFILED_SHARE = 0.5;
// The rival salvager.
export const RIVAL_SPEED = 95;
export const RIVAL_CLAIM_SECONDS = 10;
export const RIVAL_DOCK_SECONDS = 12;
export const RIVAL_HAUL_AT = 2;
export const RIVAL_JAM_SECONDS = 15;
export const RIVAL_STORM_MARGIN = 500;
// Lamprey drones: derelict mining drones that nest in asteroid fields.
export const LAMPREY_SIGHT = 430;
export const LAMPREY_LEASH = 760;
export const LAMPREY_SPEED = 150;
export const LAMPREY_HOME_SPEED = 110;
export const LAMPREY_LATCH_RANGE = 26;
export const LAMPREY_FUEL_DRAIN = 3.5;
export const LAMPREY_LATCH_SECONDS = 12;
export const LAMPREY_STUN_SECONDS = 10;
export const LAMPREY_NEST_ORBIT = 90;
export const RECORDER_INTERVAL = 0.5;
export const RECORDER_MAX_SAMPLES = 4000;
