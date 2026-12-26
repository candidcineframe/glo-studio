/* The photo rules of each country for the customer iPad: what the page of a country shows (Vasanth, voice, 26 Dec 2026, 11:43 AM).
   Every rule here was read on the page named in `src` on the day in `VRULED`. A rule that the page does not give stays out, and the iPad then says that the rules do not say it: never fill a gap with a guess.
   Rules change: read the pages again now and then, and change `VRULED` with them.
   head = from the chin to the top of the head in mm, top = empty space above the head in mm, new = newest months (0 = "newly taken"); the other words are keys of VWORD. The size itself comes from the price list. */
const VRULED='2026-12-26';
const VRULE={
 in:{head:[25,35],bg:'white',face:'nat',glass:'dark',cover:'rel',wear:'color',src:'indianembassyberlin.gov.in'},
 gb:{head:[29,34],bg:'cream',face:'std',glass:'need',cover:'relmed',src:'gov.uk'},
 my:{head:[25,30],bg:'off',face:'std',glass:'no',cover:'rel',wear:'dark',src:'educationmalaysia.gov.my'},
 us:{head:[25,35],bg:'off',face:'std',glass:'no',cover:'daily',wear:'plain',new:6,src:'travel.state.gov'},
 eu:{head:[32,36],bg:'grey',face:'std',glass:'clear',cover:'rel',src:'polen.diplo.de, mzv.gov.cz',each:1},
 ca:{head:[31,36],bg:'light',face:'std',glass:'clear',cover:'rel',new:6,src:'canada.ca'},
 capr:{head:[31,36],bg:'white',face:'std',glass:'clear',cover:'relmed',wear:'nowhite',new:12,src:'canada.ca'},
 jp:{top:7,bg:'white',face:'full',new:6,src:'vfsglobal.com (Japan, Sri Lanka)'},
 cn:{head:[28,33],bg:'off',face:'std',glass:'thin',cover:'rel',new:6,src:'visaforchina.cn'},
 vn:{bg:'white',face:'str',glass:'no',cover:'nohat',new:0,src:'vietnamembassydelhi.in, vietnamtourism.com'}};
