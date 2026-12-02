/* GLO Studio — Help: search in English, Tamil or Tanglish; short numbered steps; handbook to print / save as PDF.
   Update TOPICS and NEWS whenever the software changes. Loaded after app.js. */
window.HELP=(()=>{
const X=window.GLOAPP;const {esc,printDoc}=X;
const VERSION='v7.5 · 2 Dec 2026';
const NEWS=[
  {en:'New order for you: the app beeps once and shows it. Tap ✓ Accept to start work (the card turns yellow).',ta:'உங்களுக்கு புதிய order: app ஒரு முறை beep செய்து காட்டும். வேலையைத் தொடங்க ✓ Accept அழுத்தவும் (card மஞ்சளாக மாறும்).'},
  {en:'Customer collecting several orders: tick "select" on each ready order, then tap Hand over together. One payment covers all.',ta:'ஒரு வாடிக்கையாளர் பல orders எடுத்தால்: ready order ஒவ்வொன்றிலும் "select" டிக் செய்து Hand over together அழுத்தவும். ஒரே payment எல்லாவற்றுக்கும்.'},
  {en:'Supplier bill from AI: 🧰 Counter tools → 📋 Supplier bill from AI. Copy the instructions to ChatGPT with the bill photo, paste the answer back, check the lines, attach the photo, save. Stock is added for you.',ta:'AI மூலம் supplier bill: 🧰 Counter tools → 📋 Supplier bill from AI. Bill photo உடன் instructions-ஐ ChatGPT-க்கு copy செய்து, பதிலை paste செய்து, lines சரிபார்த்து, photo இணைத்து save செய்யவும். Stock தானாக சேரும்.'},
  {en:'Frames collected: when you bring frames from a supplier without a bill, tap 🖼 Frames collected. At month end the owner compares it with the bill.',ta:'Frames collected: bill இல்லாமல் supplier-இடம் frames கொண்டு வந்தால் 🖼 Frames collected அழுத்தவும். மாத இறுதியில் owner அதை bill உடன் ஒப்பிடுவார்.'},
  {en:'Candid Cine Frame: 📋 Paste from AI fills a booking, quotation or payment from a WhatsApp chat. Booking and quotation forms now save as you type, so nothing is lost.',ta:'Candid Cine Frame: 📋 Paste from AI, WhatsApp chat-இலிருந்து booking, quotation அல்லது payment-ஐ நிரப்பும். Booking, quotation forms இப்போது type செய்யும்போதே சேமிக்கப்படும்.'},
  {en:'Commission: tap + Add my work, pick the job and the work. The amount fills in from the usual rate. Work is paid by the month you enter it, so enter it the same month. Album design counts only after the album is sent to print.',ta:'Commission: + Add my work அழுத்தி, job மற்றும் வேலையைத் தேர்வு செய்யவும். தொகை வழக்கமான rate-இலிருந்து வரும். நீங்கள் பதிவு செய்யும் மாதத்திலேயே பணம் தரப்படும், எனவே அதே மாதத்தில் பதிவு செய்யவும். Album design, album print-க்கு அனுப்பிய பிறகே கணக்கில் வரும்.'},
  {en:'Weekly stock check: when it is quiet, the app asks you to count your section. Tap ✓ if the number is right, or type the real number. Different numbers go to the owner to accept. Anusha does a full check at month end.',ta:'வாராந்திர stock சரிபார்ப்பு: வேலை இல்லாத நேரத்தில் app உங்கள் பிரிவை எண்ணச் சொல்லும். எண் சரி என்றால் ✓ அழுத்தவும், இல்லையெனில் உண்மையான எண்ணை type செய்யவும். வேறுபட்ட எண்கள் owner ஒப்புதலுக்குப் போகும். மாத இறுதியில் Anusha முழு சரிபார்ப்பு செய்வார்.'},
  {en:'Candid Cine Frame at the counter: 🧰 Counter tools → 📸 Candid Cine Frame. Take a payment on a booking or make a new booking with a package. Give the customer the Candid Cine Frame receipt.',ta:'Counter-இல் Candid Cine Frame: 🧰 Counter tools → 📸 Candid Cine Frame. Booking-க்கு பணம் வாங்கலாம் அல்லது package உடன் புதிய booking செய்யலாம். வாடிக்கையாளருக்கு Candid Cine Frame receipt கொடுக்கவும்.'},
  {en:'Job colours: light blue = not started, yellow = in progress, orange = due soon or waiting, red = late, green = ready/done. Green only when the work is finished.',ta:'வேலை நிறங்கள்: வெளிர் நீலம் = தொடங்கவில்லை, மஞ்சள் = நடைபெறுகிறது, ஆரஞ்சு = விரைவில்/காத்திருப்பு, சிவப்பு = தாமதம், பச்சை = தயார்/முடிந்தது.'},
  {en:'Money taken by anyone who is not on the counter waits for the counter person. Counter: tap ✓ Received only when the money or card slip is in your hand, or ✗ Not received.',ta:'Counter-இல் இல்லாதவர் பணம் வாங்கினால், அது counter நபரின் ஒப்புதலுக்காக காத்திருக்கும். பணம்/card slip கையில் இருந்தால் மட்டும் ✓ Received அழுத்தவும், இல்லையெனில் ✗ Not received.'},
  {en:'Mistakes and warnings are written down with the date and time and printed on the pay slip.',ta:'தவறுகளும் எச்சரிக்கைகளும் தேதி, நேரத்துடன் பதிவு செய்யப்பட்டு சம்பளச் சீட்டில் அச்சிடப்படும்.'},
  {en:'Passport/NIC for many people on one bill: send ONE form link. Each person fills it in turn (Person 1 of 3, 2 of 3…). Each person gets their own reference number. Use + / − to change the number of people.',ta:'ஒரே bill-இல் பலருக்கு Passport/NIC: ஒரே form link அனுப்பவும். ஒவ்வொருவரும் மாறி மாறி நிரப்பலாம் (Person 1 of 3…). ஒவ்வொருவருக்கும் தனி reference எண். ஆட்கள் எண்ணிக்கையை + / − மூலம் மாற்றலாம்.'},
  {en:'Counter: tap 🧰 Counter tools for cash out, spends and supplier bills, stock in, adding a supplier, and adding items or changing prices. It saves straight away and the owner gets a message.',ta:'Counter: 🧰 Counter tools அழுத்தவும் — Cash out, செலவு / supplier bill, stock in, புதிய supplier, புதிய item சேர்த்தல், விலை மாற்றம். உடனே சேமிக்கப்படும்; owner-க்கு message போகும்.'},
  {en:'Chat: tap the 💬 button (bottom right). The chat opens on the side and stays open while you work. Tick ⚠️ Important for a message that must be seen.',ta:'Chat: கீழே வலதுபுறம் 💬 அழுத்தவும். வேலை செய்யும்போதே பக்கத்தில் திறந்திருக்கும். அவசரச் செய்திக்கு ⚠️ Important டிக் செய்யவும்.'},
  {en:'Chat: send a photo or screenshot with 📷, or paste it (Command/Ctrl + V).',ta:'Chat: 📷 மூலம் புகைப்படம்/ஸ்கிரீன்ஷாட் அனுப்பலாம், அல்லது ஒட்டலாம் (Command/Ctrl + V).'},
  {en:'Job chats pop up only for the people on that job.',ta:'வேலை அரட்டை அந்த வேலையில் உள்ளவர்களுக்கு மட்டும் வரும்.'},
  {en:'Candid Cine Frame jobs: contacts, WhatsApp group, map links, invitation photos and payment proof.',ta:'Candid Cine Frame வேலைகள்: தொடர்புகள், WhatsApp குழு, வரைபட இணைப்புகள், அழைப்பிதழ் படங்கள், பணச் சான்று.'},
  {en:'Login: tap your section first (Counter, Photographer, Designer, Frame, Accounts), then your name.',ta:'உள்நுழைவு: முதலில் உங்கள் பிரிவைத் தொடவும் (கவுண்டர், புகைப்படம், டிசைன், பிரேம், கணக்கு), பிறகு உங்கள் பெயர்.'},
  {en:'Counter: the first login of the day asks for the opening cash.',ta:'கவுண்டர்: காலையில் முதல் உள்நுழைவில் தொடக்கப் பணம் கேட்கும்.'},
  {en:"New “Today” tab: your tasks for today. Tick each one when done.",ta:'புதிய “இன்று” பகுதி: இன்றைய உங்கள் வேலைகள். முடிந்ததும் டிக் செய்யவும்.'},
  {en:'Candid Cine Frame: after ticking a step, the job stays open. The link box is optional.',ta:'Candid Cine Frame: ஒரு படியை டிக் செய்த பின் வேலை திறந்தே இருக்கும். லிங்க் பெட்டி கட்டாயமில்லை.'},
  {en:'Candid Cine Frame team: lunch, short break and clock out are on Home (🕘), with your PIN.',ta:'Candid Cine Frame குழு: மதிய உணவு, இடைவேளை, Clock out — Home-ல் 🕘 பெட்டியில், PIN உடன்.'},
  {en:'Help: press ? Help at the top and type your question in English, Tamil or Tanglish.',ta:'உதவி: மேலே உள்ள ? உதவி அழுத்தி, கேள்வியை ஆங்கிலம், தமிழ் அல்லது Tanglish-ல் எழுதவும்.'}
];
/* k = search words (English, Tanglish, Tamil). s = who it is for (all / counter / photo / design / frame / accounts / owner / ccf) */
const TOPICS=[
 {id:'login',s:'all',t:['Log in','உள்நுழைவது எப்படி'],k:'login log in sign in start enter name pin section open login panna ulla poga ulnuzhai பெயர் பின் உள்நுழை',
  en:['Tap your section: Counter, Photographer, Designer, Frame section or Accounts.','Tap your name.','Type your PIN and press OK.','You go straight to your section. Counter staff are clocked in automatically.'],
  ta:['உங்கள் பிரிவைத் தொடவும்: கவுண்டர், புகைப்படம், டிசைன், பிரேம் அல்லது கணக்கு.','உங்கள் பெயரைத் தொடவும்.','உங்கள் PIN எழுதி OK அழுத்தவும்.','நேரடியாக உங்கள் பிரிவு திறக்கும். வருகை தானாகப் பதிவாகும்.']},
 {id:'section',s:'all',t:['Change section','பிரிவை மாற்றுவது'],k:'change section switch section counter to photo cover counter section maathu maatha பிரிவு மாற்று',
  en:['At the top, next to your name, tap your section (for example 💵 Counter ⇄).','Tap the section you want.','Only sections ticked for you in Settings are shown.'],
  ta:['மேலே உங்கள் பெயருக்கு அருகில் உள்ள பிரிவைத் தொடவும் (உதா: 💵 Counter ⇄).','வேண்டிய பிரிவைத் தொடவும்.','உங்களுக்கு அனுமதி உள்ள பிரிவுகள் மட்டும் தெரியும்.']},
 {id:'float',s:'counter',t:['Opening cash (morning)','காலை தொடக்கப் பணம்'],k:'opening cash float morning drawer cash count start cash kaalai panam drawer panam opening cash podanum தொடக்கப் பணம் காலை',
  en:['Count the cash in the drawer before the first bill.','Log in to Counter: the box “Good morning” opens.','Type the amount and press Save.','Pressed Later? The box is also at the top of the bill.','Wrong amount? Save again: the new amount replaces the old one.'],
  ta:['முதல் பில்லுக்கு முன் டிராயரில் உள்ள பணத்தை எண்ணவும்.','கவுண்டரில் உள்நுழைந்ததும் “Good morning” பெட்டி திறக்கும்.','தொகையை எழுதி Save அழுத்தவும்.','Later அழுத்தினால், பில்லின் மேலே அதே பெட்டி இருக்கும்.','தவறான தொகையா? மீண்டும் Save செய்யவும் — புதியது பழையதை மாற்றும்.']},
 {id:'bill',s:'counter',t:['Make a bill','பில் போடுவது'],k:'bill billing new bill sell item passport photo payment cash card bill podanum bill poduradhu bill panna பில் போடு விற்பனை',
  en:['Type the customer phone number (or press No number).','Tap the items: Passport photo, NIC, frames…','Use + / − to change the quantity.','Choose Cash, Card or Transfer.','Press Bill.','Press Send on WhatsApp to send the bill.'],
  ta:['வாடிக்கையாளர் தொலைபேசி எண்ணை எழுதவும் (இல்லையெனில் எண் இல்லை அழுத்தவும்).','பொருட்களைத் தொடவும்: பாஸ்போர்ட் புகைப்படம், NIC, பிரேம்…','எண்ணிக்கையை + / − மூலம் மாற்றவும்.','பணம், அட்டை அல்லது வங்கி மாற்றம் தேர்வு செய்யவும்.','பில் அழுத்தவும்.','WhatsApp-ல் அனுப்ப அழுத்தி பில்லை அனுப்பவும்.']},
 {id:'special',s:'counter',t:['Outsourced or special item (own price)','வெளி வேலை / சிறப்புப் பொருள்'],k:'outsourced special item custom price other item not in list vera item price maathu வெளி வேலை விலை',
  en:['In the bill, press + Outsourced / special item.','Type what it is and the price.','Add the cost and supplier if you know them.','Press Add, then finish the bill as usual.'],
  ta:['பில்லில் + Outsourced / special item அழுத்தவும்.','என்ன பொருள், விலை எழுதவும்.','செலவும் சப்ளையரும் தெரிந்தால் எழுதவும்.','Add அழுத்தி, வழக்கம்போல் பில்லை முடிக்கவும்.']},
 {id:'cashout',s:'counter',t:['Cash out (small expense)','சிறு செலவு (Cash out)'],k:'cash out expense petty cash buy tea transport money given selavu panam kuduthen cash out panna செலவு பணம் கொடுத்தது',
  en:['On the bill, press Cash out.','Type the amount, who took the cash and why.','Add a photo of the bill if there is one.','Later press Close and enter the change returned.'],
  ta:['பில்லில் Cash out அழுத்தவும்.','தொகை, யார் எடுத்தார், எதற்காக என எழுதவும்.','பில் இருந்தால் புகைப்படம் சேர்க்கவும்.','பிறகு Close அழுத்தி மீதிப் பணத்தை எழுதவும்.']},
 {id:'close',s:'counter',t:['Close the day','நாள் முடிவு (Day close)'],k:'close day day close end of day count cash card machine settlement night closing day close eppadi pannuradhu naal mudivu நாள் முடிவு',
  en:['Press Close day on the bill.','Count the cash in the drawer and type it.','Type the card machine settlement total.','Press Save. The difference shows in green or red.','Press Send day report to owner.'],
  ta:['பில்லில் Close day அழுத்தவும்.','டிராயர் பணத்தை எண்ணி எழுதவும்.','கார்டு மெஷின் settlement மொத்தத்தை எழுதவும்.','Save அழுத்தவும். வித்தியாசம் பச்சை/சிவப்பில் தெரியும்.','Send day report to owner அழுத்தவும்.']},
 {id:'clock',s:'all',t:['Lunch, short break, going home','மதிய உணவு, இடைவேளை, வீடு செல்வது'],k:'clock in clock out lunch break short break go home attendance late saapadu lunch poren veedu poren break வருகை மதிய உணவு இடைவேளை',
  en:['Open Team → Attendance.','Under your name press Lunch out, Short break or Clock out.','When you are back press Back from lunch or Back from break.','The app asks your PIN each time.'],
  ta:['Team → Attendance திறக்கவும்.','உங்கள் பெயரின் கீழ் Lunch out, Short break அல்லது Clock out அழுத்தவும்.','திரும்பியதும் Back from lunch / Back from break அழுத்தவும்.','ஒவ்வொரு முறையும் PIN கேட்கும்.']},
 {id:'jobs',s:'photo design frame',t:['Work on an order (Start, Ready, Delivered)','ஆர்டர் வேலை (தொடங்கு, தயார், கொடுத்தது)'],k:'job order start ready delivered finish done mark complete velai mudinjathu ready panna deliver panna வேலை முடிந்தது தயார் கொடுத்தது',
  en:['Open Jobs. Your section (Photo, Design or Frames) is already chosen.','Press Start when you begin.','Press Ready ✓ when it is finished. The customer gets a message.','Press Delivered ✓ when the customer collects it.'],
  ta:['Jobs திறக்கவும். உங்கள் பிரிவு (Photo, Design, Frames) ஏற்கனவே தேர்வாக இருக்கும்.','வேலை தொடங்கும்போது Start அழுத்தவும்.','முடிந்ததும் Ready ✓ அழுத்தவும். வாடிக்கையாளருக்கு செய்தி போகும்.','வாடிக்கையாளர் வாங்கியதும் Delivered ✓ அழுத்தவும்.']},
 {id:'delay',s:'all',t:['Order will be late','ஆர்டர் தாமதம்'],k:'late delay new time customer not ready supplier delay late aagum thamatham delay message தாமதம் புதிய நேரம்',
  en:['In Jobs, press Delay… on the order.','Choose the reason and the new ready time.','Press Save, then send the message on WhatsApp.','Tell the customer before they travel.'],
  ta:['Jobs-ல் அந்த ஆர்டரில் Delay… அழுத்தவும்.','காரணமும் புதிய நேரமும் தேர்வு செய்யவும்.','Save அழுத்தி WhatsApp செய்தி அனுப்பவும்.','வாடிக்கையாளர் வருவதற்கு முன் சொல்லவும்.']},
 {id:'frame',s:'frame counter',t:['Frame orders and suppliers','பிரேம் ஆர்டர், சப்ளையர்'],k:'frame supplier glass duro collect frame send frame at supplier back from supplier frame kuduthu frame vaanga பிரேம் சப்ளையர்',
  en:['Open Jobs → 🖼️ Frames.','When you send it, press At supplier.','When it comes back, press Back from supplier.','Check it, then press Ready ✓.'],
  ta:['Jobs → 🖼️ Frames திறக்கவும்.','சப்ளையரிடம் கொடுத்ததும் At supplier அழுத்தவும்.','திரும்ப வந்ததும் Back from supplier அழுத்தவும்.','சரிபார்த்து Ready ✓ அழுத்தவும்.']},
 {id:'approval',s:'design',t:['Design sent for approval','டிசைன் ஒப்புதலுக்கு'],k:'design approval customer approve proof whatsapp design anuppu approval wait ஒப்புதல் டிசைன்',
  en:['Send the design to the customer on WhatsApp.','In Jobs press Sent for approval.','When they say OK, press Approved.','Finish and press Ready ✓.'],
  ta:['டிசைனை WhatsApp-ல் அனுப்பவும்.','Jobs-ல் Sent for approval அழுத்தவும்.','சரி என்றதும் Approved அழுத்தவும்.','முடித்து Ready ✓ அழுத்தவும்.']},
 {id:'waste',s:'all',t:['Spoiled print or mistake','வீணான பிரிண்ட் / தவறு'],k:'wastage waste spoiled print redo mistake wrong size wrong frame veenaachu thappu redo பிழை வீண்',
  en:['In Jobs press Log wastage / redo.','Choose the item and quantity.','Choose the reason and the order number.','Press Save.'],
  ta:['Jobs-ல் Log wastage / redo அழுத்தவும்.','பொருளும் எண்ணிக்கையும் தேர்வு செய்யவும்.','காரணமும் ஆர்டர் எண்ணும் தேர்வு செய்யவும்.','Save அழுத்தவும்.']},
 {id:'app',s:'counter photo',t:['Passport / NIC application details','பாஸ்போர்ட் / NIC விண்ணப்ப விவரங்கள்'],k:'passport nic acknowledgement application form details reference online form fill passport details form anuppu விண்ணப்பம் படிவம்',
  en:['After the bill, choose Fill at counter or Send form on WhatsApp.','The details appear on the order in Jobs.','Use copy next to each detail for the government site.','Type the reference number and press Success.'],
  ta:['பில்லுக்குப் பிறகு Fill at counter அல்லது Send form on WhatsApp தேர்வு செய்யவும்.','விவரங்கள் Jobs-ல் ஆர்டரில் தெரியும்.','அரசு தளத்தில் ஒட்ட ஒவ்வொன்றின் copy பயன்படுத்தவும்.','Reference எண்ணை எழுதி Success அழுத்தவும்.']},
 {id:'today',s:'all',t:["Today's plan",'இன்றைய திட்டம்'],k:'today plan tasks to do list morning tasks what to do today inniku enna velai task list இன்று திட்டம் வேலைகள்',
  en:['Press Today at the top (or the 📋 button).','Do the email tasks one by one and tick each one.','“Your work in the software” clears itself when you finish the order.'],
  ta:['மேலே Today (அல்லது 📋) அழுத்தவும்.','மின்னஞ்சல் வேலைகளை ஒவ்வொன்றாக செய்து டிக் செய்யவும்.','“Your work in the software” — ஆர்டர் முடிந்ததும் தானாக மறையும்.']},
 {id:'chat',s:'all',t:['Team chat','குழு அரட்டை'],k:'chat message team message seen reply dm message anuppu chat la paaru செய்தி அரட்டை',
  en:['Open Chat.','Choose Whole team or a person.','Type and press Send.','When a message pops up, read it and press Seen.'],
  ta:['Chat திறக்கவும்.','Whole team அல்லது ஒருவரைத் தேர்வு செய்யவும்.','எழுதி Send அழுத்தவும்.','செய்தி வந்தால் படித்து Seen அழுத்தவும்.']},
 {id:'pin',s:'all',t:['Change my PIN / wrong PIN','PIN மாற்றுவது'],k:'pin change pin forgot pin wrong pin password pin maathu pin marandhuten கடவுச்சொல் பின்',
  en:['Log in, then press My PIN at the top.','Type your current PIN, then the new PIN twice.','Press Change PIN.','Forgot it? Ask the owner to set a new one.'],
  ta:['உள்நுழைந்து மேலே My PIN அழுத்தவும்.','பழைய PIN, புதிய PIN (இருமுறை) எழுதவும்.','Change PIN அழுத்தவும்.','மறந்தால் உரிமையாளரிடம் கேட்கவும்.']},
 {id:'offline',s:'all',t:['Red dot / no internet','சிவப்பு புள்ளி / இணையம் இல்லை'],k:'offline red dot no internet not saving error internet illa net poyiduchu இணையம் சிவப்பு',
  en:['Red dot at the top means no internet.','Keep working: bills are kept on this device.','When the internet returns, they upload by themselves.','Do not clear the browser or sign out while it is red.'],
  ta:['மேலே சிவப்புப் புள்ளி = இணையம் இல்லை.','வேலையைத் தொடரவும்: பில்கள் இந்தக் கணினியில் சேமிக்கப்படும்.','இணையம் வந்ததும் தானாக ஏறும்.','சிவப்பாக இருக்கும்போது sign out செய்ய வேண்டாம்.']},
 {id:'switch',s:'all',t:['Leaving the computer','கணினியை விட்டுச் செல்லும்போது'],k:'switch user logout log out leave computer another person sign out veliya poren logout panna வெளியேறு',
  en:['Press Switch user at the top.','The next person taps their section and name.','Never use another person\'s PIN.'],
  ta:['மேலே Switch user அழுத்தவும்.','அடுத்தவர் தன் பிரிவையும் பெயரையும் தொடுவார்.','வேறொருவரின் PIN பயன்படுத்த வேண்டாம்.']},
 {id:'ccfclock',s:'ccf',t:['CCF: lunch, break, going home','CCF: மதிய உணவு, இடைவேளை, வீடு செல்வது'],k:'ccf clock in clock out lunch break short break go home attendance late prakash raju harishanth saapadu break poren veedu poren வருகை மதிய உணவு',
  en:['Log in: you are clocked in by yourself.','On Home, use the 🕘 box: Lunch out, Short break or Clock out.','Type your PIN and press OK.','When you are back, press Back from lunch or Back from break.'],
  ta:['உள்நுழைந்ததும் வருகை தானாகப் பதிவாகும்.','Home-ல் 🕘 பெட்டியில் Lunch out, Short break அல்லது Clock out அழுத்தவும்.','PIN எழுதி OK அழுத்தவும்.','திரும்பியதும் Back from lunch / Back from break அழுத்தவும்.']},
 {id:'chatfloat',s:'all',t:['Chat while you work','வேலை செய்யும்போதே அரட்டை'],k:'chat floating side panel bubble message important photo screenshot paste chat open seen chat eppadi message anuppu screenshot anuppu அரட்டை செய்தி',
  en:['Tap the 💬 button at the bottom right.','Choose Whole team, a person or a job at the top.','Type and press Enter. Tick ⚠️ Important if it must be seen.','📷 sends a photo. You can also paste a screenshot.','Tap × to close. Your screen stays where it was.'],
  ta:['கீழே வலதுபுறம் 💬 அழுத்தவும்.','மேலே Whole team, ஒருவர் அல்லது ஒரு வேலையைத் தேர்வு செய்யவும்.','எழுதி Enter அழுத்தவும். அவசியமானால் ⚠️ Important டிக் செய்யவும்.','📷 மூலம் படம் அனுப்பலாம். ஸ்கிரீன்ஷாட்டை ஒட்டலாம்.','மூட × அழுத்தவும்.']},
 {id:'invoice',s:'owner accounts ccf',t:['CCF: change invoice lines and prices','CCF: இன்வாய்ஸ் வரிகள், விலை மாற்றம்'],k:'invoice edit price change discount extra hour transport quantity rate line item quickbooks bill change price maathu discount kudukka இன்வாய்ஸ் விலை தள்ளுபடி',
  en:['Open the job and press ✎ Edit invoice lines.','Change the description, quantity, rate or discount on any line.','Press + Extra hour, + Transport… to add a line, or × to remove one.','Add a discount for the whole invoice if needed, then Save invoice.','Only the owner, or people he ticks in Settings, can do this.'],
  ta:['வேலையைத் திறந்து ✎ Edit invoice lines அழுத்தவும்.','எந்த வரியிலும் விவரம், எண்ணிக்கை, விலை, தள்ளுபடி மாற்றலாம்.','+ Extra hour, + Transport… மூலம் சேர்க்கலாம், × மூலம் நீக்கலாம்.','தேவைப்பட்டால் மொத்த தள்ளுபடி, பிறகு Save invoice.','உரிமையாளர் அல்லது அவர் அனுமதித்தவர் மட்டும்.']},
 {id:'booking',s:'ccf owner accounts',t:['CCF: book a job with all details','CCF: முழு விவரங்களுடன் பதிவு'],k:'book booking new job contacts whatsapp group map location bride home invitation advance proof slip booking panna பதிவு தொடர்பு வரைபடம்',
  en:['New job (or Advance paid → job on a quotation).','Main contact, then + Contact for bride, sister… with phone numbers.','WhatsApp group name or link.','For each event: venue, Google Maps link, + Place for the bride\'s home.','Advance amount with the slip photo or PDF, and invitation photos. Create job.'],
  ta:['New job (அல்லது quotation-ல் Advance paid → job).','முக்கிய தொடர்பு, பிறகு + Contact மூலம் மணமகள், சகோதரி… தொலைபேசியுடன்.','WhatsApp குழுவின் பெயர் அல்லது லிங்க்.','ஒவ்வொரு நிகழ்வுக்கும்: இடம், Google Maps லிங்க், + Place (மணமகள் வீடு).','முன்பணம், சான்று படம்/PDF, அழைப்பிதழ் படங்கள். Create job.']},
 {id:'ccfstep',s:'ccf',t:['CCF: tick a job step','CCF: வேலைப் படியை டிக் செய்வது'],k:'ccf candid job step tick workflow backup selected edited design preview delivered album video tick panna step ccf வேலை படி',
  en:['Open the job (Jobs → tap the job).','Under Workflow, press Tick next to the step.','Fill the box if needed. The link box is optional.','Press Save. You stay in the job for the next step.'],
  ta:['வேலையைத் திறக்கவும் (Jobs → வேலையைத் தொடவும்).','Workflow-ல் அந்தப் படிக்கு அருகில் Tick அழுத்தவும்.','தேவைப்பட்டால் நிரப்பவும். லிங்க் கட்டாயமில்லை.','Save அழுத்தவும். அடுத்த படிக்கு வேலை திறந்தே இருக்கும்.']},
 {id:'ccfpay',s:'ccf accounts owner',t:['CCF: record a payment and receipt','CCF: பணம் பதிவு, ரசீது'],k:'ccf payment advance balance receipt paid money customer paid receipt kudukka panam vanthuchu ரசீது பணம்',
  en:['On Home press Payment.','Choose the job, amount and where the money went.','Press Save.','Open the job and press Receipt next to the payment to send it.'],
  ta:['Home-ல் Payment அழுத்தவும்.','வேலை, தொகை, பணம் எங்கு போனது தேர்வு செய்யவும்.','Save அழுத்தவும்.','வேலையைத் திறந்து, அந்தப் பணத்துக்கு அருகில் Receipt அழுத்தி அனுப்பவும்.']},
 {id:'ccfquote',s:'ccf owner',t:['CCF: quotation to job','CCF: விலைப்பட்டியல் → வேலை'],k:'quotation quote enquiry booking advance job number quotation podanum booking பதிவு விலை',
  en:['Home → Quotation. Fill the client, events and packages.','Press Save, then PDF or WhatsApp.','When the advance is paid press Advance paid → job.','A job number is given only then.'],
  ta:['Home → Quotation. வாடிக்கையாளர், நிகழ்வு, பேக்கேஜ் நிரப்பவும்.','Save அழுத்தி PDF அல்லது WhatsApp அனுப்பவும்.','முன்பணம் வந்ததும் Advance paid → job அழுத்தவும்.','அப்போதுதான் வேலை எண் கிடைக்கும்.']}
];
const ui={q:'',open:null,lang:null};
const isTa=()=>ui.lang?ui.lang==='ta':(X.lang&&X.lang()==='ta');
const TANG=/\b(eppadi|epdi|epdii|pannuradhu|pannurathu|pannanum|panna|podanum|poduradhu|enna|enga|illa|irukku|venum|vendum|aachu|mudinjathu|maathu|maatha|kudukka|anuppu|paaru|poren|saapadu|inniku|velai|panam)\b/i;
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9஀-௿ ]+/g,' ').replace(/\s+/g,' ').trim();
function search(q){const w=norm(q).split(' ').filter(x=>x.length>1);if(!w.length)return TOPICS;
  return TOPICS.map(t=>{const hay=norm(t.k+' '+t.t.join(' ')+' '+t.en.join(' ')+' '+t.ta.join(' '));let sc=0;for(const x of w){if(hay.includes(' '+x+' ')||hay.startsWith(x+' '))sc+=3;else if(hay.includes(x))sc+=x.length>3?2:1}return{t,sc}}).filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc).map(x=>x.t)}
