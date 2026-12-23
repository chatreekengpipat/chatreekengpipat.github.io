/* Scenario stage · quiz.html · world "pressroom", movers kit.
   The self-test as a machine: a deck of 18 shuffled questions, two question
   machines (SAP FI/CO and Business Architecture) with four answer lamps, the
   feedback desk, the score dial with the page's four bands, the result card and
   the best score kept in the browser. Questions, answers, explanations, bands
   and the storage rule are all on quiz.html. Scores in a run are marked (sim). */
CKStage.define('quiz', {
  world: ['pressroom'],
  hub: 'hub',
  levels: ['Deck', 'Ask', 'Answer', 'Score', 'Best'],
  camera: { yaw: .6, pitch: .52 },
  stations: [
    { id: 'deck', part: 'typecase', at: [-3.6, -1.7], opt: { label: 'DECK', drawer: 3 }, label: 'Question deck', sub: '18 questions · shuffled',
      about: '18 questions, shuffled each run. The option order stays fixed, because the answers are meaningful.' },
    { id: 'count', part: 'counter', at: [-1.2, -1.7], opt: { label: 'COUNT', values: [18, 10, 8] }, label: 'Deck count', sub: '10 SAP FI/CO · 8 BA',
      about: '10 questions on SAP FI/CO and 8 on Business Architecture: 18 in all.' },
    { id: 'sapq', part: 'quiz', at: [1.2, -1.7], opt: { label: 'SAP FI/CO', answer: 3, text: 'SAP' }, label: 'SAP question', sub: 'T-codes · tax · RICEFW',
      about: 'T-codes, tax, RICEFW and the Universal Journal. Four options, A to D, one of them right.' },
    { id: 'baq', part: 'quiz', at: [3.6, -1.7], opt: { label: 'BA', answer: 2, text: 'BA' }, label: 'BA question', sub: 'BIZBOK · TOGAF',
      about: 'BIZBOK, TOGAF, capabilities and value streams. Four options, A to D, one of them right.' },
    { id: 'fb', part: 'proof', at: [3.6, 1.7], flip: true, opt: { label: 'FEEDBACK' }, label: 'Feedback', sub: 'instant + explanation',
      about: 'Each answer gets instant feedback: the right option turns green, a wrong pick red, then a short explanation.' },
    { id: 'dial', part: 'gauge', at: [1.2, 1.7], flip: true, opt: { label: 'BANDS', marks: [50, 70, 90], value: 72, best: 72 }, label: 'Score bands', sub: '50 · 70 · 90 percent',
      about: 'The percentage of 18 falls into one of four bands: Good start, Solid base, Strong, Outstanding.' },
    { id: 'card', part: 'platen', at: [-1.2, 1.7], flip: true, opt: { label: 'RESULT' }, label: 'Result card', sub: 'score · percent · message',
      about: 'The result card shows the score out of 18, the percent correct, the band message and the best score.' },
    { id: 'best', part: 'rack', at: [-3.6, 1.7], flip: true, opt: { label: 'BEST', sign: 'BEST', slot: 1 }, label: 'Best score', sub: 'saved in your browser',
      about: 'The best score is kept in your browser (localStorage). It changes only when a run beats it.' },
    { id: 'hub', part: 'controller', at: [-5.7, 0], rot: Math.PI / 2, opt: { name: 'SELF-TEST', deck: 0.6 }, label: 'Self-test', sub: 'quiz.html · in your browser',
      about: 'Active recall across the two disciplines on this site. Nothing is sent anywhere.' }
  ],
  tracks: [
    { id: 'in', kind: 'feed', via: ['deck', 'count', 'sapq', 'baq'] },
    { id: 'turn', kind: 'amr', via: ['baq', 'fb'] },
    { id: 'out', kind: 'feed', via: ['fb', 'dial', 'card', 'best'] }
  ],
  scenarios: [
    {
      id: 'ob40', name: 'OB40, right first time',
      blurb: 'SAP · Config: which T-code maps a tax key to its GL account? B is right.',
      token: { part: 'card', label: 'tax key → GL' },
      steps: [
        { at: 'deck', act: 'pull3', level: 0, code: [1, 1], say: '18 questions, shuffled each run. This one is SAP · Config.' },
        { at: 'count', act: 'count2', level: 0, code: [1, 1], say: 'It is one of the 10 SAP FI/CO questions in the deck.' },
        { at: 'sapq', act: 'ask', level: 1, code: [2, 4], say: 'Which transaction maps each tax transaction key to the GL account it posts to?' },
        { at: 'sapq', act: 'right2', level: 2, code: [5, 5], set: { state: 'right' }, say: 'B, OB40, is picked. The B lamp lights green: correct.' },
        { at: 'fb', act: 'pass', level: 2, code: [6, 8], say: 'OB40 is tax account determination. FTXP defines the code and rate.' }
      ],
      code: { lang: 'text', title: 'SAP · Config', lines: [
        'SAP · Config',
        'Q  Which transaction maps each tax transaction key',
        '   to the GL account it posts to?',
        'A  FTXP     B  OB40     C  VKOA     D  FS00',
        'answer  B · OB40',
        'why     OB40 is tax account determination.',
        '        FTXP defines the code/rate; VKOA is SD revenue;',
        '        FS00 is the GL master.'
      ] },
      result: { title: 'Correct', head: ['Option', 'T-code', 'What it is'], rows: [
        ['A', 'FTXP', 'defines the tax code and rate'],
        ['B ✓', 'OB40', 'tax account determination'],
        ['C', 'VKOA', 'SD revenue accounts'],
        ['D', 'FS00', 'the GL master']
      ], note: 'Instant feedback with a short explanation, then the next question.' }
    },
    {
      id: 'fb70', name: 'FB60 or FB70?',
      blurb: 'SAP · Postings: a wrong pick turns red and the right answer lights green.',
      token: { part: 'card', label: 'AR invoice' },
      camera: { yaw: .8, pitch: .5 },
      steps: [
        { at: 'deck', act: 'pull2', level: 0, code: [1, 1], say: 'SAP · Postings: which transaction posts a customer (AR) invoice?' },
        { at: 'sapq', act: 'ask', level: 1, code: [2, 3], say: 'Four options: FB60, MIRO, FB70, VF01.' },
        { at: 'sapq', act: 'wrong1', level: 2, code: [4, 4], set: { state: 'wrong' }, say: 'A, FB60, is picked and blinks red. C, FB70, lights green.' },
        { at: 'fb', act: 'mark', level: 2, code: [5, 6], say: 'FB60 is vendor (AP). FB70 posts a customer (AR) invoice.' }
      ],
      code: { lang: 'text', title: 'SAP · Postings', lines: [
        'SAP · Postings',
        'Q  Which transaction posts a customer (AR) invoice?',
        'A  FB60     B  MIRO     C  FB70     D  VF01',
        'picked  A · FB60  ✗   answer  C · FB70',
        'why     FB70 posts a customer (AR) invoice.',
        '        FB60 is vendor (AP); MIRO is logistics IV;',
        '        VF01 is billing.'
      ] },
      result: { title: 'Not quite', head: ['Option', 'T-code', 'What it is'], rows: [
        ['A ✗', 'FB60', 'vendor (AP) invoice'],
        ['B', 'MIRO', 'logistics invoice verification'],
        ['C ✓', 'FB70', 'customer (AR) invoice'],
        ['D', 'VF01', 'billing']
      ], note: 'A wrong pick still teaches: the right option and the reason show at once.' }
    },
    {
      id: 'togaf', name: 'TOGAF Phase B',
      blurb: 'BA · TOGAF: business architecture is which phase of the ADM?',
      token: { part: 'card', label: 'TOGAF ADM' },
      camera: { yaw: .45, pitch: .55 },
      steps: [
        { at: 'deck', act: 'pull5', level: 0, code: [1, 1], say: 'BA · TOGAF: in the TOGAF ADM, business architecture is which phase?' },
        { at: 'count', act: 'count3', level: 0, code: [1, 1], say: 'It is one of the 8 Business Architecture questions in the deck.' },
        { at: 'baq', act: 'ask', level: 1, code: [2, 3], say: 'Phase A, B, C or D?' },
        { at: 'baq', act: 'right2', level: 2, code: [4, 4], set: { state: 'right' }, say: 'B lights green: Phase B is Business Architecture.' },
        { at: 'fb', act: 'pass', level: 2, code: [5, 5], say: 'A is Vision, C is Information Systems, D is Technology.' }
      ],
      code: { lang: 'text', title: 'BA · TOGAF', lines: [
        'BA · TOGAF',
        'Q  In the TOGAF ADM, business architecture is which phase?',
        'A  Phase A   B  Phase B   C  Phase C   D  Phase D',
        'answer  B · Phase B',
        'why     A is Vision, C is Information Systems, D is Technology.'
      ] },
      result: { title: 'Correct', head: ['Phase', 'Architecture'], rows: [
        ['Phase A', 'Vision'],
        ['Phase B ✓', 'Business Architecture'],
        ['Phase C', 'Information Systems'],
        ['Phase D', 'Technology']
      ], note: 'Business Architecture questions cover BIZBOK, TOGAF, capabilities and value streams.' }
    },
    {
      id: 'bands', name: 'Four score bands',
      blurb: 'After question 18 the percentage lands in one of four bands.',
      token: { part: 'badge', label: 'result' },
      camera: { at: ['fb', 'dial', 'card'], yaw: .5, pitch: .5, fit: 1.0 },
      steps: [
        { at: 'fb', act: 'read', level: 2, code: [1, 1], say: 'After question 18: percent = score ÷ 18, rounded.' },
        { at: 'dial', act: 'score1', level: 3, code: [5, 5], say: 'Under 50%: Good start, the glossaries will help.' },
        { at: 'dial', act: 'score2', level: 3, code: [4, 4], say: '50% and up: Solid base, revisit the reference pages.' },
        { at: 'dial', act: 'score3', level: 3, code: [3, 3], say: '70% and up: Strong. A few to sharpen.' },
        { at: 'dial', act: 'score4', level: 3, code: [2, 2], set: { state: 'best' }, say: '90% and up: Outstanding, consultant-grade recall.' },
        { at: 'card', act: 'print', level: 3, code: [6, 6], say: 'The result card shows the score, the percent and the band message.' }
      ],
      code: { lang: 'text', title: 'Result bands', lines: [
        'pct = round(score / 18 x 100)',
        'pct >= 90  Outstanding: consultant-grade recall',
        'pct >= 70  Strong. A few to sharpen.',
        'pct >= 50  Solid base: revisit the reference pages.',
        'else       Good start: the glossaries will help.',
        'card      score / 18 · pct correct · message · best'
      ] },
      result: { title: 'Four bands', head: ['Percent', 'Band'], rows: [
        ['90% and up', 'Outstanding'],
        ['70% to 89%', 'Strong'],
        ['50% to 69%', 'Solid base'],
        ['Under 50%', 'Good start']
      ], note: 'The band is read from the percentage of 18 questions.' }
    },
    {
      id: 'best', name: 'A new best score',
      blurb: 'A run that beats the saved best replaces it. Your browser keeps it.',
      token: { part: 'badge', label: '13 / 18 (sim)' },
      camera: { at: ['dial', 'card', 'best'], yaw: .45, pitch: .52, fit: 1.0 },
      steps: [
        { at: 'dial', act: 'rise', level: 3, code: [1, 1], say: 'A run ends at 13 of 18 (sim): 72%, the Strong band.' },
        { at: 'dial', act: 'best', level: 3, code: [2, 3], say: 'It is compared with the best saved in your browser.' },
        { at: 'card', act: 'print', level: 3, code: [4, 4], set: { state: 'best' }, say: 'Higher than the saved best, so the card says: new best!' },
        { at: 'best', act: 'post', level: 4, code: [5, 6], say: 'The score is saved under ck-quiz-best. A lower run leaves it as it was.' }
      ],
      code: { lang: 'text', title: 'Best score · localStorage', lines: [
        'score     13 / 18 (sim) · pct 72 · Strong',
        "prevBest  localStorage 'ck-quiz-best', 0 if none",
        'isBest    score > prevBest',
        'card      Best score: max(score, prevBest) / 18',
        'if isBest save the score · show "new best!"',
        'else      the saved best is kept'
      ] },
      result: { title: 'Best score', head: ['Run', 'Saved best'], rows: [
        ['Higher than the best', 'replaced · new best!'],
        ['Equal or lower', 'kept as it was'],
        ['Where', 'your browser only']
      ], note: 'The run here is simulated. The best score never leaves your browser.' }
    }
  ]
});
