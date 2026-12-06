// Arsenic BD — data + pure logic. Offline, no network.
// Facts verified 2026-12-06 against: WHO Arsenic fact sheet; Flanagan et al.,
// Bull World Health Organ 2012 (2009 MICS exposure); Pakkos, Alcamo &
// Shamsudduha, Water International 2026 (2019 exposure update); DPHE/BGS
// National Hydrochemical Survey 2001; UNICEF Bangladesh arsenic mitigation
// brief; Human Rights Watch 2016; Prothom Alo 2022 (DPHE 2021-22 testing).
// All numbers are labelled with their source year in the UI.
(function () {
  'use strict';

  var FACTS = {
    whoGuideline: 10,        // WHO guideline value, µg/L (1 µg/L = 1 ppb)
    bdStandard: 50,          // Bangladesh national standard, µg/L
    firstDetectedYear: 1993, // Chamagram village, Baroghoria Union, Chapai Nawabganj
    shallowOverBd2001: 27,   // % of shallow wells (<150 m) above 50 µg/L, BGS/DPHE 2001
    shallowOverWho2001: 46,  // % of shallow wells above 10 µg/L, BGS/DPHE 2001
    deepOverBd2001: 1,       // ~1% of deep wells above 50 µg/L, BGS/DPHE 2001
    wellsTotal2008: 8600000, // ~8.6 million tube wells in Bangladesh (UNICEF 2008)
    wellsTested2002: 4750000,// 4.75M wells screened 2002-03
    wellsGreen: 3300000,     // 3.3M marked green (safe)
    wellsRed: 1400000,       // 1.4M marked red (unsafe)
    exposedOverBd2009: 20000000, // ~20M drinking water above 50 µg/L (2009 MICS)
    exposedOverWho2009: 45000000, // ~45M above 10 µg/L (2009 MICS)
    exposedOverBd2019: 15000000, // 15.0M above 50 µg/L (2019 data, Pakkos et al. 2026)
    exposedOverWho2019: 24300000, // 24.3M above 10 µg/L (2019 data, Pakkos et al. 2026)
    deathsPerYear: 43000,    // ~43,000 arsenic-related deaths a year (study cited by HRW 2016)
    districtsAffected: 61,   // arsenic found in 61 of 64 districts (DPHE)
    deepWellDepthM: 150,     // deep tube wells are >150 m deep
    tested2021: 5430880,     // 5.43M wells tested mid-2021 to Sep 2022 (DPHE)
    overLimit2021Pct: 13.91, // 13.91% of tested wells above the limit (DPHE 2021-22)
    retestMonths: 12,        // guidance: retest at least once a year, and after floods
  };

  // Verdict bands for a lab/field-kit result in µg/L.
  // band: safe | caution | unsafe | severe
  function classifyResult(ugl) {
    if (typeof ugl !== 'number' || isNaN(ugl) || ugl < 0 || ugl > 100000) return null;
    if (ugl <= FACTS.whoGuideline) return 'safe';
    if (ugl <= FACTS.bdStandard) return 'caution';
    if (ugl <= 200) return 'unsafe';
    return 'severe';
  }

  // Districts: % of shallow tube wells above the Bangladesh standard of
  // 50 µg/L, DPHE/BGS survey 2000 (via Financial Express / IWA Publishing).
  var DISTRICTS = [
    { name: 'Chandpur', bn: 'চাঁদপুর', pct: 90, band: 'high' },
    { name: 'Munshiganj', bn: 'মুন্সিগঞ্জ', pct: 83, band: 'high' },
    { name: 'Gopalganj', bn: 'গোপালগঞ্জ', pct: 79, band: 'high' },
    { name: 'Madaripur', bn: 'মাদারীপুর', pct: 69, band: 'high' },
    { name: 'Noakhali', bn: 'নোয়াখালী', pct: 69, band: 'high' },
    { name: 'Satkhira', bn: 'সাতক্ষীরা', pct: 67, band: 'high' },
    { name: 'Cumilla', bn: 'কুমিল্লা', pct: 65, band: 'high' },
    { name: 'Faridpur', bn: 'ফরিদপুর', pct: 65, band: 'high' },
    { name: 'Shariatpur', bn: 'শরীয়তপুর', pct: 65, band: 'high' },
    { name: 'Bagerhat', bn: 'বাগেরহাট', pct: 60, band: 'high' },
    { name: 'Meherpur', bn: 'মেহেরপুর', pct: 60, band: 'high' },
    { name: 'Lakshmipur', bn: 'লক্ষ্মীপুর', pct: 56, band: 'high' },
    { name: 'Thakurgaon', bn: 'ঠাকুরগাঁও', pct: 0, band: 'low' },
    { name: 'Dinajpur', bn: 'দিনাজপুর', pct: 0, band: 'low' },
    { name: 'Panchagarh', bn: 'পঞ্চগড়', pct: 0, band: 'low' },
    { name: 'Nilphamari', bn: 'নীলফামারী', pct: 0, band: 'low' },
    { name: 'Natore', bn: 'নাটোর', pct: 0, band: 'low' },
    { name: 'Lalmonirhat', bn: 'লালমনিরহাট', pct: 0, band: 'low' },
    { name: 'Patuakhali', bn: 'পটুয়াখালী', pct: 0, band: 'low' },
    { name: 'Barguna', bn: 'বরগুনা', pct: 0, band: 'low' },
  ];
  // 'low' rows carry no percentage: the sources list these districts as
  // least affected, without a published per-district percentage.

  function districtBand(pct) {
    if (pct >= 60) return 'high';
    if (pct >= 30) return 'medium';
    return 'low';
  }

  // Timeline of the crisis (verified dates).
  var TIMELINE = [
    { year: '1970s', en: 'Tube-well drive: UNICEF and the government sink millions of hand-pumped tube wells to beat diarrhoeal disease from surface water.', bn: 'নলকূপ অভিযান: ডায়রিয়াজনিত রোগ থেকে বাঁচতে ইউনিসেফ ও সরকার লাখ লাখ হাতে-চাপা নলকূপ বসায়।' },
    { year: '1993', en: 'Arsenic first confirmed in tube-well water at Chamagram village, Baroghoria Union, Chapai Nawabganj; 8 arsenicosis patients found there in 1994.', bn: 'চাঁপাইনবাবগঞ্জের বরঘরিয়া ইউনিয়নের চামাগ্রামে নলকূপের পানিতে প্রথম আর্সেনিক ধরা পড়ে; ১৯৯৪ সালে সেখানে ৮ জন আর্সেনিকোসিস রোগী শনাক্ত হয়।' },
    { year: '1998', en: 'British Geological Survey (BGS) and DPHE begin the first systematic national survey of groundwater arsenic.', bn: 'ব্রিটিশ জিওলজিক্যাল সার্ভে (BGS) ও জনস্বাস্থ্য প্রকৌশল অধিদপ্তর (DPHE) দেশজুড়ে প্রথম পদ্ধতিগত জরিপ শুরু করে।' },
    { year: '2000', en: 'WHO Bulletin calls it a public-health emergency; the BGS/DPHE survey finds 27% of shallow wells above the Bangladesh standard.', bn: 'WHO বুলেটিন একে জনস্বাস্থ্য জরুরি অবস্থা বলে; BGS/DPHE জরিপে দেখা যায় ২৭% অগভীর নলকূপ বাংলাদেশের মানের ওপরে।' },
    { year: '2002–03', en: 'National screening paints the wells: 4.75 million tested — 3.3 million green (safe), 1.4 million red (unsafe).', bn: 'দেশব্যাপী পরীক্ষায় নলকূপে রং করা হয়: ৪৭.৫ লাখ পরীক্ষিত — ৩৩ লাখ সবুজ (নিরাপদ), ১৪ লাখ লাল (অনিরাপদ)।' },
    { year: '2009', en: 'National survey (MICS): about 20 million people drink water above the national standard; about 45 million above the WHO guideline.', bn: 'জাতীয় জরিপ (MICS): প্রায় ২ কোটি মানুষ জাতীয় মানের ওপরের পানি পান করে; প্রায় ৪.৫ কোটি WHO নির্দেশনার ওপরে।' },
    { year: '2019–22', en: 'Exposure falls but stays large: 15.0 million above the national standard (2019 data); DPHE re-tests 5.43 million wells in 2021–22 and finds 13.9% above the limit.', bn: 'ঝুঁকি কমলেও এখনো বড়: জাতীয় মানের ওপরে ১.৫ কোটি (২০১৯ তথ্য); ২০২১–২২ সালে DPHE ৫৪.৩ লাখ নলকূপ পুনঃপরীক্ষা করে ১৩.৯% সীমার ওপরে পায়।' },
  ];

  // Verified facts shown on the Guide tab.
  var GUIDE_FACTS = [
    { en: 'Arsenic in Bangladesh groundwater is natural — it dissolves out of the delta’s sediments. It has no taste, no smell and no colour: you cannot tell by looking or tasting.', bn: 'বাংলাদেশের ভূগর্ভস্থ পানিতে আর্সেনিক প্রাকৃতিক — বদ্বীপের পলি থেকে পানিতে মেশে। এর কোনো স্বাদ, গন্ধ বা রং নেই: দেখে বা চেখে বোঝা যায় না।' },
    { en: 'Boiling does NOT remove arsenic. Boiling kills germs but leaves the arsenic behind — and as water evaporates, the arsenic in what is left gets more concentrated.', bn: 'ফুটিয়ে আর্সেনিক যায় না। ফুটানো জীবাণু মারে, কিন্তু আর্সেনিক থেকে যায় — আর পানি বাষ্প হয়ে গেলে বাকি পানিতে আর্সেনিক আরও ঘন হয়।' },
    { en: 'The WHO guideline is 10 µg/L. Bangladesh’s national standard is 50 µg/L — five times looser. A well can pass the Bangladesh standard and still be above the WHO guideline.', bn: 'WHO নির্দেশনা ১০ µg/L। বাংলাদেশের জাতীয় মান ৫০ µg/L — পাঁচ গুণ শিথিল। একটি নলকূপ বাংলাদেশের মান পাস করেও WHO নির্দেশনার ওপরে থাকতে পারে।' },
    { en: 'Deep tube wells (over 150 m) are generally safe: only about 1% exceed the national standard, against 27% of shallow wells (BGS/DPHE 2001).', bn: 'গভীর নলকূপ (১৫০ মিটারের বেশি) সাধারণত নিরাপদ: মাত্র প্রায় ১% জাতীয় মান ছাড়ায়, অগভীর নলকূপে ২৭% (BGS/DPHE ২০০১)।' },
    { en: 'Long-term drinking causes skin darkening and rough spots on the palms and soles (arsenicosis), and raises the risk of skin, lung and bladder cancer, heart disease and diabetes. Effects usually appear after years of exposure.', bn: 'দীর্ঘদিন পান করলে ত্বক কালো হয়, হাতের তালু ও পায়ের তলায় খসখসে দাগ হয় (আর্সেনিকোসিস), এবং ত্বক, ফুসফুস ও মূত্রথলির ক্যানসার, হৃদরোগ ও ডায়াবেটিসের ঝুঁকি বাড়ে। লক্ষণ সাধারণত বছরের পর বছর পান করার পর দেখা দেয়।' },
    { en: 'Cooking rice in arsenic water adds exposure. Cooking rice in plenty of clean water and draining the extra water off reduces the arsenic in the cooked rice.', bn: 'আর্সেনিকযুক্ত পানিতে ভাত রাঁধলে ঝুঁকি বাড়ে। প্রচুর পরিষ্কার পানিতে ভাত রেঁধে অতিরিক্ত পানি ফেলে দিলে রান্না ভাতে আর্সেনিক কমে।' },
  ];

  // Safe-water options.
  var OPTIONS = [
    { id: 'switch', en: 'Switch to a tested safe well', bn: 'পরীক্ষিত নিরাপদ নলকূপে যান', howEn: 'Drink and cook only from a nearby well painted green, or one with a recent lab result at or below 10 µg/L.', howBn: 'শুধু সবুজ রং করা কাছের নলকূপ, অথবা সাম্প্রতিক ল্যাব ফলে ১০ µg/L বা তার নিচে এমন নলকূপের পানি পান ও রান্নায় ব্যবহার করুন।', proEn: 'Cheapest and fastest — no new construction.', proBn: 'সবচেয়ে সস্তা ও দ্রুত — নতুন কিছু বানাতে হয় না।', conEn: 'A neighbour’s well may be far, and its arsenic level can change — retest it.', conBn: 'প্রতিবেশীর নলকূপ দূরে হতে পারে, আর এর আর্সেনিক বদলাতে পারে — পুনঃপরীক্ষা করুন।' },
    { id: 'deep', en: 'Deep tube well (over 150 m)', bn: 'গভীর নলকূপ (১৫০ মিটারের বেশি)', howEn: 'A community or household well sunk below 150 m, where the water is almost always low in arsenic.', howBn: '১৫০ মিটারের নিচে বসানো কমিউনিটি বা পারিবারিক নলকূপ, যেখানে পানিতে আর্সেনিক প্রায় সবসময়ই কম।', proEn: 'Reliable for years; only ~1% of deep wells exceed the standard.', proBn: 'বছরের পর বছর নির্ভরযোগ্য; মাত্র ~১% গভীর নলকূপ মান ছাড়ায়।', conEn: 'Costs more to install; needs a test after drilling — a few new deep wells are themselves contaminated.', conBn: 'বসাতে খরচ বেশি; খননের পর পরীক্ষা জরুরি — কিছু নতুন গভীর নলকূপেও আর্সেনিক থাকে।' },
    { id: 'filter', en: 'Arsenic removal filter', bn: 'আর্সেনিক দূরীকরণ ফিল্টার', howEn: 'A household filter (often iron-based media) that traps arsenic as water passes through; the media must be replaced on schedule.', howBn: 'পারিবারিক ফিল্টার (প্রায়শই লোহা-ভিত্তিক মাধ্যম) যা পানি যাওয়ার সময় আর্সেনিক আটকায়; মাধ্যম সময়মতো বদলাতে হয়।', proEn: 'Works at home on your own well; no walking to another source.', proBn: 'নিজের নলকূপেই বাড়িতে কাজ করে; অন্য উৎসে হাঁটতে হয় না।', conEn: 'Stops working if the media is not replaced; needs the treated water tested regularly.', conBn: 'মাধ্যম না বদলালে কাজ বন্ধ হয়ে যায়; শোধিত পানি নিয়মিত পরীক্ষা করতে হয়।' },
    { id: 'rain', en: 'Rainwater harvesting', bn: 'বৃষ্টির পানি সংরক্ষণ', howEn: 'Collect monsoon rain from a clean roof into a covered tank; use it for drinking in the dry months too if stored safely.', howBn: 'পরিষ্কার ছাদ থেকে বর্ষার পানি ঢাকা ট্যাংকে জমা করুন; নিরাপদে সংরক্ষণ করলে শুকনো মৌসুমেও পান করুন।', proEn: 'Arsenic-free by nature; a household can build it.', proBn: 'স্বভাবতই আর্সেনিকমুক্ত; পরিবার নিজেই বানাতে পারে।', conEn: 'Needs a clean roof, first-flush diversion and a covered tank; supply runs out in a long dry spell.', conBn: 'পরিষ্কার ছাদ, প্রথম বৃষ্টি ফেলার ব্যবস্থা ও ঢাকা ট্যাংক লাগে; দীর্ঘ খরায় সরবরাহ ফুরিয়ে যায়।' },
    { id: 'psf', en: 'Pond sand filter', bn: 'পুকুর বালি ফিল্টার', howEn: 'Pond water filtered slowly through sand and gravel in a community filter bed, then stored covered.', howBn: 'কমিউনিটি ফিল্টার বেডে বালি ও নুড়ির ভেতর দিয়ে পুকুরের পানি ধীরে ছেঁকে, তারপর ঢেকে সংরক্ষণ করা হয়।', proEn: 'Serves a whole neighbourhood from a local pond.', proBn: 'স্থানীয় পুকুর থেকে পুরো মহল্লাকে পানি দেয়।', conEn: 'Needs regular cleaning and community upkeep; the water must be kept covered and safe from germs.', conBn: 'নিয়মিত পরিষ্কার ও কমিউনিটির রক্ষণাবেক্ষণ লাগে; পানি ঢেকে রেখে জীবাণুমুক্ত রাখতে হয়।' },
    { id: 'piped', en: 'Piped safe supply', bn: 'পাইপে নিরাপদ সরবরাহ', howEn: 'A piped scheme or water ATM drawing from a tested deep source or a treatment plant, run by the union, DPHE or an NGO.', howBn: 'পরীক্ষিত গভীর উৎস বা শোধনাগার থেকে ইউনিয়ন, DPHE বা NGO পরিচালিত পাইপ স্কিম বা ওয়াটার এটিএম।', proEn: 'The lasting fix where it exists — tested at the source.', proBn: 'যেখানে আছে সেখানে স্থায়ী সমাধান — উৎসেই পরীক্ষিত।', conEn: 'Not yet available in most villages; tariffs and maintenance decide whether it keeps running.', conBn: 'বেশিরভাগ গ্রামে এখনো নেই; ট্যারিফ ও রক্ষণাবেক্ষণ ঠিক করে এটি চালু থাকবে কি না।' },
  ];

  // Quiz — drawn only from the verified facts above.
  var QUIZ = [
    { qEn: 'What is the WHO guideline value for arsenic in drinking water?', qBn: 'পানীয় জলে আর্সেনিকের WHO নির্দেশনা কত?', optsEn: ['10 µg/L', '50 µg/L', '100 µg/L', '200 µg/L'], optsBn: ['১০ µg/L', '৫০ µg/L', '১০০ µg/L', '২০০ µg/L'], a: 0, whyEn: 'The WHO guideline value is 10 µg/L (10 ppb).', whyBn: 'WHO নির্দেশনা ১০ µg/L (১০ ppb)।' },
    { qEn: 'What is Bangladesh’s national standard for arsenic in drinking water?', qBn: 'পানীয় জলে আর্সেনিকের বাংলাদেশের জাতীয় মান কত?', optsEn: ['10 µg/L', '25 µg/L', '50 µg/L', '150 µg/L'], optsBn: ['১০ µg/L', '২৫ µg/L', '৫০ µg/L', '১৫০ µg/L'], a: 2, whyEn: 'The national standard is 50 µg/L — five times the WHO guideline.', whyBn: 'জাতীয় মান ৫০ µg/L — WHO নির্দেশনার পাঁচ গুণ।' },
    { qEn: 'Does boiling water remove arsenic?', qBn: 'পানি ফুটালে কি আর্সেনিক দূর হয়?', optsEn: ['Yes, fully', 'Yes, partly', 'No — it concentrates the arsenic', 'Only if boiled for 30 minutes'], optsBn: ['হ্যাঁ, পুরোপুরি', 'হ্যাঁ, আংশিক', 'না — আর্সেনিক আরও ঘন হয়', 'শুধু ৩০ মিনিট ফুটালে'], a: 2, whyEn: 'Boiling kills germs but arsenic stays; evaporation makes it more concentrated.', whyBn: 'ফুটানো জীবাণু মারে, আর্সেনিক থাকে; বাষ্পীভবনে তা আরও ঘন হয়।' },
    { qEn: 'In which year was arsenic first confirmed in Bangladesh tube-well water?', qBn: 'বাংলাদেশের নলকূপের পানিতে আর্সেনিক প্রথম কোন সালে ধরা পড়ে?', optsEn: ['1971', '1985', '1993', '2001'], optsBn: ['১৯৭১', '১৯৮৫', '১৯৯৩', '২০০১'], a: 2, whyEn: 'Confirmed in 1993 at Chamagram village, Chapai Nawabganj.', whyBn: '১৯৯৩ সালে চাঁপাইনবাবগঞ্জের চামাগ্রামে নিশ্চিত হয়।' },
    { qEn: 'A tube well painted red means…', qBn: 'লাল রং করা নলকূপের অর্থ…', optsEn: ['The water is safe', 'The water is above the national standard — do not drink it', 'The well is new', 'The well is deep'], optsBn: ['পানি নিরাপদ', 'পানি জাতীয় মানের ওপরে — পান করবেন না', 'নলকূপটি নতুন', 'নলকূপটি গভীর'], a: 1, whyEn: 'Red = tested above 50 µg/L. Green = tested safe.', whyBn: 'লাল = ৫০ µg/L-এর ওপরে পরীক্ষিত। সবুজ = নিরাপদ।' },
    { qEn: 'Which district had the highest share of shallow wells above the standard (DPHE/BGS survey)?', qBn: 'কোন জেলায় মানের ওপরের অগভীর নলকূপের হার সবচেয়ে বেশি ছিল (DPHE/BGS জরিপ)?', optsEn: ['Dinajpur', 'Chandpur', 'Panchagarh', 'Barguna'], optsBn: ['দিনাজপুর', 'চাঁদপুর', 'পঞ্চগড়', 'বরগুনা'], a: 1, whyEn: 'Chandpur: 90% of shallow wells sampled were above 50 µg/L.', whyBn: 'চাঁদপুর: ৯০% অগভীর নলকূপ ৫০ µg/L-এর ওপরে ছিল।' },
    { qEn: 'Can you tell arsenic is in water by taste or smell?', qBn: 'স্বাদ বা গন্ধে কি পানিতে আর্সেনিক আছে বোঝা যায়?', optsEn: ['Yes, it tastes bitter', 'Yes, it smells like rotten eggs', 'No — it has no taste, smell or colour', 'Only when the level is very high'], optsBn: ['হ্যাঁ, তিতা লাগে', 'হ্যাঁ, পচা ডিমের গন্ধ আসে', 'না — এর কোনো স্বাদ, গন্ধ বা রং নেই', 'শুধু মাত্রা খুব বেশি হলে'], a: 2, whyEn: 'Arsenic is tasteless, odourless and colourless — only a test can tell.', whyBn: 'আর্সেনিক স্বাদহীন, গন্ধহীন ও বর্ণহীন — শুধু পরীক্ষাই বলতে পারে।' },
    { qEn: 'Your well tests at 120 µg/L. What is the safest immediate step?', qBn: 'আপনার নলকূপে ১২০ µg/L পাওয়া গেল। সবচেয়ে নিরাপদ তাৎক্ষণিক পদক্ষেপ কী?', optsEn: ['Boil the water longer', 'Keep drinking it — it is below 200', 'Stop drinking it and switch to a tested safe source', 'Add lemon to the water'], optsBn: ['আরও বেশি ফুটান', 'পান করতে থাকুন — ২০০-এর নিচে আছে', 'পান বন্ধ করে পরীক্ষিত নিরাপদ উৎসে যান', 'পানিতে লেবু দিন'], a: 2, whyEn: '120 µg/L is unsafe (above 50). Switch to a tested safe source and get the well retested.', whyBn: '১২০ µg/L অনিরাপদ (৫০-এর ওপরে)। পরীক্ষিত নিরাপদ উৎসে যান ও নলকূপ পুনঃপরীক্ষা করান।' },
  ];

  // Retest date: 12 months after the test date. UTC math so the result
  // never shifts a day in any timezone.
  function retestDue(testDateISO) {
    var d = new Date(testDateISO + 'T00:00:00Z');
    if (isNaN(d.getTime())) return null;
    d.setUTCFullYear(d.getUTCFullYear() + 1);
    return d.toISOString().slice(0, 10);
  }

  function daysUntil(iso) {
    var now = new Date(); now.setUTCHours(0, 0, 0, 0);
    var t = new Date(iso + 'T00:00:00Z');
    if (isNaN(t.getTime())) return null;
    return Math.round((t.getTime() - now.getTime()) / 86400000);
  }

  // UI strings.
  var I18N = {
    en: {
      tagline: 'Arsenic-safe water guide for Bangladesh',
      tabGuide: 'Guide', tabChecker: 'Test checker', tabWells: 'My wells', tabDistricts: 'Districts', tabOptions: 'Safe water', tabQuiz: 'Quiz', tabData: 'My data',
      guideTitle: 'Arsenic in Bangladesh’s water',
      guideIntro: 'Arsenic occurs naturally in the delta’s groundwater. Millions of tube wells drawn from it carry water above safe limits — and you cannot taste, smell or see it. Test your well, know your number, and switch to a safe source.',
      timelineTitle: 'How the crisis unfolded',
      factsTitle: 'Six facts to know',
      paintTitle: 'Red or green? Read the paint',
      paintBody: 'In 2002–03, 4.75 million tube wells were tested and painted: green means the water tested at or below the national standard (50 µg/L); red means it tested above it — do not drink from a red well. About 45% of wells were never tested, and a green well can change over time, so get your own well tested and retest it at least once a year.',
      healthTitle: 'What it does to health',
      healthBody: 'Arsenicosis usually shows first as dark spots on the skin and rough, thickened skin on the palms and soles, after years of drinking contaminated water. Long exposure also raises the risk of skin, lung and bladder cancer, heart disease and diabetes. If you notice these skin signs, see a doctor — this app is general information, not a diagnosis.',
      checkerTitle: 'Check a test result',
      checkerIntro: 'Enter the arsenic level from a lab report or field-kit test, in µg/L (micrograms per litre; 1 µg/L = 1 ppb).',
      checkerLabel: 'Arsenic level (µg/L)',
      checkerBtn: 'Check my result',
      checkerHint: 'Enter a number from 0 to 100,000.',
      bandSafe: 'SAFE — within the WHO guideline',
      bandCaution: 'MEETS the Bangladesh standard, ABOVE the WHO guideline',
      bandUnsafe: 'UNSAFE — above the Bangladesh standard',
      bandSevere: 'VERY HIGH — far above the standard',
      safeAdvice: 'This water meets the strictest guideline. Keep testing it at least once a year — levels can change.',
      cautionAdvice: 'Legal in Bangladesh, but above the WHO health guideline of 10 µg/L. If you can, switch to a source at or below 10 µg/L — especially for children and pregnant women.',
      unsafeAdvice: 'Do not drink or cook with this water. Switch to a tested safe source (green well, deep tube well, rainwater or piped supply) and ask DPHE or your union office about testing and mitigation.',
      severeAdvice: 'Do not drink or cook with this water at all — not even boiled. Switch to a tested safe source immediately and tell your neighbours; ask DPHE about emergency safe-water options.',
      wellsTitle: 'My wells',
      wellsIntro: 'Log your household’s tube wells with their latest test result. The app marks each well safe or unsafe and tells you when to retest.',
      wellName: 'Well name (e.g. Home well)', wellDistrict: 'District', wellDepth: 'Depth (metres, optional)', wellLevel: 'Latest test (µg/L)', wellDate: 'Test date',
      addWell: 'Add well', noWells: 'No wells logged yet. Add your first well above.',
      statusSafe: 'Safe', statusCaution: 'Caution', statusUnsafe: 'Unsafe', statusSevere: 'Very high',
      retestDue: 'Retest due', retestOverdue: 'Retest overdue', retestIn: 'Retest in', days: 'days', delete: 'Delete',
      wellsSummary: 'wells logged', safeCount: 'safe', unsafeCount: 'unsafe or worse',
      distTitle: 'District risk',
      distIntro: 'Share of shallow tube wells above the Bangladesh standard (50 µg/L), DPHE/BGS survey 2000. The 2021–22 DPHE re-test of 5.43 million wells found 13.9% above the limit nationwide — the picture has improved, but the worst districts are still the worst.',
      distSearch: 'Search a district…',
      distHigh: 'Most affected', distLow: 'Least affected (no published %)',
      distPct: '% of shallow wells above 50 µg/L',
      optTitle: 'Safe-water options',
      optIntro: 'Six ways to get arsenic-safe water. Costs vary by place and supplier — get a local quote; never pay for a “miracle” filter without a test result before and after.',
      how: 'How it works', pros: 'Good', cons: 'Watch out',
      quizTitle: 'Test yourself',
      quizIntro: '8 questions, drawn only from the facts in this guide.',
      startQuiz: 'Start quiz', nextQ: 'Next question', finishQ: 'See my score',
      score: 'Your score', best: 'Best score', playAgain: 'Play again',
      correct: 'Correct', wrong: 'Not quite', whyLabel: 'Why',
      dataTitle: 'My data',
      dataIntro: 'Everything you log stays in this browser (localStorage). Export a backup, import it on another device, or erase it all.',
      exportBtn: 'Export my data (JSON)', importBtn: 'Import JSON', eraseBtn: 'Erase everything',
      eraseConfirm: 'Type DELETE to erase all your wells, quiz best score and settings.',
      exportDone: 'Backup downloaded.', importDone: 'Imported.', importBad: 'That file is not a valid arsenic-bd backup.',
      erased: 'All data erased.',
      langBtn: 'বাংলা',
      footer: 'Offline app — no network, no account. Sources: WHO, DPHE/BGS, UNICEF, Flanagan et al. 2012, Pakkos et al. 2026, HRW 2016. General information, not medical advice.',
      required: 'This field is required.', invalidNumber: 'Enter a valid number.', invalidDate: 'Enter a valid date.',
    },
    bn: {
      tagline: 'বাংলাদেশের জন্য আর্সেনিকমুক্ত পানির নির্দেশিকা',
      tabGuide: 'নির্দেশিকা', tabChecker: 'ফল যাচাই', tabWells: 'আমার নলকূপ', tabDistricts: 'জেলা', tabOptions: 'নিরাপদ পানি', tabQuiz: 'কুইজ', tabData: 'আমার তথ্য',
      guideTitle: 'বাংলাদেশের পানিতে আর্সেনিক',
      guideIntro: 'আর্সেনিক বদ্বীপের ভূগর্ভস্থ পানিতে প্রাকৃতিকভাবে থাকে। লাখ লাখ নলকূপ থেকে ওঠা পানিতে নিরাপদ মাত্রার বেশি আর্সেনিক থাকে — আর এর স্বাদ, গন্ধ বা রং কিছুই নেই। আপনার নলকূপ পরীক্ষা করুন, সংখ্যাটা জানুন, নিরাপদ উৎসে যান।',
      timelineTitle: 'সংকট কীভাবে এলো',
      factsTitle: 'জানার মতো ছয়টি তথ্য',
      paintTitle: 'লাল না সবুজ? রং পড়ুন',
      paintBody: '২০০২–০৩ সালে ৪৭.৫ লাখ নলকূপ পরীক্ষা করে রং করা হয়েছিল: সবুজ মানে পানি জাতীয় মানের (৫০ µg/L) মধ্যে; লাল মানে মানের ওপরে — লাল নলকূপের পানি পান করবেন না। প্রায় ৪৫% নলকূপ কখনো পরীক্ষাই হয়নি, আর সবুজ নলকূপের মাত্রাও সময়ের সঙ্গে বদলাতে পারে — তাই নিজের নলকূপ পরীক্ষা করান এবং বছরে অন্তত একবার পুনঃপরীক্ষা করুন।',
      healthTitle: 'স্বাস্থ্যে এর প্রভাব',
      healthBody: 'দূষিত পানি বছরের পর বছর পান করলে প্রথমে ত্বকে কালো দাগ ও হাতের তালু–পায়ের তলায় খসখসে মোটা ত্বক দেখা দেয় (আর্সেনিকোসিস)। দীর্ঘমেয়াদে ত্বক, ফুসফুস ও মূত্রথলির ক্যানসার, হৃদরোগ ও ডায়াবেটিসের ঝুঁকি বাড়ে। এ ধরনের ত্বকের লক্ষণ দেখলে ডাক্তার দেখান — এই অ্যাপ সাধারণ তথ্য, রোগ নির্ণয় নয়।',
      checkerTitle: 'পরীক্ষার ফল যাচাই করুন',
      checkerIntro: 'ল্যাব রিপোর্ট বা ফিল্ড-কিট পরীক্ষার আর্সেনিকের মাত্রা লিখুন, µg/L-এ (মাইক্রোগ্রাম প্রতি লিটার; ১ µg/L = ১ ppb)।',
      checkerLabel: 'আর্সেনিকের মাত্রা (µg/L)',
      checkerBtn: 'আমার ফল দেখুন',
      checkerHint: '০ থেকে ১,০০,০০০-এর মধ্যে একটি সংখ্যা লিখুন।',
      bandSafe: 'নিরাপদ — WHO নির্দেশনার মধ্যে',
      bandCaution: 'বাংলাদেশের মান মানে, WHO নির্দেশনার ওপরে',
      bandUnsafe: 'অনিরাপদ — বাংলাদেশের মানের ওপরে',
      bandSevere: 'খুব বেশি — মানের অনেক ওপরে',
      safeAdvice: 'এই পানি সবচেয়ে কঠোর নির্দেশনা মানে। বছরে অন্তত একবার পরীক্ষা চালিয়ে যান — মাত্রা বদলাতে পারে।',
      cautionAdvice: 'বাংলাদেশে বৈধ, কিন্তু WHO স্বাস্থ্য নির্দেশনা ১০ µg/L-এর ওপরে। সম্ভব হলে ১০ µg/L বা তার নিচের উৎসে যান — বিশেষ করে শিশু ও গর্ভবতীদের জন্য।',
      unsafeAdvice: 'এই পানি পান করবেন না, রান্নায় ব্যবহার করবেন না। পরীক্ষিত নিরাপদ উৎসে (সবুজ নলকূপ, গভীর নলকূপ, বৃষ্টির পানি বা পাইপ সরবরাহ) যান এবং পরীক্ষা ও প্রতিকার সম্পর্কে DPHE বা ইউনিয়ন অফিসে জিজ্ঞাসা করুন।',
      severeAdvice: 'এই পানি একদমই পান বা রান্নায় ব্যবহার করবেন না — ফুটিয়েও নয়। এখনই পরীক্ষিত নিরাপদ উৎসে যান এবং প্রতিবেশীদের জানান; জরুরি নিরাপদ পানির ব্যবস্থা সম্পর্কে DPHE-কে জিজ্ঞাসা করুন।',
      wellsTitle: 'আমার নলকূপ',
      wellsIntro: 'আপনার বাড়ির নলকূপগুলো সর্বশেষ পরীক্ষার ফলসহ লিখে রাখুন। অ্যাপ প্রতিটি নলকূপ নিরাপদ না অনিরাপদ তা দেখাবে এবং কখন পুনঃপরীক্ষা করতে হবে তা জানাবে।',
      wellName: 'নলকূপের নাম (যেমন: বাড়ির নলকূপ)', wellDistrict: 'জেলা', wellDepth: 'গভীরতা (মিটার, ঐচ্ছিক)', wellLevel: 'সর্বশেষ পরীক্ষা (µg/L)', wellDate: 'পরীক্ষার তারিখ',
      addWell: 'নলকূপ যোগ করুন', noWells: 'এখনো কোনো নলকূপ লেখা হয়নি। ওপরে প্রথমটি যোগ করুন।',
      statusSafe: 'নিরাপদ', statusCaution: 'সতর্কতা', statusUnsafe: 'অনিরাপদ', statusSevere: 'খুব বেশি',
      retestDue: 'পুনঃপরীক্ষার সময়', retestOverdue: 'পুনঃপরীক্ষা পেরিয়ে গেছে', retestIn: 'পুনঃপরীক্ষা', days: 'দিন পর', delete: 'মুছুন',
      wellsSummary: 'টি নলকূপ লেখা আছে', safeCount: 'টি নিরাপদ', unsafeCount: 'টি অনিরাপদ বা তার চেয়ে খারাপ',
      distTitle: 'জেলার ঝুঁকি',
      distIntro: 'বাংলাদেশের মানের (৫০ µg/L) ওপরে থাকা অগভীর নলকূপের হার, DPHE/BGS জরিপ ২০০০। ২০২১–২২ সালে DPHE ৫৪.৩ লাখ নলকূপ পুনঃপরীক্ষা করে দেশজুড়ে ১৩.৯% সীমার ওপরে পেয়েছে — পরিস্থিতি উন্নত হয়েছে, তবে সবচেয়ে খারাপ জেলাগুলো এখনো সবচেয়ে খারাপ।',
      distSearch: 'জেলা খুঁজুন…',
      distHigh: 'সবচেয়ে বেশি ক্ষতিগ্রস্ত', distLow: 'সবচেয়ে কম ক্ষতিগ্রস্ত (প্রকাশিত % নেই)',
      distPct: '% অগভীর নলকূপ ৫০ µg/L-এর ওপরে',
      optTitle: 'নিরাপদ পানির উপায়',
      optIntro: 'আর্সেনিকমুক্ত পানি পাওয়ার ছয়টি উপায়। খরচ জায়গা ও সরবরাহকারীভেদে বদলায় — স্থানীয় দর নিন; আগে–পরে পরীক্ষার ফল ছাড়া কোনো “অলৌকিক” ফিল্টারের জন্য টাকা দেবেন না।',
      how: 'কীভাবে কাজ করে', pros: 'ভালো দিক', cons: 'সতর্কতা',
      quizTitle: 'নিজেকে যাচাই করুন',
      quizIntro: '৮টি প্রশ্ন, শুধু এই নির্দেশিকার তথ্য থেকে।',
      startQuiz: 'কুইজ শুরু করুন', nextQ: 'পরের প্রশ্ন', finishQ: 'আমার স্কোর দেখুন',
      score: 'আপনার স্কোর', best: 'সেরা স্কোর', playAgain: 'আবার খেলুন',
      correct: 'সঠিক', wrong: 'হয়নি', whyLabel: 'কেন',
      dataTitle: 'আমার তথ্য',
      dataIntro: 'আপনার লেখা সবকিছু এই ব্রাউজারেই থাকে (localStorage)। ব্যাকআপ নিন, অন্য ডিভাইসে আমদানি করুন, অথবা সব মুছে ফেলুন।',
      exportBtn: 'আমার তথ্য রপ্তানি করুন (JSON)', importBtn: 'JSON আমদানি করুন', eraseBtn: 'সব মুছে ফেলুন',
      eraseConfirm: 'সব নলকূপ, কুইজের সেরা স্কোর ও সেটিংস মুছতে DELETE লিখুন।',
      exportDone: 'ব্যাকআপ ডাউনলোড হয়েছে।', importDone: 'আমদানি হয়েছে।', importBad: 'এই ফাইলটি বৈধ arsenic-bd ব্যাকআপ নয়।',
      erased: 'সব তথ্য মুছে ফেলা হয়েছে।',
      langBtn: 'English',
      footer: 'অফলাইন অ্যাপ — কোনো নেটওয়ার্ক বা অ্যাকাউন্ট নেই। সূত্র: WHO, DPHE/BGS, UNICEF, Flanagan et al. 2012, Pakkos et al. 2026, HRW 2016। সাধারণ তথ্য, চিকিৎসা পরামর্শ নয়।',
      required: 'এই ঘরটি আবশ্যক।', invalidNumber: 'সঠিক সংখ্যা লিখুন।', invalidDate: 'সঠিক তারিখ লিখুন।',
    },
  };

  var BN_DIGITS = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  function toBn(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN_DIGITS[d]; });
  }

  // Export for the browser and for node tests (vm context).
  var api = {
    FACTS: FACTS, classifyResult: classifyResult, DISTRICTS: DISTRICTS,
    districtBand: districtBand, TIMELINE: TIMELINE, GUIDE_FACTS: GUIDE_FACTS,
    OPTIONS: OPTIONS, QUIZ: QUIZ, retestDue: retestDue, daysUntil: daysUntil,
    I18N: I18N, toBn: toBn,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.ArsenicData = api;
})();
