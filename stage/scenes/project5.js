/* Scenario stage · project5.html · world "assembly", movers kit.
   An assembly cell around station F01: the rack the drive unit is taken from, the load
   check, the sub-parts bench, the vehicle under its open hood, and the assist device
   that carries the unit from the rack to its shelf. By hand the unit takes the painted
   walkway through three stations; with the device it takes one lift.
   Every figure below is printed on the page. Scenarios marked "Concept" are situations
   of the same cell that the page does not describe: they show no measurement. */
CKStage.define('project5', {
  world: 'assembly',
  hub: 'ctl',
  levels: ['Part', 'Operator', 'Device', 'F01 line', 'Quality'],
  camera: { yaw: .62, pitch: .56, phone: { pitch: .62 } },
  stations: [
    { id: 'sqcde', part: 'board', at: [-4.6, -2], label: 'SQCDE board', sub: '8 ideas · idea 3 scores 17',
      opt: { label: 'SQCDE', head: 'SQCDE SCORE', values: [15, 14, 17, 14, 15, 15, 13, 13], pick: 3 },
      about: 'Eight design alternatives for the assist device, each scored on Safety, Quality, Cost, Delivery and Environment with four stakeholder teams. Idea 3 scored 17.' },
    { id: 'kit', part: 'dock', at: [-2.2, -2], label: 'Kitting dock', sub: 'units in · takt clock', opt: { label: 'KITTING' },
      about: 'Concept station: where a unit reaches the cell. Its takt clock runs into the red zone when a delivery is late.' },
    { id: 'rack', part: 'rack', at: [1.4, -2], label: 'FPDU rack', sub: 'pick point · part detect', opt: { label: 'FPDU RACK' },
      about: 'The rack the FPDU is taken from. The base of the device slides under it, so the device adds no floor footprint at the busy F01 station.' },
    { id: 'gauge', part: 'gauge', at: [3.8, -2], label: 'Load check', sub: '16.5 kg · limit 15 kg', opt: { label: 'LOAD CHECK', value: 16.5, limit: 15, rated: 18 },
      about: 'The FPDU weighs 16.5 kg, above the 15 kg recommendation for single-person manual lifting. The manipulator is rated 18 kg: the unit plus margin.' },
    { id: 'bench', part: 'bench', at: [5.2, .3], rot: -Math.PI / 2, label: 'Sub-parts', sub: 'wheel-tool dolly · DC tool', opt: { label: 'SUB-ASSY' },
      about: 'By hand, the operator walks to fetch and return a wheel-tool dolly with the sub-parts. With the device, the sub-parts and the DC tool ride along.' },
    { id: 'car', part: 'vehicle', at: [.55, 1.7], label: 'F01 · vehicle', sub: 'PHEV · shelf under the hood', opt: { label: 'F01' },
      about: 'The PHEV at station F01 of the manual line. The FPDU is laid onto its shelf under the open hood. The DC tool and the self-check work here.' },
    { id: 'fmea', part: 'board', at: [5.1, 2.6], flip: true, label: 'FMEA board', sub: 'RPN 135 to 72 · limit 100',
      opt: { label: 'FMEA', head: 'RPN AVG 135', values: [135, 135, 135, 135, 135], to: [72, 72, 72, 72, 72], names: ['1', '2', '3', '4', '5'], limit: 100, max: 160 },
      about: 'Failure Mode and Effects Analysis of the new process: 109 risk items, 5 above RPN 100. The bars show those five at their average, 135, then 72.' },
    { id: 'ctl', part: 'controller', at: [-3, .6], label: 'Line control', sub: 'cycle · sequences · calls', opt: { name: 'F01 LINE', deck: .6 },
      about: 'Concept hub. Every station reports here: the figures the project was judged on are cycle time, job sequences and risk.' }
  ],
  tracks: [
    { id: 'supply', kind: 'amr', via: ['kit', 'rack'] },
    { id: 'device', kind: 'assist', via: ['rack', 'car'], opt: { pick: [0, 1], lay: [1, 0], park: .6 } },
    { id: 'byhand', kind: 'walk', via: ['rack', 'gauge', [5.2, -2], 'bench', 'car'] },
    { id: 'guide', kind: 'walk', via: ['fmea', 'car'] },
    { id: 'issue', kind: 'arm', via: ['sqcde', 'ctl'], opt: { grip: .46 } }
  ],
  scenarios: [
    {
      id: 'manual', name: 'Manual lift · before',
      blurb: 'One operator, 16.5 kg by hand, and a walk for every tool.',
      token: { part: 'fpdu', label: 'by hand', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['rack', 'gauge', 'bench', 'car'], yaw: .5, pitch: .6 },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 2], say: 'The FPDU waits on its rack at F01: 16.5 kg to lift into the vehicle.' },
        { at: 'gauge', act: 'over', level: 1, code: [3, 4], set: { state: 'error' }, say: 'One operator lifts it by hand: over the 15 kg single-person limit.' },
        { at: 'bench', act: 'fetch', level: 1, code: [5, 5], say: 'The operator walks to fetch the wheel-tool dolly with the sub-parts, and back.' },
        { at: 'bench', act: 'fit', level: 1, code: [6, 11], say: 'Sub-parts go on with the DC tool. The station counts 33 job sequences.' },
        { at: 'car', act: 'seat', level: 3, code: [12, 12], say: 'The unit is carried to the vehicle and laid on its shelf by hand.' },
        { at: 'car', act: 'fasten', level: 3, code: [13, 14], say: 'F01 cycle time: 2,118 s. Walk time on the affected operations: 48.8 s.' }
      ],
      code: { lang: 'text', title: 'F01 · before', lines: [
        'F01 station, PHEV manual line          before',
        'FPDU weight                 16.5 kg',
        'manual lifting limit        15 kg, single person',
        'handling                    by hand, 1 operator',
        'walk   fetch the wheel-tool dolly, return it',
        'op 07  ECU + 2 bolts               walk 6.4 s',
        'op 12  FR-PDU upper bracket        walk 6.4 s',
        'op 16  mount PDU to bracket        walk 4.0 s',
        'op 28  HV cable / compressor       walk 6.4 s',
        'op 29  generator assembly          walk 6.4 s',
        'job sequences               33',
        'lay on the shelf            by hand',
        'walk time, 8 operations     48.8 s',
        'cycle time F01              2,118 s'
      ] },
      result: { title: 'Before · manual method', head: ['Metric', 'Before'], rows: [
        ['FPDU handling', '16.5 kg by hand, over the 15 kg limit'],
        ['Job sequences', '33'],
        ['Walk time, affected operations', '48.8 s'],
        ['Cycle time F01', '2,118 s'],
        ['Risk cost', '฿0.2M damage, FPDU drop']
      ], note: 'Every cycle one operator lifts a part that is over the single-person limit.' }
    },
    {
      id: 'assist', name: 'Assisted lift · after',
      blurb: 'The device carries the unit and its sub-parts. The walk disappears.',
      token: { part: 'fpdu', label: '16.5 kg', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['rack', 'car'], yaw: .78, pitch: .5, fit: .9 },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 2], say: 'The FPDU waits on its rack: 16.5 kg, over the 15 kg manual limit.' },
        { at: 'car', act: 'seat', level: 2, code: [3, 7], set: { state: 'posted' }, say: 'Base under the rack, two hooks lock, air balance lifts, the way leads to the hood.' },
        { at: 'car', act: 'fasten', level: 3, code: [8, 9], say: 'Laid on its shelf. Sub-parts and the DC tool rode along: no walk to fetch them.' },
        { at: 'car', act: 'check', level: 4, code: [10, 12], say: '22 job sequences, 2,088.4 s. The 29.6 s saved is walk time, reinvested in self-check.' }
      ],
      code: { lang: 'text', title: 'Tooling sheet · 8-step concept flow', lines: [
        '01  move to the line-side mark',
        '02  slide under the rack until the barrier detects',
        '03  lock the FPDU at two points      short + long hook',
        '04  lift the FPDU                    pneumatic air balance',
        '05  move to the front of the vehicle',
        '06  insert the base under the PHEV hood',
        '07  lay the FPDU onto its shelf      under balance control',
        '08  unlock the two hook points       return to the mark',
        'sub-parts and DC tool ride on the device',
        'job sequences    33 -> 22',
        'walk time        48.8 s -> 19.2 s',
        'cycle time F01   2,118 s -> 2,088.4 s'
      ] },
      result: { title: 'Before and after', head: ['Metric', 'Before', 'After'], rows: [
        ['FPDU handling', '16.5 kg by hand', 'Device-assisted, within limit'],
        ['Job sequences', '33', '22'],
        ['Walk time, affected operations', '48.8 s', '19.2 s'],
        ['Cycle time F01', '2,118 s', '2,088.4 s']
      ], note: 'Work and self-check time are unchanged: the cycle fell by exactly the walk time removed.' }
    },
    {
      id: 'sqcde', name: 'Eight ideas, one device',
      blurb: 'Eight concepts scored on Safety, Quality, Cost, Delivery, Environment.',
      token: { part: 'sheet', label: 'compare sheet', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['sqcde', 'ctl'], yaw: -.25, pitch: .5, fit: 1.05, phone: { fit: 1 } },
      steps: [
        { at: 'sqcde', act: 'score', level: 2, code: [1, 9], say: 'Eight concepts for the assist device, each scored on the SQCDE matrix.' },
        { at: 'sqcde', act: 'select3', level: 2, code: [4, 4], set: { state: 'posted' }, say: 'Idea 3, the C-shape air cylinder lifting dolly, has the best score: 17.' },
        { at: 'ctl', act: 'log', level: 3, code: [10, 11], say: 'Why it won: cost under ฿400K, high safety rating, low maintenance, floor-mobile.' },
        { at: 'ctl', act: 'post', level: 3, code: [12, 12], set: { state: 'cleared' }, say: 'The concept goes to the maker under tooling sheet TS-PE-A-20-006.' }
      ],
      code: { lang: 'text', title: 'SQCDE compare sheet', lines: [
        '#  design idea                          score',
        '1  C-Shape Air Pulley Dolly              15',
        '2  Mechanical Arm Dolly                  14',
        '3  C-Shape Air Cylinder Lifting Dolly    17  selected',
        '4  Hydraulic Dolly                       14',
        '5  KBK Rail, Two I-Beam                  15',
        '6  KBK Rail, Cantilever Beam             15',
        '7  Mechanical Arm, KBK Rail              13',
        '8  Spring Balancer + KBK Rail            13',
        'idea 3   cost under THB 400K, high safety rating,',
        '         low maintenance overhead, floor-mobile',
        'tooling sheet TS-PE-A-20-006  ->  maker design'
      ] },
      result: { title: 'SQCDE scores', head: ['Score', 'Design ideas'], rows: [
        ['17', 'Idea 3 · C-Shape Air Cylinder Lifting Dolly'],
        ['15', 'Ideas 1, 5, 6 · air pulley dolly, two KBK rail beams'],
        ['14', 'Ideas 2, 4 · mechanical arm dolly, hydraulic dolly'],
        ['13', 'Ideas 7, 8 · arm on KBK rail, spring balancer + rail']
      ], note: 'Idea 3 won on the consolidated compare sheet kept with the four stakeholder teams.' }
    },
    {
      id: 'load', name: 'Load check · 16.5 kg',
      blurb: 'The ergonomic limit that started the project, and the device sized for it.',
      token: { part: 'fpdu', label: '16.5 kg', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['rack', 'gauge'], yaw: .3, pitch: .42, fit: .92 },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 1], say: 'The FPDU, the Front Power Drive Unit, weighs 16.5 kg.' },
        { at: 'gauge', act: 'over', level: 1, code: [2, 3], set: { state: 'error' }, say: 'Single-person manual lifting is recommended up to 15 kg. The needle is over.' },
        { at: 'gauge', act: 'relief', level: 2, code: [4, 5], set: { state: 'open' }, say: 'A pure-mechanics air balance takes the load, not a powered actuator.' },
        { at: 'gauge', act: 'rated', level: 2, code: [6, 9], set: { state: 'posted' }, say: 'The manipulator is rated 18 kg: 16.5 kg plus margin. Design safety factor 3.0.' }
      ],
      code: { lang: 'config', title: 'Device sizing', lines: [
        'FPDU payload             16.5 kg',
        'manual lifting limit     15 kg    single person',
        'manual-handling check    over the limit',
        'lift principle           balance load (air balance)',
        '                         pure mechanics, no powered actuator',
        'max load                 18 kg    FPDU 16.5 kg + margin',
        'max vertical stroke      400 mm',
        'design safety factor     3.0      on structural load',
        'device mass              ~80 kg   floor-mobile structure'
      ] },
      result: { title: 'Sized from the load', head: ['Item', 'Value'], rows: [
        ['FPDU payload', '16.5 kg'],
        ['Manual lifting limit', '15 kg'],
        ['Max load of the manipulator', '18 kg'],
        ['Design safety factor', '3.0'],
        ['Max vertical stroke', '400 mm']
      ], note: 'FPDU handling moves from by hand, over the limit, to device-assisted, within limit.' }
    },
    {
      id: 'sop', name: 'SOP · five checks',
      blurb: 'The operator procedure: five main check steps around one lift.',
      token: { part: 'fpdu', label: 'FPDU', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['rack', 'car'], yaw: 1.25, pitch: .46, fit: .9 },
      steps: [
        { at: 'rack', act: 'present', level: 1, code: [1, 1], say: 'Check 1: safety plug verification.' },
        { at: 'car', act: 'seat', level: 2, code: [2, 4], set: { state: 'posted' }, say: 'Checks 2 to 4: dolly engagement, pickup confirmation, transport and mount.' },
        { at: 'car', act: 'fasten', level: 3, code: [6, 7], say: 'Operation 16, mount Power Drive Unit to bracket, is a device-assisted lift.' },
        { at: 'car', act: 'check', level: 4, code: [5, 5], say: 'Check 5: return to home position. The device is back at its mark.' }
      ],
      code: { lang: 'text', title: 'SOP · main check steps', lines: [
        '1  safety plug verification',
        '2  dolly engagement',
        '3  pickup confirmation',
        '4  transport-and-mount',
        '5  return to home position',
        'op 16  mount Power Drive Unit to bracket',
        '       device-assisted lift',
        'safety devices on the manipulator',
        '  part-detecting sensor',
        '  grip-complete indicator',
        '  anti-part-fall system'
      ] },
      result: { title: 'SOP for operators', head: ['Step', 'Check'], rows: [
        ['1', 'Safety plug verification'],
        ['2', 'Dolly engagement'],
        ['3', 'Pickup confirmation'],
        ['4', 'Transport-and-mount'],
        ['5', 'Return to home position']
      ], note: 'After commissioning the device was registered as a fixed asset, with 5-year support coverage.' }
    },
    {
      id: 'ewi', name: 'FMEA · e-WI self-check',
      blurb: '109 risk items, five above RPN 100, and the work instruction that fixed it.',
      token: { part: 'sheet', label: 'e-WI', opt: { tablet: true } },
      stream: { count: 0 },
      camera: { at: ['fmea', 'car'], yaw: .2, pitch: .46 },
      steps: [
        { at: 'fmea', act: 'score', level: 3, code: [1, 2], say: 'FMEA across the new assembly process: 109 risk items, scored by RPN.' },
        { at: 'fmea', act: 'flag', level: 4, code: [3, 4], set: { state: 'error' }, say: 'Five items are over RPN 100, averaging 135. They need intervention.' },
        { at: 'fmea', act: 'drop', level: 4, code: [5, 7], set: { state: 'open' }, say: 'An electronic work instruction: photo references, OK/NG per critical step.' },
        { at: 'car', act: 'check', level: 4, code: [8, 9], set: { state: 'posted' }, say: 'At F01 the self-check runs step by step. RPN falls to 72: a 46.7% reduction.' }
      ],
      code: { lang: 'text', title: 'FMEA · risk priority number', lines: [
        'FMEA on the new assembly process     109 risk items',
        'RPN = Severity x Occurrence x Detection',
        'threshold                 RPN 100',
        'high-risk items           5     average RPN 135',
        'intervention              electronic Work Instruction',
        '  mobile step-by-step guide with photo references',
        '  OK / NG confirmation per critical step',
        'result                    RPN 72    below 100: acceptable',
        'risk reduction            46.7%'
      ] },
      result: { title: 'FMEA risk reduction', head: ['', 'RPN'], rows: [
        ['Baseline, 5 high-risk items', '135'],
        ['Threshold', '100'],
        ['With the e-WI', '72'],
        ['Risk reduction', '46.7%']
      ], note: 'The bars show the five items at their average. 5 of 109 items needed intervention.' }
    },
    {
      id: 'late', name: 'Kit cart arrives late',
      blurb: 'Concept. The rack runs empty, the cell waits, then one lift catches up.',
      token: { part: 'fpdu', label: 'late unit', opt: { state: 'error' } },
      stream: { count: 0 },
      camera: { at: ['kit', 'rack', 'car'], yaw: .7, pitch: .55, fit: 1.12 },
      steps: [
        { at: 'kit', act: 'late', level: 3, code: [1, 2], say: 'The delivery is late: the takt clock of the dock runs into the red zone.' },
        { at: 'kit', act: 'load', level: 3, code: [3, 3], set: { state: 'open' }, say: 'The unit reaches the dock and is released to the line.' },
        { at: 'rack', act: 'present', level: 0, code: [4, 4], say: 'A mobile cart brings it to the rack. The pick point is filled again.' },
        { at: 'car', act: 'seat', level: 2, code: [5, 6], set: { state: 'posted' }, say: 'The device was waiting at its mark. One lift, and F01 has its unit.' }
      ],
      code: { lang: 'yaml', title: 'Concept · late kit', lines: [
        'situation: kit cart late       # concept, not plant data',
        'dock:    takt clock in the late zone',
        'dock:    unit released',
        'rack:    pick point filled',
        'device:  waits at the line-side mark',
        'device:  8-step concept flow, one lift',
        'measured: none'
      ] },
      result: { title: 'Concept situation', head: ['Station', 'What it does'], rows: [
        ['Kitting dock', 'Holds, then releases the unit'],
        ['FPDU rack', 'Pick point filled again'],
        ['Assist device', 'One lift to the vehicle']
      ], note: 'A concept situation of the same cell. No measurement is claimed for it.' }
    },
    {
      id: 'torque', name: 'Torque not reached',
      blurb: 'Concept. The DC tool stalls and the self-check holds the unit.',
      token: { part: 'fpdu', label: 'FPDU', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['car'], yaw: .95, pitch: .42, fit: 1.18, phone: { fit: 1.05 } },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 1], say: 'A unit leaves the rack on the device, as in every cycle.' },
        { at: 'car', act: 'seat', level: 2, code: [2, 2], say: 'It is laid on its shelf and the two hook points unlock.' },
        { at: 'car', act: 'fault', level: 3, code: [3, 4], set: { state: 'error' }, say: 'The DC tool stalls before the joint is tight. The stack light turns red.' },
        { at: 'car', act: 'ng', level: 4, code: [5, 6], say: 'The work instruction asks OK or NG for this step. NG: the unit stays at F01.' }
      ],
      code: { lang: 'yaml', title: 'Concept · torque NG', lines: [
        'situation: torque not reached  # concept, not plant data',
        'step:    mount Power Drive Unit to bracket',
        'tool:    DC tool, on the dolly',
        'tool result: NG',
        'e-WI:    OK / NG confirmation per critical step',
        'e-WI result: NG  ->  unit held at F01',
        'measured: none'
      ] },
      result: { title: 'Concept situation', head: ['Check', 'Result'], rows: [
        ['DC tool', 'NG'],
        ['e-WI confirmation', 'NG'],
        ['Unit', 'Held at F01']
      ], note: 'Concept situation: what an OK/NG confirmation per critical step is for.' }
    },
    {
      id: 'stop', name: 'Line stop and restart',
      blurb: 'Concept. A call at F01, a hold, and a checked restart.',
      token: { part: 'fpdu', label: 'FPDU', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['car', 'ctl'], yaw: .15, pitch: .5 },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 1], say: 'A unit leaves the rack on the device.' },
        { at: 'car', act: 'seat', level: 2, code: [2, 2], say: 'It is laid on its shelf at F01.' },
        { at: 'car', act: 'halt', level: 3, code: [3, 4], set: { state: 'error' }, say: 'The operator calls: amber, then red. The line controller holds F01.',
          emit: [{ token: 'card', to: 'ctl', kind: 'air', label: 'call' }] },
        { at: 'car', act: 'resume', level: 3, code: [5, 5], set: { state: 'open' }, say: 'The call is answered: amber, then green.' },
        { at: 'car', act: 'check', level: 4, code: [6, 6], set: { state: 'posted' }, say: 'The self-check runs once more before the unit moves on.' }
      ],
      code: { lang: 'yaml', title: 'Concept · call at F01', lines: [
        'situation: line stop           # concept, not plant data',
        'F01:     unit on its shelf',
        'F01:     call, stack light amber then red',
        'line:    hold F01',
        'F01:     call answered, green',
        'e-WI:    self-check repeated, OK',
        'measured: none'
      ] },
      result: { title: 'Concept situation', head: ['Moment', 'Stack light'], rows: [
        ['Call', 'Amber'],
        ['Hold', 'Red'],
        ['Restart after self-check', 'Green']
      ], note: 'A concept situation of the same cell. No measurement is claimed for it.' }
    },
    {
      id: 'grip', name: 'Grip not complete',
      blurb: 'Concept. No lift is released until both hook points hold.',
      token: { part: 'fpdu', label: 'FPDU', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['rack', 'car'], yaw: .95, pitch: .5 },
      steps: [
        { at: 'rack', act: 'present', level: 0, code: [1, 4], say: 'The unit is at the pick point. The manipulator carries three safety devices.' },
        { at: 'rack', act: 'block', level: 2, code: [3, 3], set: { state: 'error' }, say: 'The grip-complete indicator stays off: no lift is released.' },
        { at: 'rack', act: 'confirm', level: 2, code: [5, 6], set: { state: 'open' }, say: 'Short hook and long hook lock the FPDU at two points: grip complete.' },
        { at: 'car', act: 'seat', level: 3, code: [7, 8], set: { state: 'posted' }, say: 'Now the air balance lifts, and the unit travels the taped way to the vehicle.' }
      ],
      code: { lang: 'config', title: 'Safety devices', lines: [
        'safety devices            manipulator',
        '  part-detecting sensor',
        '  grip-complete indicator',
        '  anti-part-fall system',
        'gripper                   pneumatic, 360 degree rotary joint',
        'lock                      two points: short hook, long hook',
        'way                       taped, floor stoppers, barrier',
        'risk                      FPDU drop: THB 200,000 per incident',
        'situation: grip not complete   # concept, not plant data'
      ] },
      result: { title: 'Concept situation', head: ['Safety device', 'In this situation'], rows: [
        ['Part-detecting sensor', 'Sees the unit at the pick point'],
        ['Grip-complete indicator', 'Off, then on'],
        ['Anti-part-fall system', 'Guards the carry']
      ], note: 'Concept situation. A dropped FPDU was estimated at ฿200,000 damage per incident.' }
    }
  ]
});
