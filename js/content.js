/* EGGILLION — weight-game content bank.
 *
 * All weights are stored in GRAMS (canonical). Each round lists its source.
 * Only rounds in ROUNDS (status "verified") can ever be scheduled.
 * Unverified ideas live in DRAFT_ROUNDS and are never picked by the game.
 *
 * Adding a round: give it a unique id, an `added` date (YYYY-MM-DD, ET) on or after
 * the day you deploy it, and run `node tests/run.mjs` to check its scale.
 * Rounds only join the rotation at the start of the next cycle after `added`,
 * so adding content never changes a day that's already been played.
 */
(function (root) {
  const OZ = 28.349523125, LB = 453.59237, KG = 1000, TON = 907184.74; // short ton
  const GAL_WATER_LB = 8.34; // USGS Water Science School: a gallon of water weighs about 8.34 lb

  // ---------- reference objects (the ends of the seesaw) ----------
  const REFS = {
    dollarbill: { name: 'A $1 bill', g: 1, art: 'dollarbill', src: 'U.S. Bureau of Engraving and Printing: each note weighs about 1 gram' },
    penny: { name: 'A penny', g: 2.5, art: 'penny', src: 'U.S. Mint coin specifications: 2.500 g' },
    nickel: { name: 'A nickel', g: 5, art: 'nickel', src: 'U.S. Mint coin specifications: 5.000 g' },
    halfdollar: { name: 'A half dollar', g: 11.34, art: 'halfdollar', src: 'U.S. Mint coin specifications: 11.340 g' },
    aa: { name: 'An AA battery', g: 23, art: 'aa', src: 'Energizer E91 AA alkaline datasheet: 23 g' },
    golfball: { name: 'A golf ball', g: 45.93, art: 'golfball', src: 'USGA/R&A Rules of Golf: max 1.620 oz (45.93 g)' },
    butterstick: { name: 'A stick of butter', g: 4 * OZ, art: 'butterstick', src: 'U.S. stick of butter: 4 oz net (label)' },
    baseball: { name: 'A baseball', g: 5.125 * OZ, art: 'baseball', src: 'MLB Official Rules 3.01: 5 to 5¼ oz (midpoint)' },
    butterlb: { name: 'A 1 lb box of butter', g: LB, art: 'butterbox', src: 'Labeled net weight: 1 lb' },
    sugar2: { name: 'A 2 lb bag of sugar', g: 2 * LB, art: 'sugarbag', src: 'Labeled net weight: 2 lb' },
    flour5: { name: 'A 5 lb bag of flour', g: 5 * LB, art: 'flourbag', src: 'Labeled net weight: 5 lb' },
    gallonwater: { name: 'A gallon of water', g: GAL_WATER_LB * LB, art: 'jug', src: 'USGS: one U.S. gallon of water weighs about 8.34 lb' },
    dumbbell10: { name: 'A 10 lb dumbbell', g: 10 * LB, art: 'dumbbell10', src: 'Nominal labeled weight' },
    dumbbell20: { name: 'A 20 lb dumbbell', g: 20 * LB, art: 'dumbbell20', src: 'Nominal labeled weight' },
    kettlebell35: { name: 'A 35 lb kettlebell', g: 35 * LB, art: 'kettlebell', src: 'Nominal labeled weight' },
    dogfood50: { name: 'A 50 lb bag of dog food', g: 50 * LB, art: 'dogfood', src: 'Labeled net weight: 50 lb' },
    cement94: { name: 'A 94 lb bag of cement', g: 94 * LB, art: 'cement', src: 'Standard U.S. bag of portland cement: 94 lb net' },
    drum55: { name: 'A 55-gallon drum of water', g: 55 * GAL_WATER_LB * LB, art: 'drum', src: '55 gal × 8.34 lb/gal (USGS)' },
    tank100: { name: 'A 100-gallon tank of water', g: 100 * GAL_WATER_LB * LB, art: 'tank', src: '100 gal × 8.34 lb/gal (USGS)' },
    m3water: { name: 'A cubic meter of water', g: 1000 * KG, art: 'cube', src: '1 m³ of water ≈ 1,000 kg (SI definition)' },
    tank1000: { name: 'A 1,000-gallon tank of water', g: 1000 * GAL_WATER_LB * LB, art: 'bigtank', src: '1,000 gal × 8.34 lb/gal (USGS)' },
    tank3000: { name: 'A 3,000-gallon water truck load', g: 3000 * GAL_WATER_LB * LB, art: 'watertruck', src: '3,000 gal × 8.34 lb/gal (USGS)' },
    semi: { name: 'A semi truck at the legal limit', g: 80000 * LB, art: 'semi', src: 'FHWA: 80,000 lb federal gross vehicle weight limit' },
    watertower: { name: 'A full 150,000-gallon water tower', g: 150000 * GAL_WATER_LB * LB, art: 'watertower', src: '150,000 gal × 8.34 lb/gal (USGS)' },
  };

  // r(id, category, name, description, grams, unit, art, leftRef, rightRef, source, difficulty 1-3)
  const r = (id, cat, name, desc, g, unit, art, left, right, src, diff, added) =>
    ({ id, cat, name, desc, g, unit, art, left, right, src, diff: diff || 2, added: added || '2026-12-01', status: 'verified' });

  const ROUNDS = [
    // ---- sports equipment ----
    r('bowling-ball', 'sports', 'A bowling ball', 'The heaviest ball allowed in regulation bowling', 16 * LB, 'lb', 'bowling', 'flour5', 'dumbbell20', 'USBC equipment specifications: max 16 lb', 1),
    r('shot-put-men', 'sports', "A men's Olympic shot put", 'The iron ball thrown in the Olympic event', 7.26 * KG, 'lb', 'shotput', 'gallonwater', 'kettlebell35', 'World Athletics Rule 32: 7.260 kg', 2),
    r('shot-put-women', 'sports', "A women's Olympic shot put", 'Regulation weight for women’s shot put', 4 * KG, 'lb', 'shotput', 'butterlb', 'dumbbell20', 'World Athletics Rule 32: 4.000 kg', 2),
    r('discus-men', 'sports', "A men's Olympic discus", 'Regulation discus for men’s competition', 2 * KG, 'lb', 'discus', 'butterlb', 'dumbbell10', 'World Athletics Rule 32: 2.000 kg', 2),
    r('javelin-men', 'sports', "A men's Olympic javelin", 'The whole spear, tip to tail', 800, 'oz', 'javelin', 'baseball', 'flour5', 'World Athletics Rule 32: 800 g', 3),
    r('nba-basketball', 'sports', 'An NBA basketball', 'An official, fully inflated game ball', 21 * OZ, 'oz', 'basketball', 'baseball', 'flour5', 'NBA Official Rules, Rule 1: 20–22 oz (midpoint)', 2),
    r('nfl-football', 'sports', 'An NFL football', 'An official game ball', 14.5 * OZ, 'oz', 'football', 'butterstick', 'sugar2', 'NFL Rule 2: 14–15 oz (midpoint)', 2),
    r('soccer-ball', 'sports', 'A size 5 soccer ball', 'The size used in pro matches', 430, 'oz', 'soccer', 'butterstick', 'sugar2', 'IFAB Laws of the Game, Law 2: 410–450 g (midpoint)', 2),
    r('tennis-ball', 'sports', 'A tennis ball', 'A regulation ball from a new can', 57.7, 'g', 'tennis', 'aa', 'butterstick', 'ITF Rules of Tennis, Appendix I: 56.0–59.4 g (midpoint)', 2),
    r('ping-pong-ball', 'sports', 'A ping-pong ball', 'An official table tennis ball', 2.7, 'g', 'pingpong', 'dollarbill', 'nickel', 'ITTF Laws 2.3: 2.7 g', 2),
    r('hockey-puck', 'sports', 'An NHL hockey puck', 'A regulation game puck', 5.75 * OZ, 'oz', 'puck', 'golfball', 'butterlb', 'NHL Rule 25: 5½–6 oz (midpoint)', 2),
    r('volleyball', 'sports', 'A volleyball', 'An official indoor match ball', 270, 'oz', 'volleyball', 'butterstick', 'butterlb', 'FIVB Official Rules 3.1: 260–280 g (midpoint)', 2),
    r('curling-stone', 'sports', 'A curling stone', 'At the heaviest weight allowed', 19.96 * KG, 'lb', 'curling', 'gallonwater', 'cement94', 'World Curling rules: max 19.96 kg', 2),
    r('olympic-barbell', 'sports', "A men's Olympic barbell", 'Just the bar, no plates', 20 * KG, 'lb', 'barbell', 'dumbbell10', 'cement94', 'IWF Technical Rules: men’s bar 20 kg', 2),
    r('bowling-pin', 'sports', 'A bowling pin', 'A regulation ten-pin', 3.5 * LB, 'lb', 'bowlingpin', 'butterlb', 'dumbbell10', 'USBC specs: 3 lb 6 oz – 3 lb 10 oz (midpoint)', 3),
    r('shuttlecock', 'sports', 'A badminton shuttlecock', 'A feathered tournament shuttle', 5.12, 'g', 'shuttlecock', 'dollarbill', 'halfdollar', 'BWF Laws of Badminton: 4.74–5.50 g (midpoint)', 3),
    r('ultimate-disc', 'sports', 'An Ultimate frisbee', 'A standard competition flying disc', 175, 'oz', 'frisbee', 'golfball', 'butterlb', 'USA Ultimate / WFDF standard disc: 175 g', 2),
    r('cricket-ball', 'sports', 'A cricket ball', "A men's match ball", 159.45, 'oz', 'cricket', 'golfball', 'butterlb', 'MCC Laws of Cricket, Law 4: 155.9–163 g (midpoint)', 3),
    r('softball', 'sports', 'A fastpitch softball', 'A regulation 12-inch ball', 6.625 * OZ, 'oz', 'softball', 'butterstick', 'butterlb', 'USA Softball rules: 6¼–7 oz (midpoint)', 2),
    r('lacrosse-ball', 'sports', 'A lacrosse ball', 'A regulation solid rubber ball', 144.5, 'oz', 'lacrosse', 'golfball', 'butterlb', 'NCAA/NFHS rules: 140–149 g (midpoint)', 3),

    // ---- Day #2 hand-picked set (fun & niche) ----
    r('wienermobile', 'vehicles', 'The Oscar Mayer Wienermobile', 'The 27-foot hot dog on wheels', 14050 * LB, 'lb', 'wienermobile', 'tank1000', 'tank3000', 'Oscar Mayer spokesperson via Advertising Week / Platte County Landmark: 14,050 lb', 2, '2026-12-02'),
    r('zamboni', 'sports', 'A Zamboni, full of water', 'A ZX5 Pro ice resurfacer, tanks filled', 9120 * LB, 'lb', 'zamboni', 'm3water', 'tank3000', 'Zamboni ZX5 Pro spec sheet: 9,120 lb with water', 2, '2026-12-02'),
    r('crunchwrap', 'food', 'A Taco Bell Crunchwrap Supreme', 'One, straight off the menu', 254, 'g', 'crunchwrap', 'butterstick', 'butterlb', 'Taco Bell nutrition info: serving size 254 g', 2, '2026-12-02'),
    r('krispy-kreme', 'food', 'A Krispy Kreme Original Glazed', 'One classic glazed doughnut', 49, 'g', 'donut', 'aa', 'butterstick', 'Krispy Kreme nutrition label: 1 doughnut (49 g)', 2, '2026-12-02'),
    r('emmy', 'landmarks', 'An Emmy statuette', 'The Primetime Emmy Award', 6.75 * LB, 'lb', 'emmy', 'flour5', 'dumbbell10', 'Television Academy: 6 pounds, 12 ounces', 2, '2026-12-02'),
    r('lego-brick', 'household', 'A LEGO 2×4 brick', 'The classic 8-stud brick', 2.3, 'g', 'lego', 'dollarbill', 'nickel', 'LEGO 2×4 brick (part 3001): about 2.3 g of ABS plastic', 3, '2026-12-02'),

    // ---- famous objects & landmarks ----
    r('stanley-cup', 'landmarks', 'The Stanley Cup', 'The NHL championship trophy', 34.5 * LB, 'lb', 'stanleycup', 'dumbbell10', 'dogfood50', 'Hockey Hall of Fame: 34.5 lb (15.56 kg)', 2),
    r('lombardi-trophy', 'landmarks', 'The Vince Lombardi Trophy', 'The sterling silver Super Bowl trophy', 7 * LB, 'lb', 'lombardi', 'butterlb', 'dumbbell20', 'Tiffany & Co. via SI/NBC: about 7 lb', 2),
    r('oscar-statuette', 'landmarks', 'An Oscar statuette', 'The Academy Award itself', 8.5 * LB, 'lb', 'oscar', 'butterlb', 'dumbbell20', 'Academy of Motion Picture Arts and Sciences (oscars.org): 8½ lb', 2),
    r('world-cup-trophy', 'landmarks', 'The FIFA World Cup Trophy', 'The 18-karat gold original', 6.175 * KG, 'lb', 'worldcup', 'flour5', 'dumbbell20', 'FIFA: 6.175 kg', 2),
    r('olympic-gold-medal', 'landmarks', 'A Paris 2024 Olympic gold medal', 'Including its piece of the Eiffel Tower', 529, 'oz', 'medal', 'butterstick', 'sugar2', 'International Olympic Committee (olympics.com): 529 g', 2),
    r('liberty-bell', 'landmarks', 'The Liberty Bell', 'The cracked bell in Philadelphia', 2080 * LB, 'lb', 'libertybell', 'drum55', 'tank1000', 'National Park Service: 2,080 lb', 2),
    r('hope-diamond', 'landmarks', 'The Hope Diamond', 'The famous blue diamond at the Smithsonian', 45.52 * 0.2, 'g', 'diamond', 'nickel', 'aa', 'Smithsonian: 45.52 carats (1 carat = 0.2 g)', 3),
    r('record-pumpkin', 'nature', "The 2023 world-record pumpkin", "Travis Gienger’s giant pumpkin, “Michael Jordan”", 2749 * LB, 'lb', 'pumpkin', 'drum55', 'tank1000', 'Guinness World Records: 2,749 lb (1,246.9 kg), Oct 9, 2023', 2),

    // ---- money ----
    r('dime', 'everyday', 'A dime', 'A U.S. 10-cent coin', 2.268, 'g', 'dime', 'dollarbill', 'nickel', 'U.S. Mint coin specifications: 2.268 g', 2),
    r('quarter', 'everyday', 'A quarter', 'A U.S. 25-cent coin', 5.67, 'g', 'quarter', 'penny', 'halfdollar', 'U.S. Mint coin specifications: 5.670 g', 2),
    r('dollar-coin', 'everyday', 'A golden dollar coin', 'A U.S. $1 coin', 8.1, 'g', 'dollarcoin', 'nickel', 'halfdollar', 'U.S. Mint coin specifications: 8.100 g', 2),
    r('gold-eagle', 'everyday', 'An American Gold Eagle coin', 'The biggest size of the U.S. gold bullion coin', 33.931, 'g', 'goldcoin', 'aa', 'golfball', 'U.S. Mint: 33.931 g (gold plus alloy)', 3),
    r('gold-bar', 'everyday', 'A gold bar from a bank vault', 'A standard London Good Delivery bar', 12441.4, 'lb', 'goldbar', 'dumbbell20', 'dogfood50', 'LBMA Good Delivery: ~400 troy oz (12.44 kg)', 2),
    r('million-dollars', 'everyday', 'One million dollars', 'In crisp $100 bills', 10 * KG, 'lb', 'cash', 'flour5', 'dogfood50', 'BEP: each note ≈ 1 g; 10,000 notes ≈ 10 kg', 2),

    // ---- food & drink ----
    r('dozen-eggs', 'food', 'A dozen large eggs', 'Just the eggs, at the USDA minimum for "Large"', 24 * OZ, 'oz', 'eggcarton', 'butterstick', 'flour5', 'USDA egg size standards: Large = 24 oz per dozen (min)', 2),
    r('jumbo-egg', 'food', 'One jumbo egg', 'At the USDA minimum for "Jumbo"', 2.5 * OZ, 'g', 'jumboegg', 'golfball', 'butterstick', 'USDA egg size standards: Jumbo = 30 oz per dozen (min)', 2),
    r('cup-of-flour', 'food', 'One cup of all-purpose flour', 'Spooned and leveled, the way bakers measure', 120, 'oz', 'flourcup', 'golfball', 'butterlb', 'King Arthur Baking ingredient weight chart: 120 g', 2),
    r('milk-chocolate-bar', 'food', 'A standard milk chocolate bar', 'A standard-size Hershey’s milk chocolate bar', 1.55 * OZ, 'g', 'chocbar', 'nickel', 'baseball', "Hershey's label: 1.55 oz (43 g)", 1),
    r('snickers-bar', 'food', 'A Snickers bar', 'Regular size, not king size', 1.86 * OZ, 'g', 'snickers', 'aa', 'baseball', 'Mars label: 1.86 oz (52.7 g)', 2),
    r('oreo', 'food', 'One Oreo cookie', 'A single original sandwich cookie', 34 / 3, 'g', 'oreo', 'dollarbill', 'aa', 'Nabisco label: 3 cookies = 34 g', 2),
    r('spam-can', 'food', 'The meat in a can of Spam', 'Classic size can, contents only', 12 * OZ, 'oz', 'spam', 'butterstick', 'sugar2', 'Hormel label: 12 oz net', 2),

    // ---- animals ----
    r('golden-retriever', 'animals', 'An adult male golden retriever', 'Right in the middle of the breed standard', 70 * LB, 'lb', 'goldenretriever', 'dumbbell20', 'cement94', 'AKC breed standard: males 65–75 lb (midpoint)', 2),
    r('chihuahua', 'animals', 'A chihuahua', 'At the heaviest the breed standard allows', 6 * LB, 'lb', 'chihuahua', 'butterlb', 'dumbbell10', 'AKC breed standard: not to exceed 6 lb', 2),
    r('newborn-panda', 'animals', 'A newborn giant panda', 'On the day it’s born', 4 * OZ, 'oz', 'pandacub', 'golfball', 'baseball', 'Smithsonian’s National Zoo: newborns weigh 3–5 oz (midpoint)', 3),
    r('blue-whale-heart', 'animals', "A blue whale's heart", 'The one preserved at the Royal Ontario Museum', 440 * LB, 'lb', 'whaleheart', 'cement94', 'tank100', 'Guinness World Records: 440 lb (199.5 kg)', 2),

    // ---- technology ----
    r('iphone-16', 'tech', 'An iPhone 16', 'The standard model, no case', 170, 'oz', 'phone', 'golfball', 'butterlb', 'Apple tech specs: 170 g', 2),
    r('iphone-16-pro-max', 'tech', 'An iPhone 16 Pro Max', 'No case', 227, 'oz', 'phonebig', 'baseball', 'butterlb', 'Apple tech specs: 227 g', 2),
    r('airpods-pro-bud', 'tech', 'One AirPods Pro 2 earbud', 'Just one bud, no case', 5.3, 'g', 'earbud', 'penny', 'halfdollar', 'Apple tech specs: 5.3 g each', 3),
    r('macbook-air-m3', 'tech', 'A 13-inch MacBook Air (M3)', 'Just the laptop', 1.24 * KG, 'lb', 'laptop', 'butterlb', 'flour5', 'Apple tech specs: 2.7 lb (1.24 kg)', 2),
    r('switch-oled', 'tech', 'A Nintendo Switch OLED', 'With both Joy-Con attached', 420, 'oz', 'switch', 'butterstick', 'sugar2', 'Nintendo specs: approx. 0.93 lb (420 g)', 2),
    r('xbox-series-x', 'tech', 'An Xbox Series X', 'Just the console', 9.8 * LB, 'lb', 'xbox', 'flour5', 'dumbbell20', 'Microsoft specs: 9.8 lb', 2),
    r('ipad-10', 'tech', 'An iPad (10th generation)', 'Wi-Fi model, no case', 477, 'oz', 'tablet', 'baseball', 'sugar2', 'Apple tech specs: 477 g', 2),
    r('quest-3', 'tech', 'A Meta Quest 3 headset', 'With its standard strap', 515, 'oz', 'vr', 'butterstick', 'sugar2', 'Meta specs: 515 g', 2),
    r('airtag', 'tech', 'An Apple AirTag', 'One tracker, no keyring', 11, 'g', 'airtag', 'nickel', 'aa', 'Apple tech specs: 11 g', 3),
    r('apple-pencil-2', 'tech', 'An Apple Pencil (2nd gen)', 'The stylus by itself', 20.7, 'g', 'pencil', 'nickel', 'golfball', 'Apple tech specs: 20.7 g', 3),

    // ---- household & everyday ----
    r('paper-ream', 'household', 'A ream of copy paper', '500 sheets of standard 20 lb letter paper', 5 * LB, 'lb', 'ream', 'butterlb', 'dumbbell10', 'Paper basis weight: 500 sheets of 17×22 in = 20 lb, so a letter ream = 5 lb', 2),
    r('paper-sheet', 'household', 'One sheet of printer paper', 'Standard 8½ × 11, 20 lb bond', 75 * 0.2159 * 0.2794, 'g', 'sheet', 'dollarbill', 'halfdollar', '20 lb bond = 75 g/m²; 8.5×11 in = 0.0603 m²', 3),
    r('one-stamp-letter', 'household', 'The heaviest letter one stamp can mail', 'A standard USPS letter with one Forever stamp', 1 * OZ, 'g', 'envelope', 'nickel', 'golfball', 'USPS: First-Class letters, 1 oz with one stamp', 2),
    r('checked-bag', 'household', 'A packed airline suitcase', 'At the standard U.S. free checked-bag limit', 50 * LB, 'lb', 'suitcase', 'dumbbell20', 'cement94', 'Major U.S. airlines: 50 lb standard checked-bag limit', 1),
    r('usps-max-package', 'household', 'The heaviest package USPS will take', 'The Postal Service’s weight limit for one box', 70 * LB, 'lb', 'parcel', 'dumbbell20', 'cement94', 'USPS: max weight 70 lb', 2),

    // ---- vehicles & space ----
    r('f1-car', 'vehicles', 'A Formula 1 car', 'At the 2024 minimum weight, driver included', 798 * KG, 'lb', 'f1', 'drum55', 'm3water', 'FIA 2024 F1 Technical Regulations: 798 kg minimum', 2),
    r('monster-truck', 'vehicles', 'A Monster Jam truck', 'A competition monster truck', 12000 * LB, 'lb', 'monstertruck', 'tank1000', 'tank3000', 'Monster Jam: approximately 12,000 lb', 2),
    r('perseverance', 'space', 'NASA’s Perseverance rover', 'The car-sized Mars rover (on Earth)', 1025 * KG, 'lb', 'rover', 'drum55', 'tank1000', 'NASA: 1,025 kg', 2),
    r('boeing-747-8', 'vehicles', 'A Boeing 747-8', 'Fully loaded at max takeoff weight', 987000 * LB, 'tons', 'jumbojet', 'semi', 'watertower', 'Boeing 747-8 airport planning: MTOW 987,000 lb', 2),
    r('iss', 'space', 'The International Space Station', 'The whole station, as built', 419725 * KG, 'tons', 'iss', 'semi', 'watertower', 'NASA: 419,725 kg (925,335 lb)', 2),
    r('record-hailstone', 'nature', 'The biggest U.S. hailstone ever', 'The record stone from Vivian, South Dakota (2010)', 1.9375 * LB, 'oz', 'hailstone', 'butterstick', 'flour5', 'NOAA/NWS: 1.9375 lb (record, Vivian, SD)', 3),
    // ---- Day #2 relaunch set (Dec 2) ----
    r('twinkie', 'food', 'A Hostess Twinkie', 'One golden sponge cake, creamy filling and all', 38.5, 'g', 'twinkie', 'aa', 'butterstick', 'Hostess label: 2 cakes = 77 g', 2, '2026-12-02'),
    r('peeps-chick', 'food', 'One Peeps marshmallow chick', 'Just one chick from the pack', 8.4, 'g', 'peep', 'nickel', 'halfdollar', 'Peeps label: 5 chicks = 42 g', 3, '2026-12-02'),
    r('heisman', 'landmarks', 'The Heisman Trophy', 'The bronze stiff-arm statue for college football’s best player', 45 * LB, 'lb', 'heisman', 'kettlebell35', 'dogfood50', 'Heisman Trophy Trust: the completed sculpture weighs 45 lb', 2, '2026-12-02'),
    r('peloton-bike', 'household', 'A Peloton Bike', 'The original Peloton exercise bike, screen included', 135 * LB, 'lb', 'peloton', 'kettlebell35', 'drum55', 'Peloton specs: 135 lb', 2, '2026-12-02'),
    r('lunar-rover', 'space', 'The Apollo moon buggy', 'NASA’s Lunar Roving Vehicle, weighed on Earth', 462 * LB, 'lb', 'moonbuggy', 'cement94', 'tank100', 'NASA (Apollo Expeditions to the Moon, SP-350): 462 lb', 3, '2026-12-02'),
    r('hubble', 'space', 'The Hubble Space Telescope', 'As launched in 1990, the size of a school bus', 24490 * LB, 'tons', 'hubble', 'tank1000', 'semi', 'NASA: launch mass 11,110 kg (24,490 lb)', 2, '2026-12-02'),
  ];

  // Ideas we could not confidently verify yet. NEVER scheduled.
  const DRAFT_ROUNDS = [
    { id: 'statue-of-liberty', name: 'The Statue of Liberty', status: 'draft', note: 'NPS pages disagree (225 tons vs. ~440,000 lb framework figure). Needs one authoritative total.' },
    { id: 'heisman-trophy', name: 'The Heisman Trophy', status: 'draft', note: 'Heisman.com trivia says 25 lb; several outlets say 45 lb.' },
    { id: 'eiffel-tower', name: 'The Eiffel Tower', status: 'draft', note: '10,100 t (official site) — needs a sensible heavy reference object.' },
    { id: 'saturn-v', name: 'A Saturn V rocket at launch', status: 'draft', note: 'NASA figures vary (6.2–6.5 million lb).' },
    { id: 'newborn-elephant', name: 'A newborn African elephant', status: 'draft', note: 'Zoo sources give different ranges.' },
    { id: 'ostrich-egg', name: 'An ostrich egg', status: 'draft', note: 'Sources vary 1.2–1.9 kg.' },
    { id: 'gallon-of-milk', name: 'A gallon of whole milk', status: 'draft', note: 'Commonly ~8.6 lb; needs a primary source.' },
    { id: 'empty-soda-can', name: 'An empty soda can', status: 'draft', note: 'Industry figures range 12.75–15 g.' },
    { id: 'standard-brick', name: 'A standard brick', status: 'draft', note: 'Varies 4–5.5 lb by type.' },
    { id: 'grand-piano', name: 'A concert grand piano', status: 'draft', note: 'Need manufacturer spec (e.g. Steinway Model D).' },
    { id: 'school-bus', name: 'A full-size school bus', status: 'draft', note: 'Varies widely by model; needs a specific model spec.' },
    { id: 'billiard-ball', name: 'A pool ball', status: 'draft', note: 'WPA 5.5–6 oz — duplicates hockey puck range; hold for variety.' },
  ];

  const UNITS = {
    g: { label: 'g', per: 1 },
    oz: { label: 'oz', per: OZ },
    lb: { label: 'lb', per: LB },
    tons: { label: 'tons', per: TON },
  };

  const api = { REFS, ROUNDS, DRAFT_ROUNDS, UNITS, OZ, LB, KG, TON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EGG_CONTENT = api;
})(typeof window !== 'undefined' ? window : globalThis);
