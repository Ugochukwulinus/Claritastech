/* Content data: projects (photos), products (flip cards), clips, appliances, routes */
window.CLARITAS = (function () {
  var P = function (f, title, tags, ar) { return { f: 'img/' + f + '.webp', title: title, tags: tags, ar: ar || '3/4' }; };

  var projects = [
    P('roof-red', 'Array on a pitched red metal roof', ['rooftop', 'residential']),
    P('com-container-a', 'Containerised power room', ['commercial', 'rooms']),
    P('res-pink-b', 'Inverter and lithium battery, home install', ['residential']),
    P('roof-asbestos', 'Six-panel array on a corrugated roof', ['rooftop', 'residential']),
    P('com-galaxy-a', 'Three inverters over four battery modules', ['commercial', 'rooms']),
    P('roof-large', 'Multi-row roof array on rail mounts', ['rooftop', 'commercial']),
    P('res-srne', 'SRNE inverter with wall-mounted lithium battery', ['residential']),
    P('com-svc-genner', 'SVC batteries with four Genner inverters', ['commercial', 'rooms'], '3/4'),
    P('roof-flat', 'Flat-roof array with mounting rails', ['rooftop', 'commercial'], '4/3'),
    P('res-lvtopsun', 'LVTOPSUN 15.36 kWh power wall', ['residential']),
    P('com-battery-room', 'Battery hall under a fire-suppression device', ['commercial', 'rooms']),
    P('roof-blue', 'Array on a blue profile roof', ['rooftop', 'residential']),
    P('res-restar', 'Restar Solar inverter with 5 kWh battery', ['residential']),
    P('com-powersun', 'Power & Sun Bison series, during commissioning', ['commercial', 'rooms']),
    P('roof-city', 'Roof array above the city', ['rooftop', 'commercial'], '4/3'),
    P('res-anern', 'Anern FGI-S12000 inverter with two batteries', ['residential']),
    P('com-svc-trio', 'Three SVC lithium cabinets', ['commercial', 'rooms'], '4/3'),
    P('res-purple', 'Single-unit system with fire-stop ball', ['residential']),
    P('com-galaxy-d', 'Two Galaxy inverters over a battery row', ['commercial', 'rooms']),
    P('roof-array', 'Large rooftop array on a flat roof', ['rooftop', 'commercial'], '4/3'),
    P('res-freezer', 'Backup for a chest freezer and kitchen gear', ['residential']),
    P('com-distribution', 'Distribution and protection boards', ['commercial']),
    P('com-galaxy-c', 'Galaxy battery modules on castors', ['commercial', 'rooms']),
    P('roof-wide', 'Panel rows across a metal roof', ['rooftop', 'commercial'], '16/9'),
    P('res-kitchen', 'Compact system beside a shop kitchen', ['residential']),
    P('com-container-b', 'Containerised power room, side view', ['commercial', 'rooms']),
    P('roof-flat', 'Flat-roof array with mounting rails', ['rooftop', 'commercial'], '4/3')
  ];
  // de-duplicate by file
  var seen = {}; projects = projects.filter(function (p) { if (seen[p.f]) return false; seen[p.f] = 1; return true; });

  var filters = [
    { id: 'all', label: 'All' },
    { id: 'rooftop', label: 'Rooftop arrays' },
    { id: 'residential', label: 'Residential' },
    { id: 'commercial', label: 'Commercial' },
    { id: 'rooms', label: 'Battery rooms' }
  ];

  var products = [
    { img: 'img/inv-galaxy.webp', pos: '50% 30%', brand: 'Galaxy Solar', name: 'Hybrid inverter', what: 'Manages solar, battery and mains power in one unit, with a colour display and a protection board beside it.', where: 'Homes, shops and offices', preset: 'Inverter and battery' },
    { img: 'img/res-pink-b.webp', pos: '50% 70%', brand: 'Galaxy Energy', name: 'LiFePO4 battery module', what: 'Wall or floor lithium storage. More modules can be added later as your load grows.', where: 'Home backup and battery rooms', preset: 'Add more batteries' },
    { img: 'img/res-srne.webp', pos: '50% 50%', brand: 'SRNE', name: 'Inverter with lithium battery', what: 'A compact inverter paired with a wall-mounted lithium energy storage unit.', where: 'Apartments and small homes', preset: 'Inverter and battery' },
    { img: 'img/res-restar.webp', pos: '50% 55%', brand: 'Restar Solar', name: 'Inverter with 5 kWh battery', what: 'A yellow hybrid inverter over a 5 kWh battery, shown on a compact mounting rail.', where: 'Small homes and shops', preset: 'Inverter and battery' },
    { img: 'img/res-anern.webp', pos: '60% 40%', brand: 'Anern', name: 'FGI-S12000 MPPT inverter', what: 'A large MPPT solar inverter with two batteries below, wired to its own distribution board.', where: 'Larger homes and light commercial', preset: 'Full solar system' },
    { img: 'img/res-lvtopsun.webp', pos: '50% 60%', brand: 'LVTOPSUN', name: '15.36 kWh power wall', what: 'A 51.2 V, 300 Ah LiFePO4 power wall on castors, paired with a wall-mounted inverter.', where: 'Long backup hours', preset: 'Inverter and battery' },
    { img: 'img/com-svc-trio.webp', pos: '40% 60%', brand: 'SVC', name: 'LiFePO4 battery cabinets', what: 'Floor-standing lithium cabinets on castors, installed in a row for larger storage.', where: 'Offices, estates and plant rooms', preset: 'Add more batteries' },
    { img: 'img/com-svc-genner.webp', pos: '30% 40%', brand: 'Genner', name: 'Hybrid inverter bank', what: 'Red inverters mounted side by side on a shared rail and tied to a protection box.', where: 'Commercial sites', preset: 'Full solar system' },
    { img: 'img/com-powersun.webp', pos: '50% 50%', brand: 'Power & Sun', name: 'Bison series storage', what: 'A master inverter with Bison series battery units, shown while being commissioned.', where: 'Commercial and industrial', preset: 'Full solar system' }
  ];

  var clips = [
    { f: 'carport', title: 'Carport solar array', sub: 'Panels over a car park' },
    { f: 'container', title: 'Containerised battery room', sub: 'Inverters and four modules' },
    { f: 'roof-a', title: 'Rooftop install', sub: 'Panels on a metal roof' },
    { f: 'roof-b', title: 'Roof array walkthrough', sub: 'Panels and rails' },
    { f: 'carport-build', title: 'Carport frame going up', sub: 'Steel structure before panels' },
    { f: 'roof-c', title: 'Roof and skyline', sub: 'Finished roof run' }
  ];

  /* name, watts, surge multiplier, default hours, default qty */
  var appliances = [
    { id: 'led', n: 'LED bulbs', w: 10, s: 1, h: 6, q: 6 },
    { id: 'fan', n: 'Ceiling fans', w: 75, s: 1.5, h: 8, q: 2 },
    { id: 'tv', n: 'TV (LED)', w: 90, s: 1, h: 5, q: 1 },
    { id: 'dec', n: 'Decoder', w: 25, s: 1, h: 5, q: 0 },
    { id: 'wifi', n: 'Wi-Fi router', w: 12, s: 1, h: 24, q: 1 },
    { id: 'lap', n: 'Laptop', w: 65, s: 1, h: 6, q: 1 },
    { id: 'desk', n: 'Desktop computer', w: 200, s: 1, h: 6, q: 0 },
    { id: 'fridge', n: 'Refrigerator', w: 150, s: 3, h: 10, q: 1 },
    { id: 'freezer', n: 'Chest freezer', w: 200, s: 3, h: 10, q: 0 },
    { id: 'ac1', n: 'Air conditioner, 1 HP', w: 750, s: 3, h: 6, q: 0 },
    { id: 'ac15', n: 'Air conditioner, 1.5 HP', w: 1100, s: 3, h: 6, q: 0 },
    { id: 'pump', n: 'Water pump, 0.5 HP', w: 400, s: 3, h: 1, q: 0 },
    { id: 'wash', n: 'Washing machine', w: 500, s: 2, h: 1, q: 0 },
    { id: 'micro', n: 'Microwave', w: 1000, s: 1.2, h: 0.5, q: 0 },
    { id: 'kettle', n: 'Electric kettle', w: 1500, s: 1, h: 0.5, q: 0 },
    { id: 'iron', n: 'Pressing iron', w: 1000, s: 1, h: 0.5, q: 0 },
    { id: 'cctv', n: 'CCTV and security', w: 60, s: 1, h: 24, q: 0 },
    { id: 'blend', n: 'Blender', w: 400, s: 2, h: 0.5, q: 0 }
  ];

  var routes = [
    { id: 'home', title: 'Home', sub: 'Start here', img: 'img/com-galaxy-a.webp', z: 40 },
    { id: 'solutions', title: 'Solutions', sub: 'Residential and commercial', img: 'img/res-pink-b.webp', z: 10 },
    { id: 'calculator', title: 'Calculator', sub: 'Size your system', img: 'img/com-svc-trio.webp', z: 60 },
    { id: 'projects', title: 'Projects', sub: 'Photos and field clips', img: 'img/roof-array.webp', z: 20 },
    { id: 'about', title: 'About', sub: 'Who we are', img: 'img/crew-array.webp', z: 50 },
    { id: 'quote', title: 'Free quote', sub: 'Send us your details', img: 'img/com-container-a.webp', z: 30 }
  ];

  return { projects: projects, filters: filters, products: products, clips: clips, appliances: appliances, routes: routes, phone: '2349030911365' };
})();
