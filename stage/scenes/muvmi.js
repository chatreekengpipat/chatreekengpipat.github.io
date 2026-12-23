/* Scenario stage · muvmi.html · world "evlab", movers kit.
   An EV integration bay: the electric tuk-tuk on rollers, its subsystems pulled
   out around it and wired to the VCU. Back row: brake lever, VCU, motor control,
   then the vehicle. Front row, the way back: motor as generator, battery, voltage
   log, and the ergonomics fixture at the far end. A gantry lifts recovered energy
   from the rear axle to the motor stand, an arm feeds the battery back to the
   motor control, a U-turn of the bus carries the fitted lever kit to the sensor rig.
   Every threshold, band, constant and result below is on the page. The last two
   scenarios are concept situations of the same logic and show no measurement. */
(function () {
  var REGEN_C = { lang: 'c', title: 'Regen request · the page\'s rules as C', lines: [
    '/* regen request: the rules of the page as short C (concept) */',
    'float angle = calib(adc_read());     /* analog lever angle */',
    'float regen_pct(float angle, float kmh, int mode) {',
    '  float cap = (mode == COMFORT) ? 0.90f : 1.00f;',
    '  if (soc >= 0.90f) return 0.0f;     /* regen only below 90% */',
    '  if (kmh < 15) return cap * step_fn(angle);    /*  0 to 15 */',
    '  if (kmh < 35) return cap * curve_fn(angle);   /* 15 to 35 */',
    '  return cap * ramp_fn(angle);                  /* 35 to 50 */',
    '}',
    '/* parallel regeneration: motor and mechanical brake together */',
    'f_regen = regen_pct(angle, kmh, mode) * F_MAX;   /* 2,850 N */',
    '/* the motor acts as a generator: energy back to the pack */',
    'if (soc < 0.90f) charge(f_regen);',
    'log_voltage(v_batt);'
  ] };

  CKStage.define('muvmi', {
    world: 'evlab',
    custom: 'bay',
    vehicle: { at: [3.3, -1.5], id: 'veh', label: 'E-TUK' },
    hub: 'vcu',
    tags: 'EV',
    levels: ['Driver', 'Sensor', 'Controller', 'Motor', 'Battery', 'Logger'],
    camera: { yaw: -.5, pitch: .5, phone: { pitch: .62 } },
    stations: [
      { id: 'lever', part: 'lever', at: [-4.25, -1.5], opt: { label: 'BRAKE' }, label: 'Brake lever', sub: 'angular sensor · analog',
        about: 'An angular position sensor reads the angle of the brake lever. Analog output, 105 ฿, chosen over the pressure sensor against a 200 ฿ budget.' },
      { id: 'vcu', part: 'vcu', at: [-2, -1.5], opt: { label: 'VCU' }, label: 'VCU', sub: 'regen function · 3 bands',
        about: 'The regen function is banded by speed: Step 0 to 15 km/h, Curve 15 to 35, Ramp 35 to 50. Comfort caps regen at 90% of max, Efficiency at 100%.' },
      { id: 'inv', part: 'inverter', at: [.25, -1.5], opt: { label: 'PARALLEL' }, label: 'Motor control', sub: 'parallel regeneration',
        about: 'Parallel regeneration was chosen in an evaluation table: simpler, a shorter braking duration, adapts to the current design, cheaper.' },
      { id: 'veh', label: 'Tuk-tuk', sub: 'rear axle on the rollers',
        about: 'The vehicle of the project, drawn on rollers for this replay. Total mass 1,140 kg, wheelbase 3.45 m, front split Kbf 0.25.' },
      { id: 'mot', part: 'motor', at: [2.5, 1.7], flip: true, opt: { label: '75 N.M' }, label: 'Motor', sub: 'generator while braking',
        about: 'On braking the motor acts as a generator and returns electricity to the battery. Max regen torque 75 N·m, max regen force 2,850 N.' },
      { id: 'bat', part: 'battery', at: [.25, 1.7], flip: true, opt: { label: 'SOC < 90%' }, label: 'Battery', sub: 'regen below 90% SoC',
        about: 'Regeneration is allowed only when battery state of charge is below 90%.' },
      { id: 'log', part: 'logger', at: [-2, 1.7], flip: true, opt: { label: 'V LOG' }, label: 'Voltage log', sub: 'on-vehicle test',
        about: 'Battery voltage was logged from real regeneration at 10 and 20 km/h, with regen open (90%) and closed (5%).' },
      { id: 'fix', part: 'fixture', at: [-4.25, 1.7], flip: true, opt: { label: 'ERGO' }, label: 'Ergonomics', sub: 'brake lever · rest pedal',
        about: 'A new brake lever and a rest pedal. Knee 100° to 108°, ankle 75° to 86°, against preferred angles of 110° and 85°.' }
    ],
    tracks: [
      { id: 'signal', kind: 'bus', via: ['lever', 'vcu', 'inv', 'veh'] },
      { id: 'hoist', kind: 'gantry', via: ['veh', 'mot'], opt: { grip: .18 } },
      { id: 'return', kind: 'bus', via: ['mot', 'bat', 'log'] },
      { id: 'feed', kind: 'arm', via: ['bat', 'inv'], opt: { grip: .18, turn: 1.5708 } },
      { id: 'fit', kind: 'bus', via: ['fix', [-5.9, 1.7], [-5.9, -1.5], 'lever'] }
    ],
    scenarios: [
      {
        id: 'urban', name: 'Partial brake in town',
        blurb: 'Normal urban driving: a partial brake at 20 km/h recovers energy smoothly.',
        token: { part: 'cell', label: 'Partial brake', opt: { state: 'signal' } },
        steps: [
          { at: 'lever', act: 'press', level: 1, code: [1, 2], say: 'The driver presses the brake. The angular sensor reads the lever angle, analog.' },
          { at: 'vcu', act: 'band2', level: 2, code: [3, 7], say: 'Speed is in the 15 to 35 km/h band, so the VCU uses the Curve function.' },
          { at: 'inv', act: 'regen', level: 3, code: [10, 11], say: 'Parallel regeneration: the motor brakes together with the mechanical brake.' },
          { at: 'veh', act: 'regen', level: 3, code: [10, 11], set: { state: 'energy' }, say: 'A partial brake, 5 to 10 s. The rear wheels slow down and drive the motor.' },
          { at: 'mot', act: 'regen', level: 3, code: [12, 12], say: 'The motor acts as a generator and returns electricity to the battery.' },
          { at: 'bat', act: 'charge', level: 4, code: [13, 13], set: { state: 'stored' }, say: 'State of charge is below 90%, so the battery takes the energy.' },
          { at: 'log', act: 'log', level: 5, code: [14, 14], say: 'Recovered energy at 20 km/h, average of 3 tests: 5,452.77 J.' }
        ],
        code: REGEN_C,
        result: { title: 'Regen energy at 20 km/h', head: ['', 'Before', 'After', 'Change'], rows: [
          ['Average of 3 tests', '4,085.24 J', '5,452.77 J', '+33.48%']
        ], note: 'Analog sensor plus speed-banded functions: 33.48% more energy recovered at 20 km/h.' }
      },
      {
        id: 'stopgo', name: 'Stop and go, 10 km/h',
        blurb: 'Slow traffic: brake, store, pull away again. The Step band does the work.',
        token: { part: 'cell', label: 'Stop and go', opt: { state: 'signal' } },
        camera: { at: ['inv', 'veh', 'mot', 'bat'], fit: .62, yaw: -.35, pitch: .5 },
        steps: [
          { at: 'lever', act: 'press', level: 1, code: [1, 2], say: 'Traffic crawls. Every press on the brake is a lever angle, not an on/off switch.' },
          { at: 'vcu', act: 'band1', level: 2, code: [6, 6], say: 'Below 15 km/h the VCU uses the Step function.' },
          { at: 'inv', act: 'regen', level: 3, code: [10, 11], say: 'The motor controller asks the motor for regenerative braking force.' },
          { at: 'veh', act: 'regen', level: 3, code: [12, 12], set: { state: 'energy' }, say: 'The tuk-tuk slows. Regeneration now triggers on the brake pedal too.' },
          { at: 'bat', act: 'charge', level: 4, code: [13, 13], set: { state: 'stored' }, say: 'The battery stores it. At 10 km/h: 1,674.90 J, against 522.23 J before.' },
          { at: 'inv', act: 'drive', level: 3, code: [14, 14], set: { state: 'energy' }, say: 'Traffic moves. The stored energy goes back through the motor controller.' },
          { at: 'veh', act: 'drive', level: 3, code: [14, 14], say: 'The tuk-tuk pulls away again.' }
        ],
        code: REGEN_C,
        result: { title: 'Regen energy at 10 km/h', head: ['', 'Before', 'After', 'Change'], rows: [
          ['Average of 3 tests', '522.23 J', '1,674.90 J', '+220.72%']
        ], note: '+220.72% at 10 km/h, average of 3 tests. The pull-away step is a concept replay.' }
      },
      {
        id: 'full', name: 'Emergency full brake',
        blurb: 'A full brake from 50 km/h: the safety check holds the wheel-lock limits.',
        token: { part: 'cell', label: 'Full brake', opt: { state: 'signal' } },
        camera: { at: ['inv', 'veh', 'mot'], fit: .6, yaw: -.7, pitch: .46 },
        steps: [
          { at: 'lever', act: 'full', level: 1, code: [1, 1], say: 'Emergency. The lever goes to full travel: a full brake lasts 3 to 5 s.' },
          { at: 'vcu', act: 'band3', level: 2, code: [2, 3], say: 'At 50 km/h the Ramp band applies. The front split Kbf is fixed at 0.25.' },
          { at: 'inv', act: 'regen', level: 3, code: [4, 7], say: 'Max regenerative force is 2,850 N: sufficient at every operating point.' },
          { at: 'veh', act: 'fullstop', level: 3, code: [8, 10], set: { state: 'energy' }, say: '50 km/h to a stop in about 3 s: a deceleration of 4.63 m/s².' },
          { at: 'mot', act: 'brake', level: 3, code: [11, 13], say: 'The required braking force never crosses the wheel-lock limit.' },
          { at: 'bat', act: 'charge', level: 4, code: [7, 7], set: { state: 'stored' }, say: 'Full braking is in scope: the motor still returns energy to the battery.' }
        ],
        code: { lang: 'c', title: 'Braking-ratio check · constants from the page', lines: [
          '/* braking-ratio check, constants from the page (concept) */',
          '#define M_T    1140.0f    /* kg, total mass */',
          '#define K_BF   0.25f      /* front split, K_BR = 0.75 */',
          '#define T_MAX  75.0f      /* N.m, max regen torque */',
          '#define GEAR   10.26f',
          '#define R_R    0.270f     /* m, rear radius */',
          'float f_max_regen = GEAR * T_MAX / R_R;       /* 2,850 N */',
          'float u  = 50.0f * 5.0f / 18.0f;              /* 13.889 m/s */',
          'float dx = u / t_brake;                       /* full: 4.63 */',
          'float f_b = M_T * dx;      /* aero and rolling neglected */',
          'float f_front = K_BF * f_b, f_rear = (1 - K_BF) * f_b;',
          'assert(f_front < front_lock_limit(f_rear));',
          'assert(f_rear  < rear_lock_limit(f_front));'
        ] },
        result: { title: 'Decelerations at 50 km/h', head: ['Brake', 'Time', 'Deceleration'], rows: [
          ['Partial', 'about 5 s', '2.778 m/s²'],
          ['Full', 'about 3 s', '4.63 m/s²'],
          ['General', 'about 4 s', '3.472 m/s²']
        ], note: 'Kbf 0.25 keeps the braking force inside the wheel-lock limits; 2,850 N of regen is enough.' }
      },
      {
        id: 'soc', name: 'Battery at 90%',
        blurb: 'A nearly full pack: the same press on the brake, and no regeneration.',
        token: { part: 'cell', label: 'Brake at 90%', opt: { state: 'signal' } },
        stream: { count: 0 },
        camera: { yaw: .5, pitch: .6 },
        steps: [
          { at: 'lever', act: 'press', level: 1, code: [1, 2], say: 'The driver brakes as usual. The sensor reads the lever angle.' },
          { at: 'vcu', act: 'block', level: 2, code: [4, 5], say: 'The VCU checks state of charge first: regeneration only below 90%.' },
          { at: 'inv', act: 'cut', level: 3, code: [5, 5], set: { state: 'blocked' }, say: 'At 90% or more the regen request is zero. Nothing goes back to the pack.' },
          { at: 'veh', act: 'friction', level: 3, code: [10, 11], say: 'The mechanical brake stops the tuk-tuk on its own.' },
          { at: 'bat', act: 'full', level: 4, code: [13, 13], say: 'The battery is not charged on this stop.' }
        ],
        code: REGEN_C,
        result: { title: 'Regen permission', head: ['State of charge', 'Regeneration'], rows: [
          ['Below 90%', 'Allowed'],
          ['90% or more', 'Not allowed']
        ], note: 'Regeneration is allowed only when battery state of charge is below 90%.' }
      },
      {
        id: 'coast', name: 'Release the accelerator',
        blurb: 'No brake pedal at all: the longest coast recovered the most energy.',
        token: { part: 'cell', label: 'Coast', opt: { state: 'signal' } },
        camera: { at: ['inv', 'veh', 'mot', 'bat', 'log'], fit: .7, yaw: -.2, pitch: .5 },
        steps: [
          { at: 'lever', act: 'rest', level: 1, code: [1, 3], say: 'The brake lever stays up. The driver only releases the hand accelerator.' },
          { at: 'vcu', act: 'band3', level: 2, code: [2, 3], say: 'Regeneration triggers on release of the accelerator as well.' },
          { at: 'veh', act: 'coast', level: 3, code: [4, 5], set: { state: 'energy' }, say: 'From 50 km/h the tuk-tuk coasts 48.6 m with three passengers.' },
          { at: 'mot', act: 'regen', level: 3, code: [4, 4], say: 'Over that distance the motor recovers 64,683 Ws.' },
          { at: 'bat', act: 'charge', level: 4, code: [6, 9], set: { state: 'stored' }, say: 'Braking with 90% regen stops in 33.2 m and recovers 36,644 Ws.' },
          { at: 'log', act: 'log', level: 5, code: [10, 11], say: 'Finding: releasing without touching the brake recovered the most energy.' }
        ],
        code: { lang: 'yaml', title: 'Field test · 50 km/h, 3 passengers', lines: [
          'run: field test, 3 passengers',
          'speed_kmh: 50',
          'style: release accelerator, no brake pedal',
          'regen_energy_Ws: 64683',
          'brake_distance_m: 48.6',
          'compare:',
          '  - brake + 90% regen:            36644 Ws, 33.2 m',
          '  - brake + 60% regen, rate 0.5:  14484 Ws, 17.6 m',
          '  - brake + 60% regen, rate 1.5:   8716 Ws, 16.7 m',
          'finding: longest coast distance, most energy',
          'takeaway: physical-brake threshold below regen threshold'
        ] },
        result: { title: 'Field test at 50 km/h', head: ['Braking style', 'Regen energy', 'Distance'], rows: [
          ['Release accelerator', '64,683 Ws', '48.6 m'],
          ['Brake + 90% regen', '36,644 Ws', '33.2 m'],
          ['Brake + 60%, rate 0.5', '14,484 Ws', '17.6 m'],
          ['Brake + 60%, rate 1.5', '8,716 Ws', '16.7 m']
        ], note: 'To recover more, set the physical-brake threshold below the regen-brake threshold.' }
      },
      {
        id: 'before', name: 'Before: step signal',
        blurb: 'The old set-up: a pressure sensor, a digital step, no regen on the pedal.',
        token: { part: 'cell', label: 'Step signal', opt: { state: 'signal' } },
        stream: { count: 0 },
        camera: { yaw: -.15, pitch: .6 },
        steps: [
          { at: 'lever', act: 'step', level: 1, code: [1, 2], say: 'Before: a pressure sensor on the brake gave a digital step signal.' },
          { at: 'vcu', act: 'block', level: 2, code: [3, 4], set: { state: 'blocked' }, say: 'Regeneration only triggered on release of the hand accelerator.' },
          { at: 'inv', act: 'cut', level: 3, code: [5, 5], say: 'So a press on the brake pedal asked the motor for nothing.' },
          { at: 'veh', act: 'friction', level: 3, code: [5, 5], say: 'The result: an uncomfortable braking feel and low energy recovery.' }
        ],
        code: { lang: 'c', title: 'Before and after · the trigger', lines: [
          '/* before: pressure sensor, digital step signal */',
          'bool brake_on = pressure_switch();        /* 0 or 1 */',
          'if (accelerator_released())',
          '  regen = REGEN_ON;                       /* the only trigger */',
          '/* brake pedal: mechanical brake only */',
          '',
          '/* after: angular position sensor, analog output */',
          'float angle = calib(adc_read());',
          'regen = regen_pct(angle, kmh, mode);      /* on the pedal too */'
        ] },
        result: { title: 'Summary of improvement', head: ['Aspect', 'Before', 'After'], rows: [
          ['Regen', 'On release of accelerator only', 'Accelerator and brake pedal'],
          ['Sensor signal', 'Digital output', 'Analog output'],
          ['Driving position', 'Not optimized', 'Optimized ergonomics']
        ], note: 'The redesign: an analog angle signal, and regeneration on the brake pedal too.' }
      },
      {
        id: 'ergo', name: 'Lever and rest pedal',
        blurb: 'The hardware track: screen four designs, fit the leg, drive for two weeks.',
        token: { part: 'kit', label: 'Lever kit', opt: { state: 'open' } },
        stream: { count: 1 },
        camera: { yaw: -.8, pitch: .5 },
        steps: [
          { at: 'fix', act: 'steep', level: 0, code: [5, 7], say: 'The brake pedal sits too steep: knee 100°, ankle 75°. Preferred: 110° and 85°.' },
          { at: 'fix', act: 'screen', level: 0, code: [1, 4], say: 'Four alternatives per part are screened in CAD. Design 4 passes each time.' },
          { at: 'fix', act: 'fit', level: 0, code: [5, 7], set: { state: 'pass' }, say: 'The new brake lever lowers the pedal angle: knee 108°, ankle 86°.' },
          { at: 'fix', act: 'restfoot', level: 0, code: [3, 3], say: 'A rest pedal gives the foot a resting position while waiting.' },
          { at: 'lever', act: 'press', level: 1, code: [4, 4], say: 'The sensor mount leaves enough travel for the sensor resolution.' },
          { at: 'veh', act: 'drive', level: 3, code: [8, 9], set: { state: 'fitted' }, say: 'A real driver uses the new lever and rest pedal for two weeks.' }
        ],
        code: { lang: 'text', title: 'Hardware track · screening and fit', lines: [
          'part          screened   final      why it passed',
          'Brake lever   4, 3 fail  design 4   pivot range, clears frame',
          'Rest pedal    4, 3 fail  design 4   compact, adjustable angle',
          'Sensor mount  4, 3 fail  design 4   travel for resolution',
          'joint    current  preferred  new',
          'Knee     100      110        108',
          'Ankle     75       85         86',
          'bill of materials, hardware track',
          'lever 180 + pedal 95 + rest pad 170 = 445 THB'
        ] },
        result: { title: 'Joint angles, validated on the road', head: ['Joint', 'Current', 'Preferred', 'New'], rows: [
          ['Knee', '100°', '110°', '108°'],
          ['Ankle', '75°', '85°', '86°']
        ], note: 'Driver feedback after two weeks: softer to press, easier to reach, less fatigue.' }
      },
      {
        id: 'calib', name: 'On-vehicle calibration',
        blurb: 'Live test runs: read the sensor, fit the curve, log the battery voltage.',
        token: { part: 'cell', label: 'Raw reading', opt: { state: 'signal' } },
        camera: { yaw: -.3, pitch: .64 },
        steps: [
          { at: 'lever', act: 'sweep', level: 1, code: [1, 2], say: 'Tested live on the vehicle: the raw reading of the angular sensor is logged.' },
          { at: 'vcu', act: 'calib', level: 2, code: [2, 7], say: 'A cubic fit of the averaged data becomes the calibration function.' },
          { at: 'veh', act: 'regen', level: 3, code: [8, 10], set: { state: 'energy' }, say: 'Test runs at 10 and 20 km/h, with regen open (90%) and closed (5%).' },
          { at: 'bat', act: 'charge', level: 4, code: [11, 11], set: { state: 'stored' }, say: 'Real regeneration shows up in the battery voltage.' },
          { at: 'log', act: 'log', level: 5, code: [11, 11], say: 'The voltage log chose the best functional graph.' }
        ],
        code: { lang: 'c', title: 'Calibration · the fitted curve', lines: [
          '/* angular-sensor calibration: the fitted curve of the page */',
          'float calib(float x) {           /* x: raw sensor value */',
          '  return 0.0004f * x * x * x',
          '       + 0.0029f * x * x',
          '       + 17.977f * x',
          '       - 533.03f;',
          '}',
          '/* test matrix on the vehicle */',
          'int   speeds_kmh[] = { 10, 20 };',
          'float regen[]      = { 0.90f, 0.05f };   /* open, closed */',
          'log_voltage(v_batt);             /* every run */'
        ] },
        result: { title: 'Fitted curve', head: ['Term', 'Coefficient'], rows: [
          ['x³', '0.0004'],
          ['x²', '0.0029'],
          ['x', '17.977'],
          ['constant', '−533.03']
        ], note: 'Tested live on the vehicle: battery voltage logged from real regeneration.' }
      },
      {
        id: 'fault', name: 'Concept: signal lost',
        blurb: 'A concept case of the same logic: the angle signal drops out mid-brake.',
        token: { part: 'cell', label: 'No signal', opt: { state: 'signal' } },
        stream: { count: 0 },
        camera: { yaw: .35, pitch: .62 },
        steps: [
          { at: 'lever', act: 'fault', level: 1, code: [1, 2], set: { state: 'error' }, say: 'Concept case: the angle signal drops out while the driver brakes.' },
          { at: 'vcu', act: 'fault', level: 2, code: [2, 3], say: 'The VCU cannot trust the reading, so it asks for no regeneration.' },
          { at: 'inv', act: 'trip', level: 3, code: [3, 3], say: 'The motor controller gets no regen request.' },
          { at: 'veh', act: 'friction', level: 3, code: [5, 5], say: 'The mechanical brake still stops the vehicle.' },
          { at: 'log', act: 'flag', level: 5, code: [4, 4], say: 'The event is written to the log.' }
        ],
        code: { lang: 'c', title: 'Concept · no signal, no regen', lines: [
          '/* concept: the same logic without a valid signal */',
          'if (!sensor_valid(adc_read())) {',
          '  regen = 0.0f;               /* no request to the motor */',
          '  log_event(SENSOR_FAULT);',
          '  return;                     /* mechanical brake only */',
          '}'
        ] },
        result: { title: 'Concept outcome', head: ['Signal', 'Regeneration', 'Brake'], rows: [
          ['Valid angle', 'By speed band', 'Regen + mechanical'],
          ['No signal (sim)', 'None', 'Mechanical only']
        ], note: 'A concept replay of the same logic. Not a tested case of the project.' }
      },
      {
        id: 'shift', name: 'Concept: shift-end data',
        blurb: 'A concept case: at the end of a shift the day\'s log is pulled for review.',
        token: { part: 'card', label: 'Shift data' },
        stream: { count: 1 },
        camera: { at: ['inv', 'veh', 'mot', 'bat', 'log'], fit: .7, yaw: .9, pitch: .5 },
        steps: [
          { at: 'veh', act: 'rest', level: 3, code: [1, 2], say: 'Concept case: the shift ends and the tuk-tuk stands still.' },
          { at: 'mot', act: 'rest', level: 3, code: [3, 3], say: 'The motor is at rest. Nothing is regenerated now.' },
          { at: 'bat', act: 'rest', level: 4, code: [4, 4], say: 'The battery reports its state of charge.' },
          { at: 'log', act: 'log', level: 5, code: [5, 5], set: { state: 'logged' }, say: 'The logger closes the day\'s voltage record.' },
          { at: 'log', act: 'pull', level: 5, code: [6, 7], say: 'The record is pulled for the engineers to compare functions.' }
        ],
        code: { lang: 'yaml', title: 'Concept · shift-end pull', lines: [
          'event: shift end        # concept, no measured values',
          'vehicle: standing',
          'motor: at rest',
          'battery: report state of charge',
          'logger: close the voltage record',
          'pull: record to the engineers',
          'use: compare regen functions, as in the on-vehicle test'
        ] },
        result: { title: 'Concept outcome', head: ['Step', 'What happens'], rows: [
          ['Close', 'The day\'s voltage record is closed'],
          ['Pull', 'The record goes to the engineers']
        ], note: 'A concept replay. The project logged voltage in test runs, not across fleet shifts.' }
      }
    ]
  });
})();
