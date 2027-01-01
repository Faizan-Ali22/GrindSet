// Which muscles light up on the 3D coach for each exercise, hardest working first. The number is how strongly a muscle
// lights up next to the hardest working one (1): a rough guide to who does the work, not a measurement.
// The base is the catalogue of talktofit-3d-exercises (MIT); where GrindSet's plan or its alternatives name other
// muscles as the main ones, those come first here. Keep a list in step with `muscle` in plan.ts and moves.ts.

export type Muscle =
  | 'Chest' | 'Upper Chest' | 'Front Delts' | 'Side Delts' | 'Rear Delts' | 'Triceps' | 'Biceps' | 'Forearms'
  | 'Lats' | 'Upper Back' | 'Traps' | 'Lower Back' | 'Core' | 'Lower Abs' | 'Obliques'
  | 'Quads' | 'Glutes' | 'Hamstrings' | 'Adductors' | 'Abductors' | 'Hip Flexors' | 'Calves'

export type Worked = readonly (readonly [Muscle, number])[]

const press: Worked = [['Chest', 1], ['Front Delts', 0.6], ['Triceps', 0.6]]
const incline: Worked = [['Upper Chest', 1], ['Front Delts', 0.8], ['Chest', 0.6], ['Triceps', 0.6]]
const shoulderPress: Worked = [['Front Delts', 1], ['Side Delts', 0.7], ['Triceps', 0.7], ['Traps', 0.3]]
const sideRaise: Worked = [['Side Delts', 1], ['Front Delts', 0.4], ['Traps', 0.4]]
const rearDelts: Worked = [['Rear Delts', 1], ['Upper Back', 0.7], ['Traps', 0.4]]
const pushdown: Worked = [['Triceps', 1], ['Forearms', 0.25]]
const row: Worked = [['Upper Back', 1], ['Lats', 0.9], ['Rear Delts', 0.6], ['Biceps', 0.6], ['Traps', 0.5], ['Lower Back', 0.3]]
const freeRow: Worked = [['Upper Back', 1], ['Lats', 0.9], ['Traps', 0.7], ['Rear Delts', 0.6], ['Biceps', 0.6], ['Lower Back', 0.4]]
const latRow: Worked = [['Lats', 1], ['Upper Back', 0.9], ['Rear Delts', 0.6], ['Biceps', 0.6], ['Traps', 0.4]]
const curl: Worked = [['Biceps', 1], ['Forearms', 0.5]]
const hammer: Worked = [['Biceps', 0.9], ['Forearms', 0.9]]
const lunge: Worked = [['Quads', 1], ['Glutes', 0.9], ['Hamstrings', 0.45], ['Adductors', 0.4], ['Calves', 0.3]]
const thrust: Worked = [['Glutes', 1], ['Hamstrings', 0.6], ['Quads', 0.3], ['Core', 0.3]]
const legCurl: Worked = [['Hamstrings', 1], ['Calves', 0.3]]
const bike: Worked = [['Quads', 1], ['Glutes', 0.8], ['Hamstrings', 0.6], ['Calves', 0.7], ['Hip Flexors', 0.4]]
const walk: Worked = [['Calves', 0.8], ['Quads', 0.7], ['Glutes', 0.6], ['Hamstrings', 0.6]]
const plank: Worked = [['Core', 1], ['Obliques', 0.5], ['Front Delts', 0.4], ['Glutes', 0.3], ['Quads', 0.3]]

