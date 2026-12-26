/* Claritas Assistant: an on-site guide. It answers from the site's own facts, can fill the calculator from plain
   sentences, and hands off to the quote page or WhatsApp. Optional upgrades, tried in this order for questions the
   built-in answers do not cover:
   1. window.CLARITAS_ASSISTANT_ENDPOINT : URL of your own server that accepts {messages:[{role,content}]} and returns {reply}
   2. Claude, when the page is opened inside claude.ai (the page's "sample" capability)
   3. A polite built-in fallback that points to WhatsApp. */
(function () {
  'use strict';
  var D = window.CLARITAS, WA = D.phone, PHONE2 = '+234 902 927 5570', PHONE1 = '+234 903 091 1365';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var launch = $('#ai-launch'), panel = $('#ai-panel'), log = $('#ai-log'), form = $('#ai-form'), input = $('#ai-input'), chipsBox = $('#ai-chips');
  if (!launch || !panel) return;
  var history = [], busy = false, opened = false;

  var FACTS = 'Claritas Technology Limited (RC 9861806) is a Nigerian company that designs and installs solar power systems for homes, shops, offices and industrial sites, and provides maintenance and repairs. Services: home solar installation; commercial and industrial solar (rooftop and carport arrays, containerised battery rooms, distribution equipment); inverters and lithium batteries; maintenance and repairs. Four commitments: expert technicians, quality components, guaranteed performance, dedicated support. Contact: WhatsApp ' + PHONE1 + ', phone ' + PHONE2 + ', website claritastechnology.com.ng. No email address, street address, prices, warranty terms or installation timelines are published.';

  /* ---------- helpers ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function add(role, text, chips) {
    var m = el('div', 'ai-msg ai-' + role); var b = el('div', 'ai-bubble'); text.split('\n').forEach(function (line, i) { if (i) b.appendChild(document.createElement('br')); b.appendChild(document.createTextNode(line)); }); m.appendChild(b);
    if (chips && chips.length) { var row = el('div', 'ai-actions'); chips.forEach(function (c) { row.appendChild(chip(c)); }); m.appendChild(row); }
    log.appendChild(m); scroll(); history.push({ role: role === 'user' ? 'user' : 'assistant', content: text }); if (history.length > 10) history.shift(); return m;
  }
  function chip(c) {
    var b = el('button', 'ai-chip', c.t); b.type = 'button';
    b.addEventListener('click', function () {
      if (c.go) { location.hash = '#' + c.go; if (window.matchMedia('(max-width:700px)').matches) close(); }
      else if (c.wa) window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello Claritas, I have a question.'), '_blank', 'noopener');
      else if (c.ask) send(c.ask);
    });
    return b;
  }
  function typing() { var m = el('div', 'ai-msg ai-bot ai-typing'); m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<div class="ai-bubble"><i></i><i></i><i></i></div>'; log.appendChild(m); scroll(); return m; }
  var QUICK = [{ t: 'What do you install?', ask: 'What do you install?' }, { t: 'Size my system', ask: 'Help me size a system' }, { t: 'How do I get a quote?', ask: 'How do I get a quote?' }, { t: 'Contact details', ask: 'How can I contact you?' }];
  function quick() { chipsBox.innerHTML = ''; QUICK.forEach(function (c) { chipsBox.appendChild(chip(c)); }); }

  /* ---------- appliance parsing ---------- */
  var NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  var APP = [
    ['ac15', /(1\.5\s*hp|1\.5hp|one and a half)\s*(ac|air ?con\w*|air conditioner)s?|(ac|air ?con\w*|air conditioner)s?\s*(of\s*)?1\.5/], ['ac1', /\b(ac|acs|air ?con\w*|air conditioner\w*)\b/],
    ['led', /\b(led|bulb|bulbs|lamp|lamps|light|lights|lighting)\b/], ['fan', /\b(fan|fans)\b/], ['tv', /\b(tv|tvs|television|televisions)\b/], ['dec', /\b(decoder|dstv|gotv|startimes)\b/],
    ['wifi', /\b(router|wifi|wi-fi|modem)\b/], ['lap', /\b(laptop|laptops)\b/], ['desk', /\b(desktop|desktops|computer|computers|pc|pcs)\b/], ['fridge', /\b(fridge|fridges|refrigerator|refrigerators)\b/],
    ['freezer', /\b(freezer|freezers)\b/], ['pump', /\b(pump|pumps|borehole)\b/], ['wash', /\b(washing machine|washer)\b/], ['micro', /\b(microwave|microwaves)\b/], ['kettle', /\b(kettle|kettles)\b/],
    ['iron', /\b(iron|irons|pressing iron)\b/], ['cctv', /\b(cctv|camera|cameras|security)\b/], ['blend', /\b(blender|blenders)\b/]
  ];
  function parseAppliances(t) {
    var found = {}, any = 0, s = t.toLowerCase().replace(/,/g, ' , ');
    APP.forEach(function (a) {
      var rx = a[1], m = s.match(rx); if (!m) return;
      if (a[0] === 'ac1' && found.ac15) return;
      var before = s.slice(Math.max(0, m.index - 26), m.index), q = 1, n = before.match(/(\d+)\s*(?:x\s*)?(?:[a-z\-]+\s+){0,2}$/) || before.match(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:[a-z\-]+\s+){0,2}$/);
      if (n) q = isNaN(+n[1]) ? (NUM[n[1]] || 1) : +n[1];
      found[a[0]] = { q: Math.max(1, Math.min(40, q)) }; any++;
    });
    return any ? found : null;
  }
  function nameOf(id) { var a = D.appliances.filter(function (x) { return x.id === id; })[0]; return a ? a.n : id; }
  function fmt(n, d) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }

  /* ---------- built-in knowledge ---------- */
  var NAVS = [{ t: 'Open the calculator', go: 'calculator' }, { t: 'Get a free quote', go: 'quote' }];
  /* Small talk is matched exactly; everything else goes through the scored retriever below. */
  var KB = [
    [/^(hi|hello|hey|good (morning|afternoon|evening)|howdy|sup)\b/, 'Hello! I am the Claritas assistant. I can explain what we install, size a system from the appliances you run, or get your quote started. What would you like to know?', null],
    [/^(thank|thanks|thank you|cheers|ok thanks|great thanks)\b/, 'You are welcome. If you would like a firm quote, the team is on WhatsApp at ' + PHONE1 + '.', [{ t: 'Chat on WhatsApp', wa: 1 }]]
  ];
  var WA = { t: 'Chat on WhatsApp', wa: 1 }, QUOTE = { t: 'Get a free quote', go: 'quote' }, CALC = { t: 'Open the calculator', go: 'calculator' }, SIZE = { t: 'Size my system', ask: 'Help me size a system' };
  var NOTPUB = function (what) { return what + ' is not published on the site, and I would rather not guess. The team can tell you directly on WhatsApp (' + PHONE1 + ').'; };
  /* [trigger words and phrases, answer, chips]. Company facts come only from the site; general solar answers are marked as general guidance. */
  var ENT = [
    ['who are you bot ai human robot real person your name assistant', 'I am the on-site assistant for Claritas Technology Limited. I answer from the information on this website, and for anything firm, such as pricing or a site survey, I will point you to the team.', null],
    ['what do you do install offer sell services products solar company business about claritas', 'Claritas Technology Limited designs and installs solar systems. We cover four areas:\n\u2022 Home solar installation\n\u2022 Commercial and industrial solar (rooftop, carport and containerised battery rooms)\n\u2022 Inverters and lithium batteries\n\u2022 Maintenance and repairs', [{ t: 'See solutions', go: 'solutions' }, { t: 'See projects', go: 'projects' }, QUOTE]],
    ['home house residential flat apartment duplex bungalow family estate home solar', 'For homes, flats and small shops we pair a hybrid inverter with lithium storage and the right number of panels, so your fridge, fans, TV and router stay on when the grid does not.', [{ t: 'Residential solutions', go: 'solutions' }, SIZE]],
    ['commercial industrial business office factory warehouse school hotel church mosque hospital shop supermarket plaza company farm', 'For offices, estates and industrial sites we install rooftop and carport arrays, containerised battery rooms, and the distribution and protection equipment around them.', [{ t: 'Commercial solutions', go: 'solutions' }, { t: 'See projects', go: 'projects' }]],
    ['electrical electrician electric wiring rewiring wire cable lighting lights chandelier ceiling pop distribution board breaker mccb metering meter socket switch water heater geyser industrial commercial private electronics', 'Solar is the main service, and Claritas also does electrical installation and services for homes, shops, offices and industrial sites. That covers wiring, distribution boards and metering, lighting, water heater installation, and maintenance and fault-finding. Pick it under "What do you need?" in the quote form and the team will follow up on WhatsApp.', [QUOTE, WA]],
    ['maintenance maintain repair fix faulty servicing service not working fault error beeping stopped tripping breakdown problem', 'Yes, Claritas provides operations, maintenance and repair for solar, inverter and battery systems. Message the team with the brand, the model and what you are seeing (for example any error code or beeping), and they will advise.', [WA, { t: 'Request service', go: 'quote' }]],
    ['urgent emergency asap now immediately fast quickly', 'For anything urgent, WhatsApp is the fastest route to the team (' + PHONE1 + '). Tell them the brand, what you are seeing and your location.', [WA]],
    ['quote estimate survey inspection book appointment get started order request free visit', 'Getting a free quote takes a minute: open the quote page, add your name, phone, location and what you need, and it prepares a WhatsApp message to Claritas. If you used the calculator, your estimate can be included. Nothing is sent until you press send in WhatsApp.', [QUOTE, SIZE]],
    ['contact phone call whatsapp number reach speak talk chat dial text message', 'You can reach Claritas on WhatsApp at ' + PHONE1 + ' or by phone at ' + PHONE2 + '. The website is claritastechnology.com.ng.', [WA, QUOTE]],
    ['email mail e-mail gmail inbox', 'There is no email address published yet. WhatsApp (' + PHONE1 + ') or phone (' + PHONE2 + ') is the best way to reach the team.', [WA]],
    ['address located location where office street visit directions find showroom headquarters branch', NOTPUB('A street address or branch list') + ' The website is claritastechnology.com.ng.', [WA]],
    ['service areas cover states cities nationwide nigeria outside travel far areas install port lagos abuja harcourt ibadan kano kaduna enugu benin warri abeokuta ogun oyo delta rivers anambra imo abia kwara ondo ekiti edo state town city region', NOTPUB('The list of areas covered') + ' Send your location with a quote request and the team will confirm.', [QUOTE, WA]],
    ['price cost kva how much naira afford cheap budget expensive pay payment instalment installment financing loan discount offer rates charge', 'Prices are not published on the site because every system is sized to the load and the site. The quickest route is to send your appliances and location for a free quote.', [SIZE, QUOTE]],
    ['warranty guarantee guaranteed warrantied', 'Claritas lists guaranteed performance as one of its four commitments, but warranty terms are not published on the site. Please ask the team for the terms that apply to your system.', [WA]],
    ['how long duration timeline days weeks time installation take finish complete when ready', 'Installation time depends on the size of the system and the site, so it is confirmed after the survey. The team can give you a realistic timeline once they know your needs.', [QUOTE]],
    ['registered rc cac legit trust licensed genuine real scam certified registration company number', 'Claritas Technology Limited is registered with RC number 9861806. The company stands on four commitments: expert technicians, quality components, guaranteed performance and dedicated support.', [{ t: 'About Claritas', go: 'about' }]],
    ['team technicians engineers staff experts experience years experienced who installs certified business been established founded started', 'Claritas lists expert technicians as one of its four commitments. Details such as team size and years in business are not published on the site, so ask the team if you need them.', [{ t: 'About Claritas', go: 'about' }, WA]],
    ['brand brands galaxy srne restar anern svc genner lvtopsun power sun deye growatt victron felicity which make model', 'The Solutions page shows products Claritas installs, including Galaxy Solar, Galaxy Energy, SRNE, Restar, Anern, LVTOPSUN, SVC, Genner and Power & Sun. Tap a card to flip it for details. If you want a brand that is not listed, ask the team.', [{ t: 'See products', go: 'solutions' }, WA]],
    ['projects portfolio gallery previous work examples photos pictures videos clips installed done completed', 'The Projects page shows real Claritas installations, with filters for rooftop arrays, residential, commercial and battery rooms, plus short field clips.', [{ t: 'See projects', go: 'projects' }]],
    ['calculator calculate size sizing recommend kva kwh watts how big what size units need', 'I can do a rough sizing for you. Tell me what you run, for example: "5 bulbs, 3 fans, a fridge, a TV and a laptop". You can also use the calculator page and adjust the hours.', [CALC]],
    ['night dark cloud cloudy rain rainy harmattan weather overcast sunshine sun hours', 'Panels charge in daylight and the battery supplies power at night and when it is cloudy. On very dull days you get less from the panels, and how far the battery goes depends on its size, so the sizing step matters.', [CALC]],
    ['air conditioner ac aircon kettle iron microwave heater pressing heavy load cooker oven geyser water heater', 'It is possible, but air conditioners, kettles, irons, heaters and microwaves draw a lot of power and shorten battery backup. Add them to the calculator to see how they change the recommended system.', [CALC]],
    ['generator petrol fuel noise diesel nepa phcn light grid utility electricity power cut outage blackout replace', 'A solar and battery system can take over most of what a generator does for everyday loads, and it is quiet and needs no fuel. Whether it can replace the generator fully depends on the loads you run. A hybrid inverter can also work with the grid or a generator as a backup.', [SIZE, QUOTE]],
    ['how does solar work explain works working understand basics process', 'Panels turn daylight into DC power. A hybrid inverter shapes it into AC for your sockets and sends any surplus to lithium battery storage, which carries your load after dark and during outages. You can see this on the home page story.', [{ t: 'Open home', go: 'home' }, SIZE]],
    ['hybrid inverter difference battery what is inverter what is battery ongrid offgrid on-grid off-grid grid-tied types', 'The inverter converts DC power from the panels and battery into the AC your sockets use, and manages grid or generator input. The battery stores energy so lights, fridge and fans keep running after dark and during outages. A hybrid system combines both with solar panels.', [SIZE]],
    ['lithium lifepo4 lead acid tubular gel battery types lifespan life cycles which better', 'We install lithium (LiFePO4) battery modules. In general, lithium batteries are lighter, can be used deeper and last more cycles than lead-acid types, but exact life depends on use. Ask the team for the specifics of the module you are considering.', [CALC, WA]],
    ['backup hours how long battery last run carry load autonomy duration backup time', 'How long a battery carries your load depends on the battery size and what you run. Add your appliances to the calculator and it shows an estimated backup time in hours.', [CALC]],
    ['clean cleaning dust dirt dirty wash panels bird harmattan dusty', 'In general, dust and bird droppings reduce output, so panels benefit from occasional gentle cleaning with water and a soft cloth, early or late in the day. Claritas also offers maintenance, so ask the team about a service visit.', [WA]],
    ['expand add more upgrade later extend existing system increase capacity grow future additional', 'Systems can usually be extended with more panels or battery modules, as long as the inverter and wiring suit it. The team can check what you already have and advise.', [QUOTE, WA]],
    ['existing old inverter convert already have my own inverter replace reuse current system', 'If you already have an inverter or panels, send the brand and model to the team on WhatsApp and they will tell you what can be reused or upgraded.', [WA]],
    ['safe safety fire protection danger breaker surge earthing lightning', 'Safety is part of the design: proper protection devices, cabling and mounting are part of what a professional installation includes. For specifics on your site, the team will advise after a survey.', [QUOTE, WA]],
    ['panel panels watt watts 550 how many panels roof space area mounting monocrystalline', 'The number of panels depends on your daily energy use and the sunshine at your site. Add your appliances to the calculator and it suggests a panel count and size. Roof space is checked at the survey.', [CALC]],
    ['overload trip load limit surge capacity too much can it run everything', 'An inverter has a maximum load, and motors such as pumps, fridges and ACs briefly draw more when they start. Sizing accounts for this, which is why the calculator suggests an inverter above your running load.', [CALC]],
    ['save savings bills payback roi return investment worth cheaper electricity bill reduce', 'Solar can reduce what you spend on grid power and fuel, but the saving depends on your loads, tariff and system. No savings figures are published on the site, so the team can talk it through for your case.', [QUOTE, WA]],
    ['open hours working hours days weekend sunday monday opening closing time available', NOTPUB('Opening hours information'), [WA]],
    ['job jobs vacancy career hiring hire work intern internship apprentice recruit employment', NOTPUB('Information on jobs or training'), [WA]],
    ['dealer wholesale distributor supply only buy panels only battery only reseller bulk sell me', 'If you only want to buy equipment, or you are a dealer or contractor, the team can say what they supply. Message them on WhatsApp with what you need.', [WA]],
    ['delivery shipping deliver courier pickup', NOTPUB('Delivery information'), [WA]]
  ];

  /* ---- scored retriever: stemming, small typo tolerance, rarity-weighted overlap ---- */
  var STOP = ',a,an,the,is,are,was,were,am,be,do,does,did,can,could,should,would,will,shall,may,might,i,you,we,my,me,our,your,us,to,of,in,on,for,and,or,it,its,this,that,these,those,with,at,by,from,as,so,if,but,not,no,yes,please,pls,want,wanna,like,just,also,have,has,had,there,any,some,about,tell,get,got,know,need,looking,ask,question,hello,hi,hey,there,been,what,how,which,why,kindly,hows,whats,still,keep,keeps,really,actually,going,let,make,makes,use,using,give,gives,guys,guy,many,ever,every,u,ur,r,wat,wht,abt,plz,here,come,see,take,takes,';
  var SYN = { cheap: 'price', costs: 'cost', priced: 'price', pricing: 'price', rates: 'price', quotation: 'quote', quotations: 'quote', repairs: 'repair', repairing: 'repair', installing: 'install', installed: 'install', installation: 'install', installations: 'install', installer: 'install', installers: 'install', phone: 'phone', mobile: 'phone', whatsap: 'whatsapp', watsapp: 'whatsapp', batteries: 'battery', batery: 'battery', inverters: 'inverter', invertor: 'inverter', panels: 'panel', solar: 'solar', power: 'power', current: 'power', light: 'power', lights: 'power' };
  function stem(w) {
    if (SYN[w]) return SYN[w];
    if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3); else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2); else if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + 'y'; else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
    return SYN[w] || w;
  }
  function toks(t) {
    var out = [], parts = String(t).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').split(/\s+/);
    parts.forEach(function (w) { if (!w || /^\d+$/.test(w) || w.length < 2) return; if (STOP.indexOf(',' + w + ',') > -1) return; out.push(stem(w)); if (w.indexOf('-') > -1) w.split('-').forEach(function (x) { if (x.length > 1) out.push(stem(x)); }); });
    return out;
  }
  function lev1(a, b) { // within edit distance 1
    if (a === b) return true; var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    if (la > lb) return a.slice(i + 1) === b.slice(i); return b.slice(i + 1) === a.slice(i);
  }
  function sim(q, e) {
    if (q === e) return 1;
    if (q.length >= 4 && e.length >= 4 && (q.indexOf(e) === 0 || e.indexOf(q) === 0)) return .85;
    if (q.length >= 5 && e.length >= 5 && lev1(q, e)) return .8;
    return 0;
  }
  var DF = {}, ENTT = ENT.map(function (e) { var set = {}; toks(e[0]).forEach(function (w) { set[w] = 1; }); var arr = Object.keys(set); arr.forEach(function (w) { DF[w] = (DF[w] || 0) + 1; }); return arr; });
  function idf(w) { return Math.log((ENT.length + 1) / ((DF[w] || 0) + .5)) + .4; }
  var MAXIDF = Math.log(ENT.length + 1) + .4;
  function retrieve(text) {
    var q = toks(text); if (!q.length) return null;
    var seen = {}; q = q.filter(function (w) { if (seen[w]) return false; seen[w] = 1; return true; });
    var total = 0; q.forEach(function (w) { total += DF[w] ? Math.max(idf(w), 1) : MAXIDF * .6; });
    var best = -1, bestScore = 0, second = 0;
    for (var i = 0; i < ENT.length; i++) {
      var got = 0, hits = 0;
      q.forEach(function (w) { var m = 0, mw = w; ENTT[i].forEach(function (e) { var s = sim(w, e); if (s > m) { m = s; mw = e; } }); if (m) { got += m * Math.max(idf(mw), 1); hits++; } });
      var score = (got / total) / (1 + .012 * ENTT[i].length);
      if (score > bestScore) { second = bestScore; bestScore = score; best = i; } else if (score > second) second = score;
    }
    if (best < 0 || bestScore < .34 || (bestScore - second < .03 && bestScore < .5)) return null;
    return { text: ENT[best][1], chips: ENT[best][2], score: bestScore };
  }
  var NAV_WORDS = [[/(go to|open|take me to|show me)\s+(the\s+)?(home)/, 'home'], [/(go to|open|take me to|show me)\s+(the\s+)?(solutions?)/, 'solutions'], [/(go to|open|take me to|show me)\s+(the\s+)?(calculator)/, 'calculator'], [/(go to|open|take me to|show me)\s+(the\s+)?(projects?|gallery)/, 'projects'], [/(go to|open|take me to|show me)\s+(the\s+)?(about)/, 'about'], [/(go to|open|take me to|show me)\s+(the\s+)?(quote)/, 'quote']];

  function localAnswer(t) {
    var s = t.toLowerCase().trim();
    for (var i = 0; i < NAV_WORDS.length; i++) if (NAV_WORDS[i][0].test(s)) { var id = NAV_WORDS[i][1]; location.hash = '#' + id; return { text: 'Opening the ' + id + ' page.', chips: null }; }
    var apps = parseAppliances(s);
    var wantsSize = /(size|sizing|recommend|calculate|what (do i|will i) need|how (big|many)|can (i|you) run|run|power|need)/.test(s);
    if (apps && (Object.keys(apps).length >= 2 || wantsSize) && window.ClaritasCalc && window.ClaritasCalc.apply) {
      var r = window.ClaritasCalc.apply(apps, true);
      var list = Object.keys(apps).map(function (id) { return apps[id].q + ' \u00d7 ' + nameOf(id).toLowerCase(); }).join(', ');
      var txt = 'Here is a rough sizing for ' + list + ':\n\u2022 Inverter: about ' + fmt(r.kva, r.kva % 1 ? 1 : 0) + ' kVA\n\u2022 Battery: about ' + fmt(r.installed, 1) + ' kWh (' + r.modules + ' \u00d7 5.12 kWh module' + (r.modules > 1 ? 's' : '') + ')\n\u2022 Panels: ' + r.panels + ' \u00d7 ' + r.panelW + ' W\n\u2022 Daily use: ' + fmt(r.wh / 1000, 1) + ' kWh, backup about ' + (r.autonomy >= 48 ? '48+' : fmt(r.autonomy, 1)) + ' hours';
      txt += '\n\nI used typical hours for each appliance and filled in the calculator so you can adjust them. This is indicative; Claritas confirms every system after a site survey.';
      return { text: txt, chips: [{ t: 'Adjust in calculator', go: 'calculator' }, { t: 'Request a quote', go: 'quote' }] };
    }
    for (var k = 0; k < KB.length; k++) if (KB[k][0].test(s)) return { text: KB[k][1], chips: KB[k][2] };
    var hit = retrieve(t); if (hit) return { text: hit.text, chips: hit.chips };
    if (apps) return { text: 'I picked up: ' + Object.keys(apps).map(function (id) { return nameOf(id).toLowerCase(); }).join(', ') + '. Tell me the full list of what you run and I will size a system, or open the calculator to set quantities and hours.', chips: [{ t: 'Open the calculator', go: 'calculator' }] };
    return null;
  }

  /* ---------- optional smarter backends ---------- */
  function transcript() { return history.map(function (m) { return (m.role === 'user' ? 'Visitor: ' : 'Assistant: ') + m.content; }).join('\n'); }
  async function remote(q) {
    var ep = window.CLARITAS_ASSISTANT_ENDPOINT;
    if (ep) { try { var res = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.concat([{ role: 'user', content: q }]), facts: FACTS }) }); if (res.ok) { var j = await res.json(); if (j && j.reply) return String(j.reply); } } catch (e) { /* fall through */ } }
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return null;
      var sample = await window.claude.use('sample'); if (!sample) return null;
      var prompt = 'You are the website assistant for Claritas Technology Limited. Answer the visitor in at most 70 words, plain text, no markdown, friendly and clear.\nUse ONLY these facts: ' + FACTS + '\nIf the answer is not in the facts (prices, warranty terms, timelines, addresses, technical specs of a product), say it is not published on the site and suggest WhatsApp ' + PHONE1 + ' or the quote page. Never invent figures, discounts or promises. If the visitor lists appliances, tell them to type them in one message so you can size a system.\n\nConversation so far:\n' + transcript() + '\nVisitor: ' + q + '\nAssistant:';
      var out = await sample(prompt, { cache: false });
      return out && out.text ? String(out.text).trim() : null;
    } catch (e) { return null; }
  }

  async function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    busy = true; input.value = ''; add('user', text); var t = typing();
    var ans = localAnswer(text);
    var rem = null;
    if (!ans) rem = await remote(text);
    await new Promise(function (r) { setTimeout(r, ans ? 350 : 120); });
    t.remove();
    if (ans) add('bot', ans.text, ans.chips);
    else if (rem) add('bot', rem, [{ t: 'Get a free quote', go: 'quote' }, { t: 'Chat on WhatsApp', wa: 1 }]);
    else add('bot', 'I do not have that on the site yet. For anything specific, the team will answer fastest on WhatsApp (' + PHONE1 + '). I can also explain our services, size a system from your appliances, or start your quote.', [{ t: 'Chat on WhatsApp', wa: 1 }, { t: 'What do you install?', ask: 'What do you install?' }, { t: 'Size my system', ask: 'Help me size a system' }]);
    busy = false;
  }

  /* ---------- open / close ---------- */
  function open() {
    panel.hidden = false; launch.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('ai-open');
    if (!opened) { opened = true; add('bot', 'Hello! I am the Claritas assistant. I can explain what we install, size a system from the appliances you run, or get your quote started.', null); quick(); }
    requestAnimationFrame(function () { panel.classList.add('on'); input.focus({ preventScroll: true }); });
  }
  function close() { panel.classList.remove('on'); launch.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('ai-open'); setTimeout(function () { panel.hidden = true; }, 180); }
  launch.addEventListener('click', function () { panel.hidden ? open() : close(); });
  $('#ai-close').addEventListener('click', function () { close(); launch.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); launch.focus(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
  window.ClaritasAssistant = { local: localAnswer, open: open, close: close, ask: function (q) { open(); send(q); } };
})();