/* English, Tamil, Sinhala */
const VWORD={
 size:['Photo size','படத்தின் அளவு','ඡායාරූප ප්‍රමාණය'],head:['Head, chin to top','தலை: தாடை முதல் உச்சி வரை','හිස: නිකටේ සිට මුදුනට'],top:['Empty space above the head','தலைக்கு மேல் காலி இடம்','හිසට ඉහළින් හිස් ඉඩ'],bg:['Background','பின்னணி','පසුබිම'],face:['Face','முகம்','මුහුණ'],
 glass:['Glasses','கண்ணாடி','ඇස් කණ්ණාඩි'],cover:['Muslim dress, head cover','முஸ்லிம் உடை, தலை மூடுதல்','මුස්ලිම් ඇඳුම, හිස් ආවරණ'],pottu:['Pottu','பொட்டு','පොට්ටුව'],wear:['Clothes','உடை','ඇඳුම්'],new:['When it was taken','எப்போது எடுத்தது','ගත් දිනය'],
 nosay:['The rules do not say. Ask our staff.','விதிகளில் சொல்லப்படவில்லை. எங்கள் ஊழியரைக் கேளுங்கள்.','නීතිවල සඳහන් නැහැ. අපේ සේවකයෙකුගෙන් අහන්න.'],nonum:['The rules give no number','விதிகளில் அளவு இல்லை','නීතිවල ගණනක් නැහැ'],
 white:['Plain white','வெறும் வெள்ளை','තනි සුදු'],off:['White or off-white','வெள்ளை, அல்லது லேசான வெள்ளை','සුදු හෝ ලා සුදු'],cream:['Light grey or cream','லேசான சாம்பல் அல்லது கிரீம்','ලා අළු හෝ ක්‍රීම්'],grey:['One light colour, best light grey','ஒரே லேசான நிறம், லேசான சாம்பல் நல்லது','එක ලා පාටක්, ලා අළු හොඳයි'],light:['Plain white or a light colour','வெள்ளை அல்லது லேசான நிறம்','සුදු හෝ ලා පාටක්'],
 std:['Look straight, eyes open, mouth closed','நேராகப் பாருங்கள், கண் திறந்து, வாய் மூடி','කෙළින් බලන්න, ඇස් ඇරලා, කට වහලා'],nat:['Look straight, natural face','நேராகப் பாருங்கள், இயல்பான முகம்','කෙළින් බලන්න, ස්වාභාවික මුහුණ'],full:['The full face is seen','முழு முகமும் தெரிய வேண்டும்','මුළු මුහුණ පේන්න ඕනේ'],str:['Look straight','நேராகப் பாருங்கள்','කෙළින් බලන්න'],
 no:['Take them off','கழற்ற வேண்டும்','ගලවන්න ඕනේ'],need:['Take them off, unless you must wear them','கழற்றுங்கள், கட்டாயம் தேவை என்றால் மட்டும் அணியலாம்','ගලවන්න, අනිවාර්ය නම් පමණක් පළඳින්න'],clear:['Clear glasses are fine: eyes seen, no shine','நிறமில்லாத கண்ணாடி பரவாயில்லை: கண் தெரிய வேண்டும்','පාට නැති කණ්ණාඩි හරි: ඇස් පේන්න ඕනේ'],dark:['No dark glasses, no shine','கறுப்புக் கண்ணாடி கூடாது, ஒளி அடிக்கக் கூடாது','අඳුරු කණ්ණාඩි බැහැ, දිලිසෙන්න බැහැ'],thin:['Fine if thin and clear, no shine','மெல்லிய, நிறமில்லாத கண்ணாடி பரவாயில்லை','තුනී, පාට නැති කණ්ණාඩි හරි'],
 rel:['Yes, for religion. The face must be seen','மதத்துக்காக அணியலாம். முகம் தெரிய வேண்டும்','ආගම සඳහා පුළුවන්. මුහුණ පේන්න ඕනේ'],relmed:['Yes, for religion or health. The face must be seen','மதம் அல்லது உடல்நலத்துக்காக அணியலாம். முகம் தெரிய வேண்டும்','ආගම හෝ සෞඛ්‍යය සඳහා පුළුවන්. මුහුණ පේන්න ඕනේ'],daily:['Yes, if you wear it every day for religion. The face must be seen','மதத்துக்காகத் தினமும் அணிபவர்கள் அணியலாம். முகம் தெரிய வேண்டும்','ආගම සඳහා හැමදාම අඳිනවා නම් පුළුවන්. මුහුණ පේන්න ඕනේ'],nohat:['The rule says "no hat" and nothing about religion. Ask our staff.','"தொப்பி கூடாது" என்று மட்டுமே உள்ளது. எங்கள் ஊழியரைக் கேளுங்கள்.','"තොප්පි බැහැ" කියලා විතරයි තියෙන්නේ. අපේ සේවකයෙකුගෙන් අහන්න.'],
 color:['Coloured clothes, not white','நிற உடை, வெள்ளை வேண்டாம்','පාට ඇඳුම්, සුදු එපා'],plain:['Everyday clothes, no uniform','வழக்கமான உடை, சீருடை கூடாது','සාමාන්‍ය ඇඳුම්, නිල ඇඳුම් බැහැ'],nowhite:['No white clothes, no high collar','வெள்ளை உடையும் உயர்ந்த காலரும் வேண்டாம்','සුදු ඇඳුම් සහ උස කොලර් එපා'],
 darkw:['Dark clothes that cover the shoulders','தோள்களை மூடும் அடர் நிற உடை','උරහිස් වැහෙන තද පාට ඇඳුම්'],
 months:['In the last # months','கடந்த # மாதங்களுக்குள்','පසුගිය මාස # ඇතුළත'],newly:['Newly taken','புதிதாக எடுத்தது','අලුතින් ගත්'],
 from:['Where this comes from:','இந்த விவரம் வந்த இடம்:','මේ විස්තර ගත් තැන:'],read:['read on','படித்த நாள்','කියවූ දිනය'],each:['An embassy can ask for more.','தூதரகம் கூடுதலாகக் கேட்கலாம்.','තානාපති කාර්යාලය තව දේවල් ඉල්ලන්න පුළුවන්.'],
 none:['We have not found official photo rules for this country. Our staff will check with you.','இந்த நாட்டின் அதிகாரப்பூர்வ பட விதிகள் எங்களுக்குக் கிடைக்கவில்லை. எங்கள் ஊழியர் உங்களுடன் சரிபார்ப்பார்.','මේ රටේ නිල ඡායාරූප නීති අපට හමු වුණේ නැහැ. අපේ සේවකයෙක් ඔබ සමඟ බලනවා.'],
 empty:['Empty space','காலி இடம்','හිස් ඉඩ'],in1:['In your order','ஆர்டரில் உள்ளது','ඇණවුමේ තියෙනවා']};