function card(t,ta){const st=ta?t.ta:t.en;return`<div class="hlp"><button class="hlpq" data-hp="open" data-v="${t.id}"><b>${esc(ta?t.t[1]:t.t[0])}</b><span>${ui.open===t.id?'▲':'▼'}</span></button>${ui.open===t.id?`<ol class="hlps">${st.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><button class="lnk sm" data-hp="lang" data-v="${ta?'en':'ta'}">${ta?'English':'தமிழ்'}</button>`:''}</div>`}
function body(){const ta=isTa()||(ui.q&&(TANG.test(ui.q)||/[஀-௿]/.test(ui.q))&&ui.lang!=='en');const L=search(ui.q);if(L.length===1||(ui.q&&L.length&&!ui.open))ui.open=ui.open&&L.find(t=>t.id===ui.open)?ui.open:L[0].id;
  return`${L.length?L.map(t=>card(t,ta)).join(''):`<p class="mut">${ta?'பதில் கிடைக்கவில்லை. வேறு சொற்களில் கேட்கவும், அல்லது Chat-ல் உரிமையாளரிடம் கேட்கவும்.':'No answer found. Try other words, or ask the owner in Chat.'}</p>`}`}
function open(){ui.q='';ui.open=null;ui.lang=null;X.modal(`<h2>❓ ${isTa()?'உதவி':'Help'}</h2><input id="hq" type="search" placeholder="${isTa()?'உங்கள் கேள்வி… (உதா: day close eppadi)':'Ask in your words… e.g. how to close the day, day close eppadi'}" autocomplete="off" style="width:100%"><div id="hres" style="margin-top:10px">${body()}</div>
  <details class="hnew"><summary>🆕 ${isTa()?'புதியவை':"What's new"} · ${VERSION}</summary><ul>${NEWS.map(n=>`<li>${esc(isTa()?n.ta:n.en)}</li>`).join('')}</ul></details>
  <div class="row" style="margin-top:10px"><button class="btn" data-hp="book" data-v="en">📘 Handbook (English)</button><button class="btn" data-hp="book" data-v="ta">📗 கையேடு (தமிழ்)</button></div>`);
  const i=document.querySelector('#hq');i.oninput=()=>{ui.q=i.value;ui.open=null;document.querySelector('#hres').innerHTML=body()};setTimeout(()=>i.focus(),50)}
function book(lg){const ta=lg==='ta';
  const h=`<h1 style="margin:0 0 4px">${ta?'GLO Studio — பணியாளர் கையேடு':'GLO Studio — Staff handbook'}</h1><p style="color:#666;margin:0 0 14px">${VERSION}</p>
  <h2>${ta?'புதியவை':"What's new"}</h2><ul>${NEWS.map(n=>`<li>${esc(ta?n.ta:n.en)}</li>`).join('')}</ul>
  ${TOPICS.map(t=>`<div style="break-inside:avoid;margin:12px 0"><h3 style="margin:0 0 4px">${esc(ta?t.t[1]:t.t[0])}</h3><ol style="margin:0">${(ta?t.ta:t.en).map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`).join('')}`;
  printDoc(ta?'GLO Studio கையேடு':'GLO Studio handbook',h)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hp]');if(!b)return;const a=b.dataset.hp;
  if(a==='help'){e.preventDefault();open();return}
  if(a==='open'){ui.open=ui.open===b.dataset.v?null:b.dataset.v;const r=document.querySelector('#hres');if(r)r.innerHTML=body();return}
  if(a==='lang'){ui.lang=b.dataset.v;const r=document.querySelector('#hres');if(r)r.innerHTML=body();return}
  if(a==='book'){book(b.dataset.v);return}});
return{open,search,TOPICS,NEWS,view:()=>'',btn:()=>`<button class="lnk helpb" data-hp="help">❓ ${isTa()?'உதவி':'Help'}</button>`};
})();