/** keyed by the exercise's `anim`, like the demos and the history */
export const MUSCLES: Record<string, Worked> = {
  cycling: bike,
  treadmill: [['Calves', 1], ['Glutes', 0.9], ['Hamstrings', 0.7], ['Quads', 0.7]],
  rest_walk: walk,

  // push
  incline_press: incline,
  flat_press: press,
  flat_db_press: press,
  ohp: shoulderPress,
  lateral_raise: sideRaise,
  pec_fly: [['Chest', 1], ['Front Delts', 0.5]],
  triceps_pushdown: pushdown,
  oh_triceps_ext: [['Triceps', 1]],
  smith_incline_press: incline,
  incline_db_press: incline,
  machine_incline_press: incline,
  feet_up_push_up: [['Upper Chest', 1], ['Triceps', 0.8], ['Front Delts', 0.8], ['Chest', 0.7], ['Core', 0.4]],
  smith_flat_press: press,
  machine_chest_press: press,
  push_up: [['Chest', 1], ['Triceps', 0.8], ['Front Delts', 0.7], ['Core', 0.4]],
  pec_deck: [['Chest', 1], ['Front Delts', 0.5]],
  flat_db_fly: [['Chest', 1], ['Front Delts', 0.5], ['Biceps', 0.25]],
  incline_db_fly: [['Upper Chest', 1], ['Chest', 0.6], ['Front Delts', 0.6], ['Biceps', 0.25]],
  seated_db_press: shoulderPress,
  smith_shoulder_press: shoulderPress,
  machine_shoulder_press: shoulderPress,
  cable_lateral_raise: sideRaise,
  machine_lateral_raise: sideRaise,
  seated_lateral_raise: sideRaise,
  rope_pushdown: pushdown,
  close_grip_press: [['Triceps', 1], ['Chest', 0.8], ['Front Delts', 0.5]],
  db_kickback: [['Triceps', 1], ['Rear Delts', 0.3]],
  oh_cable_ext: [['Triceps', 1]],
  seated_ez_oh_ext: [['Triceps', 1]],
  lying_tri_ext: [['Triceps', 1]],

  // pull
  lat_pulldown: [['Lats', 1], ['Upper Back', 0.7], ['Biceps', 0.6], ['Rear Delts', 0.4], ['Forearms', 0.3], ['Traps', 0.3]],
  lat_pulldown_close: [['Lats', 1], ['Upper Back', 0.8], ['Biceps', 0.7], ['Forearms', 0.3]],
  seated_row: row,
  tbar_row: freeRow,
  face_pull: [['Rear Delts', 1], ['Upper Back', 0.8], ['Traps', 0.6], ['Biceps', 0.3]],
  incline_curl: curl,
  hammer_curl: hammer,
  hammer_curl_single: hammer,
  single_arm_row: latRow,
  reverse_pec_deck: rearDelts,
  rear_delt_raise: [...rearDelts, ['Side Delts', 0.3]],
  band_pull_apart: rearDelts,
  assisted_pull_up: [['Lats', 1], ['Upper Back', 0.8], ['Biceps', 0.7], ['Rear Delts', 0.4], ['Forearms', 0.4], ['Traps', 0.3]],
  one_arm_pulldown: [['Lats', 1], ['Upper Back', 0.6], ['Biceps', 0.6], ['Rear Delts', 0.3]],
  straight_arm_pulldown: [['Lats', 1], ['Triceps', 0.4], ['Rear Delts', 0.3], ['Core', 0.3]],
  chest_supported_row: row,
  machine_row: row,
  one_arm_cable_row: latRow,
  barbell_row: freeRow,
  smith_row: freeRow,
  inverted_row: [['Upper Back', 1], ['Lats', 0.9], ['Rear Delts', 0.7], ['Biceps', 0.6], ['Core', 0.4]],
  barbell_curl: curl,
  cable_curl: curl,
  preacher_curl: curl,
  rope_hammer_curl: hammer,
  cross_body_curl: hammer,
  reverse_curl: [['Forearms', 1], ['Biceps', 0.7]],

  // legs
  smith_squat: [['Quads', 1], ['Glutes', 0.85], ['Adductors', 0.4], ['Hamstrings', 0.3]],
  leg_press_mid: [['Quads', 1], ['Glutes', 0.7], ['Adductors', 0.4], ['Hamstrings', 0.3]],
  leg_press_high: [['Glutes', 1], ['Hamstrings', 0.8], ['Quads', 0.6], ['Adductors', 0.5]],
  leg_extension: [['Quads', 1]],
  hamstring_curl: legCurl,
  calf_raise: [['Calves', 1]],
  lying_leg_raise: [['Lower Abs', 1], ['Hip Flexors', 0.8], ['Core', 0.6]],
  back_squat: [['Quads', 1], ['Glutes', 0.9], ['Adductors', 0.5], ['Lower Back', 0.4], ['Hamstrings', 0.35]],
  hack_squat: [['Quads', 1], ['Glutes', 0.75], ['Adductors', 0.35]],
  goblet_squat: [['Quads', 1], ['Glutes', 0.85], ['Adductors', 0.5], ['Core', 0.35]],
  bulgarian_split_squat: lunge,
  step_up: lunge,
  reverse_lunge: lunge,
  cable_leg_ext: [['Quads', 1]],
  reverse_nordic: [['Quads', 1], ['Hip Flexors', 0.4], ['Core', 0.4]],
  heels_up_squat: [['Quads', 1], ['Glutes', 0.65], ['Adductors', 0.4], ['Core', 0.3]],
  sumo_squat: [['Glutes', 1], ['Adductors', 1], ['Quads', 0.8], ['Hamstrings', 0.4]],
  seated_leg_curl: legCurl,
  ball_leg_curl: [['Hamstrings', 1], ['Glutes', 0.8], ['Calves', 0.4], ['Core', 0.3]],
  nordic_curl: [['Hamstrings', 1], ['Glutes', 0.4], ['Calves', 0.3], ['Lower Back', 0.3]],
  deadlift: [['Glutes', 1], ['Hamstrings', 0.9], ['Lower Back', 0.75], ['Quads', 0.6], ['Upper Back', 0.45], ['Traps', 0.4], ['Forearms', 0.35]],
  trap_bar_deadlift: [['Glutes', 1], ['Quads', 1], ['Hamstrings', 0.6], ['Lower Back', 0.6], ['Traps', 0.5], ['Forearms', 0.35]],
  romanian_deadlift: [['Hamstrings', 1], ['Glutes', 0.9], ['Lower Back', 0.65], ['Adductors', 0.4], ['Forearms', 0.3]],
  block_pull: [['Glutes', 1], ['Hamstrings', 0.8], ['Lower Back', 0.85], ['Traps', 0.6], ['Upper Back', 0.5], ['Forearms', 0.4]],
  hip_thrust: thrust,
  smith_hip_thrust: thrust,
  glute_bridge: thrust,
  cable_pull_through: [['Glutes', 1], ['Hamstrings', 0.9], ['Lower Back', 0.4]],
  smith_calf_raise: [['Calves', 1]],
  leg_press_calf: [['Calves', 1]],
  one_leg_calf_raise: [['Calves', 1]],
  seated_calf_raise: [['Calves', 1]],

  // core
  plank,
  bench_plank: plank,
  hanging_knee_raise: [['Lower Abs', 1], ['Hip Flexors', 0.8], ['Core', 0.7], ['Forearms', 0.3]],
  reverse_crunch: [['Lower Abs', 1], ['Core', 0.9], ['Hip Flexors', 0.4]],
  cable_crunch: [['Core', 1], ['Obliques', 0.3]],
  dead_bug: [['Core', 1], ['Obliques', 0.4], ['Hip Flexors', 0.4]],
  side_plank: [['Obliques', 1], ['Core', 0.8], ['Abductors', 0.5], ['Glutes', 0.4]],

  // cardio
  easy_treadmill: walk,
  exercise_bike: bike,
  rower: [['Quads', 1], ['Upper Back', 0.9], ['Lats', 0.8], ['Hamstrings', 0.7], ['Glutes', 0.7], ['Biceps', 0.5], ['Lower Back', 0.5], ['Core', 0.4]],
  cross_trainer: [['Quads', 1], ['Glutes', 0.8], ['Hamstrings', 0.7], ['Calves', 0.6], ['Upper Back', 0.4], ['Chest', 0.3]],
  stair_climber: [['Glutes', 1], ['Quads', 0.9], ['Calves', 0.8], ['Hamstrings', 0.7]],
}

/** moves that work one side at a time light up only that side: -1 is the coach's right, 1 its left */
const SIDE: Record<string, -1 | 1> = {
  hammer_curl_single: -1, single_arm_row: -1, cable_lateral_raise: -1, one_arm_pulldown: -1, one_arm_cable_row: -1, cable_curl: -1, cable_leg_ext: -1,
  one_leg_calf_raise: 1,
}
export const sideOf = (anim: string): -1 | 0 | 1 => SIDE[anim] ?? 0

/** the words on the chips: the strongest work first */
export const musclesOf = (anim: string): Worked => MUSCLES[anim] ?? []
