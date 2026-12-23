/* Scenario stage · lesson-payments-clearing.html · world "systems", movers kit.
   A line: the life of one vendor line, left to right. Open items, the item
   selection, the clearing stamp, then reset, reverse and post again. Behind
   the line stand the three places a payment writes to: the exception list,
   the bank and the withholding lines. An overhead gantry is the payment run
   (it clears by rule, over the head of the manual selection); a mobile robot
   brings a reset item back to the open items. Display and simulate only, as
   on the page. Every transaction, message, number and amount is on the page. */
CKStage.define('lesson-payments-clearing', {
  world: 'systems',
  hub: 'clr',
  tags: 'P',
  levels: ['Open', 'Selected', 'Cleared', 'Open again', 'Reversed', 'Posted again'],
  camera: { yaw: .7, pitch: .56, fit: 1.2, phone: { pitch: .62, fit: 1.06 } },
  stations: [
    { id: 'open', part: 'queue', at: [-5.2, .6], opt: { name: 'OPEN ITEMS', slots: 5, fill: 3 }, label: 'Open items', sub: 'FBL1N · key 31 · AUGBL empty',
      about: 'A vendor invoice is posted once, but the line it leaves on the vendor account keeps changing state. Open means posting key 31 and no clearing document.' },
    { id: 'f53', part: 'bench', at: [-3.12, .6], opt: { checks: 3, failAt: 2 }, label: 'Select items', sub: 'F-53 · F-04 · Not assigned',
      about: 'Every open item arrives active. Not assigned is Amount entered less Assigned. Select All, Deactivate Items, then activate only what is being paid.' },
    { id: 'clr', part: 'stamp', at: [-1.04, .6], opt: { name: 'CLEARED' }, label: 'Cleared', sub: 'AUGBL · AUGDT · Clrng doc.',
      about: 'Clearing writes a clearing document number and a clearing date onto the line. That number is the number of the payment, and it is exactly what FBRA asks for.' },
    { id: 'fbra', part: 'station', at: [1.04, .6], opt: { name: 'FBRA' }, label: 'Reset', sub: 'FBRA · clearing document',
      about: 'Resetting takes the clearing off every line of the clearing. For a payment it then asks: only reset, or reset and reverse.' },
    { id: 'fb08', part: 'gate', at: [3.12, .6], opt: { name: 'FB08' }, label: 'Reverse', sub: 'FB08 · reason · STBLG',
      about: 'FB08 reverses documents, and will not touch one while a line of it is cleared. The reversal is a mirror document; both headers name each other.' },
    { id: 'fbr2', part: 'monitor', at: [5.2, .6], opt: { screens: 3, alertAt: 2 }, label: 'Post again', sub: 'FBR2 · post with reference',
      about: 'Post with reference takes a posted document as the template for a new one. It also produces duplicates, and SAP knows it.' },
    { id: 'exc', part: 'bin', at: [-4.3, -2.3], opt: { name: 'EXCEPTIONS' }, label: 'Exceptions', sub: 'proposal · red status',
      about: 'Items the run considered and could not pay. The usual reasons: a payment block, no payment method in common with the run, or no bank details.' },
    { id: 'bank', part: 'tower', at: [-.35, -2.3], opt: { name: 'BANK' }, label: 'Bank', sub: 'key 50 · what leaves the bank',
      about: 'The credit side of every payment document. In the manual payment the bank account is my entry; in the run it comes from configuration.' },
    { id: 'wht', part: 'board', at: [3.6, -2.3], opt: { name: 'WITH_ITEM', rows: 3 }, label: 'WHT lines', sub: 'WITH_ITEM · WT_QBSHB',
      about: 'For a deduct-at-payment type the tax line is born on the payment document. The certificate and the monthly return are printed from these lines.' }
  ],
  tracks: [
    { id: 'hand', kind: 'belt', via: ['open', 'f53', 'clr'] },
    { id: 'run', kind: 'gantry', via: ['open', 'clr'], opt: { side: 1, off: 1.6, height: 3, grip: .34 } },
    { id: 'undo', kind: 'rail', via: ['clr', 'fbra', 'fb08', 'fbr2'] },
    { id: 'again', kind: 'amr', via: ['fbra', [1.84, 1.7], [-6, 1.7], 'open'] },
    { id: 'back', kind: 'air', via: ['fb08', 'fbra'] }
  ],
  scenarios: [
    {
      id: 'wht', name: 'F-53 · tax at the payment',
      blurb: 'Gross 107,000.00 is cleared, 104,000.00 leaves the bank, 3,000.00 is withheld.',
      token: { part: 'ticket', label: '1900000412', opt: { state: 'open' } },
      steps: [
        { at: 'open', act: 'enqueue', level: 0, code: [1, 3], say: 'Invoice 1900000412, vendor 1000241: 100,000.00 plus 7% VAT, gross 107,000.00.' },
        { at: 'f53', act: 'test', level: 1, code: [7, 7], say: 'F-53, each invoice paid alone, so the tax can be checked per document.' },
        { at: 'clr', act: 'approve', level: 2, code: [4, 4], set: { state: 'closed' }, say: 'Key 25, vendor 107,000.00: the gross clears the invoice in full.' },
        { at: 'clr', act: 'approve', level: 2, code: [5, 5], say: 'Key 50, bank 104,000.00-: what leaves the bank.',
          emit: [{ token: 'crate', to: 'bank', kind: 'air', label: '104,000.00-' }] },
        { at: 'clr', act: 'approve', level: 2, code: [6, 8], say: 'Key 50, WHT payable 3,000.00-: 3% of the base, not of the gross. Born here.',
          emit: [{ token: 'doc', to: 'wht', kind: 'air', label: 'S3 · 3,000.00-' }] },
        { at: 'clr', act: 'rest', level: 2, code: [9, 9], say: '107,000.00 on each side. Balance alone proves nothing about the base.' }
      ],
      code: { lang: 'posting', title: 'F-53 · withholding tax deducted at payment', lines: [
        'FB03  Display Document: Data Entry View',
        'Document 1500000207   TH01   2026   Type KZ',
        'Posting Date 16.11.2026   Currency THB',
        '  25  1000241 Vendor         107,000.00',
        '  50  1110100 Bank           104,000.00-',
        '  50  2160100 WHT payable      3,000.00-',
        'Type W2, deducted at payment, code S3',
        'Base 100,000.00 x 3% = 3,000.00',
        'Gross 107,000.00 - 3,000.00 = 104,000.00 to the bank'
      ] },
      result: { title: 'The payment, line by line', head: ['PK', 'Account', 'Amount', 'Note'], rows: [
        ['25', '1000241 Vendor', '107,000.00', 'the gross: clears invoice 1900000412 in full'],
        ['50', '1110100 Bank', '104,000.00-', 'what leaves the bank'],
        ['50', '2160100 WHT payable', '3,000.00-', '3% of the 100,000.00 base, not of the gross']
      ], note: 'Balanced at 107,000.00. The 3,000.00 is now owed to the tax office, and the vendor is owed a certificate for it.' }
    },
    {
      id: 'f53', name: 'F-53 · three clicks, 0.00',
      blurb: 'One invoice of 1,070.00, and Not assigned shows 5,317,390.25.',
      token: { part: 'ticket', label: '1900000406', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['open', 'f53', 'clr'], yaw: .42, pitch: .54, fit: .72 },
      steps: [
        { at: 'open', act: 'enqueue', level: 0, code: [1, 4], say: 'F-53, vendor 1000234, bank 1110100, amount 1,070.00. 216 items were selected.' },
        { at: 'f53', act: 'fail', level: 1, code: [5, 6], say: 'Every open item arrived active: Assigned 5,318,460.25-, Not assigned 5,317,390.25.' },
        { at: 'f53', act: 'retest', level: 1, code: [7, 10], say: 'Select All, Deactivate Items, then Amount: SAP activates what adds up. 0.00.' },
        { at: 'f53', act: 'test', level: 1, code: [11, 13], say: 'Simulate, not Post: key 50, bank 1,070.00-. Debits equal credits.' },
        { at: 'f53', act: 'rest', level: 0, code: [14, 14], say: 'Shift+F3 and Yes. After the exit the invoice is still an open item in FBL1N.',
          emit: [{ token: 'ticket', to: 'open', kind: 'air', label: 'still open' }] }
      ],
      code: { lang: 'text', title: 'F-53 · process open items', lines: [
        'F-53  Post Outgoing Payments: Header Data',
        'Type KZ   Company Code TH01   Posting Date 16.11.2026',
        'Bank 1110100   Amount 1,070.00   Reference TRF-161126',
        'Account 1000234   216 items were selected',
        'Amount entered 1,070.00-   Assigned 5,318,460.25-',
        'Not assigned 5,317,390.25',
        'Select All, then Deactivate Items',
        '  Assigned 0.00   Not assigned 1,070.00-',
        'Amount',
        '  Assigned 1,070.00-   Not assigned 0.00',
        'Simulate',
        '  001  50  1110100 Bank   1,070.00-',
        '  D 1,070.00   C 1,070.00',
        'Shift+F3, Yes: nothing is saved'
      ] },
      result: { title: 'Assigned against the payment', head: ['Moment', 'Amount entered', 'Assigned', 'Not assigned'], rows: [
        ['On arrival, 216 items active', '1,070.00-', '5,318,460.25-', '5,317,390.25'],
        ['After Select All, then Deactivate Items', '1,070.00-', '0.00', '1,070.00-'],
        ['After Amount', '1,070.00-', '1,070.00-', '0.00']
      ], note: 'Not assigned 0.00 satisfies the arithmetic. Check that the active item is the invoice you mean to pay.' }
    },
    {
      id: 'f110', name: 'F110 · by rule',
      blurb: 'One payment run reads the due open items once and produces seven things.',
      token: { part: 'ticket', label: 'PAY01', opt: { state: 'open' } },
      steps: [
        { at: 'open', act: 'enqueue', level: 0, code: [1, 5], say: 'Run 16.11.2026 / PAY01. Docs entered up to is the entry date, BKPF-CPUDT.' },
        { at: 'open', act: 'stuck', level: 0, code: [6, 8], say: 'The proposal: one row per payment, one per exception. Read it before the run.',
          emit: [{ token: 'ticket', to: 'exc', kind: 'air', label: 'exception' }] },
        { at: 'clr', act: 'approve', level: 2, code: [9, 10], set: { state: 'closed' }, say: 'The payment run posts one document per payment. Its number lands in AUGBL.' },
        { at: 'clr', act: 'approve', level: 2, code: [10, 10], say: 'Bank postings: key 50, the account chosen by the program, not typed.',
          emit: [{ token: 'crate', to: 'bank', kind: 'air', label: 'PK 50' }] },
        { at: 'clr', act: 'approve', level: 2, code: [10, 10], say: 'Withholding tax at payment: WITH_ITEM, only for a deduct-at-payment type.',
          emit: [{ token: 'doc', to: 'wht', kind: 'air', label: 'WITH_ITEM' }] },
        { at: 'clr', act: 'rest', level: 2, code: [11, 12], say: 'Last move: the payment medium, RFFOEDI1, and the advice, RFFOAVIS_FPAYM.',
          emit: [{ token: 'packet', to: 'bank', kind: 'air', label: 'RFFOEDI1' }] }
      ],
      code: { lang: 'text', title: 'F110 · the run in six moves', lines: [
        'F110  Automatic Payment Transactions',
        '1  Enter the run date and an identification',
        '     Run Date 16.11.2026   Identification PAY01',
        '2  Maintain the parameters and the additional log, save',
        '     Docs entered up to = BKPF-CPUDT, not BKPF-BUDAT',
        '3  Schedule the proposal',
        '4  Read the proposal and the exception list',
        '     block or release items',
        '5  Schedule the payment run',
        '     BKPF, REGUH, REGUP   BSEG-AUGBL, AUGDT   WITH_ITEM',
        '6  Create the payment medium and the payment advice',
        '     RFFOEDI1   RFFOAVIS_FPAYM'
      ] },
      result: { title: 'Seven outputs, and where each is proven', head: ['Output', 'Where I look'], rows: [
        ['Payment documents', 'FB03 · BKPF, REGUH with one row per payment'],
        ['Cleared items', 'FBL1N, column Clrng doc. · BSEG-AUGBL, AUGDT'],
        ['Bank postings', 'FB03, the line with posting key 50'],
        ['Withholding tax at payment', 'FB03 on the payment, button Withholding Tax'],
        ['Exception list', 'Display Proposal, rows with the red status'],
        ['Payment medium and advice', 'tab Printout/data medium · RFFOEDI1, RFFOAVIS_FPAYM']
      ], note: 'Until the payment run starts the proposal is a draft: an item can still be blocked or released.' }
    },
    {
      id: 'f04', name: 'F-04 · the wrong type',
      blurb: 'The general function behind F-53. Its risk is the wrong document type.',
      token: { part: 'ticket', label: '1900000418', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['open', 'f53', 'clr'], yaw: .15, pitch: .5, fit: .72 },
      steps: [
        { at: 'open', act: 'enqueue', level: 0, code: [1, 2], say: 'F-04, Post with Clearing, for one invoice of 1,070.00. It opens with type SA.' },
        { at: 'f53', act: 'fail', level: 1, code: [3, 4], say: 'An error: Account type K is not defined for document type SA. Restart with KZ.' },
        { at: 'f53', act: 'fail', level: 1, code: [5, 8], say: 'A double-click on 1900000418 and a popup: 1 items have not been activated.' },
        { at: 'f53', act: 'retest', level: 1, code: [9, 11], say: 'Amount: Not assigned 0.00. The search passed over it and took another invoice.' },
        { at: 'f53', act: 'rest', level: 1, code: [12, 12], say: 'What is inconsistent is not confirmed: FB03 on both, Withholding Tax data.' }
      ],
      code: { lang: 'text', title: 'F-04 · Post with Clearing', lines: [
        'F-04  Post with Clearing: Header Data',
        'Type SA   Company Code TH01',
        'E  Account type K is not defined for document type SA',
        'Restart with Type KZ',
        'Select All, Deactivate Items, double-click 1900000418',
        'Information',
        '  1 items have not been activated due to inconsistent',
        '  withholding tax info',
        'Assigned 0.00',
        'Amount',
        '  Assigned 1,070.00-   Not assigned 0.00',
        'Open: FB03 on both invoices, Withholding Tax data'
      ] },
      result: { title: 'Three ways to clear a payable', head: ['Transaction', 'What it is for', 'Risk'], rows: [
        ['F-53 · one vendor, by hand', 'A payment outside the cycle, or one already made at the bank', 'the wrong item'],
        ['F-04 · anything with clearing', 'Pay, receive, or net a payable against a receivable without cash', 'the wrong document type'],
        ['F110 · many vendors, by rule', 'The system chooses by due date, payment method and payment block', 'a button that executes']
      ], note: 'Not assigned 0.00 means Assigned equals Amount entered. It does not say which invoice was taken.' }
    },
    {
      id: 'undo', name: 'Undoing has an order',
      blurb: 'FB08 will not touch a document while a line of it is cleared.',
      token: { part: 'ticket', label: '1900000377', opt: { state: 'closed' } },
      stream: { count: 0 },
      camera: { at: ['clr', 'fbra', 'fb08', 'fbr2'], yaw: .22, pitch: .5, fit: .74 },
      steps: [
        { at: 'clr', act: 'approve', level: 2, code: [1, 4], say: 'Invoice 1900000377, 1,070.00, already cleared by payment 1500000198.' },
        { at: 'fb08', act: 'freeze', level: 2, code: [7, 7], say: 'FB08 first, because that is where I started. The vendor line is cleared: no.' },
        { at: 'fbra', act: 'import', level: 3, code: [5, 6], set: { state: 'open' }, say: 'FBRA wants the clearing document, 1500000198, not the invoice. Reset and reverse.' },
        { at: 'fb08', act: 'open', level: 4, code: [7, 10], set: { state: 'fixed' }, say: 'Now FB08, reason 01: key 22 vendor 1,070.00. Every line flips, the tax line too.' },
        { at: 'fbr2', act: 'alert', level: 5, code: [11, 13], set: { state: 'new' }, say: 'Post the correct one. FBR2 copies a posted document, and warns of a duplicate.' },
        { at: 'fbr2', act: 'clear', level: 5, code: [12, 13], say: 'Enter is an answer. I open the number it names in FB03 before I give it.' }
      ],
      code: { lang: 'text', title: 'Reset the clearing first, then reverse', lines: [
        'FB03   look first',
        'FBL1N  find the clearing document, column Clrng doc.',
        '       1900000377  KR  13.05.2026  1,070.00-  1500000198',
        '       1500000198  KZ  13.05.2026  1,070.00   1500000198',
        'FBRA   Clearing Document 1500000198   TH01   2026',
        '       only reset, or reset and reverse',
        'FB08   Document 1900000377   Reversal Reason 01',
        '  22  1000234 Vendor               1,070.00',
        '  50  6100100 Consulting expense   1,000.00-',
        '  50  1540100 Input VAT               70.00-',
        'FBR2   Reference 1900000388   TH01   2026',
        'W  Check whether document has already been entered',
        '   under number TH01 1900000391 2026'
      ] },
      result: { title: 'The states of one vendor line', head: ['State', 'What changed in the data', 'Where I look to prove it'], rows: [
        ['Open', 'Vendor line, posting key 31, no clearing document', 'FBL1N open items · BSEG-AUGBL empty'],
        ['Cleared', 'Clearing document and clearing date on the line', 'FBL1N cleared items, column Clrng doc.'],
        ['Open again', 'Clearing data removed from every line of the clearing', 'FBRA, button Items · FBL1N open items'],
        ['Reversed', 'A mirror document; both headers name each other', 'FB03, Reversal Document · BKPF-STBLG, STGRD']
      ], note: 'Display only: Post in FB08 and Reset cleared items in FBRA were not pressed. The order is the system\'s.' }
    },
    {
      id: 'reset', name: 'Reset only: open again',
      blurb: 'Reset takes the clearing off. The cash stays posted and the invoice is unpaid.',
      token: { part: 'ticket', label: '1900000377', opt: { state: 'closed' } },
      stream: { count: 0 },
      steps: [
        { at: 'clr', act: 'approve', level: 2, code: [1, 5], say: 'Payment 1500000198 is the clearing document of both lines: invoice and payment.' },
        { at: 'fbra', act: 'import', level: 3, code: [6, 7], set: { state: 'open' }, say: 'Only reset: the clearing data comes off, and both items are open again.' },
        { at: 'open', act: 'enqueue', level: 3, code: [7, 7], say: 'Back in FBL1N open items: key 31, BSEG-AUGBL empty.' },
        { at: 'open', act: 'stuck', level: 3, code: [8, 8], say: 'Cash posted, invoice unpaid. Reset and reverse takes the payment back as well.' }
      ],
      code: { lang: 'text', title: 'FBRA · reset, or reset and reverse', lines: [
        'FBRA  Reset Cleared Items',
        'Clearing Document 1500000198   TH01   2026',
        'Items',
        '  1900000377  KR  13.05.2026  1,070.00-  1500000198',
        '  1500000198  KZ  13.05.2026  1,070.00   1500000198',
        'Reset cleared items',
        '  only reset          both items are open again',
        '  reset and reverse   the payment document goes back too',
        'Three limits, from SAP notes, not my own screen',
        '  exchange-rate difference: reset and reverse only',
        '  no line items of its own: reset only',
        '  withholding tax lines can restrict the reset'
      ] },
      result: { title: 'Reset, or reset and reverse', head: ['Choice', 'What it does', 'What is left'], rows: [
        ['Only reset', 'Removes the clearing data', 'Both items open: the cash posted, the invoice unpaid'],
        ['Reset and reverse', 'Takes the payment document back in the same step', 'Then FB08 can reverse the invoice']
      ], note: 'The field remembers: after FB08 it held the invoice number. The right number comes from FBL1N, column Clrng doc.' }
    }
  ]
});
