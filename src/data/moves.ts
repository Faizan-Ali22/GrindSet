// Every movement that can stand in for one of the plan's exercises. The key is also the 3D demo's key (src/three/anims.ts,
// src/three/alt-anims.ts) and the history key, so a swap keeps its own weights and records. Saved logs point at the
// keys: never rename one. Which exercise each one can replace, and what that does for you, is in src/data/alternatives.ts.
import type { Unit } from '../lib/types'

export interface Move {
  name: string
  muscle: string
  /** what you need */
  gear: string
  /** the position to do it in: the better one is chosen where both standing and sitting exist */
  stance: string
  /** how much muscle works at once; decides the fat-loss line */
  size: 'big' | 'medium' | 'small' | 'cardio'
  view?: 'side' | 'front'
  unit?: Unit
  /** one arm or leg at a time: the weaker side goes first */
  unilateral?: 'arm' | 'leg'
  /** done with body weight: the logger asks for reps only */
  body?: boolean
  /** where + starts on an empty weight (kg), and the jump of − and + */
  start?: number
  step?: number
  cues: string[]
}

export const MOVES: Record<string, Move> = {
  // ---------- chest ----------
  smith_incline_press: {
    name: 'Smith Machine Incline Press', muscle: 'Upper Chest & Front Delts', gear: 'Smith machine, incline bench', stance: 'Lying back at 30°', size: 'big', start: 20,
    cues: ['Set the bench to about 30° so the bar comes down to your upper chest.', 'Turn the hooks free, then lower over 3 seconds with elbows about 45° from your sides.', 'Press up without locking hard, and keep your shoulder blades pulled back.'],
  },
  incline_db_press: {
    name: 'Incline Dumbbell Press', muscle: 'Upper Chest & Front Delts', gear: 'Dumbbells, incline bench', stance: 'Lying back at 30°', size: 'big', start: 10,
    cues: ['Set the bench to about 30° and start with the dumbbells over your upper chest.', 'Lower over 3 seconds until the dumbbells are beside your chest, elbows about 45° out.', 'Press up and slightly in, without banging the dumbbells together.'],
  },
  machine_incline_press: {
    name: 'Incline Machine Press', muscle: 'Upper Chest & Front Delts', gear: 'Incline press machine', stance: 'Seated', size: 'big', start: 10,
    cues: ['Set the seat so the handles start level with your upper chest.', 'Press up without letting your shoulders roll forward off the pad.', 'Bring the handles back over 3 seconds until you feel your chest stretch.'],
  },
  feet_up_push_up: {
    name: 'Feet-Up Push-Up', muscle: 'Upper Chest & Triceps', gear: 'A bench or chair', stance: 'Feet on a bench', size: 'big', body: true,
    cues: ['Put your toes on a bench and your hands a little wider than your shoulders.', 'Lower your chest between your hands over 3 seconds, body in one straight line.', 'Push the floor away. If your hips sag, put your feet lower.'],
  },
  smith_flat_press: {
    name: 'Smith Machine Flat Press', muscle: 'Mid Chest & Triceps', gear: 'Smith machine, flat bench', stance: 'Lying on a flat bench', size: 'big', start: 20,
    cues: ['Place the bench so the bar comes down to the middle of your chest.', 'Lower over 3 seconds with your forearms straight up and down.', 'Press up with your shoulder blades pinned to the bench, and set the safety stops.'],
  },
  machine_chest_press: {
    name: 'Machine Chest Press', muscle: 'Mid Chest & Triceps', gear: 'Chest press machine', stance: 'Seated', size: 'big', start: 10,
    cues: ['Set the seat so the handles line up with the middle of your chest.', 'Press forward with your back and head on the pad.', 'Return over 3 seconds until your hands are level with your chest.'],
  },
  push_up: {
    name: 'Push-Up', muscle: 'Chest & Triceps', gear: 'Nothing', stance: 'On the floor', size: 'big', body: true,
    cues: ['Hands a little wider than your shoulders, body in one straight line from head to heels.', 'Lower over 3 seconds until your chest is just above the floor.', 'Too hard: put your hands on a bench. Too easy: slow down or wear a backpack.'],
  },
  pec_deck: {
    name: 'Pec Deck Machine', muscle: 'Chest (Squeeze & Stretch)', gear: 'Pec deck machine', stance: 'Seated', size: 'small', view: 'front', start: 10,
    cues: ['Set the seat so your hands are level with the middle of your chest.', 'Bring the handles together with a soft bend in your elbows and pause.', 'Open over 3 seconds until you feel a stretch, not a pull in the shoulder.'],
  },
  flat_db_fly: {
    name: 'Flat Dumbbell Fly', muscle: 'Chest (Stretch)', gear: 'Dumbbells, flat bench', stance: 'Lying on a flat bench', size: 'small', start: 5, step: 1,
    cues: ['Start with the dumbbells over your chest, palms facing each other.', 'Open your arms over 3 seconds with the same soft elbow bend all the way.', 'Stop when your hands are level with your chest, then hug the weights back up.'],
  },
  incline_db_fly: {
    name: 'Incline Dumbbell Fly', muscle: 'Upper Chest (Stretch)', gear: 'Dumbbells, incline bench', stance: 'Lying back at 30°', size: 'small', start: 5, step: 1,
    cues: ['Set the bench to about 30° and hold the dumbbells over your upper chest.', 'Open your arms over 3 seconds with a soft, fixed elbow bend.', 'Go lighter than a press: the stretch does the work, not the weight.'],
  },

  // ---------- shoulders ----------
  seated_db_press: {
    name: 'Seated Dumbbell Shoulder Press', muscle: 'Shoulders & Triceps', gear: 'Dumbbells, upright bench', stance: 'Seated with back support', size: 'big', start: 10,
    cues: ['Set the bench almost upright and keep your lower back against it.', 'Start with the dumbbells beside your ears, forearms straight up.', 'Press overhead, then lower over 3 seconds to ear height.'],
  },
  smith_shoulder_press: {
    name: 'Smith Machine Shoulder Press', muscle: 'Shoulders & Triceps', gear: 'Smith machine, upright bench', stance: 'Seated with back support', size: 'big', start: 20,
    cues: ['Place the bench so the bar passes just in front of your face.', 'Lower over 3 seconds to about chin height, elbows slightly in front of the bar.', 'Press up without shrugging or arching off the pad.'],
  },
  machine_shoulder_press: {
    name: 'Machine Shoulder Press', muscle: 'Shoulders & Triceps', gear: 'Shoulder press machine', stance: 'Seated', size: 'big', start: 10,
    cues: ['Set the seat so the handles start at about shoulder height.', 'Press up with your back on the pad and your ribs down.', 'Lower over 3 seconds without letting the weights touch.'],
  },
  cable_lateral_raise: {
    name: 'Cable Lateral Raise', muscle: 'Side Delts', gear: 'Cable machine, low handle', stance: 'Standing side-on', size: 'small', view: 'front', unilateral: 'arm', start: 2.5, step: 1.25,
    cues: ['Stand side-on to a low pulley and hold the handle with the far hand.', 'Raise your arm out to shoulder height, leading with the elbow.', 'Lower over 3 seconds and let the cable pull your arm slightly across you.'],
  },
  machine_lateral_raise: {
    name: 'Machine Lateral Raise', muscle: 'Side Delts', gear: 'Lateral raise machine', stance: 'Seated', size: 'small', view: 'front', start: 5,
    cues: ['Line your shoulders up with the machine’s pivots.', 'Push out through your elbows, not your hands, up to shoulder height.', 'Lower over 3 seconds and keep your neck relaxed.'],
  },
  seated_lateral_raise: {
    name: 'Seated Dumbbell Lateral Raise', muscle: 'Side Delts', gear: 'Light dumbbells, a bench', stance: 'Seated', size: 'small', view: 'front', start: 4, step: 1,
    cues: ['Sit tall at the end of a bench with the dumbbells at your sides.', 'Raise to shoulder height with soft elbows and relaxed traps.', 'Lower over 3 seconds. Use less weight than standing.'],
  },
  reverse_pec_deck: {
    name: 'Reverse Pec Deck', muscle: 'Rear Delts & Upper Back', gear: 'Pec deck machine', stance: 'Seated, facing the pad', size: 'small', view: 'front', start: 10,
    cues: ['Sit facing the pad with the handles at shoulder height.', 'Open your arms out and back with a soft elbow bend.', 'Return over 3 seconds. Don’t squeeze so hard that your back takes over.'],
  },
  rear_delt_raise: {
    name: 'Bent-Over Rear Delt Raise', muscle: 'Rear Delts & Upper Back', gear: 'Light dumbbells', stance: 'Standing, bent over', size: 'small', start: 4, step: 1,
    cues: ['Hinge until your chest faces the floor, back flat, knees soft.', 'Raise the dumbbells out to the sides, leading with your elbows.', 'Lower over 3 seconds. If you have to swing, go lighter.'],
  },
  band_pull_apart: {
    name: 'Band Pull-Apart', muscle: 'Rear Delts & Upper Back', gear: 'A resistance band', stance: 'Standing', size: 'small', view: 'front', body: true,
    cues: ['Hold the band at shoulder height with straight arms.', 'Pull it apart until it touches your chest.', 'Return over 3 seconds. Hold the band narrower to make it harder.'],
  },

  // ---------- triceps ----------
  rope_pushdown: {
    name: 'Rope Pushdown', muscle: 'Triceps (Lateral & Medial)', gear: 'Cable machine, rope', stance: 'Standing', size: 'small', start: 10,
    cues: ['Pin your elbows to your sides and lean forward slightly.', 'Push down and spread the rope at the bottom.', 'Let it rise over 3 seconds without your elbows drifting forward.'],
  },
  close_grip_press: {
    name: 'Close-Grip Bench Press', muscle: 'Triceps & Chest', gear: 'Barbell, flat bench', stance: 'Lying on a flat bench', size: 'big', start: 20,
    cues: ['Hold the bar at about shoulder width. Closer than that strains the wrists.', 'Lower over 3 seconds to your lower chest with elbows close to your sides.', 'Press to straight arms and squeeze your triceps. Use the safety stops.'],
  },
  db_kickback: {
    name: 'Dumbbell Kickback', muscle: 'Triceps', gear: 'Light dumbbells', stance: 'Standing, bent over', size: 'small', start: 4, step: 1,
    cues: ['Hinge forward with a flat back and lift your elbows level with your body.', 'Straighten your arms behind you without moving your upper arms, and pause.', 'Bend back over 3 seconds. Light and strict beats heavy here.'],
  },
  oh_cable_ext: {
    name: 'Overhead Cable Triceps Extension', muscle: 'Triceps (Long Head)', gear: 'Cable machine, rope', stance: 'Standing, one foot forward', size: 'small', start: 7.5,
    cues: ['Face away from the cable with the rope behind your head and one foot forward.', 'Keep your elbows by your ears and straighten your arms forward and up.', 'Bend back over 3 seconds until you feel a deep stretch behind your arms.'],
  },
  seated_ez_oh_ext: {
    name: 'Seated EZ-Bar Overhead Extension', muscle: 'Triceps (Long Head)', gear: 'EZ bar, upright bench', stance: 'Seated with back support', size: 'small', start: 10,
    cues: ['Sit against an upright bench and hold the inner grips of the bar.', 'Lower the bar behind your head over 3 seconds, elbows pointing forward.', 'Straighten your arms without arching your back.'],
  },
  lying_tri_ext: {
    name: 'Lying Triceps Extension', muscle: 'Triceps', gear: 'EZ bar or dumbbells, flat bench', stance: 'Lying on a flat bench', size: 'small', start: 10,
    cues: ['Lie flat with the weight over your forehead, not your chest.', 'Bend only your elbows and lower over 3 seconds to just behind your head.', 'Straighten your arms without letting your elbows flare out.'],
  },

  // ---------- back ----------
  assisted_pull_up: {
    name: 'Assisted Pull-Up', muscle: 'Lats & Upper Back', gear: 'Assisted pull-up machine or a band', stance: 'Hanging', size: 'big', body: true,
    cues: ['Pick enough help to reach the reps. Write down which plate or band you used.', 'Pull your elbows down to your ribs until your chin clears the bar.', 'Lower over 3 seconds to straight arms. At the top of the rep range, use less help.'],
  },
  one_arm_pulldown: {
    name: 'One-Arm Cable Pulldown', muscle: 'Lats', gear: 'Cable machine, high handle', stance: 'Seated', size: 'medium', unilateral: 'arm', start: 10,
    cues: ['Sit under a high pulley and hold the handle with one hand.', 'Pull your elbow down toward your hip without twisting.', 'Let your arm rise over 3 seconds into a long stretch.'],
  },
  straight_arm_pulldown: {
    name: 'Straight-Arm Pulldown', muscle: 'Lats', gear: 'Cable machine, bar or rope', stance: 'Standing', size: 'medium', start: 10,
    cues: ['Stand back from the cable, lean forward slightly, arms almost straight.', 'Sweep the bar down to your thighs using your lats, not your triceps.', 'Let it rise over 3 seconds until your arms are by your ears.'],
  },
  chest_supported_row: {
    name: 'Chest-Supported Dumbbell Row', muscle: 'Mid Back & Lats', gear: 'Dumbbells, incline bench', stance: 'Lying chest down on an incline', size: 'big', start: 10,
    cues: ['Lie chest down on a bench set to about 45°, feet on the floor.', 'Row the dumbbells to your ribs and squeeze your shoulder blades together.', 'Lower over 3 seconds to straight arms, chest still on the pad.'],
  },
  machine_row: {
    name: 'Machine Row', muscle: 'Mid Back & Lats', gear: 'Row machine with a chest pad', stance: 'Seated', size: 'big', start: 15,
    cues: ['Set the seat so the handles are level with your lower chest.', 'Pull your elbows back with your chest on the pad.', 'Reach forward over 3 seconds and let your shoulder blades open.'],
  },
  one_arm_cable_row: {
    name: 'One-Arm Cable Row', muscle: 'Lats & Mid Back', gear: 'Cable machine, low handle', stance: 'Seated', size: 'medium', unilateral: 'arm', start: 10,
    cues: ['Sit tall with your knees slightly bent and hold the handle in one hand.', 'Pull your elbow back past your ribs without turning your body.', 'Reach forward over 3 seconds for a full stretch.'],
  },
  barbell_row: {
    name: 'Barbell Row', muscle: 'Mid Back, Lats & Traps', gear: 'Barbell', stance: 'Standing, bent over', size: 'big', start: 20,
    cues: ['Hinge to about 45° with a flat back and soft knees.', 'Pull the bar to your lower ribs without standing up.', 'Lower over 3 seconds. Stop the set when your back starts to round.'],
  },
  smith_row: {
    name: 'Smith Machine Row', muscle: 'Mid Back, Lats & Traps', gear: 'Smith machine', stance: 'Standing, bent over', size: 'big', start: 20,
    cues: ['Stand with the bar over your mid-foot and hinge to about 45°.', 'Pull the bar to your lower ribs, elbows back.', 'Lower over 3 seconds to straight arms with a flat back.'],
  },
  inverted_row: {
    name: 'Inverted Row', muscle: 'Mid Back & Lats', gear: 'A bar at waist height', stance: 'Hanging under a bar', size: 'big', body: true,
    cues: ['Hang under a fixed bar, heels on the floor, body in one straight line.', 'Pull your chest to the bar and squeeze your shoulder blades.', 'Lower over 3 seconds. Bend your knees or raise the bar to make it easier.'],
  },

  // ---------- biceps and forearms ----------
  barbell_curl: {
    name: 'Barbell Curl', muscle: 'Biceps', gear: 'Barbell or EZ bar', stance: 'Standing', size: 'small', start: 10,
    cues: ['Stand tall with your elbows at your sides, palms up.', 'Curl without leaning back or swinging your hips.', 'Lower over 3 seconds until your arms are straight.'],
  },
  cable_curl: {
    name: 'Cable Curl (Arm Behind You)', muscle: 'Biceps (Long Head Stretch)', gear: 'Cable machine, low handle', stance: 'Standing, facing away', size: 'small', unilateral: 'arm', start: 5, step: 1.25,
    cues: ['Face away from a low pulley and step forward so your arm sits behind you.', 'Curl without letting your elbow swing forward.', 'Lower over 3 seconds to a straight arm and feel the stretch.'],
  },
  preacher_curl: {
    name: 'Preacher Curl', muscle: 'Biceps & Brachialis', gear: 'Preacher bench, EZ bar or machine', stance: 'Seated', size: 'small', start: 10,
    cues: ['Set the pad so your armpits sit at the top edge.', 'Curl with the backs of your arms flat on the pad.', 'Lower over 3 seconds to almost straight. Don’t drop into the bottom.'],
  },
  rope_hammer_curl: {
    name: 'Rope Hammer Curl', muscle: 'Brachialis & Forearms', gear: 'Cable machine, rope', stance: 'Standing', size: 'small', start: 7.5,
    cues: ['Stand facing a low pulley and hold the rope with thumbs up.', 'Curl with your elbows still at your sides.', 'Lower over 3 seconds to straight arms.'],
  },
  cross_body_curl: {
    name: 'Cross-Body Hammer Curl', muscle: 'Brachialis & Forearms', gear: 'One dumbbell', stance: 'Standing', size: 'small', unilateral: 'arm', start: 5, step: 1,
    cues: ['Hold a dumbbell with your thumb up.', 'Curl it across your body toward the opposite shoulder.', 'Lower over 3 seconds. Finish one arm, then the other.'],
  },
  reverse_curl: {
    name: 'Reverse Curl', muscle: 'Forearms & Brachialis', gear: 'EZ bar', stance: 'Standing', size: 'small', start: 7.5,
    cues: ['Hold the bar with your palms facing down, hands shoulder-width.', 'Curl with straight wrists and still elbows.', 'Lower over 3 seconds. Expect to use much less weight.'],
  },

  // ---------- quads and glutes ----------
  back_squat: {
    name: 'Barbell Back Squat', muscle: 'Quads & Glutes', gear: 'Barbell, squat rack', stance: 'Standing', size: 'big', start: 20,
    cues: ['Rest the bar on your upper back, not your neck, and brace.', 'Sit down over 3 seconds until your thighs are at least level with the floor.', 'Drive up through your whole foot. Set the safety bars first.'],
  },
  hack_squat: {
    name: 'Hack Squat', muscle: 'Quads & Glutes', gear: 'Hack squat machine', stance: 'Standing against the pad', size: 'big', start: 20,
    cues: ['Feet shoulder-width in the middle of the plate, back flat on the pad.', 'Lower over 3 seconds as deep as you can with your heels down.', 'Push up and stop just before your knees lock.'],
  },
  goblet_squat: {
    name: 'Goblet Squat', muscle: 'Quads & Glutes', gear: 'One heavy dumbbell', stance: 'Standing', size: 'big', start: 10,
    cues: ['Hold one dumbbell upright against your chest.', 'Squat down between your knees over 3 seconds with your chest up.', 'Stand up through your whole foot, elbows inside your knees at the bottom.'],
  },
  bulgarian_split_squat: {
    name: 'Bulgarian Split Squat', muscle: 'Quads & Glutes', gear: 'Dumbbells, a bench', stance: 'Rear foot on a bench', size: 'big', unilateral: 'leg', start: 5,
    cues: ['Put your back foot on a bench and most of your weight on the front leg.', 'Lower straight down over 3 seconds until your front thigh is about level.', 'Push up through the front foot. Hold a rack if your balance goes.'],
  },
  step_up: {
    name: 'Dumbbell Step-Up', muscle: 'Quads & Glutes', gear: 'Dumbbells, a bench or box', stance: 'Standing', size: 'big', unilateral: 'leg', start: 5,
    cues: ['Use a box that puts your knee at about hip height or lower.', 'Drive up through the top foot, without pushing off the floor.', 'Step down over 3 seconds. Do all reps on one leg first.'],
  },
  reverse_lunge: {
    name: 'Reverse Lunge', muscle: 'Quads & Glutes', gear: 'Dumbbells', stance: 'Standing', size: 'big', unilateral: 'leg', start: 5,
    cues: ['Step back and lower over 3 seconds until your back knee is just above the floor.', 'Keep your weight on the front foot and your chest up.', 'Push through the front foot to stand. Do all reps on one leg first.'],
  },
  cable_leg_ext: {
    name: 'Cable Leg Extension', muscle: 'Quads (Isolation)', gear: 'Cable machine, ankle strap, bench', stance: 'Seated', size: 'small', unilateral: 'leg', start: 5,
    cues: ['Sit facing away from a low pulley with the strap on your ankle.', 'Straighten your knee fully and squeeze your quad.', 'Bend back over 3 seconds as far as you can.'],
  },
  reverse_nordic: {
    name: 'Reverse Nordic Curl', muscle: 'Quads (Front of Thigh Stretch)', gear: 'A mat', stance: 'Kneeling', size: 'medium', body: true,
    cues: ['Kneel on something soft with your body straight from knees to head.', 'Lean back over 3 seconds without bending at the hips.', 'Pull yourself up with your quads. Go only as far back as you can control.'],
  },
  heels_up_squat: {
    name: 'Heels-Up Dumbbell Squat', muscle: 'Quads', gear: 'Dumbbell, plates or a wedge', stance: 'Standing, heels raised', size: 'big', start: 10,
    cues: ['Stand with your heels on two small plates and hold a dumbbell at your chest.', 'Squat straight down over 3 seconds and let your knees travel forward.', 'Stand up without leaning forward.'],
  },
  sumo_squat: {
    name: 'Dumbbell Sumo Squat', muscle: 'Glutes & Inner Thighs', gear: 'One heavy dumbbell', stance: 'Standing, wide', size: 'big', start: 12.5,
    cues: ['Stand wide with your toes turned out and the dumbbell hanging between your legs.', 'Lower over 3 seconds, knees tracking over your toes.', 'Stand up and squeeze your glutes at the top.'],
  },

  // ---------- hamstrings and hinge ----------
  seated_leg_curl: {
    name: 'Seated Leg Curl', muscle: 'Hamstrings', gear: 'Seated leg curl machine', stance: 'Seated', size: 'small', start: 10,
    cues: ['Line your knees up with the pivot and lock the pad down on your thighs.', 'Pull your heels under you as far as they go.', 'Return over 3 seconds to almost straight. That long stretch matters most.'],
  },
  ball_leg_curl: {
    name: 'Stability Ball Leg Curl', muscle: 'Hamstrings & Glutes', gear: 'Stability ball, mat', stance: 'Lying on your back', size: 'medium', body: true,
    cues: ['Lie on your back with your heels on the ball and lift your hips.', 'Pull the ball in with your heels while your hips stay high.', 'Roll it out over 3 seconds. Too easy: use one leg.'],
  },
  nordic_curl: {
    name: 'Nordic Curl', muscle: 'Hamstrings', gear: 'Mat, something to hold your ankles', stance: 'Kneeling', size: 'medium', body: true,
    cues: ['Kneel with your ankles held down and your body straight from knees to head.', 'Lower forward as slowly as you can and catch yourself with your hands.', 'Push off the floor lightly to come back up. Few people can do full reps at first.'],
  },
  trap_bar_deadlift: {
    name: 'Trap Bar Deadlift', muscle: 'Glutes, Quads & Back', gear: 'Trap (hex) bar', stance: 'Standing inside the bar', size: 'big', start: 25,
    cues: ['Stand in the middle of the bar, hips down, back flat, arms long.', 'Push the floor away and stand tall without leaning back.', 'Lower over 3 seconds with the same flat back.'],
  },
  romanian_deadlift: {
    name: 'Romanian Deadlift', muscle: 'Hamstrings & Glutes', gear: 'Barbell or dumbbells', stance: 'Standing', size: 'big', start: 20,
    cues: ['Start standing with the weight at your thighs and your knees soft.', 'Push your hips back over 3 seconds, weight sliding down your legs, back flat.', 'Stop when your hamstrings are tight, usually just below the knee, and drive your hips forward.'],
  },
  block_pull: {
    name: 'Block Pull', muscle: 'Glutes, Hamstrings & Back', gear: 'Barbell, blocks or rack pins', stance: 'Standing', size: 'big', start: 20,
    cues: ['Set the bar on blocks or pins at about mid-shin.', 'Pull the slack out, back flat, and stand up by driving your hips forward.', 'Lower over 3 seconds back to the blocks. Don’t bounce.'],
  },
  smith_hip_thrust: {
    name: 'Smith Machine Hip Thrust', muscle: 'Glutes (Peak Contraction)', gear: 'Smith machine, bench, bar pad', stance: 'Upper back on a bench', size: 'big', start: 20,
    cues: ['Line the bench up so the bar sits in the crease of your hips, with a pad.', 'Drive through your heels until your hips are level and squeeze.', 'Lower over 3 seconds with your chin tucked and ribs down.'],
  },
  glute_bridge: {
    name: 'Dumbbell Glute Bridge', muscle: 'Glutes', gear: 'One heavy dumbbell, mat', stance: 'Lying on the floor', size: 'medium', start: 10,
    cues: ['Lie on your back with your knees bent and the dumbbell across your hips.', 'Push through your heels, lift your hips and squeeze for a full beat.', 'Lower over 3 seconds without resting on the floor.'],
  },
  cable_pull_through: {
    name: 'Cable Pull-Through', muscle: 'Glutes & Hamstrings', gear: 'Cable machine, rope', stance: 'Standing, facing away', size: 'medium', start: 15,
    cues: ['Face away from a low pulley and hold the rope between your legs.', 'Push your hips back over 3 seconds with a flat back.', 'Drive your hips forward and squeeze. Your arms only hold the rope.'],
  },

  // ---------- calves ----------
  smith_calf_raise: {
    name: 'Smith Machine Calf Raise', muscle: 'Calves (Gastrocnemius)', gear: 'Smith machine, a step', stance: 'Standing', size: 'small', start: 20,
    cues: ['Stand on a step with the balls of your feet and keep your knees straight.', 'Rise as high as you can and hold for 1 second.', 'Lower your heels below the step over 3 seconds.'],
  },
  leg_press_calf: {
    name: 'Leg Press Calf Raise', muscle: 'Calves (Gastrocnemius)', gear: 'Leg press', stance: 'Seated, legs straight', size: 'small', start: 40,
    cues: ['Put the balls of your feet on the bottom edge and leave the safety locks on.', 'Push with your toes, knees straight but not locked hard.', 'Let your toes come back over 3 seconds into a full stretch.'],
  },
  one_leg_calf_raise: {
    name: 'One-Leg Calf Raise', muscle: 'Calves (Gastrocnemius)', gear: 'A step, one dumbbell', stance: 'Standing', size: 'small', unilateral: 'leg', start: 5,
    cues: ['Stand on one foot on a step and hold something for balance.', 'Rise high onto your big toe and hold for 1 second.', 'Lower your heel below the step over 3 seconds.'],
  },
  seated_calf_raise: {
    name: 'Seated Calf Raise', muscle: 'Calves (Soleus)', gear: 'Seated calf machine', stance: 'Seated', size: 'small', start: 10,
    cues: ['Sit with the pad on your lower thighs and the balls of your feet on the plate.', 'Push up as high as you can and pause.', 'Lower over 3 seconds into a full stretch.'],
  },

  // ---------- core ----------
  hanging_knee_raise: {
    name: 'Hanging Knee Raise', muscle: 'Lower Abs & Hip Flexors', gear: 'Pull-up bar or captain’s chair', stance: 'Hanging', size: 'small', body: true,
    cues: ['Hang still from a bar, or rest your forearms on a captain’s chair.', 'Lift your knees and curl your hips up at the top.', 'Lower over 3 seconds without swinging.'],
  },
  reverse_crunch: {
    name: 'Reverse Crunch', muscle: 'Abs', gear: 'A mat', stance: 'Lying on the floor', size: 'small', body: true,
    cues: ['Lie on your back with your knees over your hips.', 'Curl your hips off the floor toward your ribs. Don’t kick.', 'Lower over 3 seconds until your hips touch down.'],
  },
  cable_crunch: {
    name: 'Kneeling Cable Crunch', muscle: 'Abs', gear: 'Cable machine, rope', stance: 'Kneeling', size: 'small', start: 15,
    cues: ['Kneel facing a high pulley and hold the rope beside your head.', 'Round your back and bring your ribs toward your hips.', 'Come up over 3 seconds. Move your spine, not your hips.'],
  },
  bench_plank: {
    name: 'Bench Plank', muscle: 'Deep Core & Bracing', gear: 'A bench', stance: 'Forearms on a bench', size: 'small', unit: 'sec', body: true,
    cues: ['Rest your forearms on a bench, elbows under your shoulders.', 'Squeeze your glutes and keep one straight line from head to heels.', 'Breathe steadily. When it’s easy, move to the floor.'],
  },
  dead_bug: {
    name: 'Dead Bug', muscle: 'Deep Core & Bracing', gear: 'A mat', stance: 'Lying on your back', size: 'small', body: true,
    cues: ['Lie on your back, arms up, knees over your hips, lower back pressed down.', 'Slowly reach one arm and the opposite leg away from each other.', 'Come back and change sides. Stop reaching when your back starts to lift.'],
  },
  side_plank: {
    name: 'Side Plank', muscle: 'Obliques & Deep Core', gear: 'A mat', stance: 'On one forearm', size: 'small', view: 'front', unit: 'sec', body: true,
    cues: ['Lie on your side with your elbow under your shoulder.', 'Lift your hips into one straight line from head to feet.', 'Hold, breathe, then do the other side. Too hard: bend your knees.'],
  },

  // ---------- cardio ----------
  easy_treadmill: {
    name: 'Easy Treadmill Walk', muscle: 'Full Body, Light', gear: 'Treadmill', stance: 'Walking', size: 'cardio', unit: 'min', body: true,
    cues: ['Set the incline to 0–2 and a pace where you can still talk.', 'Stand tall, swing your arms and don’t hold the rails.', 'Build up over the first minute.'],
  },
  exercise_bike: {
    name: 'Exercise Bike', muscle: 'Cardio & Quads', gear: 'Exercise bike', stance: 'Seated', size: 'cardio', unit: 'min', body: true,
    cues: ['Set the seat so your knee is slightly bent at the bottom.', 'Keep a steady pace where you can still speak in short sentences.', 'Relax your shoulders and hands.'],
  },
  rower: {
    name: 'Rowing Machine', muscle: 'Full Body Cardio', gear: 'Rowing machine', stance: 'Seated', size: 'cardio', unit: 'min', body: true,
    cues: ['Push with your legs first, then lean back, then pull to your ribs.', 'Go back in the opposite order: arms, body, legs.', 'Keep it smooth, about 20 to 24 strokes a minute.'],
  },
  cross_trainer: {
    name: 'Cross-Trainer', muscle: 'Full Body Cardio', gear: 'Cross-trainer (elliptical)', stance: 'Standing', size: 'cardio', unit: 'min', body: true,
    cues: ['Stand tall and push and pull the handles.', 'Keep your heels down and a steady rhythm.', 'Add resistance rather than speed when it feels too easy.'],
  },
  stair_climber: {
    name: 'Stair Climber', muscle: 'Cardio, Glutes & Calves', gear: 'Stair climber', stance: 'Standing', size: 'cardio', unit: 'min', body: true,
    cues: ['Start slow: this is harder than the treadmill walk.', 'Put your whole foot on each step and stand tall.', 'Touch the rails for balance only, don’t lean on them.'],
  },
}
