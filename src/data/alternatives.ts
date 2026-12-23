// What to do instead when an exercise in the plan isn't possible: the machine is taken, the gym doesn't have it, or it
// doesn't feel right. Keyed by the plan exercise's `anim`, so the same lift on two days has the same alternatives.
// Faizan's own swaps come first. Where a claim compares two exercises, the study behind it is in
// wiki/pages/alternatives.md; change the two together. No percentages or promised results here.

/** full: trains the same muscles the same way. close: same main muscle, one real difference. partial: keeps you training, but misses something. upgrade: likely better for the same muscle */
export type Fit = 'full' | 'close' | 'partial' | 'upgrade'

export const FIT: Record<Fit, { label: string; hint: string }> = {
  full: { label: 'Full swap', hint: 'same muscles, same job' },
  close: { label: 'Close swap', hint: 'same main muscle, one difference' },
  partial: { label: 'Partial swap', hint: 'misses part of the original' },
  upgrade: { label: 'Upgrade', hint: 'likely better for this muscle' },
}

export interface Alt {
  /** key in src/data/moves.ts, or the `anim` of another lift in the plan */
  key: string
  fit: Fit
  /** what the swap does for muscle, and how it compares with the original */
  muscle: string
  /** only where the default line for its size doesn't fit (cardio) */
  fatLoss?: string
  /** reps when they differ from the plan's; the number of sets always stays the plan's */
  reps?: string
}

