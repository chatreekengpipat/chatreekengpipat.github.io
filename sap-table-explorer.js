/* ============================================================
   sap-table-explorer.js · SE16N-style table search simulator.
   Vanilla, no dependencies, nothing fetched, nothing stored.

   1. Dictionary   table and field definitions (standard SAP names)
   2. Data         one synthetic data set, generated from a short list
                   of business events so every join holds and every
                   document balances in three currencies
   3. Relations    "follow the key" joins between tables
   4. Engine       selection, operators, access check, SELECT text
   5. Interface    picker, selection screen, result list, trail
   6. Map          relationship diagram
   7. Missions     guided tasks that check the visitor's own query

   Everything in the data set is invented. No client system,
   configuration value or document is reproduced here.
   ============================================================ */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------
     1. DICTIONARY
     Field line:  [*]NAME|type|Label      * marks a key field
     Types: C4 char · A alpha-converted char 10 · N3 numc · D date
            G inverted date · $W $H $K $O amount in document / local /
            group / third currency · R rate · Q quantity · F decimal
            I integer · U currency key · M unit · L language · X raw
     The client field (MANDT, RCLNT) is left out: one client.
     ------------------------------------------------------------ */
  var TABLES = {}, ORDER = [];
  var LBL = {
    BUKRS: 'Company Code', BELNR: 'Document Number', GJAHR: 'Fiscal Year', BUZEI: 'Line Item',
    BLART: 'Document Type', BLDAT: 'Document Date', BUDAT: 'Posting Date', MONAT: 'Posting Period',
    CPUDT: 'Entry Date', USNAM: 'User Name', TCODE: 'Transaction Code', XBLNR: 'Reference',
    WAERS: 'Currency', KURSF: 'Exchange Rate', BSCHL: 'Posting Key', KOART: 'Account Type',
    SHKZG: 'Debit/Credit Ind.', HKONT: 'G/L Account', LIFNR: 'Supplier', KUNNR: 'Customer',
    MWSKZ: 'Tax Code', KTOSL: 'Transaction Key', KOSTL: 'Cost Center', PRCTR: 'Profit Center',
    BUPLA: 'Business Place', ZTERM: 'Terms of Payment', ZFBDT: 'Baseline Date', ZUONR: 'Assignment',
    SGTXT: 'Item Text', AUGBL: 'Clearing Document', AUGDT: 'Clearing Date', EBELN: 'Purchasing Document',
    EBELP: 'Purchasing Doc. Item', WRBTR: 'Amount in Doc. Currency', DMBTR: 'Amount in Local Currency',
    UMSKS: 'Special G/L Trans. Type', UMSKZ: 'Special G/L Indicator', WITHT: 'Withholding Tax Type',
    WT_WITHCD: 'Withholding Tax Code', LAND1: 'Country', NAME1: 'Name', ORT01: 'City', SPRAS: 'Language',
    KTOPL: 'Chart of Accounts', SAKNR: 'G/L Account', KOKRS: 'Controlling Area', DATBI: 'Valid To',
    DATAB: 'Valid From', KALSM: 'Tax Procedure', KSCHL: 'Condition Type', KAPPL: 'Application',
    KNUMH: 'Condition Record No.', SEGMENT: 'Segment', ERDAT: 'Created On', ERNAM: 'Created By',
    STCD3: 'Tax Number 3', STCEG: 'VAT Registration No.', XCPDK: 'One-Time Account', LOEVM: 'Deletion Flag',
    SPERR: 'Posting Block', AKONT: 'Reconciliation Account', ZWELS: 'Payment Methods', WERKS: 'Plant',
    VBELN: 'Billing Document', PARTNER_GUID: 'Business Partner GUID', KTEXT: 'Name', LTEXT: 'Description',
    VERAK: 'Person Responsible', TEXT40: 'Description'
  };
  var DTYPE = { A: 'CHAR 10', D: 'DATS 8', G: 'CHAR 8', $: 'CURR', R: 'DEC', Q: 'QUAN', F: 'DEC', I: 'DEC', U: 'CUKY 5', M: 'UNIT 3', L: 'LANG 1', X: 'RAW 16' };

  function T(id, cat, d, spec, o) {
    var t = { id: id, cat: cat, d: d, f: [], by: {}, keys: [], rows: [] };
    spec.trim().split(/\n/).forEach(function (line) {
      var p = line.trim().split('|'), n = p[0], key = n.charAt(0) === '*';
      if (key) n = n.slice(1);
      var kind = p[1].charAt(0), arg = p[1].slice(1);
      var fd = { n: n, l: p[2] || LBL[n] || n, k: key, kind: kind, arg: arg,
        dt: kind === 'C' ? 'CHAR' + (arg ? ' ' + arg : '') : kind === 'N' ? 'NUMC ' + arg : DTYPE[kind],
        num: '$RQFI'.indexOf(kind) >= 0 };
      t.f.push(fd); t.by[n] = fd; if (key) t.keys.push(n);
    });
    for (var k in o) t[k] = o[k];
    t.def = t.def ? t.def.split(' ') : t.f.map(function (f) { return f.n; });
    t.sel = t.sel ? t.sel.split(' ') : t.keys.slice(0, 4);
    TABLES[id] = t; ORDER.push(id);
  }

  /* ---- transactional ---- */
  T('BKPF', 'T', 'Accounting document header', [
    '*BUKRS|C4', '*BELNR|A', '*GJAHR|N4', 'BLART|C2', 'BLDAT|D', 'BUDAT|D', 'MONAT|N2', 'CPUDT|D', 'USNAM|C12', 'TCODE|C20',
    'XBLNR|C16', 'BKTXT|C25|Document Header Text', 'WAERS|U', 'KURSF|R', 'WWERT|D|Translation Date', 'HWAER|U|Local Currency',
    'HWAE2|U|Local Currency 2', 'HWAE3|U|Local Currency 3', 'AWTYP|C5|Reference Procedure', 'AWKEY|C20|Object Key', 'STBLG|A|Reversed With'
  ].join('\n'), { big: 1, def: 'BUKRS BELNR GJAHR BLART BUDAT BLDAT XBLNR WAERS KURSF USNAM TCODE AWTYP AWKEY',
    note: 'One row per document. Every other document table repeats this key.' });

  T('BSEG', 'T', 'Accounting document line items (entry view)', [
    '*BUKRS|C4', '*BELNR|A', '*GJAHR|N4', '*BUZEI|N3', 'BSCHL|C2', 'KOART|C1', 'SHKZG|C1', 'HKONT|A', 'LIFNR|A', 'KUNNR|A',
    'WRBTR|$W', 'DMBTR|$H', 'DMBE2|$K|Amount in Local Currency 2', 'DMBE3|$O|Amount in Local Currency 3', 'MWSKZ|C2', 'KTOSL|C3',
    'KOSTL|A', 'PRCTR|A', 'BUPLA|C4', 'ZTERM|C4', 'ZFBDT|D', 'ZUONR|C18', 'SGTXT|C50', 'AUGBL|A', 'AUGDT|D', 'EBELN|A', 'EBELP|N5'
  ].join('\n'), { big: 1, def: 'BUKRS BELNR GJAHR BUZEI BSCHL KOART SHKZG HKONT MWSKZ KTOSL WRBTR DMBTR LIFNR KUNNR KOSTL AUGBL',
    note: 'Amounts are stored unsigned: SHKZG carries the sign (S debit, H credit). The currency is on the header.' });

  T('ACDOCA', 'T', 'Universal journal entry line items', [
    '*RLDNR|C2|Ledger', '*RBUKRS|C4|Company Code', '*GJAHR|N4', '*BELNR|A', '*DOCLN|C6|Line Item (Ledger)', 'RYEAR|N4|G/L Fiscal Year',
    'POPER|N3|Posting Period', 'BUDAT|D', 'BLDAT|D', 'BLART|C2', 'BUZEI|N3|Line Item (Entry View)', 'BSCHL|C2', 'KOART|C1',
    'RACCT|A|Account Number', 'GLACCOUNT_TYPE|C1|G/L Account Type', 'DRCRK|C1|Debit/Credit Ind.', 'RWCUR|U|Transaction Currency',
    'WSL|$W|Amount in Transaction Currency', 'RHCUR|U|Company Code Currency', 'HSL|$H|Amount in Company Code Currency',
    'RKCUR|U|Global Currency', 'KSL|$K|Amount in Global Currency', 'ROCUR|U|Freely Defined Currency 1',
    'OSL|$O|Amount in Freely Defined Currency 1', 'RCNTR|A|Cost Center', 'PRCTR|A', 'SEGMENT|C10', 'LIFNR|A', 'KUNNR|A',
    'MWSKZ|C2', 'KTOSL|C3', 'KTOPL|C4', 'SGTXT|C50', 'AUGBL|A', 'AUGDT|D'
  ].join('\n'), { big: 1, sel: 'RLDNR RBUKRS BELNR GJAHR',
    def: 'RLDNR RBUKRS GJAHR BELNR DOCLN BUZEI RACCT DRCRK WSL RWCUR HSL RHCUR KSL RKCUR OSL ROCUR PRCTR SEGMENT KTOSL',
    note: 'Amounts are signed and kept once per ledger. Each currency column sums to zero per document and ledger.' });

  T('BSET', 'T', 'Tax data of the document', [
    '*BUKRS|C4', '*BELNR|A', '*GJAHR|N4', '*BUZEI|N3', 'MWSKZ|C2', 'KTOSL|C3', 'KSCHL|C4', 'SHKZG|C1', 'HKONT|A',
    'HWBAS|$H|Tax Base in Local Currency', 'FWBAS|$W|Tax Base in Doc. Currency', 'HWSTE|$H|Tax Amount in Local Currency',
    'FWSTE|$W|Tax Amount in Doc. Currency', 'BUPLA|C4'
  ].join('\n'), { big: 1, sel: 'BUKRS BELNR GJAHR',
    note: 'One row per tax code and transaction key. BUZEI counts the tax rows here; it is not the BSEG line number.' });

  T('WITH_ITEM', 'T', 'Withholding tax data per line item', [
    '*BUKRS|C4', '*BELNR|A', '*GJAHR|N4', '*BUZEI|N3', '*WITHT|C2', 'WT_WITHCD|C2', 'WT_ACCO|A|Supplier/Customer Account', 'KOART|C1',
    'WT_QSSHH|$H|W/Tax Base in Local Currency', 'WT_QSSHB|$W|W/Tax Base in Doc. Currency',
    'WT_QBSHH|$H|W/Tax Amount in Local Currency', 'WT_QBSHB|$W|W/Tax Amount in Doc. Currency', 'CTNUMBER|C10|Certificate Number'
  ].join('\n'), { big: 1, sel: 'BUKRS BELNR GJAHR',
    note: 'BUZEI is the supplier line. A type that withholds at payment leaves base and 0.00 tax on the invoice row.' });

  var OI = [
    '*UMSKS|C1', '*UMSKZ|C1', '*AUGDT|D', '*AUGBL|A', '*ZUONR|C18', '*GJAHR|N4', '*BELNR|A', '*BUZEI|N3', 'BUDAT|D', 'BLDAT|D',
    'WAERS|U', 'XBLNR|C16', 'BLART|C2', 'MONAT|N2', 'BSCHL|C2', 'SHKZG|C1', 'MWSKZ|C2', 'DMBTR|$H', 'WRBTR|$W', 'SGTXT|C50',
    'ZFBDT|D', 'ZTERM|C4', 'HKONT|A'
  ].join('\n');
  function oiTable(id, d, partner, note) {
    T(id, 'T', d, '*BUKRS|C4\n*' + partner + '|A\n' + OI, { big: 1, view: 1, sel: 'BUKRS ' + partner + ' BELNR',
      def: 'BUKRS ' + partner + ' BELNR GJAHR BUZEI BLART BUDAT SHKZG WRBTR WAERS DMBTR ZFBDT AUGBL AUGDT XBLNR', note: note });
  }
  oiTable('BSIK', 'Supplier open items', 'LIFNR', 'Compatibility view in S/4HANA: readable as before, nothing writes to it. The key starts with BUKRS + LIFNR.');
  oiTable('BSAK', 'Supplier cleared items', 'LIFNR', 'AUGBL is the clearing document. A payment clears its own supplier line as well: drop the row where BELNR = AUGBL.');
  oiTable('BSID', 'Customer open items', 'KUNNR', 'Compatibility view in S/4HANA. The key starts with BUKRS + KUNNR.');
  oiTable('BSAD', 'Customer cleared items', 'KUNNR', 'AUGBL is the incoming payment that cleared the invoice.');

  T('EKKO', 'T', 'Purchasing document header', [
    '*EBELN|A', 'BUKRS|C4', 'BSTYP|C1|Purch. Doc. Category', 'BSART|C4|Purchasing Doc. Type', 'LIFNR|A', 'EKORG|C4|Purch. Organization',
    'EKGRP|C3|Purchasing Group', 'BEDAT|D|Document Date', 'WAERS|U', 'ZTERM|C4', 'ERNAM|C12', 'AEDAT|D|Created On'
  ].join('\n'), { big: 1 });
  T('EKPO', 'T', 'Purchasing document item', [
    '*EBELN|A', '*EBELP|N5', 'TXZ01|C40|Short Text', 'MATKL|C9|Material Group', 'WERKS|C4', 'MENGE|Q|Order Quantity', 'MEINS|M|Order Unit',
    'NETPR|$W|Net Order Price', 'PEINH|I|Price Unit', 'NETWR|$W|Net Order Value', 'MWSKZ|C2', 'KNTTP|C1|Acct Assignment Cat.',
    'ELIKZ|C1|Delivery Completed', 'EREKZ|C1|Final Invoice'
  ].join('\n'), { big: 1 });
  T('EKBE', 'T', 'Purchase order history', [
    '*EBELN|A', '*EBELP|N5', '*ZEKKN|N2|Account Assignment No.', '*VGABE|C1|Transaction/Event Type', '*GJAHR|N4|Material Doc. Year',
    '*BELNR|A|Material/Invoice Document', '*BUZEI|N4|Item in Document', 'BEWTP|C1|PO History Category', 'BWART|C3|Movement Type',
    'BUDAT|D', 'MENGE|Q|Quantity', 'DMBTR|$H', 'WRBTR|$W', 'WAERS|U', 'SHKZG|C1', 'XBLNR|C16'
  ].join('\n'), { big: 1, sel: 'EBELN EBELP',
    note: 'The keyed way from a purchase order to what happened to it. VGABE 1 is a goods receipt, 2 an invoice receipt.' });
  T('RBKP', 'T', 'Logistics invoice header', [
    '*BELNR|A|Invoice Document No.', '*GJAHR|N4', 'BLART|C2', 'BLDAT|D', 'BUDAT|D', 'USNAM|C12', 'TCODE|C20', 'CPUDT|D', 'XBLNR|C16',
    'BUKRS|C4', 'LIFNR|A|Invoicing Party', 'WAERS|U', 'KURSF|R', 'RMWWR|$W|Gross Invoice Amount', 'WMWST1|$W|Tax Amount',
    'MWSKZ1|C2|Tax Code', 'ZTERM|C4', 'ZFBDT|D', 'RBSTAT|C1|Invoice Status', 'VGART|C2|Transaction Type'
  ].join('\n'), { big: 1, def: 'BELNR GJAHR BLART BUDAT XBLNR BUKRS LIFNR WAERS RMWWR WMWST1 MWSKZ1 RBSTAT TCODE',
    note: 'The invoice as logistics entered it. Its accounting document is found through BKPF-AWTYP = RMRP and AWKEY.' });
  T('RSEG', 'T', 'Logistics invoice item', [
    '*BELNR|A|Invoice Document No.', '*GJAHR|N4', '*BUZEI|N6|Invoice Item', 'EBELN|A', 'EBELP|N5', 'BUKRS|C4', 'WERKS|C4',
    'WRBTR|$W', 'SHKZG|C1', 'MWSKZ|C2', 'MENGE|Q|Quantity', 'BSTME|M|Order Unit'
  ].join('\n'), { big: 1 });
  T('VBRK', 'T', 'Billing document header', [
    '*VBELN|A', 'FKART|C4|Billing Type', 'VBTYP|C|SD Document Category', 'BUKRS|C4', 'VKORG|C4|Sales Organization',
    'VTWEG|C2|Distribution Channel', 'FKDAT|D|Billing Date', 'KUNRG|A|Payer', 'KUNAG|A|Sold-To Party', 'WAERK|U|SD Document Currency',
    'NETWR|$W|Net Value', 'MWSBK|$W|Tax Amount', 'KURRF|R|Exchange Rate (FI Postings)', 'ZTERM|C4', 'RFBSK|C1|Posting Status',
    'BELNR|A|Accounting Document', 'GJAHR|N4', 'ERNAM|C12', 'ERDAT|D'
  ].join('\n'), { big: 1, def: 'VBELN FKART BUKRS FKDAT KUNRG WAERK NETWR MWSBK RFBSK BELNR GJAHR',
    note: 'The billing document. BELNR and GJAHR point at the accounting document it created.' });
  T('VBRP', 'T', 'Billing document item', [
    '*VBELN|A', '*POSNR|N6|Billing Item', 'ARKTX|C40|Item Description', 'FKIMG|Q|Billed Quantity', 'VRKME|M|Sales Unit',
    'NETWR|$W|Net Value', 'MWSBP|$W|Tax Amount', 'WERKS|C4', 'PRCTR|A'
  ].join('\n'), { big: 1 });

  /* ---- master data ---- */
  T('LFA1', 'M', 'Supplier master, general data', [
    '*LIFNR|A', 'NAME1|C35', 'ORT01|C35', 'LAND1|C3', 'KTOKK|C4|Account Group', 'STCD3|C18', 'STCEG|C20', 'XCPDK|C1',
    'SPERR|C1|Central Posting Block', 'LOEVM|C1|Central Deletion Flag', 'ERDAT|D'
  ].join('\n'), { note: 'One row per supplier, valid in every company code.' });
  T('LFB1', 'M', 'Supplier master, company code data', [
    '*LIFNR|A', '*BUKRS|C4', 'AKONT|A', 'ZTERM|C4', 'ZWELS|C10', 'REPRF|C1|Check Double Invoice', 'QLAND|C3|Withholding Tax Country',
    'SPERR|C1', 'LOEVM|C1', 'ERDAT|D'
  ].join('\n'), { note: 'The key gains the company code: reconciliation account, terms and payment methods live here.' });
  T('LFBW', 'M', 'Supplier master, withholding tax types', [
    '*LIFNR|A', '*BUKRS|C4', '*WITHT|C2', 'WT_SUBJCT|C1|Subject to Withholding Tax', 'QSREC|C2|Recipient Type', 'WT_WITHCD|C2',
    'WT_EXNR|C|Exemption Certificate No.', 'WT_EXRT|F|Exemption Rate'
  ].join('\n'), { note: 'At posting, every liable type is copied from here into WITH_ITEM against the supplier line.' });
  T('KNA1', 'M', 'Customer master, general data', [
    '*KUNNR|A', 'NAME1|C35', 'ORT01|C35', 'LAND1|C3', 'KTOKD|C4|Account Group', 'STCD3|C18', 'STCEG|C20', 'XCPDK|C1',
    'SPERR|C1|Central Posting Block', 'LOEVM|C1|Central Deletion Flag', 'ERDAT|D'
  ].join('\n'), {});
  T('KNB1', 'M', 'Customer master, company code data', [
    '*KUNNR|A', '*BUKRS|C4', 'AKONT|A', 'ZTERM|C4', 'ZWELS|C10', 'SPERR|C1', 'LOEVM|C1', 'ERDAT|D'
  ].join('\n'), {});
  T('BUT000', 'M', 'Business partner, general data', [
    '*PARTNER|A|Business Partner', 'TYPE|C1|BP Category', 'BU_GROUP|C4|Grouping', 'BU_SORT1|C20|Search Term 1',
    'NAME_ORG1|C40|Name 1 (Organization)', 'NAME_LAST|C40|Last Name', 'NAME_FIRST|C40|First Name', 'XBLCK|C1|Central Block',
    'CRDAT|D|Created On', 'PARTNER_GUID|X'
  ].join('\n'), { note: 'The partner is the person or organisation. Supplier and customer are roles; the link tables prove which number belongs to which.' });
  T('CVI_VEND_LINK', 'M', 'Link: business partner to supplier', ['*PARTNER_GUID|X', 'VENDOR|A|Supplier'].join('\n'),
    { note: 'Partner and supplier numbers are often equal. Only this table proves it.' });
  T('CVI_CUST_LINK', 'M', 'Link: business partner to customer', ['*PARTNER_GUID|X', 'CUSTOMER|A|Customer'].join('\n'), {});
  T('SKA1', 'M', 'G/L account master, chart of accounts', [
    '*KTOPL|C4', '*SAKNR|A', 'XBILK|C1|Balance Sheet Account', 'GLACCOUNT_TYPE|C1|G/L Account Type', 'KTOKS|C4|Account Group',
    'XSPEB|C1|Blocked for Posting'
  ].join('\n'), {});
  T('SKB1', 'M', 'G/L account master, company code', [
    '*BUKRS|C4', '*SAKNR|A', 'WAERS|U|Account Currency', 'MWSKZ|C2|Tax Category', 'MITKZ|C1|Recon. Account for Acct Type',
    'XOPVW|C1|Open Item Management', 'FSTAG|C4|Field Status Group', 'XINTB|C1|Post Automatically Only'
  ].join('\n'), {});
  T('SKAT', 'M', 'G/L account texts', ['*SPRAS|L', '*KTOPL|C4', '*SAKNR|A', 'TXT20|C20|Short Text', 'TXT50|C50|Long Text'].join('\n'),
    { note: 'A text table: the key of the main table plus the language.' });
  T('CSKS', 'M', 'Cost center master', [
    '*KOKRS|C4', '*KOSTL|A', '*DATBI|D', 'DATAB|D', 'BUKRS|C4', 'KOSAR|C1|Cost Center Category', 'VERAK|C20', 'PRCTR|A', 'WAERS|U'
  ].join('\n'), { note: 'Time-dependent: DATBI is part of the key. An expense line inherits its profit center from here.' });
  T('CSKT', 'M', 'Cost center texts', ['*SPRAS|L', '*KOKRS|C4', '*KOSTL|A', '*DATBI|D', 'KTEXT|C20', 'LTEXT|C40'].join('\n'), {});
  T('CEPC', 'M', 'Profit center master', [
    '*PRCTR|A', '*DATBI|D', '*KOKRS|C4', 'DATAB|D', 'SEGMENT|C10', 'VERAK|C20', 'KHINR|C12|Profit Center Group'
  ].join('\n'), { note: 'The last hop from a ledger line to its segment.' });
  T('CEPCT', 'M', 'Profit center texts', ['*SPRAS|L', '*PRCTR|A', '*DATBI|D', '*KOKRS|C4', 'KTEXT|C20', 'LTEXT|C40'].join('\n'), {});

  /* ---- configuration ---- */
  T('T001', 'C', 'Company codes', [
    '*BUKRS|C4', 'BUTXT|C25|Company Name', 'ORT01|C25', 'LAND1|C3', 'WAERS|U', 'SPRAS|L', 'KTOPL|C4', 'PERIV|C2|Fiscal Year Variant'
  ].join('\n'), { note: 'Small and needed on almost every trace: currency, country and chart of accounts.' });
  T('T003', 'C', 'Document types', ['*BLART|C2', 'NUMKR|C2|Number Range', 'STBLA|C2|Reverse Document Type'].join('\n'), {});
  T('T003T', 'C', 'Document type texts', ['*SPRAS|L', '*BLART|C2', 'LTEXT|C20'].join('\n'), {});
  T('T005', 'C', 'Countries', ['*LAND1|C3', 'INTCA|C2|ISO Code', 'KALSM|C6', 'WAERS|U|Country Currency'].join('\n'),
    { note: 'The country of the company code decides the tax procedure.' });
  T('T007A', 'C', 'Tax codes', ['*KALSM|C6', '*MWSKZ|C2', 'MWART|C1|Tax Type', 'ZMWSK|C2|Target Tax Code'].join('\n'),
    { note: 'A tax code belongs to a procedure, not to a company code. MWART: V input tax, A output tax. The rate is not here.' });
  T('T007S', 'C', 'Tax code texts', ['*SPRAS|L', '*KALSM|C6', '*MWSKZ|C2', 'TEXT1|C50|Description'].join('\n'), {});
  T('A003', 'C', 'Tax condition table: finds the rate record', [
    '*KAPPL|C2', '*KSCHL|C4', '*ALAND|C3|Departure Country', '*MWSKZ|C2', 'KNUMH|C10'
  ].join('\n'), { sel: 'KAPPL ALAND MWSKZ', note: 'The answer is a pointer, not a rate: KNUMH is the key of KONP.' });
  T('KONP', 'C', 'Condition record item: the rate', [
    '*KNUMH|C10', '*KOPOS|N2|Sequential No.', 'KAPPL|C2', 'KSCHL|C4', 'KBETR|F|Rate (stored times ten)', 'KONWA|C5|Rate Unit',
    'LOEVM_KO|C1|Deletion Indicator'
  ].join('\n'), { note: 'Tax rates are stored times ten: 70.00 means 7%.' });
  T('T030K', 'C', 'Tax account determination', [
    '*KTOPL|C4', '*KTOSL|C3', '*MWSKZ|C2', 'KONTS|A|G/L Account (Debit)', 'KONTH|A|G/L Account (Credit)'
  ].join('\n'), { note: 'The account on a tax line must equal KONTS or KONTH for its chart, key and tax code.' });
  T('T059P', 'C', 'Withholding tax types', ['*LAND1|C3', '*WITHT|C2', 'WT_POSTM|C1|Posting Time'].join('\n'),
    { note: 'WT_POSTM decides which document carries the tax: 1 at invoice, 2 at payment.' });
  T('T059U', 'C', 'Withholding tax type texts', ['*SPRAS|L', '*LAND1|C3', '*WITHT|C2', 'TEXT40|C40'].join('\n'), {});
  T('T059Z', 'C', 'Withholding tax codes', [
    '*LAND1|C3', '*WITHT|C2', '*WT_WITHCD|C2', 'QSATZ|F|Withholding Tax Rate', 'QPROZ|F|Percentage Subject to Tax', 'WT_POSIN|C1|Posting Indicator'
  ].join('\n'), { note: 'A rate line inside a type. The full key returns exactly one row.' });
  T('T059ZT', 'C', 'Withholding tax code texts', ['*SPRAS|L', '*LAND1|C3', '*WITHT|C2', '*WT_WITHCD|C2', 'TEXT40|C40'].join('\n'), {});
  T('TCURR', 'C', 'Exchange rates', [
    '*KURST|C4|Exchange Rate Type', '*FCURR|U|From Currency', '*TCURR|U|To Currency', '*GDATU|G|Valid From', 'UKURS|R|Exchange Rate',
    'FFACT|I|Ratio (From)', 'TFACT|I|Ratio (To)'
  ].join('\n'), { note: 'GDATU is stored inverted (99999999 minus the date), so the newest rate sorts first. SE16N converts it on screen.' });
  T('TBSL', 'C', 'Posting keys', ['*BSCHL|C2', 'SHKZG|C1', 'KOART|C1', 'XSONU|C1|Special G/L', 'STBSL|C2|Reversal Posting Key'].join('\n'),
    { note: 'The posting key fixes account type and debit or credit together.' });

  /* ------------------------------------------------------------
     2. DATA
     Money is held in thousandths while the documents are built,
     so OMR (three decimals) and rounding stay exact.
     ------------------------------------------------------------ */
  var YEAR = '2026', KTOPL = 'YCOA', KOKRS = 'A000', LC2 = 'USD', LC3 = 'EUR';
  var DEC = { THB: 2, USD: 2, EUR: 2, OMR: 3 };
  var CCS = {
    TH01: { cur: 'THB', land: 'TH', kalsm: 'TAXTH', name: 'Sample Company (Thailand)', city: 'Bangkok', bupla: '0001', plant: 'TH10' },
    OM01: { cur: 'OMR', land: 'OM', kalsm: 'TAXOM', name: 'Sample Company (Oman)', city: 'Muscat', bupla: '', plant: 'OM10' }
  };
  function add(id, row) { TABLES[id].rows.push(row); return row; }

  /* exchange rates, direct quotation: 1 FCURR = UKURS TCURR */
  var RATE_DATES = ['20260101', '20260401', '20260701', '20261001', '20270101'];
  var RATE_SET = {
    'USD>THB': [35.1, 36.4, 36.9, 36.5, 36.2], 'EUR>THB': [38.2, 39.6, 40.3, 39.9, 39.4],
    'USD>OMR': [0.3845, 0.3845, 0.3845, 0.3845, 0.3845], 'EUR>OMR': [0.419, 0.423, 0.425, 0.421, 0.417],
    'EUR>USD': [1.089, 1.098, 1.092, 1.095, 1.088]
  };
  Object.keys(RATE_SET).forEach(function (pair) {
    var c = pair.split('>');
    RATE_SET[pair].forEach(function (r, i) { add('TCURR', { KURST: 'M', FCURR: c[0], TCURR: c[1], GDATU: RATE_DATES[i], UKURS: r, FFACT: 1, TFACT: 1 }); });
  });
  [['20260701', 37.15], ['20261001', 36.75]].forEach(function (b) { add('TCURR', { KURST: 'B', FCURR: 'USD', TCURR: 'THB', GDATU: b[0], UKURS: b[1], FFACT: 1, TFACT: 1 }); });

  function rateOn(f, t, date) {
    var best = null;
    TABLES.TCURR.rows.forEach(function (r) {
      if (r.KURST === 'M' && r.FCURR === f && r.TCURR === t && r.GDATU <= date && (!best || r.GDATU > best.GDATU)) best = r;
    });
    return best;
  }
  function rd(m, cur) { var s = DEC[cur] === 3 ? 1 : 10; return (m < 0 ? -1 : 1) * Math.round(Math.abs(m) / s + 1e-7) * s; }
  function conv(m, f, t, date) {
    if (f === t) return m;
    var r = rateOn(f, t, date);
    if (r) return rd(m * r.UKURS, t);
    r = rateOn(t, f, date);
    return rd(m / r.UKURS, t);
  }

  /* ---- configuration rows ---- */
  Object.keys(CCS).forEach(function (b) {
    var c = CCS[b];
    add('T001', { BUKRS: b, BUTXT: c.name, ORT01: c.city, LAND1: c.land, WAERS: c.cur, SPRAS: 'E', KTOPL: KTOPL, PERIV: 'K4' });
  });
  [['TH', 'TAXTH', 'THB'], ['OM', 'TAXOM', 'OMR'], ['US', 'TAXUS', 'USD'], ['GB', 'TAXGB', 'GBP'], ['SG', 'TAXSG', 'SGD'], ['AE', 'TAXAE', 'AED']]
    .forEach(function (c) { add('T005', { LAND1: c[0], INTCA: c[0], KALSM: c[1], WAERS: c[2] }); });

  var DOCTYPES = [['SA', '01', 'AB', 'G/L account document'], ['AB', '01', 'AB', 'Accounting document'], ['KR', '19', 'KA', 'Supplier invoice'],
    ['KG', '17', 'KA', 'Supplier credit memo'], ['KA', '17', 'KA', 'Supplier document'], ['KZ', '15', 'KA', 'Supplier payment'],
    ['RE', '51', 'RE', 'Invoice, gross'], ['WE', '50', 'WE', 'Goods receipt'], ['DR', '18', 'DA', 'Customer invoice'],
    ['DA', '16', 'DA', 'Customer document'], ['DZ', '14', 'DA', 'Customer payment'], ['RV', '00', 'AB', 'Billing doc. transfer']];
  DOCTYPES.forEach(function (d) {
    add('T003', { BLART: d[0], NUMKR: d[1], STBLA: d[2] });
    add('T003T', { SPRAS: 'E', BLART: d[0], LTEXT: d[3] });
  });
  [['01', 'S', 'D', '12'], ['11', 'H', 'D', '02'], ['15', 'H', 'D', '05'], ['21', 'S', 'K', '32'], ['25', 'S', 'K', '35'], ['31', 'H', 'K', '22'],
    ['40', 'S', 'S', '50'], ['50', 'H', 'S', '40'], ['81', 'S', 'S', '91'], ['86', 'S', 'S', '96'], ['91', 'H', 'S', '81'], ['96', 'H', 'S', '86']]
    .forEach(function (p) { add('TBSL', { BSCHL: p[0], SHKZG: p[1], KOART: p[2], XSONU: '', STBSL: p[3] }); });

  /* tax codes: procedure → code → [type, rate %, text, account] */
  var TAX = {
    TAXTH: { V7: ['V', 7, 'Input VAT 7%', '1540100'], V0: ['V', 0, 'Input VAT 0%', '1540100'], O7: ['A', 7, 'Output VAT 7%', '2150100'], O0: ['A', 0, 'Output VAT 0%, export', '2150100'] },
    TAXOM: { I5: ['V', 5, 'Input VAT 5%', '1540100'], I0: ['V', 0, 'Input VAT 0%', '1540100'], A5: ['A', 5, 'Output VAT 5%', '2150100'], A0: ['A', 0, 'Output VAT 0%, export', '2150100'] }
  };
  var knumh = 4700;
  Object.keys(TAX).forEach(function (proc) {
    var land = proc === 'TAXTH' ? 'TH' : 'OM';
    Object.keys(TAX[proc]).forEach(function (code) {
      var x = TAX[proc][code], input = x[0] === 'V', kn = '000000' + (++knumh);
      x[4] = input ? 'VST' : 'MWS'; x[5] = input ? 'MWVS' : 'MWAS';
      add('T007A', { KALSM: proc, MWSKZ: code, MWART: x[0], ZMWSK: '' });
      add('T007S', { SPRAS: 'E', KALSM: proc, MWSKZ: code, TEXT1: x[2] });
      add('A003', { KAPPL: 'TX', KSCHL: x[5], ALAND: land, MWSKZ: code, KNUMH: kn });
      add('KONP', { KNUMH: kn, KOPOS: '01', KAPPL: 'TX', KSCHL: x[5], KBETR: x[1] * 10, KONWA: '%', LOEVM_KO: '' });
      add('T030K', { KTOPL: KTOPL, KTOSL: x[4], MWSKZ: code, KONTS: x[3], KONTH: x[3] });
    });
  });

  /* withholding: country → type → { text, posting time, account, codes{ code: [rate, text] } } */
  var WHT = {
    TH: {
      W1: { t: 'Deducted at invoice (not used in the sample)', pm: '1', acct: '2160200', codes: { S3: [3, 'Services 3%'] } },
      W3: { t: 'Individuals, deducted at payment', pm: '2', acct: '2160100', codes: { S3: [3, 'Services 3%'], R5: [5, 'Rental 5%'] } },
      W4: { t: 'Foreign payees, deducted at payment', pm: '2', acct: '2160300', codes: { RY: [15, 'Royalties and licences 15%'] } },
      W5: { t: 'Companies, deducted at payment', pm: '2', acct: '2160200', codes: { S3: [3, 'Services 3%'], R5: [5, 'Rental 5%'], A2: [2, 'Advertising 2%'], T1: [1, 'Transport 1%'] } }
    },
    OM: {
      WO: { t: 'Foreign payees, deducted at payment', pm: '2', acct: '2160300', codes: { F1: [10, 'Services 10%'], F2: [10, 'Royalties and licences 10%'] } }
    }
  };
  Object.keys(WHT).forEach(function (land) {
    Object.keys(WHT[land]).forEach(function (ty) {
      var w = WHT[land][ty];
      add('T059P', { LAND1: land, WITHT: ty, WT_POSTM: w.pm });
      add('T059U', { SPRAS: 'E', LAND1: land, WITHT: ty, TEXT40: w.t });
      Object.keys(w.codes).forEach(function (cd) {
        add('T059Z', { LAND1: land, WITHT: ty, WT_WITHCD: cd, QSATZ: w.codes[cd][0], QPROZ: 100, WT_POSIN: '1' });
        add('T059ZT', { SPRAS: 'E', LAND1: land, WITHT: ty, WT_WITHCD: cd, TEXT40: w.codes[cd][1] });
      });
    });
  });

  /* ---- G/L accounts: [number, text, type, recon, tax category, open items] ---- */
  var GL = [
    ['1110100', 'Bank, current account', 'C', '', '', ''], ['1110200', 'Bank, USD account', 'C', '', '', ''],
    ['1210100', 'Trade receivables, domestic', 'X', 'D', '', ''], ['1210200', 'Trade receivables, foreign', 'X', 'D', '', ''],
    ['1540100', 'Input VAT', 'X', '', '<', ''], ['2100100', 'Trade payables, domestic', 'X', 'K', '', ''],
    ['2100200', 'Trade payables, foreign', 'X', 'K', '', ''], ['2110900', 'GR/IR clearing', 'X', '', '', 'X'],
    ['2150100', 'Output VAT', 'X', '', '>', ''], ['2160100', 'Withholding tax payable, individuals', 'X', '', '', ''],
    ['2160200', 'Withholding tax payable, companies', 'X', '', '', ''], ['2160300', 'Withholding tax payable, non-residents', 'X', '', '', ''],
    ['2300100', 'Accrued expenses', 'X', '', '', 'X'], ['4100100', 'Revenue, services', 'P', '', '+', ''],
    ['4100200', 'Revenue, products', 'P', '', '+', ''], ['4100300', 'Revenue, export', 'P', '', '+', ''],
    ['6100100', 'Consulting fees', 'P', '', '-', ''], ['6100200', 'Drilling and well services', 'P', '', '-', ''],
    ['6100300', 'Equipment rental', 'P', '', '-', ''], ['6100400', 'Transport and logistics', 'P', '', '-', ''],
    ['6100500', 'Advertising', 'P', '', '-', ''], ['6100600', 'Software licences', 'P', '', '-', ''],
    ['6100700', 'Office supplies', 'P', '', '-', ''], ['6100800', 'Safety equipment', 'P', '', '-', ''],
    ['6100900', 'Technical advisory', 'P', '', '-', ''], ['6900100', 'Bank charges', 'P', '', '', '']
  ];
  var GLT = {};
  GL.forEach(function (g) {
    GLT[g[0]] = g;
    var bs = g[2] !== 'P';
    add('SKA1', { KTOPL: KTOPL, SAKNR: g[0], XBILK: bs ? 'X' : '', GLACCOUNT_TYPE: g[2], KTOKS: bs ? 'BS' : 'PL', XSPEB: '' });
    add('SKAT', { SPRAS: 'E', KTOPL: KTOPL, SAKNR: g[0], TXT20: g[1].slice(0, 20), TXT50: g[1] });
    Object.keys(CCS).forEach(function (b) {
      add('SKB1', { BUKRS: b, SAKNR: g[0], WAERS: g[0] === '1110200' ? 'USD' : CCS[b].cur, MWSKZ: g[4], MITKZ: g[3], XOPVW: g[5],
        FSTAG: bs ? 'G001' : 'G004', XINTB: g[3] || g[4] === '<' || g[4] === '>' || g[0].slice(0, 3) === '216' ? 'X' : '' });
    });
  });

  /* ---- cost centers and profit centers ---- */
  var CC_PC = {};
  [['1010', 'TH Operations', 'OPS'], ['1020', 'TH Projects', 'PROJ'], ['1090', 'TH Administration', 'ADMIN'],
    ['2010', 'OM Operations', 'OPS'], ['2090', 'OM Administration', 'ADMIN']].forEach(function (p) {
    add('CEPC', { PRCTR: p[0], DATBI: '99991231', KOKRS: KOKRS, DATAB: '20240101', SEGMENT: p[2], VERAK: 'Profit center owner', KHINR: p[0].charAt(0) === '1' ? 'PC_TH' : 'PC_OM' });
    add('CEPCT', { SPRAS: 'E', PRCTR: p[0], DATBI: '99991231', KOKRS: KOKRS, KTEXT: p[1], LTEXT: p[1] });
  });
  var SEG = {}; TABLES.CEPC.rows.forEach(function (r) { SEG[r.PRCTR] = r.SEGMENT; });
  [['101010', 'TH01', 'F', '1010', 'Operations'], ['101020', 'TH01', 'F', '1010', 'Maintenance'], ['102010', 'TH01', 'H', '1020', 'Projects'],
    ['109010', 'TH01', 'W', '1090', 'Administration'], ['201010', 'OM01', 'F', '2010', 'Operations'], ['209010', 'OM01', 'W', '2090', 'Administration']]
    .forEach(function (c) {
      CC_PC[c[0]] = c[3];
      add('CSKS', { KOKRS: KOKRS, KOSTL: c[0], DATBI: '99991231', DATAB: '20240101', BUKRS: c[1], KOSAR: c[2], VERAK: 'Cost center owner', PRCTR: c[3], WAERS: CCS[c[1]].cur });
      add('CSKT', { SPRAS: 'E', KOKRS: KOKRS, KOSTL: c[0], DATBI: '99991231', KTEXT: c[4], LTEXT: c[4] + ', ' + c[1] });
    });

  /* ---- business partners: [no, role text, city, country, company codes, withholding per cc, bp number, kind] ---- */
  function guid(n) {
    var h = '', x = (parseInt(n, 10) * 2654435761) >>> 0;
    for (var i = 0; i < 4; i++) { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9E3779B9 + i) >>> 0; h += ('0000000' + x.toString(16)).slice(-8); }
    return h.toUpperCase();
  }
  var SUP = {}, CUS = {};
  var SUPPLIERS = [
    ['100012', 'Drilling services', 'Rayong', 'TH', { TH01: 'W5/S3' }],
    ['100015', 'Equipment rental', 'Chonburi', 'TH', { TH01: 'W5/R5' }],
    ['100021', 'Engineering consulting', 'Bangkok', 'TH', { TH01: 'W5/S3' }],
    ['100024', 'Transport and logistics', 'Songkhla', 'TH', { TH01: 'W5/T1' }],
    ['100027', 'Advertising agency', 'Bangkok', 'TH', { TH01: 'W5/A2' }],
    ['100033', 'Individual contractor', 'Bangkok', 'TH', { TH01: 'W3/S3' }, '300007', 1],
    ['100036', 'Office supplies', 'Bangkok', 'TH', { TH01: '' }],
    ['100040', 'Safety equipment', 'Rayong', 'TH', { TH01: '' }],
    ['100044', 'Software licences', 'Austin', 'US', { TH01: 'W4/RY', OM01: 'WO/F2' }],
    ['100051', 'Well services', 'Muscat', 'OM', { OM01: '' }],
    ['100054', 'Marine logistics', 'Sohar', 'OM', { OM01: '' }],
    ['100058', 'Technical advisory', 'Aberdeen', 'GB', { OM01: 'WO/F1' }]
  ];
  var CUSTOMERS = [
    ['200011', 'Power utility', 'Bangkok', 'TH', ['TH01']], ['200014', 'Industrial buyer', 'Rayong', 'TH', ['TH01']],
    ['200018', 'Trading company', 'Chonburi', 'TH', ['TH01'], '300011'], ['200022', 'Export customer', 'Singapore', 'SG', ['TH01']],
    ['200025', 'Service customer', 'Bangkok', 'TH', ['TH01']], ['200031', 'Industrial buyer', 'Muscat', 'OM', ['OM01']],
    ['200034', 'Utility', 'Sohar', 'OM', ['OM01']], ['200037', 'Trading company', 'Dubai', 'AE', ['OM01']]
  ];
  function partner(no, name, kind, bp, created) {
    var g = guid(bp || no);
    add('BUT000', { PARTNER: bp || no, TYPE: kind ? '1' : '2', BU_GROUP: no.charAt(0) === '1' ? 'SUPL' : 'CUST', BU_SORT1: name.split(' ')[0].toUpperCase(),
      NAME_ORG1: kind ? '' : name, NAME_LAST: kind ? 'Contractor ' + no : '', NAME_FIRST: kind ? 'Sample' : '', XBLCK: '', CRDAT: created, PARTNER_GUID: g });
    return g;
  }
  SUPPLIERS.forEach(function (s, i) {
    var name = 'Supplier ' + s[0] + ' · ' + s[1], created = '2025' + ('0' + (1 + i % 9)).slice(-2) + '15', home = s[3] === 'TH' || s[3] === 'OM';
    SUP[s[0]] = { name: name, land: s[3], wht: s[4], recon: home ? '2100100' : '2100200', short: s[1] };
    add('LFA1', { LIFNR: s[0], NAME1: name, ORT01: s[2], LAND1: s[3], KTOKK: home ? 'SUPL' : 'SUPF', STCD3: home ? '0990' + '000' + s[0] : '',
      STCEG: s[3] === 'OM' ? 'OM' + '99' + s[0] + '00' : '', XCPDK: '', SPERR: '', LOEVM: '', ERDAT: created });
    add('CVI_VEND_LINK', { PARTNER_GUID: partner(s[0], name, s[6], s[5], created), VENDOR: s[0] });
    Object.keys(s[4]).forEach(function (b) {
      add('LFB1', { LIFNR: s[0], BUKRS: b, AKONT: SUP[s[0]].recon, ZTERM: 'NT30', ZWELS: 'T', REPRF: 'X', QLAND: s[4][b] ? CCS[b].land : '', SPERR: '', LOEVM: '', ERDAT: created });
      if (s[4][b]) {
        var w = s[4][b].split('/');
        add('LFBW', { LIFNR: s[0], BUKRS: b, WITHT: w[0], WT_SUBJCT: 'X', QSREC: w[0] === 'W3' ? '03' : w[0] === 'W5' ? '53' : '54', WT_WITHCD: w[1], WT_EXNR: '', WT_EXRT: 0 });
      }
    });
  });
  CUSTOMERS.forEach(function (c, i) {
    var name = 'Customer ' + c[0] + ' · ' + c[1], created = '2025' + ('0' + (2 + i % 8)).slice(-2) + '10', home = c[3] === 'TH' || c[3] === 'OM';
    CUS[c[0]] = { name: name, land: c[3], recon: home ? '1210100' : '1210200', short: c[1] };
    add('KNA1', { KUNNR: c[0], NAME1: name, ORT01: c[2], LAND1: c[3], KTOKD: home ? 'CUST' : 'CUSF', STCD3: home ? '0990' + '000' + c[0] : '',
      STCEG: c[3] === 'OM' ? 'OM' + '99' + c[0] + '00' : '', XCPDK: '', SPERR: '', LOEVM: '', ERDAT: created });
    add('CVI_CUST_LINK', { PARTNER_GUID: partner(c[0], name, 0, c[5], created), CUSTOMER: c[0] });
    c[4].forEach(function (b) { add('KNB1', { KUNNR: c[0], BUKRS: b, AKONT: CUS[c[0]].recon, ZTERM: 'NT30', ZWELS: 'T', SPERR: '', LOEVM: '', ERDAT: created }); });
  });

  /* ---- business events ---- */
  var DOCS = [], DOCBY = {};
  function M(x) { return Math.round(x * 1000); }
  function shift(d, n) {
    var t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8) + n));
    return t.getUTCFullYear() + ('0' + (t.getUTCMonth() + 1)).slice(-2) + ('0' + t.getUTCDate()).slice(-2);
  }
  function pad(s, n) { s = String(s); while (s.length < n) s = '0' + s; return s; }
  function doc(cc, no, blart, date, cur, tcode, user, ref, text, awtyp, awkey) {
    var d = { cc: cc, no: no, blart: blart, budat: date, bldat: date, cur: cur, tcode: tcode, user: user, ref: ref || '', text: text || '',
      awtyp: awtyp || 'BKPF', awkey: awkey || pad(no, 10) + cc + YEAR, lines: [], tax: [], wht: [], shares: {} };
    DOCS.push(d); DOCBY[cc + '/' + no] = d;
    return d;
  }
  /* a line: w is the signed amount in document currency (thousandths); debit is positive */
  function line(d, bs, ko, acct, w, o) {
    var l = { bs: bs, ko: ko, acct: acct, w: w, lifnr: '', kunnr: '', mw: '', kt: '', kostl: '', prctr: '', txt: '', zuonr: '', zterm: '', zfbdt: '', ebeln: '', ebelp: '', augbl: '', augdt: '' };
    for (var k in o) l[k] = o[k];
    if (l.kostl && !l.prctr) l.prctr = CC_PC[l.kostl];
    if (l.prctr) d.shares[l.prctr] = (d.shares[l.prctr] || 0) + Math.abs(w);
    d.lines.push(l);
    return l;
  }
  /* tax lines for the base lines already on the document; sign = +1 debit (input), -1 credit (output) */
  function taxes(d, sign, bs) {
    var proc = CCS[d.cc].kalsm, groups = {}, total = 0;
    d.lines.forEach(function (l) { if (l.mw) (groups[l.mw] = groups[l.mw] || []).push(l); });
    Object.keys(groups).forEach(function (code) {
      var x = TAX[proc][code], base = 0;
      groups[code].forEach(function (l) { base += Math.abs(l.w); });
      var t = rd(base * x[1] / 100, d.cur), tl = null;
      if (t) tl = line(d, bs, 'S', x[3], sign * t, { mw: code, kt: x[4], txt: x[2] });
      d.tax.push({ code: code, x: x, base: groups[code], line: tl, sh: sign > 0 ? 'S' : 'H' });
      total += t;
    });
    return total;
  }
  /* translate every line, then put the rounding difference on the plug line so the document balances in each currency */
  function close(d) {
    var lc1 = CCS[d.cc].cur, sum = { h: 0, k: 0, o: 0 }, plug = null;
    d.lines.forEach(function (l) {
      if (l.h == null) { l.h = conv(l.w, d.cur, lc1, d.budat); l.k = conv(l.w, d.cur, LC2, d.budat); l.o = conv(l.w, d.cur, LC3, d.budat); }
      sum.h += l.h; sum.k += l.k; sum.o += l.o;
      if (l.plug) plug = l;
    });
    if (!plug) plug = d.lines[1];
    plug.h -= sum.h; plug.k -= sum.k; plug.o -= sum.o;
  }

  function supplierDoc(e, credit) {
    var cc = e[0], s = SUP[e[3]], d = doc(cc, e[1], credit ? 'KG' : 'KR', e[2], e[4], credit ? 'FB65' : 'FB60', 'AP_CLERK1', 'SI-' + e[3].slice(-3) + '-' + e[1].slice(-3), s.short);
    var sg = credit ? -1 : 1, net = 0;
    d.bldat = shift(e[2], -3);
    var v = line(d, credit ? '21' : '31', 'K', s.recon, 0, { lifnr: e[3], zterm: 'NT30', zfbdt: d.bldat, zuonr: d.ref, txt: s.short });
    e[5].forEach(function (x, i) {
      net += M(x[2]);
      line(d, credit ? '50' : '40', 'S', x[0], sg * M(x[2]), { kostl: x[1], mw: x[3], txt: GLT[x[0]][1], plug: i === 0 });
    });
    v.w = -sg * (net + taxes(d, sg, credit ? '50' : '40'));
    var w = s.wht[cc];
    if (w && !credit) { w = w.split('/'); d.wht.push({ l: v, ty: w[0], cd: w[1], base: -net, tax: 0 }); }
    d.partner = v; d.net = net;
    close(d);
    return d;
  }
  var KR = [
    ['TH01', '1900000008', '20261005', '100021', 'THB', [['6100100', '102010', 250000, 'V7']]],
    ['TH01', '1900000009', '20261008', '100015', 'THB', [['6100300', '101010', 80000, 'V7']]],
    ['TH01', '1900000010', '20261012', '100024', 'THB', [['6100400', '101010', 42000, 'V7']]],
    ['TH01', '1900000011', '20261015', '100027', 'THB', [['6100500', '109010', 60000, 'V7']]],
    ['TH01', '1900000012', '20261019', '100012', 'THB', [['6100200', '101010', 180000, 'V7']]],
    ['TH01', '1900000013', '20261022', '100024', 'THB', [['6100400', '101010', 18500, 'V7']]],
    ['TH01', '1900000014', '20261026', '100021', 'THB', [['6100100', '101010', 60000, 'V7'], ['6100100', '102010', 40000, 'V7']]],
    ['TH01', '1900000015', '20261029', '100033', 'THB', [['6100100', '109010', 35000, 'V0']]],
    ['TH01', '1900000016', '20261103', '100036', 'THB', [['6100700', '109010', 12400, 'V7']]],
    ['TH01', '1900000017', '20261106', '100044', 'USD', [['6100600', '109010', 8000, 'V0']]],
    ['TH01', '1900000018', '20261110', '100012', 'THB', [['6100200', '101010', 95000, 'V7']]],
    ['TH01', '1900000019', '20261117', '100015', 'THB', [['6100300', '101010', 80000, 'V7']]],
    ['TH01', '1900000020', '20261124', '100027', 'THB', [['6100500', '109010', 25000, 'V7']]],
    ['TH01', '1900000021', '20261202', '100012', 'THB', [['6100200', '101020', 140000, 'V7']]],
    ['OM01', '1900000010', '20261007', '100051', 'OMR', [['6100200', '201010', 18500, 'I5']]],
    ['OM01', '1900000011', '20261018', '100054', 'OMR', [['6100400', '201010', 6240, 'I5']]],
    ['OM01', '1900000012', '20261021', '100058', 'USD', [['6100900', '201010', 24000, 'I0']]],
    ['OM01', '1900000013', '20261109', '100051', 'OMR', [['6100200', '201010', 11200, 'I5']]],
    ['OM01', '1900000014', '20261124', '100044', 'USD', [['6100600', '209010', 5000, 'I0']]]
  ];
  KR.forEach(function (e) { supplierDoc(e, false); });
  supplierDoc(['TH01', '1700000001', '20261120', '100036', 'THB', [['6100700', '109010', 2400, 'V7']]], true);

  /* purchase order → goods receipt → logistics invoice */
  var PO = [
    ['TH01', '4500000011', '20261001', '100040', '101020', '6100800', [['Safety helmets', 200, 450], ['Safety gloves', 500, 60]], ['4900000011', '5000000004', '20261009'], ['5105600021', '5100000005', '20261013']],
    ['TH01', '4500000012', '20261014', '100036', '109010', '6100700', [['Printer paper', 120, 180]], ['4900000012', '5000000005', '20261021'], ['5105600022', '5100000006', '20261027']],
    ['TH01', '4500000013', '20261102', '100040', '101010', '6100800', [['Gas detectors', 12, 14500]], ['4900000013', '5000000006', '20261111'], ['5105600023', '5100000007', '20261116']],
    ['TH01', '4500000014', '20261118', '100040', '101020', '6100800', [['Fire extinguishers', 40, 2250]], ['4900000014', '5000000007', '20261126'], null]
  ];
  PO.forEach(function (p) {
    var cc = p[0], c = CCS[cc], s = SUP[p[3]], cs = { W: c.cur }, items = p[6].map(function (it, i) {
      return { no: pad((i + 1) * 10, 5), text: it[0], qty: it[1], price: it[2], net: M(it[1] * it[2]) };
    });
    add('EKKO', { EBELN: p[1], BUKRS: cc, BSTYP: 'F', BSART: 'NB', LIFNR: p[3], EKORG: c.plant, EKGRP: '001', BEDAT: p[2], WAERS: c.cur, ZTERM: 'NT30', ERNAM: 'MM_BUYER1', AEDAT: p[2] });
    items.forEach(function (it) {
      add('EKPO', { EBELN: p[1], EBELP: it.no, TXZ01: it.text, MATKL: p[5] === '6100800' ? 'SAFETY' : 'OFFICE', WERKS: c.plant, MENGE: it.qty, MEINS: 'EA',
        NETPR: it.price, PEINH: 1, NETWR: it.net / 1000, MWSKZ: 'V7', KNTTP: 'K', ELIKZ: 'X', EREKZ: p[8] ? 'X' : '', _c: cs });
    });
    var gr = doc(cc, p[7][1], 'WE', p[7][2], c.cur, 'MIGO', 'MM_STORE1', p[1], 'Goods receipt ' + p[1], 'MKPF', p[7][0] + YEAR);
    items.forEach(function (it, i) {
      line(gr, '81', 'S', p[5], it.net, { kostl: p[4], kt: 'KBS', ebeln: p[1], ebelp: it.no, txt: it.text, plug: i === 0 });
      line(gr, '96', 'S', '2110900', -it.net, { kt: 'WRX', ebeln: p[1], ebelp: it.no, txt: it.text, zuonr: p[1] + it.no });
    });
    close(gr);
    function history(ev, no, date, ref) {
      items.forEach(function (it, i) {
        add('EKBE', { EBELN: p[1], EBELP: it.no, ZEKKN: '00', VGABE: ev, GJAHR: YEAR, BELNR: no, BUZEI: pad(i + 1, 4), BEWTP: ev === '1' ? 'E' : 'Q', BWART: ev === '1' ? '101' : '',
          BUDAT: date, MENGE: it.qty, DMBTR: it.net / 1000, WRBTR: it.net / 1000, WAERS: c.cur, SHKZG: 'S', XBLNR: ref, _c: { W: c.cur, H: c.cur } });
      });
    }
    history('1', p[7][0], p[7][2], gr.ref);
    if (!p[8]) return;
    var iv = doc(cc, p[8][1], 'RE', p[8][2], c.cur, 'MIRO', 'AP_CLERK2', 'SI-' + p[3].slice(-3) + '-' + p[8][0].slice(-3), s.short, 'RMRP', p[8][0] + YEAR), net = 0;
    iv.bldat = shift(p[8][2], -2);
    var v = line(iv, '31', 'K', s.recon, 0, { lifnr: p[3], zterm: 'NT30', zfbdt: iv.bldat, zuonr: iv.ref, txt: s.short });
    items.forEach(function (it, i) {
      net += it.net;
      line(iv, '86', 'S', '2110900', it.net, { kt: 'WRX', ebeln: p[1], ebelp: it.no, txt: it.text, mw: 'V7', zuonr: p[1] + it.no, plug: i === 0 });
    });
    iv.shares[CC_PC[p[4]]] = net;
    var tax = taxes(iv, 1, '40');
    v.w = -(net + tax); iv.partner = v; iv.net = net;
    close(iv);
    history('2', p[8][0], p[8][2], iv.ref);
    add('RBKP', { BELNR: p[8][0], GJAHR: YEAR, BLART: 'RE', BLDAT: iv.bldat, BUDAT: iv.budat, USNAM: iv.user, TCODE: 'MIRO', CPUDT: iv.budat, XBLNR: iv.ref, BUKRS: cc,
      LIFNR: p[3], WAERS: c.cur, KURSF: 1, RMWWR: (net + tax) / 1000, WMWST1: tax / 1000, MWSKZ1: 'V7', ZTERM: 'NT30', ZFBDT: iv.bldat, RBSTAT: '5', VGART: 'RD', _c: cs });
    items.forEach(function (it, i) {
      add('RSEG', { BELNR: p[8][0], GJAHR: YEAR, BUZEI: pad(i + 1, 6), EBELN: p[1], EBELP: it.no, BUKRS: cc, WERKS: c.plant, WRBTR: it.net / 1000, SHKZG: 'S', MWSKZ: 'V7', MENGE: it.qty, BSTME: 'EA', _c: cs });
    });
  });
  /* goods receipts carry the profit center of the purchase order's cost center */
  DOCS.forEach(function (d) { if (d.blart === 'WE') { var pc = d.lines[0].prctr; d.shares = {}; d.shares[pc] = 1; } });

  /* customer invoices from FI and from billing */
  function customerDoc(cc, no, blart, date, cur, cust, gl, pc, code, net, tcode, user, awtyp, awkey, text) {
    var c = CUS[cust], d = doc(cc, no, blart, date, cur, tcode, user, 'CI-' + cust.slice(-3) + '-' + no.slice(-3), text || c.short, awtyp, awkey);
    var v = line(d, '01', 'D', c.recon, 0, { kunnr: cust, zterm: 'NT30', zfbdt: date, zuonr: d.ref, txt: c.short });
    line(d, '50', 'S', gl, -net, { prctr: pc, mw: code, txt: GLT[gl][1], plug: true });
    v.w = net + taxes(d, -1, '50');
    d.partner = v; d.net = net;
    close(d);
    return d;
  }
  [['TH01', '1800000003', '20261006', '200011', 'THB', '4100100', '1010', 320000, 'O7'],
    ['TH01', '1800000004', '20261020', '200025', 'THB', '4100100', '1020', 150000, 'O7'],
    ['TH01', '1800000005', '20261113', '200014', 'THB', '4100100', '1010', 210000, 'O7'],
    ['OM01', '1800000002', '20261012', '200031', 'OMR', '4100100', '2010', 42000, 'A5']]
    .forEach(function (e) { customerDoc(e[0], e[1], 'DR', e[2], e[4], e[3], e[5], e[6], e[8], M(e[7]), 'FB70', 'AR_CLERK1'); });
  [['TH01', '90000012', '20261009', '200014', 'THB', '4100200', '1010', 'O7', [['Sample product A', 40, 2400], ['Sample product B', 25, 2160]]],
    ['TH01', '90000013', '20261023', '200018', 'THB', '4100200', '1010', 'O7', [['Sample product A', 50, 2400]]],
    ['TH01', '90000014', '20261105', '200022', 'USD', '4100300', '1010', 'O0', [['Sample product A', 250, 60]]],
    ['TH01', '90000015', '20261126', '200011', 'THB', '4100200', '1020', 'O7', [['Spare parts kit', 8, 11000]]],
    ['OM01', '90000007', '20261028', '200034', 'OMR', '4100200', '2010', 'A5', [['Sample product A', 110, 250]]],
    ['OM01', '90000009', '20261119', '200037', 'USD', '4100300', '2010', 'A0', [['Sample product B', 400, 75]]]]
    .forEach(function (e) {
      var cc = e[0], c = CCS[cc], rate = TAX[c.kalsm][e[7]][1], cs = { W: e[4] }, net = 0, taxsum = 0;
      var items = e[8].map(function (it, i) { var n = M(it[1] * it[2]); net += n; return { no: pad((i + 1) * 10, 6), text: it[0], qty: it[1], net: n }; });
      var d = customerDoc(cc, e[1], 'RV', e[2], e[4], e[3], e[5], e[6], e[7], net, 'VF01', 'SD_BILL1', 'VBRK', pad(e[1], 10), 'Billing ' + e[1]);
      var tax = d.partner.w - net;
      items.forEach(function (it, i) {
        var t = i === items.length - 1 ? tax - taxsum : rd(it.net * rate / 100, e[4]); taxsum += t;
        add('VBRP', { VBELN: e[1], POSNR: it.no, ARKTX: it.text, FKIMG: it.qty, VRKME: 'EA', NETWR: it.net / 1000, MWSBP: t / 1000, WERKS: c.plant, PRCTR: e[6], _c: cs });
      });
      var k = rateOn(e[4], c.cur, e[2]);
      add('VBRK', { VBELN: e[1], FKART: 'F2', VBTYP: 'M', BUKRS: cc, VKORG: c.plant, VTWEG: '10', FKDAT: e[2], KUNRG: e[3], KUNAG: e[3], WAERK: e[4], NETWR: net / 1000, MWSBK: tax / 1000,
        KURRF: k ? k.UKURS : 1, ZTERM: 'NT30', RFBSK: 'C', BELNR: e[1], GJAHR: YEAR, ERNAM: 'SD_BILL1', ERDAT: e[2], _c: cs });
    });

  /* payments: the partner line takes the cleared items' own values in every currency, the bank line is the balancing figure */
  var cert = 0;
  function payment(cc, no, date, acct, nos, out) {
    var c = CCS[cc], inv = nos.map(function (n) { return DOCBY[cc + '/' + n]; }), p = inv[0].partner;
    var d = doc(cc, no, out ? 'KZ' : 'DZ', date, c.cur, out ? 'F-53' : 'F-28', out ? 'AP_CLERK1' : 'AR_CLERK1', (out ? 'PAY-' : 'REC-') + no.slice(-4), (out ? 'Payment ' : 'Receipt ') + acct);
    var sum = { w: 0, h: 0, k: 0, o: 0 }, base = { w: 0, h: 0 }, wt = null;
    inv.forEach(function (i) {
      var v = i.partner;
      sum.w += v.w; sum.h += v.h; sum.k += v.k; sum.o += v.o;
      v.augbl = no; v.augdt = date;
      Object.keys(i.shares).forEach(function (pc) { d.shares[pc] = (d.shares[pc] || 0) + i.shares[pc]; });
      i.wht.forEach(function (w) { wt = w; base.w += Math.abs(w.base); base.h += Math.abs(w.baseH); });
    });
    var v = line(d, out ? '25' : '15', out ? 'K' : 'D', p.acct, -sum.w, { lifnr: p.lifnr, kunnr: p.kunnr, augbl: no, augdt: date, zuonr: d.ref, zfbdt: date, txt: d.text });
    v.h = -sum.h; v.k = -sum.k; v.o = -sum.o;
    var cfg = wt && WHT[c.land][wt.ty], held = wt ? rd(base.w * cfg.codes[wt.cd][0] / 100, d.cur) : 0;
    line(d, out ? '50' : '40', 'S', '1110100', sum.w + held, { txt: d.text, plug: true, zuonr: date });
    if (wt) {
      var wl = line(d, '50', 'S', cfg.acct, -held, { kt: 'WIT', txt: 'Withholding tax ' + wt.ty + ' ' + wt.cd });
      d.wht.push({ l: v, ty: wt.ty, cd: wt.cd, base: base.w, baseH: base.h, tax: held, taxLine: wl, cert: YEAR + pad(++cert, 6) });
    }
    close(d);
    return d;
  }
  /* withholding bases in local currency follow the supplier line of the invoice */
  DOCS.forEach(function (d) { d.wht.forEach(function (w) { w.baseH = conv(w.base, d.cur, CCS[d.cc].cur, d.budat); w.taxH = 0; }); });
  [['TH01', '1500000003', '20261028', '100021', ['1900000008']], ['TH01', '1500000004', '20261030', '100015', ['1900000009']],
    ['TH01', '1500000005', '20261105', '100024', ['1900000010', '1900000013']], ['TH01', '1500000006', '20261109', '100027', ['1900000011']],
    ['TH01', '1500000007', '20261112', '100012', ['1900000012']], ['TH01', '1500000008', '20261119', '100021', ['1900000014']],
    ['TH01', '1500000009', '20261123', '100033', ['1900000015']], ['TH01', '1500000010', '20261125', '100036', ['1900000016']],
    ['TH01', '1500000011', '20261130', '100040', ['5100000005']], ['OM01', '1500000002', '20261102', '100051', ['1900000010']],
    ['OM01', '1500000003', '20261116', '100054', ['1900000011']]]
    .forEach(function (e) { payment(e[0], e[1], e[2], e[3], e[4], true); });
  [['TH01', '1400000002', '20261027', '200011', ['1800000003']], ['TH01', '1400000003', '20261110', '200025', ['1800000004']],
    ['TH01', '1400000004', '20261104', '200014', ['90000012']], ['OM01', '1400000001', '20261108', '200031', ['1800000002']]]
    .forEach(function (e) { payment(e[0], e[1], e[2], e[3], e[4], false); });

  /* G/L postings */
  [['TH01', '100000021', '20261031', 'Accrual consulting October', [['40', '6100100', '102010', 45000], ['50', '2300100', '', 45000]]],
    ['TH01', '100000022', '20261031', 'Bank charges October', [['40', '6900100', '109010', 1250], ['50', '1110100', '', 1250]]],
    ['TH01', '100000023', '20261130', 'Reclass transport cost', [['40', '6100400', '101020', 6000], ['50', '6100400', '101010', 6000]]],
    ['TH01', '100000024', '20261130', 'VAT correction, no tax code', [['40', '1540100', '', 3500], ['50', '6100700', '109010', 3500]]],
    ['OM01', '100000008', '20261031', 'Accrual well services October', [['40', '6100200', '201010', 3300], ['50', '2300100', '', 3300]]]]
    .forEach(function (e) {
      var d = doc(e[0], e[1], 'SA', e[2], CCS[e[0]].cur, 'FB50', 'GL_ACCT1', 'GL-' + e[1].slice(-3), e[3]);
      e[4].forEach(function (x) { line(d, x[0], 'S', x[1], (x[0] === '40' ? 1 : -1) * M(x[3]), { kostl: x[2], txt: e[3], zuonr: e[2] }); });
      close(d);
    });

  /* ---- documents → table rows ---- */
  function split(l, d) {
    var pcs = Object.keys(d.shares).sort();
    if (l.prctr || pcs.length < 2) return [{ pc: l.prctr || pcs[0] || '', w: l.w, h: l.h, k: l.k, o: l.o }];
    var tot = 0, out = [], left = { w: l.w, h: l.h, k: l.k, o: l.o }, lc1 = CCS[d.cc].cur;
    pcs.forEach(function (p) { tot += d.shares[p]; });
    pcs.forEach(function (p, i) {
      var part = { pc: p }, last = i === pcs.length - 1, f = d.shares[p] / tot;
      [['w', d.cur], ['h', lc1], ['k', LC2], ['o', LC3]].forEach(function (c) {
        part[c[0]] = last ? left[c[0]] : rd(l[c[0]] * f, c[1]);
        left[c[0]] -= part[c[0]];
      });
      out.push(part);
    });
    return out;
  }
  DOCS.sort(function (a, b) { return a.cc < b.cc ? -1 : a.cc > b.cc ? 1 : pad(a.no, 10) < pad(b.no, 10) ? -1 : 1; });
  DOCS.forEach(function (d) {
    var c = CCS[d.cc], lc1 = c.cur, cs = { W: d.cur, H: lc1, K: LC2, O: LC3 }, kurs = rateOn(d.cur, lc1, d.budat);
    add('BKPF', { BUKRS: d.cc, BELNR: d.no, GJAHR: YEAR, BLART: d.blart, BLDAT: d.bldat, BUDAT: d.budat, MONAT: d.budat.slice(4, 6), CPUDT: d.budat,
      USNAM: d.user, TCODE: d.tcode, XBLNR: d.ref, BKTXT: d.text.slice(0, 25), WAERS: d.cur, KURSF: d.cur === lc1 ? 1 : kurs.UKURS, WWERT: d.budat,
      HWAER: lc1, HWAE2: LC2, HWAE3: LC3, AWTYP: d.awtyp, AWKEY: d.awkey, STBLG: '' });
    var acd = [];
    d.lines.forEach(function (l, i) {
      l.buzei = pad(i + 1, 3);
      l.row = add('BSEG', { BUKRS: d.cc, BELNR: d.no, GJAHR: YEAR, BUZEI: l.buzei, BSCHL: l.bs, KOART: l.ko, SHKZG: l.w < 0 ? 'H' : 'S', HKONT: l.acct, LIFNR: l.lifnr, KUNNR: l.kunnr,
        WRBTR: Math.abs(l.w) / 1000, DMBTR: Math.abs(l.h) / 1000, DMBE2: Math.abs(l.k) / 1000, DMBE3: Math.abs(l.o) / 1000, MWSKZ: l.mw, KTOSL: l.kt,
        KOSTL: l.kostl, PRCTR: l.prctr, BUPLA: c.bupla, ZTERM: l.zterm, ZFBDT: l.zfbdt, ZUONR: l.zuonr, SGTXT: l.txt, AUGBL: l.augbl, AUGDT: l.augdt,
        EBELN: l.ebeln, EBELP: l.ebelp, _c: cs });
      split(l, d).forEach(function (p) { acd.push({ l: l, p: p }); });
      if (l.ko === 'K' || l.ko === 'D') {
        var id = l.ko === 'K' ? (l.augbl ? 'BSAK' : 'BSIK') : (l.augbl ? 'BSAD' : 'BSID'), r = { BUKRS: d.cc };
        r[l.ko === 'K' ? 'LIFNR' : 'KUNNR'] = l.lifnr || l.kunnr;
        var rest = { UMSKS: '', UMSKZ: '', AUGDT: l.augdt, AUGBL: l.augbl, ZUONR: l.zuonr, GJAHR: YEAR, BELNR: d.no, BUZEI: l.buzei, BUDAT: d.budat, BLDAT: d.bldat,
          WAERS: d.cur, XBLNR: d.ref, BLART: d.blart, MONAT: d.budat.slice(4, 6), BSCHL: l.bs, SHKZG: l.w < 0 ? 'H' : 'S', MWSKZ: l.mw, DMBTR: Math.abs(l.h) / 1000,
          WRBTR: Math.abs(l.w) / 1000, SGTXT: l.txt, ZFBDT: l.zfbdt, ZTERM: l.zterm, HKONT: l.acct, _c: cs };
        for (var k in rest) r[k] = rest[k];
        add(id, r);
      }
    });
    ['0L', '2L'].forEach(function (ld) {
      acd.forEach(function (a, i) {
        var l = a.l, p = a.p;
        add('ACDOCA', { RLDNR: ld, RBUKRS: d.cc, GJAHR: YEAR, BELNR: d.no, DOCLN: pad(i + 1, 6), RYEAR: YEAR, POPER: '0' + d.budat.slice(4, 6), BUDAT: d.budat, BLDAT: d.bldat,
          BLART: d.blart, BUZEI: l.buzei, BSCHL: l.bs, KOART: l.ko, RACCT: l.acct, GLACCOUNT_TYPE: GLT[l.acct][2], DRCRK: l.w < 0 ? 'H' : 'S', RWCUR: d.cur, WSL: p.w / 1000,
          RHCUR: lc1, HSL: p.h / 1000, RKCUR: LC2, KSL: p.k / 1000, ROCUR: LC3, OSL: p.o / 1000, RCNTR: l.kostl, PRCTR: p.pc, SEGMENT: SEG[p.pc] || '', LIFNR: l.lifnr, KUNNR: l.kunnr,
          MWSKZ: l.mw, KTOSL: l.kt, KTOPL: KTOPL, SGTXT: l.txt, AUGBL: l.augbl, AUGDT: l.augdt, _c: cs });
      });
    });
    d.tax.forEach(function (t, i) {
      var bw = 0, bh = 0;
      t.base.forEach(function (l) { bw += Math.abs(l.w); bh += Math.abs(l.h); });
      add('BSET', { BUKRS: d.cc, BELNR: d.no, GJAHR: YEAR, BUZEI: pad(i + 1, 3), MWSKZ: t.code, KTOSL: t.x[4], KSCHL: t.x[5], SHKZG: t.sh, HKONT: t.x[3], HWBAS: bh / 1000, FWBAS: bw / 1000,
        HWSTE: t.line ? Math.abs(t.line.h) / 1000 : 0, FWSTE: t.line ? Math.abs(t.line.w) / 1000 : 0, BUPLA: c.bupla, _c: cs });
    });
    d.wht.forEach(function (w) {
      add('WITH_ITEM', { BUKRS: d.cc, BELNR: d.no, GJAHR: YEAR, BUZEI: w.l.buzei, WITHT: w.ty, WT_WITHCD: w.cd, WT_ACCO: w.l.lifnr, KOART: 'K', WT_QSSHH: w.baseH / 1000, WT_QSSHB: w.base / 1000,
        WT_QBSHH: w.taxLine ? Math.abs(w.taxLine.h) / 1000 : 0, WT_QBSHB: w.tax / 1000, CTNUMBER: w.cert || '', _c: cs });
    });
  });

  /* primary key order, as a database would return the rows */
  ORDER.forEach(function (id) {
    var t = TABLES[id];
    t.rows.sort(function (a, b) {
      for (var i = 0; i < t.keys.length; i++) {
        var k = t.keys[i], x = a[k], y = b[k];
        if (t.by[k].kind === 'A') { x = pad(x, 10); y = pad(y, 10); }
        if (t.by[k].kind === 'G') { var s = x; x = y; y = s; }
        if (x < y) return -1; if (x > y) return 1;
      }
      return 0;
    });
  });

  /* ------------------------------------------------------------
     3. RELATIONS  "follow the key"
     Spec tokens:   F        target field F = the same field of the row
                    F=G      target field F = field G of the row
                    F:x      target field F = the constant x
                    F<=G     target field F is at most field G of the row
     A join is offered when every source field it names is filled,
     its own condition holds and it finds at least one row.
     ------------------------------------------------------------ */
  var REL = {}, DOCKEY = 'BUKRS BELNR GJAHR';
  function rel(from, to, label, spec, when, fn) {
    (REL[from] = REL[from] || []).push({ to: to, label: label, spec: spec ? spec.split(' ') : [], when: when, fn: fn });
  }
  function is(f, v) { return function (r) { return r[f] === v; }; }
  function ccOf(r) { return CCS[r.BUKRS || r.RBUKRS] || {}; }
  function procOf(r) { return { KALSM: ccOf(r).kalsm }; }
  function landOf(r) { return { LAND1: ccOf(r).land }; }
  function landOfProc(k) { var x = ''; TABLES.T005.rows.forEach(function (r) { if (r.KALSM === k) x = r.LAND1; }); return x; }
  function clearing(r) { return r.AUGBL && r.AUGBL !== r.BELNR ? { BUKRS: r.BUKRS, BELNR: r.AUGBL, GJAHR: r.AUGDT.slice(0, 4) } : null; }
  function awkey(r) { return { AWKEY: pad(r.BELNR, 10) + r.GJAHR }; }

  rel('BKPF', 'BSEG', 'Line items', DOCKEY);
  rel('BKPF', 'ACDOCA', 'Journal lines, ledger 0L', 'RLDNR:0L RBUKRS=BUKRS BELNR GJAHR');
  rel('BKPF', 'BSET', 'Tax rows', DOCKEY);
  rel('BKPF', 'WITH_ITEM', 'Withholding tax rows', DOCKEY);
  rel('BKPF', 'RBKP', 'Logistics invoice', '', is('AWTYP', 'RMRP'), function (r) { return { BELNR: r.AWKEY.slice(0, 10), GJAHR: r.AWKEY.slice(10, 14) }; });
  rel('BKPF', 'VBRK', 'Billing document', '', is('AWTYP', 'VBRK'), function (r) { return { VBELN: r.AWKEY }; });
  rel('BKPF', 'TCURR', 'Document rate on the posting date', 'KURST:M FCURR=WAERS TCURR=HWAER GDATU<=BUDAT', function (r) { return r.WAERS !== r.HWAER; });
  rel('BKPF', 'TCURR', 'Group currency rate on the posting date', 'KURST:M FCURR=HWAE2 TCURR=HWAER GDATU<=BUDAT', function (r) { return r.WAERS === r.HWAER; });
  rel('BKPF', 'T001', 'Company code', 'BUKRS');
  rel('BKPF', 'T003', 'Document type', 'BLART');

  rel('BSEG', 'BKPF', 'Header', DOCKEY);
  rel('BSEG', 'ACDOCA', 'Same line in the journal', 'RLDNR:0L RBUKRS=BUKRS BELNR GJAHR BUZEI');
  rel('BSEG', 'BSET', 'Tax row of this code', DOCKEY + ' MWSKZ');
  rel('BSEG', 'T007A', 'Tax code', 'MWSKZ', null, procOf);
  rel('BSEG', 'T030K', 'Tax account determination', 'KTOPL:' + KTOPL + ' KTOSL MWSKZ');
  rel('BSEG', 'WITH_ITEM', 'Withholding tax on this line', DOCKEY + ' BUZEI', is('KOART', 'K'));
  rel('BSEG', 'LFA1', 'Supplier', 'LIFNR');
  rel('BSEG', 'LFB1', 'Supplier, company code data', 'LIFNR BUKRS');
  rel('BSEG', 'LFBW', 'Supplier withholding setup', 'LIFNR BUKRS');
  rel('BSEG', 'BSIK', 'Open items of this supplier', 'BUKRS LIFNR');
  rel('BSEG', 'BSAK', 'Cleared items of this supplier', 'BUKRS LIFNR');
  rel('BSEG', 'KNA1', 'Customer', 'KUNNR');
  rel('BSEG', 'KNB1', 'Customer, company code data', 'KUNNR BUKRS');
  rel('BSEG', 'BSID', 'Open items of this customer', 'BUKRS KUNNR');
  rel('BSEG', 'BSAD', 'Cleared items of this customer', 'BUKRS KUNNR');
  rel('BSEG', 'BKPF', 'Clearing document', '', null, clearing);
  rel('BSEG', 'SKB1', 'G/L account, company code data', 'BUKRS SAKNR=HKONT');
  rel('BSEG', 'SKAT', 'G/L account text', 'SPRAS:E KTOPL:' + KTOPL + ' SAKNR=HKONT');
  rel('BSEG', 'CSKS', 'Cost center', 'KOKRS:' + KOKRS + ' KOSTL');
  rel('BSEG', 'CEPC', 'Profit center', 'PRCTR KOKRS:' + KOKRS);
  rel('BSEG', 'EKPO', 'Purchase order item', 'EBELN EBELP');
  rel('BSEG', 'EKBE', 'Purchase order history', 'EBELN EBELP');
  rel('BSEG', 'TBSL', 'Posting key', 'BSCHL');

  rel('ACDOCA', 'BKPF', 'Header', 'BUKRS=RBUKRS BELNR GJAHR');
  rel('ACDOCA', 'BSEG', 'Entry view line', 'BUKRS=RBUKRS BELNR GJAHR BUZEI');
  rel('ACDOCA', 'CEPC', 'Profit center and segment', 'PRCTR KOKRS:' + KOKRS);
  rel('ACDOCA', 'CSKS', 'Cost center', 'KOKRS:' + KOKRS + ' KOSTL=RCNTR');
  rel('ACDOCA', 'SKAT', 'G/L account text', 'SPRAS:E KTOPL SAKNR=RACCT');
  rel('ACDOCA', 'SKB1', 'G/L account, company code data', 'BUKRS=RBUKRS SAKNR=RACCT');
  rel('ACDOCA', 'LFA1', 'Supplier', 'LIFNR');
  rel('ACDOCA', 'KNA1', 'Customer', 'KUNNR');

  rel('BSET', 'BKPF', 'Header', DOCKEY);
  rel('BSET', 'BSEG', 'Lines with this tax code', DOCKEY + ' MWSKZ');
  rel('BSET', 'A003', 'Pointer to the rate record', 'KAPPL:TX KSCHL MWSKZ', null, function (r) { return { ALAND: ccOf(r).land }; });
  rel('BSET', 'T007A', 'Tax code', 'MWSKZ', null, procOf);
  rel('BSET', 'T030K', 'Tax account determination', 'KTOPL:' + KTOPL + ' KTOSL MWSKZ');
  rel('A003', 'KONP', 'The rate', 'KNUMH');
  rel('A003', 'T007A', 'Tax code', 'MWSKZ', null, function (r) { var k = ''; TABLES.T005.rows.forEach(function (x) { if (x.LAND1 === r.ALAND) k = x.KALSM; }); return { KALSM: k }; });
  rel('KONP', 'A003', 'Tax code that points here', 'KNUMH');
  rel('T007A', 'T007S', 'Text', 'SPRAS:E KALSM MWSKZ');
  rel('T007A', 'A003', 'Pointer to the rate record', 'KAPPL:TX MWSKZ', null, function (r) { return { ALAND: landOfProc(r.KALSM) }; });
  rel('T007A', 'T030K', 'Tax account determination', 'KTOPL:' + KTOPL + ' MWSKZ');
  rel('T007A', 'T005', 'Countries on this procedure', 'KALSM');
  rel('T007S', 'T007A', 'Tax code', 'KALSM MWSKZ');
  rel('T030K', 'SKAT', 'G/L account text', 'SPRAS:E KTOPL SAKNR=KONTS');
  rel('T005', 'T007A', 'Tax codes of the procedure', 'KALSM');
  rel('T005', 'T001', 'Company codes in this country', 'LAND1');
  rel('T005', 'T059P', 'Withholding tax types', 'LAND1');
  rel('T001', 'T005', 'Country and tax procedure', 'LAND1');
  rel('T001', 'T059P', 'Withholding tax types of the country', 'LAND1');
  rel('T001', 'SKB1', 'G/L accounts', 'BUKRS');
  rel('T001', 'LFB1', 'Suppliers', 'BUKRS');

  rel('WITH_ITEM', 'BKPF', 'Header', DOCKEY);
  rel('WITH_ITEM', 'BSEG', 'Supplier line', DOCKEY + ' BUZEI');
  rel('WITH_ITEM', 'T059Z', 'Withholding tax code and rate', 'WITHT WT_WITHCD', null, landOf);
  rel('WITH_ITEM', 'T059P', 'Withholding tax type', 'WITHT', null, landOf);
  rel('WITH_ITEM', 'LFBW', 'Supplier withholding setup', 'LIFNR=WT_ACCO BUKRS WITHT');
  rel('WITH_ITEM', 'LFA1', 'Supplier', 'LIFNR=WT_ACCO');
  rel('T059P', 'T059Z', 'Codes of this type', 'LAND1 WITHT');
  rel('T059P', 'T059U', 'Text', 'SPRAS:E LAND1 WITHT');
  rel('T059P', 'LFBW', 'Suppliers with this type', 'WITHT');
  rel('T059Z', 'T059P', 'Type', 'LAND1 WITHT');
  rel('T059Z', 'T059ZT', 'Text', 'SPRAS:E LAND1 WITHT WT_WITHCD');
  rel('T059U', 'T059P', 'Type', 'LAND1 WITHT');
  rel('T059ZT', 'T059Z', 'Code', 'LAND1 WITHT WT_WITHCD');
  rel('LFBW', 'LFA1', 'Supplier', 'LIFNR');
  rel('LFBW', 'LFB1', 'Company code data', 'LIFNR BUKRS');
  rel('LFBW', 'T059Z', 'Code and rate', 'WITHT WT_WITHCD', null, landOf);
  rel('LFBW', 'T059P', 'Type', 'WITHT', null, landOf);
  rel('LFBW', 'BSIK', 'Open items', 'BUKRS LIFNR');
  rel('LFBW', 'BSAK', 'Cleared items', 'BUKRS LIFNR');

  [['BSIK', 'BSAK', 'LIFNR', 'LFA1', 'LFB1', 'supplier'], ['BSID', 'BSAD', 'KUNNR', 'KNA1', 'KNB1', 'customer']].forEach(function (p) {
    [p[0], p[1]].forEach(function (t, i) {
      rel(t, 'BKPF', 'Header', DOCKEY);
      rel(t, 'BSEG', 'Line item', DOCKEY + ' BUZEI');
      if (i) rel(t, 'BKPF', 'Clearing document', '', null, clearing);
      if (i) rel(t, t, 'Everything this clearing closed', 'BUKRS ' + p[2] + ' AUGBL');
      rel(t, p[1 - i], (i ? 'Open' : 'Cleared') + ' items of this ' + p[5], 'BUKRS ' + p[2]);
      rel(t, p[3], p[5].charAt(0).toUpperCase() + p[5].slice(1), p[2]);
      rel(t, p[4], 'Company code data', p[2] + ' BUKRS');
      if (p[2] === 'LIFNR') rel(t, 'WITH_ITEM', 'Withholding tax rows', DOCKEY);
    });
  });

  rel('EKKO', 'EKPO', 'Items', 'EBELN');
  rel('EKKO', 'EKBE', 'History', 'EBELN');
  rel('EKKO', 'LFA1', 'Supplier', 'LIFNR');
  rel('EKKO', 'T001', 'Company code', 'BUKRS');
  rel('EKPO', 'EKKO', 'Header', 'EBELN');
  rel('EKPO', 'EKBE', 'History of this item', 'EBELN EBELP');
  rel('EKBE', 'EKPO', 'Purchase order item', 'EBELN EBELP');
  rel('EKBE', 'RBKP', 'Logistics invoice', 'BELNR GJAHR', is('VGABE', '2'));
  rel('EKBE', 'RSEG', 'Logistics invoice items', 'BELNR GJAHR', is('VGABE', '2'));
  rel('EKBE', 'BKPF', 'Accounting document of the receipt', 'AWTYP:MKPF', is('VGABE', '1'), awkey);
  rel('RBKP', 'RSEG', 'Items', 'BELNR GJAHR');
  rel('RBKP', 'BKPF', 'Accounting document', 'AWTYP:RMRP', null, awkey);
  rel('RBKP', 'LFA1', 'Invoicing party', 'LIFNR');
  rel('RSEG', 'RBKP', 'Header', 'BELNR GJAHR');
  rel('RSEG', 'EKPO', 'Purchase order item', 'EBELN EBELP');
  rel('RSEG', 'EKBE', 'Purchase order history', 'EBELN EBELP');
  rel('VBRK', 'VBRP', 'Items', 'VBELN');
  rel('VBRK', 'BKPF', 'Accounting document', DOCKEY);
  rel('VBRK', 'KNA1', 'Payer', 'KUNNR=KUNRG');
  rel('VBRP', 'VBRK', 'Header', 'VBELN');
  rel('VBRP', 'CEPC', 'Profit center', 'PRCTR KOKRS:' + KOKRS);

  rel('LFA1', 'LFB1', 'Company code data', 'LIFNR');
  rel('LFA1', 'LFBW', 'Withholding setup', 'LIFNR');
  rel('LFA1', 'CVI_VEND_LINK', 'Business partner link', 'VENDOR=LIFNR');
  rel('LFA1', 'EKKO', 'Purchase orders', 'LIFNR');
  rel('LFA1', 'T005', 'Country', 'LAND1');
  rel('LFB1', 'LFA1', 'General data', 'LIFNR');
  rel('LFB1', 'LFBW', 'Withholding setup', 'LIFNR BUKRS');
  rel('LFB1', 'BSIK', 'Open items', 'BUKRS LIFNR');
  rel('LFB1', 'BSAK', 'Cleared items', 'BUKRS LIFNR');
  rel('LFB1', 'SKB1', 'Reconciliation account', 'BUKRS SAKNR=AKONT');
  rel('KNA1', 'KNB1', 'Company code data', 'KUNNR');
  rel('KNA1', 'CVI_CUST_LINK', 'Business partner link', 'CUSTOMER=KUNNR');
  rel('KNA1', 'T005', 'Country', 'LAND1');
  rel('KNB1', 'KNA1', 'General data', 'KUNNR');
  rel('KNB1', 'BSID', 'Open items', 'BUKRS KUNNR');
  rel('KNB1', 'BSAD', 'Cleared items', 'BUKRS KUNNR');
  rel('KNB1', 'SKB1', 'Reconciliation account', 'BUKRS SAKNR=AKONT');
  rel('BUT000', 'CVI_VEND_LINK', 'Supplier link', 'PARTNER_GUID');
  rel('BUT000', 'CVI_CUST_LINK', 'Customer link', 'PARTNER_GUID');
  rel('CVI_VEND_LINK', 'BUT000', 'Business partner', 'PARTNER_GUID');
  rel('CVI_VEND_LINK', 'LFA1', 'Supplier', 'LIFNR=VENDOR');
  rel('CVI_CUST_LINK', 'BUT000', 'Business partner', 'PARTNER_GUID');
  rel('CVI_CUST_LINK', 'KNA1', 'Customer', 'KUNNR=CUSTOMER');
  rel('SKA1', 'SKB1', 'Company code data', 'SAKNR');
  rel('SKA1', 'SKAT', 'Text', 'SPRAS:E KTOPL SAKNR');
  rel('SKB1', 'SKA1', 'Chart of accounts data', 'KTOPL:' + KTOPL + ' SAKNR');
  rel('SKB1', 'SKAT', 'Text', 'SPRAS:E KTOPL:' + KTOPL + ' SAKNR');
  rel('SKB1', 'ACDOCA', 'Journal lines on this account', 'RLDNR:0L RBUKRS=BUKRS GJAHR:' + YEAR + ' RACCT=SAKNR');
  rel('SKAT', 'SKA1', 'Account', 'KTOPL SAKNR');
  rel('CSKS', 'CSKT', 'Text', 'SPRAS:E KOKRS KOSTL');
  rel('CSKS', 'CEPC', 'Profit center', 'PRCTR KOKRS');
  rel('CSKS', 'ACDOCA', 'Journal lines on this cost center', 'RLDNR:0L RBUKRS=BUKRS GJAHR:' + YEAR + ' RCNTR=KOSTL');
  rel('CSKT', 'CSKS', 'Cost center', 'KOKRS KOSTL');
  rel('CEPC', 'CEPCT', 'Text', 'SPRAS:E PRCTR KOKRS');
  rel('CEPC', 'CSKS', 'Cost centers assigned', 'PRCTR');
  rel('CEPCT', 'CEPC', 'Profit center', 'PRCTR KOKRS');
  rel('T003', 'T003T', 'Text', 'SPRAS:E BLART');
  rel('T003T', 'T003', 'Document type', 'BLART');

  /* the selection a join produces, in the field order of the target table; null when it does not apply */
  function joinOf(r, row) {
    if (r.when && !r.when(row)) return null;
    var t = TABLES[r.to], out = [], ok = true;
    r.spec.forEach(function (tok) {
      var m = /^(\w+?)(<=|=|:)(.*)$/.exec(tok) || [0, tok, '', ''], v = m[2] === ':' ? m[3] : row[m[2] ? m[3] : m[1]];
      if (v === '' || v == null) ok = false;
      out.push({ f: m[1], op: m[2] === '<=' ? 'LE' : 'EQ', v: v });
    });
    if (r.fn) { var x = r.fn(row); if (!x) return null; Object.keys(x).forEach(function (f) { if (!x[f]) ok = false; out.push({ f: f, op: 'EQ', v: x[f] }); }); }
    if (!ok) return null;
    out.forEach(function (c) { c.v = show(t.by[c.f], c.v, null); });
    return out.sort(function (a, b) { return t.f.indexOf(t.by[a.f]) - t.f.indexOf(t.by[b.f]); });
  }
  function follows(id, row) {
    var out = [];
    (REL[id] || []).forEach(function (r) {
      var j = joinOf(r, row);
      if (!j) return;
      var n = run(r.to, j, 1e9).total;
      if (n) out.push({ to: r.to, label: r.label, crit: j, n: n });
    });
    return out;
  }

  /* ------------------------------------------------------------
     4. ENGINE
     ------------------------------------------------------------ */
  var OPS = [['EQ', '=', '='], ['NE', '≠', '<>'], ['GT', '>', '>'], ['GE', '≥', '>='], ['LT', '<', '<'], ['LE', '≤', '<='],
    ['BT', 'between', 'BETWEEN'], ['CP', 'contains', 'LIKE'], ['IN', 'in list', 'IN'], ['BL', 'is blank', '='], ['NB', 'not blank', '<>']];
  var OPBY = {}; OPS.forEach(function (o) { OPBY[o[0]] = o; });

  function group(n, dec) {
    var neg = n < 0, s = Math.abs(n).toFixed(dec), p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.') + (neg ? '-' : '');
  }
  function dmy(v) { return v ? v.slice(6, 8) + '.' + v.slice(4, 6) + '.' + v.slice(0, 4) : ''; }
  function decOf(fd, row) {
    if (fd.kind === '$') return DEC[row && row._c && row._c[fd.arg]] != null ? DEC[row._c[fd.arg]] : 2;
    return fd.kind === 'R' ? 5 : fd.kind === 'Q' ? 3 : fd.kind === 'F' ? 2 : 0;
  }
  /* a stored value as SE16N prints it: dates converted, leading zeros dropped, the minus sign behind the amount */
  function show(fd, v, row) {
    if (v == null || v === '') return '';
    if (fd.kind === 'D' || fd.kind === 'G') return dmy(v);
    if (fd.num) return fd.kind === 'I' ? String(v) : group(v, decOf(fd, row));
    if (fd.kind === 'A') return String(v).replace(/^0+(?=\d)/, '');
    return String(v);
  }
  /* the form two values are compared in */
  function canon(fd, v) {
    if (fd.num) return +v || 0;
    v = v == null ? '' : String(v);
    if (fd.kind === 'A' && /^\d+$/.test(v)) return pad(v.replace(/^0+(?=\d)/, ''), 10);
    return v.toUpperCase();
  }
  /* what the visitor typed → comparable value; undefined when it cannot be read */
  /* a calendar date or nothing: 31.02.2026 is refused, not searched for */
  function realDate(y, m, d) {
    var t = new Date(Date.UTC(+y, +m - 1, +d));
    return +y > 999 && t.getUTCFullYear() === +y && t.getUTCMonth() === +m - 1 && t.getUTCDate() === +d ? y + pad(m, 2) + pad(d, 2) : undefined;
  }
  function parse(fd, raw) {
    var s = String(raw == null ? '' : raw).trim(), m;
    if (s === '') return null;
    if (fd.kind === 'D' || fd.kind === 'G') {
      if ((m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s))) return realDate(m[3], m[2], m[1]);
      if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return realDate(m[1], m[2], m[3]);
      return (m = /^(\d{4})(\d{2})(\d{2})$/.exec(s)) ? realDate(m[1], m[2], m[3]) : undefined;
    }
    if (fd.num) {
      var neg = /-$/.test(s) || /^-/.test(s), n = parseFloat(s.replace(/[,\s-]/g, ''));
      return isNaN(n) ? undefined : neg ? -n : n;
    }
    if (fd.kind === 'N' && /^\d+$/.test(s) && s.length < +fd.arg) return pad(s, +fd.arg);
    return canon(fd, s);
  }
  function wild(s) {
    var star = /[*+]/.test(s), re = s.replace(/[.?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\+/g, '.');
    return new RegExp(star ? '^' + re + '$' : re, 'i');
  }
  /* criteria → tests. Empty rows are ignored, as on a selection screen. */
  function compile(id, crit) {
    var t = TABLES[id], tests = [], active = [], errors = [];
    crit.forEach(function (c, i) {
      var fd = t.by[c.f], op = c.op || 'EQ', a, b, list;
      if (!fd) return;
      function bad(what) { errors.push({ i: i, f: c.f, msg: c.f + ': ' + what }); }
      function hint() { return fd.kind === 'D' || fd.kind === 'G' ? 'not a date, use DD.MM.YYYY' : 'not a number'; }
      if (op === 'BL' || op === 'NB') {
        tests.push(function (r) { var v = r[c.f], blank = v === '' || v == null || (fd.num && !v); return op === 'BL' ? blank : !blank; });
        active.push({ f: c.f, op: op, fd: fd }); return;
      }
      if (op === 'CP') {
        if (String(c.v || '').trim() === '') return;
        var re = wild(String(c.v).trim());
        tests.push(function (r) { return re.test(show(fd, r[c.f], r)) || re.test(String(r[c.f])); });
        active.push({ f: c.f, op: op, fd: fd, raw: String(c.v).trim() }); return;
      }
      if (op === 'IN') {
        list = String(c.v || '').split(/[,;\s]+/).filter(Boolean).map(function (x) { return parse(fd, x); });
        if (!list.length) return;
        if (list.indexOf(undefined) >= 0) return bad(hint());
        tests.push(function (r) { return list.indexOf(canon(fd, r[c.f])) >= 0; });
        active.push({ f: c.f, op: op, fd: fd, list: list }); return;
      }
      a = parse(fd, c.v);
      if (a === undefined) return bad(hint());
      if (op === 'BT') {
        b = parse(fd, c.v2);
        if (b === undefined) return bad(hint());
        if (a === null && b === null) return;
        if (a === null || b === null) return bad('between needs two values');
        if (a > b) { var s = a; a = b; b = s; }
        tests.push(function (r) { var v = canon(fd, r[c.f]); return v >= a && v <= b; });
        active.push({ f: c.f, op: op, fd: fd, a: a, b: b }); return;
      }
      if (a === null) return;
      tests.push(function (r) {
        var v = canon(fd, r[c.f]);
        return op === 'EQ' ? v === a : op === 'NE' ? v !== a : op === 'GT' ? v > a : op === 'GE' ? v >= a : op === 'LT' ? v < a : v <= a;
      });
      active.push({ f: c.f, op: op, fd: fd, a: a });
    });
    return { tests: tests, active: active, errors: errors };
  }
  function run(id, crit, max) {
    var c = compile(id, crit), rows = [], total = 0;
    if (c.errors.length) return { rows: [], total: 0, cut: false, errors: c.errors, active: c.active };
    TABLES[id].rows.forEach(function (r) {
      for (var i = 0; i < c.tests.length; i++) if (!c.tests[i](r)) return;
      total++;
      if (rows.length < max) rows.push(r);
    });
    return { rows: rows, total: total, cut: total > rows.length, errors: [], active: c.active };
  }

  /* Access check: a teaching model of the access path, not a database optimiser.
     key   leading key fields that pin one business object
     idx   field sets the large tables are routinely read by
     lead  the first key field alone: a range, not a hit                         */
  var ACCESS = {
    BKPF: { key: ['BUKRS BELNR'], idx: ['AWTYP AWKEY', 'BUKRS BUDAT', 'BUKRS XBLNR'], lead: 'BUKRS', add: 'BUKRS + BELNR + GJAHR', year: 1 },
    BSEG: { key: ['BUKRS BELNR'], lead: 'BUKRS', add: 'BUKRS + BELNR + GJAHR', year: 1 },
    ACDOCA: { key: ['RLDNR RBUKRS BELNR'], idx: ['RBUKRS RACCT', 'RBUKRS LIFNR', 'RBUKRS KUNNR', 'RBUKRS RCNTR', 'RBUKRS PRCTR'], lead: 'RBUKRS',
      add: 'RLDNR + RBUKRS + GJAHR + BELNR', year: 1, ledger: 1 },
    BSET: { key: ['BUKRS BELNR'], lead: 'BUKRS', add: 'BUKRS + BELNR + GJAHR', year: 1 },
    WITH_ITEM: { key: ['BUKRS BELNR'], lead: 'BUKRS', add: 'BUKRS + BELNR + GJAHR', year: 1 },
    BSIK: { key: ['BUKRS LIFNR'], lead: 'BUKRS', add: 'BUKRS + LIFNR' }, BSAK: { key: ['BUKRS LIFNR'], lead: 'BUKRS', add: 'BUKRS + LIFNR' },
    BSID: { key: ['BUKRS KUNNR'], lead: 'BUKRS', add: 'BUKRS + KUNNR' }, BSAD: { key: ['BUKRS KUNNR'], lead: 'BUKRS', add: 'BUKRS + KUNNR' },
    EKKO: { key: ['EBELN'], idx: ['LIFNR'], add: 'EBELN' }, EKPO: { key: ['EBELN'], add: 'EBELN + EBELP' }, EKBE: { key: ['EBELN'], add: 'EBELN + EBELP' },
    RBKP: { key: ['BELNR'], add: 'BELNR + GJAHR', year: 1 }, RSEG: { key: ['BELNR'], add: 'BELNR + GJAHR', year: 1 },
    VBRK: { key: ['VBELN'], add: 'VBELN' }, VBRP: { key: ['VBELN'], add: 'VBELN + POSNR' }
  };
  function access(id, active) {
    var t = TABLES[id], a = ACCESS[id], hit = {}, any = {}, path = null, level, n = t.rows.length;
    active.forEach(function (c) {
      any[c.f] = 1;
      if (c.op === 'EQ' || c.op === 'IN' || (c.op === 'BT' && (c.fd.kind === 'D' || c.fd.num)) || (c.fd.kind === 'D' && /^[GL][TE]$/.test(c.op))) hit[c.f] = 1;
    });
    function covers(p) { return p.split(' ').every(function (f) { return hit[f]; }); }
    if (!a) return { level: 'small', word: 'small table', title: 'Small table: reading it whole is fine', why: 'Master data and configuration tables are short. A key still makes the answer exact.', fields: [] };
    (a.key || []).forEach(function (p) { if (!path && covers(p)) { path = p; level = 'key'; } });
    (a.idx || []).forEach(function (p) { if (!path && covers(p)) { path = p; level = 'idx'; } });
    var out = { level: level, fields: path ? path.split(' ') : [] }, tip = [];
    if (level === 'key') {
      out.word = 'selected by key'; out.title = 'Selected by key: ' + t.keys.filter(function (f) { return hit[f]; }).join(' + ');
      out.why = 'The leading key fields are given, so the database goes straight to the rows.';
    } else if (level === 'idx') {
      out.word = 'selected by index'; out.title = 'Selected by an indexed path: ' + path.split(' ').join(' + ');
      out.why = 'Not the primary key, but a field set this table is routinely read by.';
    } else if (a.ledger && hit.RBUKRS && hit.BELNR) {
      out.level = 'part'; out.word = 'key incomplete'; out.fields = ['RBUKRS', 'BELNR'];
      out.title = 'Key incomplete on ACDOCA: add RLDNR';
      out.why = 'Every ledger repeats the document. Without the ledger the rows and the totals double.';
    } else if (a.lead && hit[a.lead]) {
      out.level = 'part'; out.word = 'partial key'; out.fields = [a.lead];
      out.title = 'Partial key on ' + id + ': only ' + a.lead + ' is restricted';
      out.why = 'The database reads every row of that company code, then filters. Add ' + a.add.replace(a.lead + ' + ', '') + '.';
    } else {
      var used = Object.keys(any);
      out.level = 'scan'; out.word = 'full table scan';
      out.title = 'Full table scan on ' + id + ': add ' + a.add;
      out.why = (used.length ? used.join(', ') + (used.length > 1 ? ' are' : ' is') + ' not at the start of the key, so every row is read to answer.'
        : 'Nothing is restricted, so every row is read.') + ' Here that is ' + n + ' rows. In production it can be hundreds of millions.';
    }
    if (out.level === 'key' && a.year && !hit.GJAHR) tip.push('GJAHR is open: document numbers start again every year.');
    if (a.ledger && out.level === 'idx' && !hit.RLDNR) tip.push('RLDNR is open: every ledger answers.');
    out.tip = tip.join(' ');
    return out;
  }
  /* rows the access path has to touch, under the same model */
  function touched(id, crit, acc) {
    if (acc.level === 'scan' || acc.level === 'small') return TABLES[id].rows.length;
    return run(id, crit.filter(function (c) { return acc.fields.indexOf(c.f) >= 0 && c.op !== 'NE' && c.op !== 'CP' && c.op !== 'NB'; }), 1e9).total;
  }

  /* the selection as an ABAP SQL statement */
  function sqlOf(id, crit, max, cols) {
    var t = TABLES[id], c = compile(id, crit), lines = [], notes = false;
    function lit(fd, v) {
      if (fd.num) return String(v);
      if (fd.kind === 'G') { notes = true; return "'" + (99999999 - +v) + "'"; }
      return "'" + String(v).replace(/'/g, "''") + "'";
    }
    c.active.forEach(function (x) {
      var f = x.f.toLowerCase(), fd = x.fd, inv = fd.kind === 'G', s, op = x.op;
      if (inv) op = { GT: 'LT', GE: 'LE', LT: 'GT', LE: 'GE' }[op] || op;
      if (x.op === 'BL' || x.op === 'NB') s = f + ' ' + OPBY[x.op][2] + ' ' + (fd.num ? '0' : fd.kind === 'D' ? "'00000000'" : "''");
      else if (x.op === 'CP') s = f + " LIKE '" + (/[*+]/.test(x.raw) ? x.raw.replace(/\*/g, '%').replace(/\+/g, '_') : '%' + x.raw + '%').replace(/'/g, "''") + "'";
      else if (x.op === 'IN') s = f + ' IN ( ' + x.list.map(function (v) { return lit(fd, v); }).join(', ') + ' )';
      else if (x.op === 'BT') s = f + ' BETWEEN ' + lit(fd, inv ? x.b : x.a) + ' AND ' + lit(fd, inv ? x.a : x.b);
      else s = f + ' ' + OPBY[op][2] + ' ' + lit(fd, x.a);
      if (inv) s += '   " ' + (x.op === 'BT' ? show(fd, x.a) + ' to ' : '') + show(fd, x.op === 'BT' ? x.b : x.a) + ', stored inverted';
      lines.push(s);
    });
    var list = cols && cols.length && cols.length < t.f.length && cols.join(' ') !== t.def.join(' ') ? cols.join(', ').toLowerCase() : '*';
    var out = ['SELECT ' + list, '  FROM ' + id.toLowerCase()];
    lines.forEach(function (s, i) { out.push((i ? '    AND ' : '  WHERE ') + s); });
    out.push('  INTO TABLE @DATA(lt_' + id.toLowerCase() + ') UP TO ' + max + ' ROWS.');
    return out.join('\n');
  }

  /* ------------------------------------------------------------
     5. INTERFACE
     State lives in S. Nothing is stored: a reload starts again.
     ------------------------------------------------------------ */
  function boot(doc) {
    function $(id) { return doc.getElementById(id); }
    var app = $('explorer');
    if (!app) return;
    var win = doc.defaultView;
    var CATS = [['T', 'Transactional'], ['M', 'Master data'], ['C', 'Configuration']];
    var CATNAME = { T: 'Transactional', M: 'Master data', C: 'Configuration' };
    var KEY = '<svg class="tx-key" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><circle cx="4.6" cy="8" r="2.9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7.5 8h7M12 8v2.6M14.5 8v1.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    var CHECK = '<svg class="tx-check" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 8.4l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var LVL = { key: 'Key', idx: 'Index', part: 'Partial key', scan: 'Full scan', small: 'Small table', err: 'Check value' };
    var S = { table: 'BKPF', crit: [], max: 500, res: null, stale: true, sort: null, sel: null, view: [], cols: {}, names: 'tech', trail: [], follow: [],
      mission: 0, parts: {}, done: {}, feed: null, hint: false, note: '' };

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function say(msg) { var l = $('tx-live'); l.textContent = ''; win.setTimeout(function () { l.textContent = msg; }, 40); }
    function tab() { return TABLES[S.table]; }
    function cols() { return S.cols[S.table] || tab().def; }
    function copy(c) { return { f: c.f, op: c.op || 'EQ', v: c.v == null ? '' : String(c.v), v2: c.v2 == null ? '' : String(c.v2) }; }
    function keyText(t, r) { return t.keys.map(function (k) { return show(t.by[k], r[k], r); }).join(' '); }
    function cls(fd) { return (fd.k ? 'is-key' : '') + (fd.num ? ' is-num' : ''); }

    /* ---- table picker ---- */
    function renderPicker() {
      var q = $('tx-find').value.trim().toUpperCase(), html = '', shown = 0;
      CATS.forEach(function (c) {
        var items = '';
        ORDER.forEach(function (id) {
          var t = TABLES[id], via = '';
          if (t.cat !== c[0]) return;
          if (q && id.indexOf(q) < 0 && t.d.toUpperCase().indexOf(q) < 0) {
            var f = q.length > 2 && t.f.filter(function (x) { return x.n.indexOf(q) === 0; })[0];
            if (!f) return;
            via = f.n;
          }
          shown++;
          items += '<li><button type="button" class="tx-tab" data-table="' + id + '"' + (id === S.table ? ' aria-current="true"' : '') + '><b>' + id + '</b>' +
            '<span>' + esc(t.d) + (via ? ' <u>has ' + via + '</u>' : '') + '</span><i>' + KEY + t.keys.length + '<span class="tx-sr"> key fields</span></i></button></li>';
        });
        if (items) html += '<li class="tx-grp"><span>' + c[1] + '</span><ul>' + items + '</ul></li>';
      });
      $('tx-list').innerHTML = html || '<li class="tx-none">No table or field matches.</li>';
      $('tx-found').textContent = shown + ' of ' + ORDER.length;
      $('tx-picknow').textContent = S.table;
    }
    function picker(open) {
      var p = app.querySelector('.tx-picker');
      p.classList.toggle('is-open', open);
      $('tx-picktoggle').setAttribute('aria-expanded', String(open));
    }

    /* ---- table head and trail ---- */
    function renderHead() {
      var t = tab();
      $('tx-head').innerHTML = '<div class="tx-hd"><h3><code>' + t.id + '</code>' + esc(t.d) + '</h3><p class="tx-tags"><span>' + CATNAME[t.cat] + '</span><span>' + t.rows.length + ' rows here</span>' +
        (t.big ? '<span class="is-warn">Large in production</span>' : '') + (t.view ? '<span>Compatibility view in S/4HANA</span>' : '') + '</p></div>' +
        '<p class="tx-keys"><span>' + KEY + 'Key</span>' + t.keys.map(function (k) { return '<code>' + k + '</code>'; }).join('') + '</p>' +
        (t.note ? '<p class="tx-note">' + esc(t.note) + '</p>' : '');
    }
    function renderTrail() {
      var h = '';
      S.trail.forEach(function (st, i) {
        var last = i === S.trail.length - 1;
        h += (i ? '<i aria-hidden="true">' + (st.how === 'follow' ? '›' : '/') + '</i>' : '') +
          '<button type="button" class="tx-step" data-step="' + i + '"' + (last ? ' aria-current="step"' : '') + '>' + st.t + '</button>';
      });
      $('tx-trail').innerHTML = h;
      $('tx-clear').hidden = S.trail.length < 2;
      var el = $('tx-trail'); el.scrollLeft = el.scrollWidth;
    }

    /* ---- selection screen ---- */
    function fieldOptions(t, cur) {
      var k = '', o = '';
      t.f.forEach(function (f) {
        var s = '<option value="' + f.n + '"' + (f.n === cur ? ' selected' : '') + '>' + f.n + ' · ' + esc(f.l) + '</option>';
        if (f.k) k += s; else o += s;
      });
      return '<optgroup label="Key fields">' + k + '</optgroup>' + (o ? '<optgroup label="Other fields">' + o + '</optgroup>' : '');
    }
    function ph(fd, op) {
      if (op === 'BL' || op === 'NB') return 'no value needed';
      if (op === 'IN') return 'A, B, C';
      if (op === 'CP') return '*text*';
      if (fd.kind === 'D' || fd.kind === 'G') return 'DD.MM.YYYY';
      return op === 'BT' ? 'from' : '';
    }
    function helpValues(t, fd) {
      if (fd.num) return '';
      var seen = {}, out = '', n = 0;
      for (var i = 0; i < t.rows.length && n < 30; i++) {
        var v = show(fd, t.rows[i][fd.n], t.rows[i]);
        if (v !== '' && !seen[v]) { seen[v] = 1; n++; out += '<option value="' + esc(v) + '">'; }
      }
      return out;
    }
    function renderCrit() {
      var t = tab(), h = '';
      S.crit.forEach(function (c, i) {
        var fd = t.by[c.f], two = c.op === 'BT', none = c.op === 'BL' || c.op === 'NB';
        h += '<div class="tx-crow' + (fd.k ? ' is-key' : '') + '" data-i="' + i + '">' +
          '<select class="tx-f" aria-label="Field ' + (i + 1) + '">' + fieldOptions(t, c.f) + '</select>' +
          '<select class="tx-op" aria-label="Operator for ' + c.f + '">' + OPS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === c.op ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
          '<span class="tx-vals' + (two ? ' is-two' : '') + '">' +
          '<input class="tx-v" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Value for ' + c.f + '" value="' + esc(c.v) + '" placeholder="' + ph(fd, c.op) + '"' + (none ? ' disabled' : '') + ' list="tx-dl-' + i + '">' +
          (two ? '<input class="tx-v2" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Upper value for ' + c.f + '" value="' + esc(c.v2) + '" placeholder="to">' : '') + '</span>' +
          '<button type="button" class="tx-x" aria-label="Remove criterion ' + c.f + '"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' +
          '<datalist id="tx-dl-' + i + '">' + helpValues(t, fd) + '</datalist></div>';
      });
      $('tx-crit').innerHTML = h || '<p class="tx-nocrit">No criteria: the whole table is selected.</p>';
    }
    function paint(text) {
      return text.split('\n').map(function (ln) {
        var out = '', re = /('(?:[^']|'')*')|( {3}".*$)|\b([A-Z]{2,})\b/g, m, at = 0;
        while ((m = re.exec(ln))) {
          out += esc(ln.slice(at, m.index)) + '<span class="' + (m[1] ? 's' : m[2] ? 'c' : 'k') + '">' + esc(m[0]) + '</span>';
          at = re.lastIndex;
        }
        return out + esc(ln.slice(at));
      }).join('\n');
    }
    /* the access light and the SELECT follow every keystroke */
    function renderQuery() {
      var c = compile(S.table, S.crit), a = c.errors.length ? { level: 'err', title: c.errors[0].msg, why: 'Execute waits until the value can be read.', tip: '' } : access(S.table, c.active);
      var el = $('tx-light');
      el.className = 'tx-light is-' + a.level;
      el.innerHTML = '<span class="tx-lvl">' + LVL[a.level] + '</span><div><b>' + esc(a.title) + '</b><span>' + esc(a.why + (a.tip ? ' ' + a.tip : '')) + '</span></div>';
      S.sql = sqlOf(S.table, S.crit, S.max, cols());
      $('tx-sql').innerHTML = paint(S.sql);
      $('tx-sqltitle').textContent = S.res && !S.stale ? 'What you just ran' : 'What Execute will run';
      Array.prototype.forEach.call($('tx-crit').querySelectorAll('.tx-crow'), function (row, i) {
        var bad = c.errors.some(function (e) { return e.i === i; });
        Array.prototype.forEach.call(row.querySelectorAll('input'), function (inp) { if (bad) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); });
      });
    }
    function touch() {
      S.stale = true; S.note = '';
      renderQuery(); renderStatus();
    }

    /* ---- result list ---- */
    function renderStatus(err) {
      var r = S.res, t = tab(), h;
      if (err) h = '<b class="is-bad">Not executed</b><span>' + esc(err) + '</span>';
      else if (!r) h = '<b>' + t.id + '</b>' + (S.note ? '' : '<span>' + t.rows.length + ' rows in the table. Press Execute to read.</span>');
      else {
        /* never more than two lines on a phone: a count or a changed selection replaces the detail */
        h = '<b>' + t.id + ' · ' + (r.cut ? 'first ' + r.rows.length + ' of ' + r.total : r.total) + (r.total === 1 ? ' hit' : ' hits') + '</b>' +
          '<span class="tx-lvl is-' + r.acc.level + '">' + r.acc.word + '</span>' +
          (S.note ? '' : S.stale ? '<span class="tx-stale">Selection changed: execute again</span>'
            : '<span>' + r.read + ' of ' + r.n + ' rows read</span>' + (r.sum ? '<span>Σ applies SHKZG</span>' : ''));
      }
      if (S.note) h += '<span class="tx-count">' + esc(S.note) + '</span>';
      $('tx-status').innerHTML = h;
      app.querySelector('.tx-result').classList.toggle('is-stale', !!(r && S.stale));
    }
    function renderResult(err) {
      var t = tab(), res = S.res, box = $('tx-gridbox'), h;
      if (!res) {
        h = '<table class="tx-grid tx-dict"><caption>No result yet. The fields of ' + t.id + ':</caption><thead><tr><th scope="col">Field</th><th scope="col">Label</th><th scope="col">Type</th><th scope="col">Key</th></tr></thead><tbody>';
        t.f.forEach(function (fd) { h += '<tr><td class="' + (fd.k ? 'is-key' : '') + '">' + fd.n + '</td><td>' + esc(fd.l) + '</td><td>' + fd.dt + '</td><td>' + (fd.k ? KEY + '<span class="tx-sr">key</span>' : '') + '</td></tr>'; });
        box.innerHTML = h + '</tbody></table>';
        S.view = []; renderStatus(err);
        return;
      }
      var fds = cols().map(function (n) { return t.by[n]; }), rows = res.rows, tech = S.names === 'tech';
      if (S.sort) {
        var sf = t.by[S.sort.f], dir = S.sort.dir;
        rows = rows.slice().sort(function (a, b) { var x = canon(sf, a[sf.n]), y = canon(sf, b[sf.n]); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
      }
      S.view = rows;
      h = '<table class="tx-grid"><caption class="tx-sr">' + t.id + ', ' + rows.length + ' rows</caption><thead><tr><th scope="col" class="tx-c0"><span class="tx-sr">Row</span></th>';
      fds.forEach(function (fd) {
        var so = S.sort && S.sort.f === fd.n ? S.sort.dir : 0;
        h += '<th scope="col" class="' + cls(fd) + '" aria-sort="' + (so > 0 ? 'ascending' : so < 0 ? 'descending' : 'none') + '">' +
          '<button type="button" class="tx-th" data-sort="' + fd.n + '" title="' + esc(fd.n + ' · ' + fd.l + ' · ' + fd.dt) + '">' +
          '<b>' + (fd.k ? KEY : '') + esc(tech ? fd.n : fd.l) + '<i aria-hidden="true">' + (so > 0 ? '▲' : so < 0 ? '▼' : '') + '</i></b><small>' + esc(tech ? fd.l : fd.n) + '</small></button></th>';
      });
      h += '</tr></thead><tbody>';
      if (!rows.length) h += '<tr class="tx-zero"><td colspan="' + (fds.length + 1) + '">No rows match this selection. Check the company code and the fiscal year first.</td></tr>';
      var at = Math.max(0, rows.indexOf(S.sel));
      rows.forEach(function (r, i) {
        var on = r === S.sel;
        h += '<tr data-r="' + i + '"' + (on ? ' class="is-sel"' : '') + '><td class="tx-c0"><button type="button" class="tx-pick" aria-pressed="' + on + '" tabindex="' + (i === at ? 0 : -1) + '" aria-label="Row ' + (i + 1) + ': ' + esc(keyText(t, r)) + '">' + (i + 1) + '</button></td>';
        fds.forEach(function (fd) { h += '<td class="' + cls(fd) + '">' + esc(show(fd, r[fd.n], r)) + '</td>'; });
        h += '</tr>';
      });
      h += '</tbody>';
      res.sum = false;
      if (rows.length > 1 && fds.some(function (fd) { return fd.kind === '$'; })) {
        var signed = !!t.by.SHKZG;
        res.sum = signed;
        h += '<tfoot><tr><td class="tx-c0" title="' + (signed ? 'Totals with SHKZG applied: H rows count negative' : 'Totals') + '">Σ</td>';
        fds.forEach(function (fd) {
          if (fd.kind !== '$') { h += '<td class="' + cls(fd) + '"></td>'; return; }
          var cur, mixed = false, s = 0;
          rows.forEach(function (r) {
            var c = (r._c && r._c[fd.arg]) || '';
            if (cur === undefined) cur = c; else if (cur !== c) mixed = true;
            s += Math.round(r[fd.n] * 1000) * (signed && r.SHKZG === 'H' ? -1 : 1);
          });
          h += '<td class="' + cls(fd) + '" title="' + (mixed ? 'More than one currency in this column' : cur) + '">' + (mixed ? 'mixed' : group(s / 1000, DEC[cur] != null ? DEC[cur] : 2)) + '</td>';
        });
        h += '</tr></tfoot>';
      }
      box.innerHTML = h + '</table>';
      renderStatus();
    }
    function selectRow(i, quiet) {
      var row = S.view[i], box = $('tx-gridbox');
      if (!row) return;
      Array.prototype.forEach.call(box.querySelectorAll('tbody tr[data-r]'), function (tr) {
        var on = +tr.getAttribute('data-r') === i, b = tr.querySelector('.tx-pick');
        tr.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? 0 : -1;
      });
      S.sel = row;
      renderFollow();
      if (!quiet) { say('Row ' + (i + 1) + ' selected. ' + S.follow.length + ' related tables offered.'); checkMission('select'); }
    }
    function renderColumns() {
      var t = tab(), on = cols(), h = '<div class="tx-cols-h"><b>Columns of ' + t.id + '</b><span id="tx-colcount">' + on.length + ' of ' + t.f.length + ' shown</span></div><ul>';
      t.f.forEach(function (fd) {
        h += '<li><label><input type="checkbox" data-col="' + fd.n + '"' + (on.indexOf(fd.n) >= 0 ? ' checked' : '') + '><b>' + fd.n + '</b><span>' + esc(fd.l) + '</span><i>' + fd.dt + (fd.k ? ' · key' : '') + '</i></label></li>';
      });
      $('tx-cols').innerHTML = h + '</ul><div class="tx-cols-f"><button type="button" class="tx-mini" data-colset="def">Default</button><button type="button" class="tx-mini" data-colset="all">All</button><button type="button" class="tx-mini is-on" data-colset="close">Done</button></div>';
    }
    function columns(open) {
      $('tx-cols').hidden = !open;
      $('tx-colbtn').setAttribute('aria-expanded', String(open));
    }

    /* ---- follow the key ---- */
    function renderFollow() {
      var el = $('tx-follow'), row = S.sel, t = tab();
      S.follow = S.res && row ? follows(S.table, row) : [];
      if (!S.res || !row) {
        el.innerHTML = '<p class="tx-follow-h"><b>Follow the key</b><span>' + (S.res && S.res.rows.length ? 'Select a row. Its key opens the related tables with the join filled in.' : 'A selected row offers its related tables here.') + '</span></p>';
        return;
      }
      el.innerHTML = '<p class="tx-follow-h"><b>Follow the key</b><span>' + t.id + ' ' + esc(keyText(t, row)) + (S.follow.length ? '' : ' has no related rows in this data set.') + '</span></p><div class="tx-follow-list">' +
        S.follow.map(function (o, i) {
          return '<button type="button" class="tx-go" data-go="' + i + '"><b>' + o.to + '</b><i>' + o.n + (o.n === 1 ? ' row' : ' rows') + '</i><span>' + esc(o.label) + '</span><small>' +
            o.crit.map(function (c) { return c.f; }).join(' · ') + '</small></button>';
        }).join('') + '</div>';
    }

    /* ---- open a table, execute ---- */
    function openTable(id, o) {
      o = o || {};
      var t = TABLES[id], last = S.trail[S.trail.length - 1];
      if (!t) return;
      S.table = id;
      S.crit = o.crit ? o.crit.map(copy) : t.sel.map(function (f) { return copy({ f: f }); });
      S.res = null; S.sel = null; S.sort = null; S.stale = true; S.follow = []; S.note = '';
      if (o.how !== 'step') {
        var step = { t: id, how: o.how || 'open', crit: S.crit.map(copy), ran: false };
        if (last && step.how !== 'follow' && (last.t === id || !last.ran)) { step.how = last.how; S.trail[S.trail.length - 1] = step; }
        else { S.trail.push(step); if (S.trail.length > 8) S.trail.shift(); }
      }
      columns(false);
      renderPicker(); renderHead(); renderTrail(); renderCrit(); renderQuery(); renderColumns(); renderResult(); renderFollow(); mapState();
      if (o.run) execute(o.quiet);
    }
    function execute(quiet) {
      var max = Math.max(1, Math.min(9999, parseInt($('tx-max').value, 10) || 500));
      S.max = max; $('tx-max').value = max; S.note = '';
      var r = run(S.table, S.crit, max), step = S.trail[S.trail.length - 1];
      if (r.errors.length) {
        S.res = null; S.sel = null; S.stale = true;
        renderQuery(); renderResult(r.errors[0].msg); renderFollow();
        say('Not executed. ' + r.errors[0].msg);
        return;
      }
      var acc = access(S.table, r.active);
      S.res = { rows: r.rows, total: r.total, cut: r.cut, acc: acc, read: touched(S.table, S.crit, acc), n: tab().rows.length };
      S.stale = false; S.sort = null; S.sel = r.rows.length === 1 ? r.rows[0] : null;
      step.ran = true; step.crit = S.crit.map(copy);
      renderQuery(); renderResult(); renderFollow(); mapState();
      say(S.table + ': ' + (r.cut ? 'first ' + r.rows.length + ' of ' + r.total : r.total) + (r.total === 1 ? ' hit, ' : ' hits, ') + acc.word + '.');
      if (quiet) return;
      checkMission('run');
      /* the answer must be in view: on a phone it sits a screen below Execute, and "Try" starts further down the page.
         A wide screen shows selection and result together, a phone shows the check and the result. */
      var feed = $('tx-feed'), box = feed.getBoundingClientRect();
      if (box.top > win.innerHeight - 170 || box.bottom < 70) (win.innerWidth > 900 ? $('tx-head') : feed).scrollIntoView({ block: 'start' });
    }

    /* ---- events ---- */
    $('tx-picktoggle').addEventListener('click', function () { picker(this.getAttribute('aria-expanded') !== 'true'); });
    $('tx-find').addEventListener('input', renderPicker);
    $('tx-find').addEventListener('keydown', function (e) {
      var first = e.key === 'Enter' && $('tx-list').querySelector('.tx-tab');
      if (first) { e.preventDefault(); first.click(); }
    });
    $('tx-list').addEventListener('click', function (e) {
      var b = e.target.closest('.tx-tab');
      if (!b) return;
      openTable(b.getAttribute('data-table'));
      picker(false);
      say(S.table + ' opened: ' + tab().d + '.');
    });
    $('tx-trail').addEventListener('click', function (e) {
      var b = e.target.closest('.tx-step'), i = b ? +b.getAttribute('data-step') : -1, st = S.trail[i];
      if (!st) return;
      S.trail.length = i + 1;
      openTable(st.t, { crit: st.crit, how: 'step', run: st.ran, quiet: true });
      var now = $('tx-trail').querySelector('[aria-current]'); if (now) now.focus();
    });
    $('tx-clear').addEventListener('click', function () {
      var last = S.trail[S.trail.length - 1];
      last.how = 'open'; S.trail = [last];
      renderTrail(); mapState();
    });
    $('tx-crit').addEventListener('change', function (e) {
      var row = e.target.closest('.tx-crow'), i = row ? +row.getAttribute('data-i') : -1, c = S.crit[i];
      if (!c || !/^SELECT$/.test(e.target.tagName)) return;
      if (e.target.classList.contains('tx-f')) { c.f = e.target.value; c.v = ''; c.v2 = ''; }
      else { c.op = e.target.value; if (c.op !== 'BT') c.v2 = ''; if (c.op === 'BL' || c.op === 'NB') c.v = ''; }
      renderCrit(); touch();
      var again = $('tx-crit').querySelector('[data-i="' + i + '"] .' + (e.target.classList.contains('tx-f') ? 'tx-f' : 'tx-op'));
      if (again) again.focus();
    });
    $('tx-crit').addEventListener('input', function (e) {
      var row = e.target.closest('.tx-crow'), c = row && S.crit[+row.getAttribute('data-i')];
      if (!c || e.target.tagName !== 'INPUT') return;
      c[e.target.classList.contains('tx-v2') ? 'v2' : 'v'] = e.target.value;
      touch();
    });
    $('tx-crit').addEventListener('click', function (e) {
      var x = e.target.closest('.tx-x'), row = x && x.closest('.tx-crow');
      if (!row) return;
      S.crit.splice(+row.getAttribute('data-i'), 1);
      renderCrit(); touch();
      $('tx-add').focus();
    });
    $('tx-add').addEventListener('click', function () {
      var t = tab(), used = {}, next;
      S.crit.forEach(function (c) { used[c.f] = 1; });
      next = t.keys.concat(t.def, t.f.map(function (f) { return f.n; })).filter(function (f) { return !used[f]; })[0] || t.f[0].n;
      S.crit.push(copy({ f: next }));
      renderCrit(); touch();
      var rows = $('tx-crit').querySelectorAll('.tx-crow'); rows[rows.length - 1].querySelector('.tx-f').focus();
    });
    $('tx-max').addEventListener('input', function () { S.max = Math.max(1, Math.min(9999, parseInt(this.value, 10) || 500)); touch(); });
    $('tx-form').addEventListener('submit', function (e) { e.preventDefault(); execute(); });
    $('tx-count').addEventListener('click', function () {
      var r = run(S.table, S.crit, 0);
      S.note = r.errors.length ? r.errors[0].msg : 'Number of entries: ' + r.total + (S.res && S.stale ? ' · list not refreshed' : '');
      renderStatus(); say(S.note + '.');
    });
    $('tx-copy').addEventListener('click', function () {
      var b = this, done = function () { b.textContent = 'Copied'; say('SELECT statement copied.'); win.setTimeout(function () { b.textContent = 'Copy'; }, 1600); };
      function old() {
        var ta = doc.createElement('textarea'); ta.value = S.sql; ta.setAttribute('readonly', ''); ta.className = 'tx-sr';
        doc.body.appendChild(ta); ta.select();
        try { doc.execCommand('copy'); done(); } catch (err) { b.textContent = 'Select the text'; }
        doc.body.removeChild(ta); b.focus();
      }
      if (win.navigator.clipboard && win.navigator.clipboard.writeText) win.navigator.clipboard.writeText(S.sql).then(done, old); else old();
    });
    app.querySelector('.tx-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-names]');
      if (!b) return;
      S.names = b.getAttribute('data-names');
      Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (S.res) renderResult();
    });
    $('tx-colbtn').addEventListener('click', function () { columns($('tx-cols').hidden); });
    $('tx-cols').addEventListener('change', function (e) {
      if (!e.target.hasAttribute('data-col')) return;
      var t = tab(), on = [];
      Array.prototype.forEach.call(this.querySelectorAll('[data-col]'), function (c) { if (c.checked) on.push(c.getAttribute('data-col')); });
      if (!on.length) { e.target.checked = true; return; }
      S.cols[S.table] = on;
      $('tx-colcount').textContent = on.length + ' of ' + t.f.length + ' shown';
      if (S.res) renderResult();
      renderQuery();
    });
    $('tx-cols').addEventListener('click', function (e) {
      var b = e.target.closest('[data-colset]'), k = b && b.getAttribute('data-colset');
      if (!b) return;
      if (k === 'close') { columns(false); $('tx-colbtn').focus(); return; }
      S.cols[S.table] = k === 'all' ? tab().f.map(function (f) { return f.n; }) : tab().def.slice();
      renderColumns(); if (S.res) renderResult(); renderQuery();
    });
    $('tx-gridbox').addEventListener('click', function (e) {
      var th = e.target.closest('.tx-th'), tr = e.target.closest('tbody tr[data-r]');
      if (th) {
        var f = th.getAttribute('data-sort');
        S.sort = !S.sort || S.sort.f !== f ? { f: f, dir: 1 } : S.sort.dir > 0 ? { f: f, dir: -1 } : null;
        renderResult();
        var again = this.querySelector('[data-sort="' + f + '"]'); if (again) again.focus();
        say(S.sort ? 'Sorted by ' + f + (S.sort.dir > 0 ? ', ascending.' : ', descending.') : 'Back in key order.');
      } else if (tr) selectRow(+tr.getAttribute('data-r'));
    });
    $('tx-gridbox').addEventListener('keydown', function (e) {
      var b = e.target.closest('.tx-pick'), all, i;
      if (!b || !/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) return;
      all = Array.prototype.slice.call(this.querySelectorAll('.tx-pick')); i = all.indexOf(b);
      i = e.key === 'ArrowDown' ? Math.min(all.length - 1, i + 1) : e.key === 'ArrowUp' ? Math.max(0, i - 1) : e.key === 'Home' ? 0 : all.length - 1;
      e.preventDefault();
      b.tabIndex = -1; all[i].tabIndex = 0; all[i].focus();
    });
    $('tx-follow').addEventListener('click', function (e) {
      var b = e.target.closest('.tx-go'), o = b && S.follow[+b.getAttribute('data-go')];
      if (!o) return;
      openTable(o.to, { crit: o.crit, how: 'follow', run: true });
      var first = $('tx-gridbox').querySelector('.tx-pick');
      if (first) first.focus({ preventScroll: true });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'F8' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && app.contains(doc.activeElement))) { e.preventDefault(); execute(); }
      else if (e.key === 'Escape' && !$('tx-cols').hidden) { columns(false); $('tx-colbtn').focus(); }
    });
    /* anything on the page can open a table: data-tx-open="BSIK" data-tx-crit="BUKRS=TH01;LIFNR=100012" */
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tx-open]'), crit = b && b.getAttribute('data-tx-crit');
      if (!b) return;
      openTable(b.getAttribute('data-tx-open'), crit ? { run: true, crit: crit.split(';').map(function (x) {
        var m = /^(\w+)(<=|>=|=)(.*)$/.exec(x);
        return { f: m[1], op: m[2] === '<=' ? 'LE' : m[2] === '>=' ? 'GE' : 'EQ', v: m[3] };
      }) } : {});
      if (crit) { var row = $('tx-gridbox').querySelector('.tx-pick'); (row || $('tx-run')).focus({ preventScroll: true }); return; }
      say(S.table + ' opened in the explorer.');
      var back = b.closest('#tx-mapinfo') && $('tx-mapinfo').querySelector('.is-on');   /* the strip was redrawn under the pointer */
      if (back) back.focus();
    });

    /* ------------------------------------------------------------
       6. MAP
       One grid, two orientations: four columns on a phone, turned on
       its side from 900px. Lines are measured from the laid-out nodes.
       [table, column, row, caption, tables that share the node]
       ------------------------------------------------------------ */
    var NODES = [
      ['EKKO', 0, 0, 'Purchase order', ['EKPO', 'EKBE']], ['VBRK', 1, 0, 'Billing document', ['VBRP']], ['T001', 2, 0, 'Company code', ['T005']], ['A003', 3, 0, 'Tax rate', ['KONP']],
      ['RBKP', 0, 1, 'Logistics invoice', ['RSEG']], ['BKPF', 1, 1, 'Document header'], ['TCURR', 2, 1, 'Exchange rates'], ['T007A', 3, 1, 'Tax codes', ['T007S']],
      ['KNA1', 0, 2, 'Customer', ['KNB1', 'BSID', 'BSAD']], ['BSEG', 1, 2, 'Line items'], ['BSET', 2, 2, 'Tax rows'], ['T030K', 3, 2, 'Tax accounts'],
      ['LFA1', 0, 3, 'Supplier'], ['ACDOCA', 1, 3, 'Universal journal'], ['WITH_ITEM', 2, 3, 'Withholding rows'], ['T059Z', 3, 3, 'Withholding codes', ['T059ZT']],
      ['LFB1', 0, 4, 'Supplier, company'], ['SKA1', 1, 4, 'G/L account', ['SKB1', 'SKAT']], ['CSKS', 2, 4, 'Cost center', ['CSKT']], ['T059P', 3, 4, 'Withholding types', ['T059U']],
      ['LFBW', 0, 5, 'Supplier withholding'], ['BSIK', 1, 5, 'Open items', ['BSAK']], ['CEPC', 2, 5, 'Profit center', ['CEPCT']]
    ];
    var EDGES = [
      ['EKKO', 'RBKP', 'EBELN EBELP'], ['VBRK', 'BKPF', 'AWTYP AWKEY'], ['RBKP', 'BKPF', 'AWTYP AWKEY'], ['T001', 'BKPF', 'BUKRS'], ['TCURR', 'BKPF', 'FCURR GDATU'],
      ['A003', 'T007A', 'ALAND MWSKZ'], ['T007A', 'BSET', 'MWSKZ'], ['BKPF', 'BSEG', 'BUKRS BELNR GJAHR'], ['KNA1', 'BSEG', 'KUNNR'], ['BSEG', 'BSET', 'BELNR GJAHR'],
      ['BSET', 'T030K', 'KTOSL MWSKZ'], ['LFA1', 'BSEG', 'LIFNR'], ['BSEG', 'ACDOCA', 'BELNR GJAHR BUZEI'], ['BSEG', 'WITH_ITEM', 'BELNR BUZEI'],
      ['WITH_ITEM', 'T059Z', 'WITHT WT_WITHCD'], ['T059Z', 'T059P', 'LAND1 WITHT'], ['LFA1', 'LFB1', 'LIFNR'], ['LFB1', 'LFBW', 'LIFNR BUKRS'],
      ['ACDOCA', 'SKA1', 'RACCT'], ['ACDOCA', 'CSKS', 'RCNTR'], ['CSKS', 'CEPC', 'PRCTR'], ['LFB1', 'BSIK', 'BUKRS LIFNR']
    ];
    var map = $('tx-map'), NODEOF = {}, NODE = {};
    NODES.forEach(function (n) { NODE[n[0]] = n; NODEOF[n[0]] = n[0]; (n[4] || []).forEach(function (x) { NODEOF[x] = n[0]; }); });
    function buildMap() {
      var h = '<svg class="tx-wires" aria-hidden="true" focusable="false"></svg>';
      NODES.forEach(function (n) {
        var t = TABLES[n[0]], also = n[4] || [];
        h += '<button type="button" class="tx-node is-' + t.cat + '" data-node="' + n[0] + '" style="--c:' + n[1] + ';--r:' + n[2] + '" aria-label="' + [n[0]].concat(also).join(', ') + ': ' + n[3] + ', ' +
          CATNAME[t.cat].toLowerCase() + '"><b>' + n[0] + (also.length ? '<i>+' + also.length + '</i>' : '') + '</b><small>' + n[3] + '</small><span class="tx-badge" hidden></span></button>';
      });
      EDGES.forEach(function (e, i) { h += '<span class="tx-elabel" data-edge="' + i + '" aria-hidden="true">' + e[2].split(' ').map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</span>'; });
      h += '<div class="tx-legend" style="--c:3;--r:5" aria-label="Legend"><span class="is-T">Transactional</span><span class="is-M">Master data</span><span class="is-C">Configuration</span></div>';
      map.innerHTML = h;
      $('tx-also').innerHTML = '<span>Not drawn, still in the explorer:</span>' + ORDER.filter(function (id) { return !NODEOF[id]; }).map(function (id) {
        return '<button type="button" class="tx-mini" data-tx-open="' + id + '">' + id + '</button>'; }).join('');
    }
    function centre(id) {
      var el = map.querySelector('[data-node="' + id + '"]');
      return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
    }
    function walkedPairs() {
      var out = [];
      for (var i = 1; i < S.trail.length; i++) {
        var a = NODEOF[S.trail[i - 1].t], b = NODEOF[S.trail[i].t];
        if (a && b && a !== b) out.push([a, b]);
      }
      return out;
    }
    function drawMap() {
      if (!map.offsetWidth) return;
      var svg = map.querySelector('.tx-wires'), pairs = walkedPairs(), h = '', done = {};
      svg.setAttribute('viewBox', '0 0 ' + map.offsetWidth + ' ' + map.offsetHeight);
      EDGES.forEach(function (e, i) {
        var a = centre(e[0]), b = centre(e[1]), lab = map.querySelector('[data-edge="' + i + '"]');
        var on = pairs.some(function (p) { return (p[0] === e[0] && p[1] === e[1]) || (p[0] === e[1] && p[1] === e[0]); });
        if (on) done[e[0] + e[1]] = done[e[1] + e[0]] = 1;
        h += '<line class="tx-wire' + (on ? ' is-walked' : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
        lab.style.left = (a.x + b.x) / 2 + 'px'; lab.style.top = (a.y + b.y) / 2 + 'px';
        lab.className = 'tx-elabel' + (Math.abs(a.y - b.y) < 4 ? ' is-h' : '') + (on ? ' is-walked' : '');
      });
      pairs.forEach(function (p) {
        if (done[p[0] + p[1]]) return;
        var a = centre(p[0]), b = centre(p[1]);
        h += '<line class="tx-hop" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
      });
      svg.innerHTML = h;
    }
    function mapState() {
      if (!map.firstChild) return;
      var now = NODEOF[S.table], order = {}, n = 0;
      S.trail.forEach(function (st) { var id = NODEOF[st.t]; if (id && !order[id]) order[id] = ++n; });
      Array.prototype.forEach.call(map.querySelectorAll('.tx-node'), function (el) {
        var id = el.getAttribute('data-node'), badge = el.querySelector('.tx-badge');
        el.classList.toggle('is-now', id === now);
        el.classList.toggle('is-walked', !!order[id] && n > 1);
        if (id === now) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
        badge.hidden = !(order[id] && n > 1); badge.textContent = order[id] || '';
      });
      drawMap();
      var t = tab(), info = $('tx-mapinfo'), tabs = now ? [now].concat(NODE[now][4] || []) : [S.table];
      info.innerHTML = '<div class="tx-mi-t">' + tabs.map(function (x) {
        return '<button type="button" class="tx-mini' + (x === S.table ? ' is-on' : '') + '" data-tx-open="' + x + '" aria-pressed="' + (x === S.table) + '">' + x + '</button>'; }).join('') + '</div>' +
        '<p class="tx-mi-d"><b>' + esc(t.d) + '</b><span>' + KEY + t.keys.join(' · ') + '</span></p>' +
        '<ul class="tx-mi-j">' + (now ? EDGES.filter(function (e) { return e[0] === now || e[1] === now; }).map(function (e) {
          return '<li><code>' + (e[0] === now ? e[1] : e[0]) + '</code><span>' + e[2].split(' ').join(' · ') + '</span></li>'; }).join('') : '<li><span>Not drawn on the map. Its joins are offered under a selected row.</span></li>') + '</ul>' +
        '<a class="tx-btn is-run" href="#explorer">Query ' + t.id + ' in the explorer</a>';
    }
    map.addEventListener('click', function (e) {
      var b = e.target.closest('.tx-node');
      if (!b) return;
      openTable(b.getAttribute('data-node'));
      say(S.table + ' loaded in the explorer: ' + tab().d + '.');
    });
    if (win.ResizeObserver) new win.ResizeObserver(drawMap).observe(map); else win.addEventListener('resize', drawMap);

    /* ------------------------------------------------------------
       7. MISSIONS
       All eight read one document: TH01 / 1900000012 / 2026.
       check(q) answers true, or the sentence the visitor needs next.
       ------------------------------------------------------------ */
    var DOC = [['BUKRS', 'TH01'], ['BELNR', '1900000012'], ['GJAHR', '2026']];
    function fill(t, list) { return { t: t, crit: list.map(function (c) { return { f: c[0], op: c[2] || 'EQ', v: c[1] }; }) }; }
    function wrong(q, t) { return q.t === t ? '' : 'This answer is in ' + t + '. Open it from the table list or follow the key.'; }
    var MISSIONS = [
      { title: 'Find the header', path: 'BKPF', goal: 'Find the header of supplier invoice <code>1900000012</code> in company code <code>TH01</code>.',
        done: 'One row: document type KR, posted 19.10.2026 in THB, reference SI-012-012.',
        parts: [{ say: 'Read one row of BKPF', hint: 'A document number is unique only inside a company code and a fiscal year. Give <code>BUKRS</code>, <code>BELNR</code> and <code>GJAHR</code>.',
          show: fill('BKPF', DOC), check: function (q) {
            if (wrong(q, 'BKPF')) return wrong(q, 'BKPF');
            if (q.n === 2 && q.all('BELNR', '1900000012')) return 'Two hits: 1900000012 exists in TH01 and in OM01. The number alone is not a key. Add BUKRS.';
            if (!(q.n === 1 && q.doc)) return q.n ? 'Not yet. The result should be exactly one row: document 1900000012 in TH01.' : 'No rows. Check BUKRS = TH01 and BELNR = 1900000012.';
            return q.acc.level === 'key' || 'The right row, found the slow way. Restrict BUKRS and BELNR with "=" so the key is used.';
          } }] },
      { title: 'Find the VAT line', path: 'BSEG', goal: 'Show the line items of that invoice. Which line carries the input VAT?',
        done: 'Line 003: account 1540100, 12,600.00, tax code V7, transaction key VST. A tax line is known by KTOSL, not by its position.',
        parts: [{ say: 'Read the three lines in BSEG', hint: 'Same key as the header. From the BKPF row, "Follow the key" fills it in for you.', show: fill('BSEG', DOC),
          check: function (q) { return wrong(q, 'BSEG') || (q.doc && q.n === 3) || 'Restrict BSEG to the document: BUKRS, BELNR and GJAHR should return its three lines.'; } },
        { say: 'Select the line with the input VAT', pick: 1, hint: 'The expense line carries the tax code. The tax line carries the tax code and a transaction key in <code>KTOSL</code>.', show: fill('BSEG', DOC),
          check: function (q) {
            if (wrong(q, 'BSEG') || !q.sel) return wrong(q, 'BSEG') || 'Select a row in the result.';
            if (q.sel.KTOSL === 'VST' && q.sel.BELNR === '1900000012') return true;
            return q.sel.KOART === 'K' ? 'That is the supplier line: the gross amount, no tax code.' : q.sel.MWSKZ ? 'That is the expense line. It carries the tax code, not the tax. Look for a transaction key.' : 'Not that one. Look for the transaction key VST.';
          } }] },
      { title: 'Prove the tax amount', path: 'BSET → A003 → KONP', goal: 'Prove the tax of 12,600.00: read the tax row, then find the rate behind tax code <code>V7</code>.',
        done: 'KONP-KBETR is 70.00, stored times ten: 7%. 180,000.00 × 7% = 12,600.00 = BSET-HWSTE. T007A names the code, A003 finds the rate.',
        parts: [{ say: 'Read the tax row in BSET', hint: 'BSET uses the document key. <code>HWBAS</code> is the base, <code>HWSTE</code> the tax.', show: fill('BSET', DOC),
          check: function (q) { return wrong(q, 'BSET') || q.doc || 'Restrict BSET to document 1900000012 in TH01.'; } },
        { say: 'Find the pointer in A003', hint: 'T007A holds no rate. A003 is read with application <code>TX</code>, country <code>TH</code> and the tax code. It answers with <code>KNUMH</code>.',
          show: fill('A003', [['KAPPL', 'TX'], ['ALAND', 'TH'], ['MWSKZ', 'V7']]),
          check: function (q) { return wrong(q, 'A003') || (q.n === 1 && q.all('ALAND', 'TH') && q.all('MWSKZ', 'V7')) || 'One row is the answer: restrict ALAND = TH and MWSKZ = V7.'; } },
        { say: 'Read the rate in KONP', hint: 'KONP is keyed by the <code>KNUMH</code> you just found. Rates are stored times ten.', show: fill('KONP', [['KNUMH', '0000004701']]),
          check: function (q) { return wrong(q, 'KONP') || (q.n === 1 && q.all('KNUMH', '0000004701')) || 'Read the one record A003 pointed at: KNUMH = 0000004701.'; } }] },
      { title: 'Name the withholding tax', path: 'WITH_ITEM → T059Z', goal: 'Which withholding tax type and code were applied to the invoice, and at what rate?',
        done: 'Type W5, code S3, 3%. The invoice row holds the base and 0.00 tax: W5 withholds at payment. 5,400.00 sits on payment 1500000007.',
        parts: [{ say: 'Read the row in WITH_ITEM', hint: 'WITH_ITEM uses the document key. <code>WITHT</code> is the type, <code>WT_WITHCD</code> the code.', show: fill('WITH_ITEM', DOC),
          check: function (q) { return wrong(q, 'WITH_ITEM') || q.doc || 'Restrict WITH_ITEM to document 1900000012 in TH01.'; } },
        { say: 'Read the rate in T059Z', hint: 'T059Z is keyed by country, type and code. The full key returns one row with <code>QSATZ</code>.', show: fill('T059Z', [['LAND1', 'TH'], ['WITHT', 'W5'], ['WT_WITHCD', 'S3']]),
          check: function (q) { return wrong(q, 'T059Z') || (q.n === 1 && q.all('WITHT', 'W5') && q.all('WT_WITHCD', 'S3') && q.all('LAND1', 'TH')) || 'One row is the answer: LAND1 = TH, WITHT = W5, WT_WITHCD = S3.'; } }] },
      { title: 'Read three currencies', path: 'ACDOCA', goal: 'Read the same invoice in <code>ACDOCA</code>. What are its amounts in HSL, KSL and OSL?',
        done: 'Supplier line: HSL 192,600.00- THB, KSL 5,276.71- USD, OSL 4,827.07- EUR. Signed amounts: every currency column sums to 0.00.',
        parts: [{ say: 'Read one ledger of ACDOCA', hint: 'The key starts with the ledger: <code>RLDNR = 0L</code>, then <code>RBUKRS</code>, <code>GJAHR</code>, <code>BELNR</code>.',
          show: fill('ACDOCA', [['RLDNR', '0L'], ['RBUKRS', 'TH01'], ['BELNR', '1900000012'], ['GJAHR', '2026']]),
          check: function (q) {
            if (wrong(q, 'ACDOCA')) return wrong(q, 'ACDOCA');
            if (q.doc && q.n === 6) return 'Six rows: ledger 0L and ledger 2L both hold the document. Add RLDNR = 0L, or every total doubles.';
            return (q.doc && q.n === 3) || 'Restrict ACDOCA to the document: RLDNR = 0L, RBUKRS = TH01, BELNR = 1900000012.';
          } }] },
      { title: 'Find the rate of the day', path: 'TCURR', goal: 'The invoice is in THB. Which rate translated it into the group currency USD on the posting date, 19.10.2026?',
        done: '36.50000 THB per USD, valid from 01.10.2026. 192,600.00 / 36.50 = 5,276.71 USD: the KSL of the supplier line.',
        parts: [{ say: 'Read the valid rate in TCURR', hint: 'Rate type <code>M</code>, from <code>USD</code> to <code>THB</code>, <code>GDATU</code> at most the posting date. The newest row left is the rate.',
          show: fill('TCURR', [['KURST', 'M'], ['FCURR', 'USD'], ['TCURR', 'THB'], ['GDATU', '19.10.2026', 'LE']]),
          check: function (q) {
            if (wrong(q, 'TCURR')) return wrong(q, 'TCURR');
            if (!q.n || !(q.all('KURST', 'M') && q.all('FCURR', 'USD') && q.all('TCURR', 'THB'))) return 'Restrict KURST = M, FCURR = USD and TCURR = THB.';
            if (q.rows.some(function (r) { return r.GDATU > '20261019'; })) return 'Rates valid after 19.10.2026 are still listed. Restrict GDATU ≤ 19.10.2026: the newest row left is the rate.';
            return q.rows.some(function (r) { return r.GDATU === '20261001'; }) || 'The rate valid on 19.10.2026 is not in the list.';
          } }] },
      { title: 'List who is liable', path: 'LFBW', goal: 'List the suppliers that have a withholding tax record in company code <code>TH01</code>.',
        done: 'Seven suppliers: five companies on type W5, one individual on W3, one foreign payee on W4.',
        parts: [{ say: 'Read LFBW for TH01', hint: 'LFBW is keyed by supplier, company code and type. Restrict the company code only.', show: fill('LFBW', [['BUKRS', 'TH01']]),
          check: function (q) {
            if (wrong(q, 'LFBW')) return wrong(q, 'LFBW');
            if (q.rows.some(function (r) { return r.BUKRS !== 'TH01'; })) return 'Rows of OM01 are in the list. Restrict BUKRS = TH01.';
            return (q.n === 7 && !q.cut) || 'Some TH01 suppliers are missing. Remove the other restrictions.';
          } }] },
      { title: 'Open items without a scan', path: 'BSIK', goal: 'Find every open item of supplier <code>100012</code> in <code>TH01</code> without scanning a whole table.',
        done: 'Two open invoices, 101,650.00 and 149,800.00, read by key. BSEG with AUGBL blank finds the same rows by reading every line.',
        parts: [{ say: 'Read BSIK by its key', hint: 'BSIK holds open supplier items and its key starts with <code>BUKRS</code> + <code>LIFNR</code>.', show: fill('BSIK', [['BUKRS', 'TH01'], ['LIFNR', '100012']]),
          check: function (q) {
            if (q.t === 'BSEG') return 'That finds them here by reading every line item. BSIK is keyed by BUKRS + LIFNR: read it instead.';
            if (wrong(q, 'BSIK')) return wrong(q, 'BSIK');
            if (q.acc.level !== 'key') return 'Give BUKRS and LIFNR with "=": the key of BSIK starts with them.';
            return (q.n === 2 && q.all('LIFNR', '100012') && q.all('BUKRS', 'TH01')) || 'Read supplier 100012 in TH01.';
          } }] }
    ];
    function renderFeed() {
      var f = S.feed, el = $('tx-feed');
      el.className = 'tx-feed' + (f ? ' is-' + f.kind : '');
      el.innerHTML = '<b>Mission ' + (S.mission + 1) + '</b><span>' + (f ? (f.kind === 'ok' ? CHECK : '') + esc(f.text) : S.done[S.mission] ? 'Passed.' : 'Run a query. The check reads your selection and the result.') + '</span>';
    }
    function renderMission() {
      var m = MISSIONS[S.mission], done = !!S.done[S.mission], at = Math.min(S.parts[S.mission] || 0, m.parts.length - 1), n = Object.keys(S.done).length, h;
      h = '<div class="tx-m-id"><span class="tx-m-no">Mission ' + (S.mission + 1) + ' of ' + MISSIONS.length + '</span><span class="tx-m-state' + (done ? ' is-done' : '') + '">' +
        (done ? CHECK + 'Passed' : 'Open') + ' · ' + n + ' of ' + MISSIONS.length + ' done</span></div>' +
        '<div class="tx-m-body"><p class="tx-m-goal">' + m.goal + '<span class="tx-m-path">' + m.path + '</span></p>';
      if (m.parts.length > 1) h += '<ol class="tx-m-parts">' + m.parts.map(function (p, i) {
        var ok = done || i < (S.parts[S.mission] || 0);
        return '<li class="' + (ok ? 'is-done' : i === at ? 'is-now' : '') + '">' + (ok ? CHECK : '<i>' + (i + 1) + '</i>') + p.say + '</li>'; }).join('') + '</ol>';
      h += '</div><div class="tx-m-act">' + (done ? (S.mission < MISSIONS.length - 1 ? '<button type="button" class="tx-btn is-run" data-m="go">Next mission</button>' : '<a class="tx-btn is-run" href="#method">The method</a>')
        : '<button type="button" class="tx-btn is-run" data-m="show">Show me</button>') +
        '<button type="button" class="tx-btn" data-m="hint" aria-expanded="' + S.hint + '" aria-controls="tx-m-hint">Hint</button>' +
        '<span class="tx-m-nav"><button type="button" class="tx-icon" data-m="prev" aria-label="Previous mission"' + (S.mission ? '' : ' disabled') + '>‹</button>' +
        '<button type="button" class="tx-icon" data-m="next" aria-label="Next mission"' + (S.mission < MISSIONS.length - 1 ? '' : ' disabled') + '>›</button></span></div>' +
        '<p class="tx-m-hint" id="tx-m-hint"' + (S.hint ? '' : ' hidden') + '>' + m.parts[at].hint + '</p>';
      $('tx-mission').innerHTML = h;
    }
    function renderSteps() {
      var n = 0, h = '';
      MISSIONS.forEach(function (m, i) {
        var done = !!S.done[i];
        if (done) n++;
        h += '<li class="' + (done ? 'is-done' : '') + (i === S.mission ? ' is-now' : '') + '"><button type="button" data-mission="' + i + '"' + (i === S.mission ? ' aria-current="step"' : '') + '>' +
          '<span class="no">' + (done ? CHECK : i + 1) + '</span><b>' + m.title + '</b><code>' + m.path + '</code><span class="st">' + (done ? 'Passed' : i === S.mission ? 'Current' : 'Open') + '</span></button></li>';
      });
      $('tx-steps').innerHTML = h;
      $('tx-prog').value = n;
      $('tx-progtext').textContent = n + ' of ' + MISSIONS.length + ' passed';
    }
    function mission(i) {
      S.mission = Math.max(0, Math.min(MISSIONS.length - 1, i)); S.hint = false; S.feed = null;
      renderMission(); renderFeed(); renderSteps();
    }
    function checkMission(ev) {
      var i = S.mission, m = MISSIONS[i], r = S.res;
      if (S.done[i] || !r) return;
      for (;;) {
        var at = S.parts[i] || 0, p = m.parts[at];
        if (p.pick ? (ev === 'run' && !S.sel) : ev === 'select') return;
        var q = { t: S.table, rows: r.rows, n: r.rows.length, total: r.total, cut: r.cut, acc: r.acc, sel: S.sel,
          doc: r.rows.length > 0 && r.rows.every(function (x) { return (x.BUKRS || x.RBUKRS) === 'TH01' && x.BELNR === '1900000012' && x.GJAHR === '2026'; }),
          all: function (f, v) { return r.rows.length > 0 && r.rows.every(function (x) { return x[f] === v; }); } };
        var res = p.check(q);
        if (res !== true) {
          /* a query on another table is exploring, not a wrong answer: say so without the warning */
          var off = q.t !== p.show.t && res === wrong(q, p.show.t);
          S.feed = off ? { kind: 'info', text: 'Not checked: mission ' + (i + 1) + ' is answered in ' + p.show.t + ', this query reads ' + q.t + '.' } : { kind: 'no', text: res || 'Not yet.' };
          break;
        }
        if (at === m.parts.length - 1) { S.done[i] = true; S.hint = false; S.feed = { kind: 'ok', text: m.done }; break; }
        S.parts[i] = at + 1; S.hint = false;
        S.feed = { kind: 'ok', text: 'Part ' + (at + 1) + ' of ' + m.parts.length + ' done. Next: ' + m.parts[at + 1].say.charAt(0).toLowerCase() + m.parts[at + 1].say.slice(1) + '.' };
        if (!(m.parts[at + 1].pick && S.sel)) break;
        ev = 'select';
      }
      renderMission(); renderFeed(); renderSteps();
      var heard = 'Mission ' + (i + 1) + (S.done[i] ? ' passed. ' : ': ') + S.feed.text;   /* read now: the visitor may move on before it is spoken */
      win.setTimeout(function () { say(heard); }, 700);
    }
    $('tx-mission').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'), k = b && b.getAttribute('data-m'), m = MISSIONS[S.mission];
      if (!b) return;
      if (k === 'prev' || k === 'next' || k === 'go') {
        mission(S.mission + (k === 'prev' ? -1 : 1));
        var again = this.querySelector('[data-m="' + k + '"]:not([disabled])') || this.querySelector('[data-m="show"], [data-m="hint"]'); if (again) again.focus();
      } else if (k === 'hint') {
        S.hint = !S.hint; renderMission(); this.querySelector('[data-m="hint"]').focus();
      } else if (k === 'show') {
        var p = m.parts[Math.min(S.parts[S.mission] || 0, m.parts.length - 1)];
        openTable(p.show.t, { crit: p.show.crit });
        S.feed = { kind: 'info', text: 'Selection filled for ' + p.show.t + '. Press Execute' + (p.pick ? ', then select the row.' : '.') }; renderFeed();
        $('tx-run').focus();
        say(S.feed.text);
      }
    });
    $('tx-steps').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mission]');
      if (!b) return;
      mission(+b.getAttribute('data-mission'));
      app.scrollIntoView({ block: 'start' });
      var go = $('tx-mission').querySelector('[data-m="show"], [data-m="hint"]'); if (go) go.focus({ preventScroll: true });
    });

    /* ---- start: October documents of TH01, so the first screen already holds rows ---- */
    buildMap();
    openTable('BKPF', { run: true, quiet: true, crit: [{ f: 'BUKRS', v: 'TH01' }, { f: 'BELNR' }, { f: 'GJAHR', v: '2026' }, { f: 'BUDAT', op: 'BT', v: '01.10.2026', v2: '31.10.2026' }] });
    mission(0);
    app.classList.add('is-ready');
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(drawMap);
    win.addEventListener('load', drawMap);
  }

  var api = { tables: TABLES, order: ORDER, companies: CCS, dec: DEC, docs: DOCS, rel: REL, run: run, access: access, compile: compile,
    sql: sqlOf, follows: follows, show: show, touched: touched, ops: OPS };
  root.SapTableExplorer = api;
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', function () { boot(root.document); });
    else boot(root.document);
  }
})(typeof window !== 'undefined' ? window : globalThis);