export const ALTERNATIVES: Record<string, Alt[]> = {
  // ---------- push ----------
  incline_press: [
    { key: 'smith_incline_press', fit: 'full', muscle: 'Same upper chest press on a fixed path. Machines and free weights build similar muscle, and you can push close to failure without a spotter.' },
    { key: 'incline_db_press', fit: 'full', muscle: 'Same angle and muscles, with a deeper stretch at the bottom. Each arm does its own share, which helps a weaker side catch up.' },
    { key: 'machine_incline_press', fit: 'full', muscle: 'The easiest upper chest press to learn. The machine balances the weight, so all your effort goes into pushing.' },
    { key: 'feet_up_push_up', fit: 'close', reps: '10–20', muscle: 'Raising your feet moves work toward the upper chest. It builds muscle when sets end close to failure, but it’s harder to keep adding weight.' },
  ],
  flat_press: [
    { key: 'smith_flat_press', fit: 'full', muscle: 'Same chest and triceps press on a fixed path. Good when you train alone, because you can hook the bar at any point.' },
    { key: 'machine_chest_press', fit: 'full', muscle: 'Same pressing muscles with nothing to balance. Machines and free weights build similar muscle when you push equally hard.' },
    { key: 'flat_db_press', fit: 'full', muscle: 'Same press with a deeper chest stretch, and each side works on its own. You’ll lift a bit less in total than with a bar.' },
    { key: 'push_up', fit: 'close', reps: '10–20', muscle: 'Needs no equipment. Push-ups grew chest and triceps like a light bench press in one small study. Take sets close to failure.' },
  ],
  flat_db_press: [
    { key: 'smith_flat_press', fit: 'full', muscle: 'Same chest and triceps press on a fixed path. You lose a little stretch and gain a press that’s safe to push hard alone.' },
    { key: 'machine_chest_press', fit: 'full', muscle: 'Same pressing muscles with nothing to balance. Machines and free weights build similar muscle when you push equally hard.' },
    { key: 'flat_press', fit: 'full', muscle: 'The barbell version of this press. You can load it heavier, with slightly less stretch at the bottom.' },
    { key: 'push_up', fit: 'close', reps: '10–20', muscle: 'Needs no equipment. Push-ups grew chest and triceps like a light bench press in one small study. Take sets close to failure.' },
  ],
  ohp: [
    { key: 'seated_db_press', fit: 'full', muscle: 'Same shoulder press with your back supported. Dumbbells work the front delts a little harder than a bar. Sitting is better here: you can use more dumbbell weight than standing.' },
    { key: 'smith_shoulder_press', fit: 'full', muscle: 'Same press on a fixed path, seated so your legs can’t help. Your core does less than when you stand.' },
    { key: 'machine_shoulder_press', fit: 'full', muscle: 'Same shoulder and triceps work with nothing to balance. The simplest one to push close to failure.' },
  ],
  lateral_raise: [
    { key: 'cable_lateral_raise', fit: 'full', muscle: 'Side delts grew the same with cables and dumbbells in an 8-week study. The cable also keeps pulling at the bottom, where a dumbbell goes light.' },
    { key: 'machine_lateral_raise', fit: 'full', muscle: 'Same side delt work with no swinging, so your traps and body can’t cheat for you.' },
    { key: 'seated_lateral_raise', fit: 'full', muscle: 'The same raise sitting down. You’ll use less weight, but every bit of it is lifted by your side delts.' },
  ],
  pec_fly: [
    { key: 'pec_deck', fit: 'full', muscle: 'Same squeeze and stretch on a machine. In one muscle-activity test it worked the chest about as hard as the cable version and the bench press.' },
    { key: 'flat_db_fly', fit: 'close', muscle: 'Strong chest stretch at the bottom, but almost no tension at the top. Pause at the stretch, not the squeeze.' },
    { key: 'incline_db_fly', fit: 'close', muscle: 'The dumbbell fly with more upper chest. Same limit: the work is at the bottom, and there’s little squeeze at the top.' },
  ],
  triceps_pushdown: [
    { key: 'rope_pushdown', fit: 'full', muscle: 'Same pushdown with a rope. You can spread the ends at the bottom for a harder squeeze, with a little less weight.' },
    { key: 'close_grip_press', fit: 'close', muscle: 'A heavy press for triceps with chest helping. Easy to keep adding weight, but the triceps work less on their own.' },
    { key: 'db_kickback', fit: 'close', muscle: 'Light but strict. It scored higher than the pushdown in a triceps muscle-activity test. Hardest at the top, with little stretch.' },
  ],
  oh_triceps_ext: [
    { key: 'oh_cable_ext', fit: 'full', muscle: 'Same long-head stretch with steady cable tension. Overhead cable work grew triceps more than arms-down work in a 12-week study. Stand with one foot forward: it’s steadier than sitting.' },
    { key: 'seated_ez_oh_ext', fit: 'full', muscle: 'Same overhead stretch with both hands on a bar. Sitting is better here, because the bench stops your back from arching.' },
    { key: 'lying_tri_ext', fit: 'close', muscle: 'Works the whole triceps, but your arms are in front of you, so the long head gets less stretch. Lower the bar behind your head to get some back.' },
  ],

  // ---------- pull ----------
  lat_pulldown: [
    { key: 'assisted_pull_up', fit: 'full', muscle: 'Same pull, but you move your body instead of the bar. Less help over time is clear proof that you’re getting stronger.' },
    { key: 'lat_pulldown_close', fit: 'full', muscle: 'Same machine with a close grip. Studies find about the same lat work whichever grip you use, so pick the one that feels best.' },
    { key: 'one_arm_pulldown', fit: 'full', muscle: 'Same lat work one side at a time. Good for evening out a weaker side.' },
    { key: 'straight_arm_pulldown', fit: 'partial', reps: '10–15', muscle: 'Trains the lats with almost no biceps. Your upper back and arms miss out, so use it when the pulldown is taken.' },
  ],
  lat_pulldown_close: [
    { key: 'lat_pulldown', fit: 'full', muscle: 'Same machine with a wide bar. Studies find about the same lat work whichever grip you use.' },
    { key: 'assisted_pull_up', fit: 'full', muscle: 'Same pull, but you move your body instead of the handle. Use a close neutral grip if the machine has one.' },
    { key: 'one_arm_pulldown', fit: 'full', muscle: 'Same lat work one side at a time, with a long stretch at the top.' },
    { key: 'straight_arm_pulldown', fit: 'partial', reps: '10–15', muscle: 'Trains the lats with almost no biceps. Your mid back and arms miss out, so use it when the pulldown is taken.' },
  ],
  seated_row: [
    { key: 'chest_supported_row', fit: 'full', muscle: 'Same mid back and lats with your chest on a pad, so you can’t rock and your lower back rests.' },
    { key: 'machine_row', fit: 'full', muscle: 'Same row with a chest pad and a fixed path. The easiest row to push close to failure.' },
    { key: 'single_arm_row', fit: 'full', muscle: 'Same back muscles one side at a time with a dumbbell. Start with your weaker side.' },
    { key: 'one_arm_cable_row', fit: 'full', muscle: 'The same cable row with one hand. You get a longer reach and stretch, and your core works to stop you turning.' },
  ],
  tbar_row: [
    { key: 'barbell_row', fit: 'full', muscle: 'The closest match: same bent-over position and same thick mid back work. It asks the most of your lower back, so keep your form strict.' },
    { key: 'smith_row', fit: 'full', muscle: 'Same row with the bar on rails. There’s less to balance, so you can think about pulling with your back.' },
    { key: 'inverted_row', fit: 'close', reps: '8–15', muscle: 'Works the lats and upper back hard with the lowest load on the spine of the rows tested in one study. Harder to add weight to.' },
  ],
  single_arm_row: [
    { key: 'one_arm_cable_row', fit: 'full', muscle: 'Same one-arm lat work with steady cable tension from start to finish.' },
    { key: 'chest_supported_row', fit: 'full', muscle: 'Same dumbbell row with both arms and your chest on a pad. Watch that your stronger side doesn’t rush ahead.' },
    { key: 'machine_row', fit: 'full', muscle: 'Same back muscles on a fixed path. If the handles move separately, row one arm at a time.' },
  ],
  face_pull: [
    { key: 'reverse_pec_deck', fit: 'full', muscle: 'One of the strongest rear delt exercises in muscle-activity studies. It skips the outward turn of the face pull.' },
    { key: 'rear_delt_raise', fit: 'close', muscle: 'Hits the rear delts with only dumbbells. It’s easy to swing, so go light and strict.' },
    { key: 'band_pull_apart', fit: 'partial', reps: '15–25', muscle: 'Same muscles with a band you can keep in your bag. Too light to build much, but better than skipping rear delts.' },
  ],
  incline_curl: [
    { key: 'barbell_curl', fit: 'close', reps: '8–12', muscle: 'Heavier and easier to add weight to. Stand up for it: sitting blocks the bottom half with a bar. You get less stretch than on the incline.' },
    { key: 'cable_curl', fit: 'full', muscle: 'The closest match: your arm stays behind you, so the biceps get the same long stretch, with steady tension.' },
    { key: 'preacher_curl', fit: 'close', muscle: 'Biceps grew about the same with arms in front or behind in a 10-week cable study. The pad stops you from swinging.' },
  ],
  hammer_curl: [
    { key: 'rope_hammer_curl', fit: 'full', muscle: 'Same thumbs-up curl with steady cable tension, so the bottom and top both count.' },
    { key: 'cross_body_curl', fit: 'full', muscle: 'Same muscles one arm at a time. Curling across your body makes it hard to swing.' },
    { key: 'reverse_curl', fit: 'close', reps: '12–15', muscle: 'More forearm and less biceps than a hammer curl. Expect a much lighter weight.' },
  ],
  hammer_curl_single: [
    { key: 'cross_body_curl', fit: 'full', muscle: 'Same one-arm, thumbs-up curl on a slightly different path. You can keep the weaker side first.' },
    { key: 'rope_hammer_curl', fit: 'full', muscle: 'Same curl on a cable with both hands. Steady tension, but it won’t even out a weaker side.' },
    { key: 'reverse_curl', fit: 'close', reps: '12–15', muscle: 'More forearm and less biceps than a hammer curl. Expect a much lighter weight.' },
  ],

  // ---------- legs ----------
  smith_squat: [
    { key: 'back_squat', fit: 'full', muscle: 'Same squat without the rails. Similar muscle growth, plus more balance and core work. Use safety bars.' },
    { key: 'hack_squat', fit: 'full', muscle: 'Same deep squat with your back supported. More quads and less lower back.' },
    { key: 'goblet_squat', fit: 'close', reps: '10–15', muscle: 'Same muscles with one dumbbell. Your arms may tire before your legs once you get strong, so slow it down.' },
  ],
  leg_press_mid: [
    { key: 'bulgarian_split_squat', fit: 'full', reps: '8–12', muscle: 'Hard on quads and glutes with light dumbbells. Training one leg at a time builds as much muscle as two.' },
    { key: 'step_up', fit: 'close', reps: '8–12', muscle: 'Quads and glutes with only a box and dumbbells. Balance limits the weight, so control the way down.' },
    { key: 'reverse_lunge', fit: 'close', reps: '8–12', muscle: 'Quads and glutes with very little equipment. Most people find it gentler to learn than a forward lunge.' },
  ],
  leg_extension: [
    { key: 'cable_leg_ext', fit: 'full', muscle: 'The same movement on a cable, one leg at a time. Lighter than the machine, so squeeze every rep.' },
    { key: 'reverse_nordic', fit: 'close', reps: '6–12', muscle: 'Needs no machine. It loads the front of the thigh in a long stretch, which grew it in an 8-week study. Harder than it looks.' },
    { key: 'heels_up_squat', fit: 'close', muscle: 'Raised heels let your knees go further forward, so the quads do more. It’s a squat, so your glutes help too.' },
  ],
  hamstring_curl: [
    { key: 'seated_leg_curl', fit: 'upgrade', muscle: 'Grew hamstrings more than the lying curl in a 12-week study, because sitting stretches them further. Take it if your gym has one.' },
    { key: 'ball_leg_curl', fit: 'close', muscle: 'The same knee bend with only a ball, and your glutes hold your hips up. Go to one leg when it gets easy.' },
    { key: 'nordic_curl', fit: 'close', reps: '4–8', muscle: 'Very hard on the hamstrings on the way down, with no machine. Do fewer reps, and lower only as far as you can control.' },
  ],
  calf_raise: [
    { key: 'smith_calf_raise', fit: 'full', muscle: 'Same standing raise with straight knees and an easy way to add weight.' },
    { key: 'leg_press_calf', fit: 'full', muscle: 'Same straight-knee calf work without weight on your shoulders.' },
    { key: 'one_leg_calf_raise', fit: 'full', muscle: 'One leg carries your whole body, so a light dumbbell is enough.' },
    { key: 'seated_calf_raise', fit: 'partial', muscle: 'Last choice. Bent knees train the deeper soleus, but the big outer calf muscle barely grew from it in a 12-week study.' },
  ],
  lying_leg_raise: [
    { key: 'hanging_knee_raise', fit: 'full', reps: '10–15', muscle: 'Same lower ab and hip work, with more to lift. The captain’s chair version ranked near the top in an ab activity test.' },
    { key: 'reverse_crunch', fit: 'full', muscle: 'Easier to do well: bent knees and a hip curl put the work on your abs instead of your hip flexors.' },
    { key: 'cable_crunch', fit: 'close', reps: '10–15', muscle: 'The easiest ab exercise to add weight to, so your abs can keep growing. It bends you from the top instead of the bottom.' },
  ],

  // ---------- lower ----------
  deadlift: [
    { key: 'trap_bar_deadlift', fit: 'full', muscle: 'The closest match and easier to learn. A little more quads and a little less lower back and hamstrings.' },
    { key: 'romanian_deadlift', fit: 'close', reps: '8–10', muscle: 'Hamstrings work just as hard in a long stretch, with much less quads. Use a lighter weight and more reps.' },
    { key: 'block_pull', fit: 'close', muscle: 'The same lift from higher up. Good if you can’t keep your back flat from the floor. Your legs do less.' },
  ],
  hip_thrust: [
    { key: 'smith_hip_thrust', fit: 'full', muscle: 'Same thrust with a bar that can’t roll. Quicker to set up and just as easy to load.' },
    { key: 'glute_bridge', fit: 'close', reps: '12–15', muscle: 'Same glute squeeze from the floor. Your hips travel less, so use more reps and pause at the top.' },
    { key: 'cable_pull_through', fit: 'close', reps: '12–15', muscle: 'Glutes and hamstrings with steady tension and very little load on your back. Hard to go very heavy.' },
  ],
  leg_press_high: [
    { key: 'step_up', fit: 'full', reps: '8–12', muscle: 'Step-ups showed the highest glute activity in a review of common lifts. Use a box high enough to feel your glutes.' },
    { key: 'bulgarian_split_squat', fit: 'full', reps: '8–12', muscle: 'Lean forward slightly and take a longer step to put more on your glutes. Training one leg at a time builds as much muscle as two.' },
    { key: 'sumo_squat', fit: 'close', muscle: 'A wide stance brings in more glutes and inner thighs. Hamstrings do less than on the press.' },
    { key: 'reverse_lunge', fit: 'close', reps: '8–12', muscle: 'Take a long step back to work the glutes more. Needs only dumbbells and floor space.' },
  ],
  plank: [
    { key: 'bench_plank', fit: 'close', muscle: 'The same hold made easier. Use it until you can do 45 seconds, then go back to the floor.' },
    { key: 'dead_bug', fit: 'full', reps: '8–12 / side', muscle: 'Trains the same bracing on your back, with nothing on your wrists, elbows or shoulders.' },
    { key: 'side_plank', fit: 'close', reps: '20–40 sec / side', muscle: 'The same bracing with more side abs. A good change if the front plank is easy.' },
  ],

  // ---------- warm-up, finisher and rest day ----------
  cycling: [
    { key: 'easy_treadmill', fit: 'full', muscle: 'Warms you up just as well. Your legs won’t be tired before you lift.', fatLoss: 'Five minutes is for warming up, not for burning fat.' },
    { key: 'rower', fit: 'full', muscle: 'Warms up legs, back and arms together, which suits Push, Pull and Upper days.', fatLoss: 'Five minutes is for warming up, not for burning fat.' },
    { key: 'cross_trainer', fit: 'full', muscle: 'Moves your arms and legs with no impact. A good warm-up for any day.', fatLoss: 'Five minutes is for warming up, not for burning fat.' },
  ],
  treadmill: [
    { key: 'stair_climber', fit: 'full', muscle: 'Works the glutes and calves like the incline walk, only harder.', fatLoss: 'Burns at least as much per minute as the incline walk. Go easy on leg days.' },
    { key: 'exercise_bike', fit: 'close', muscle: 'More quads, less glutes and calves. The kindest option when your feet or calves are sore.', fatLoss: 'Usually burns a little less per minute than a steep walk. Add resistance or a few minutes.' },
    { key: 'cross_trainer', fit: 'close', muscle: 'Arms and legs share the work with no impact.', fatLoss: 'At an easy pace it burns less than a steep walk, so add resistance or a few minutes.' },
    { key: 'rower', fit: 'close', muscle: 'Legs, back and arms together. Skip it after Pull day or deadlifts if your back is tired.', fatLoss: 'At an easy pace it burns less than a steep walk. Pushing harder closes the gap.' },
  ],
  rest_walk: [
    { key: 'easy_treadmill', fit: 'full', reps: '30–40 min', muscle: 'The same walk indoors when it’s too hot, wet or late to go out.', fatLoss: 'The same easy burn as walking outside.' },
    { key: 'exercise_bike', fit: 'full', reps: '30–40 min', muscle: 'Easy movement for stiff legs, without any impact.', fatLoss: 'Adds to what you burn today without tiring you for the next session. Keep it easy.' },
    { key: 'cross_trainer', fit: 'full', reps: '30–40 min', muscle: 'Easy movement for the whole body, without any impact.', fatLoss: 'Adds to what you burn today without tiring you for the next session. Keep it easy.' },
  ],
}

/** the fat-loss line by how much muscle a lift uses at once */
export const FAT_LOSS: Record<'big' | 'medium' | 'small' | 'cardio', string> = {
  big: 'A big lift: it uses a lot of muscle at once, so each set burns more than a small lift.',
  medium: 'Uses a fair amount of muscle, so it burns a little more than a small lift.',
  small: 'A small lift: it burns little by itself. Its job is to keep muscle while you lose fat.',
  cardio: 'Adds to what you burn today.',
}

/** said once under the list: true for every lift */
export const FAT_LOSS_RULE = 'Fat loss comes from eating a little less than you burn. Lifting helps you keep muscle while the fat goes, and no exercise burns fat from one spot.'
