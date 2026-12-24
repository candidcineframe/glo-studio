/* Fine line icons on the Candid Cine Frame side (owner, 24 Dec 2026: the old icons looked old-fashioned).
   The screens keep writing the plain sign (🧾, 📅 …) in their text; here it is drawn as a line icon with a soft touch of the brand colour (var --goldf).
   Only while Candid Cine Frame is on screen. GLO DIGITAL keeps its own signs, and what people write (chat, notes, message texts) is never changed.
   New icon: add its drawing to I (24 × 24; class "f" = the soft filled part) and its sign to M. Styles: .ci in index.html. */
window.ICONS=(()=>{
const I={
bill:'<path class="f" d="M5 3h14v18l-2.300-1.600L14.300 21 12 19.400 9.700 21l-2.400-1.600L5 21z"/><path d="M5 3h14v18l-2.300-1.600L14.300 21 12 19.400 9.700 21l-2.400-1.600L5 21zM9 8h6M9 12h6"/>',
card:'<path class="f" d="M3 9h18v3H3z"/><rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 9.500h18M7 15h3.500"/>',
note:'<path class="f" d="M14 3v5h5v13H5V3z"/><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4"/>',
pen:'<path class="f" d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M4 20l1-4L16.200 4.800a1.700 1.700 0 0 1 2.400 0l.6.6a1.700 1.700 0 0 1 0 2.400L8 19zM14 7l3 3"/>',
plus:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
contact:'<circle class="f" cx="12" cy="10" r="2.500"/><rect x="5" y="3" width="14" height="18" rx="2.500"/><circle cx="12" cy="10" r="2.500"/><path d="M8.500 17c.6-1.700 1.900-2.500 3.500-2.500s2.900.8 3.500 2.500M3 8h2M3 16h2"/>',
moon:'<path class="f" d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
chart:'<path class="f" d="M10 5h4v15h-4z"/><path d="M4 20h16M5 20v-7h3.500v7M10.300 20V5h3.500v15M15.500 20V9.500H19V20"/>',
print:'<path class="f" d="M7 14h10v7H7z"/><path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/>',
case:'<path class="f" d="M3 8h18v5H3z"/><rect x="3" y="7" width="18" height="13" rx="2.500"/><path d="M9 7V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V7M3 13h18M12 12v2"/>',
photo:'<circle class="f" cx="9" cy="10" r="2"/><rect x="3" y="4" width="18" height="16" rx="2.500"/><circle cx="9" cy="10" r="2"/><path d="M3.500 17.500L8.500 14l3 2 4-4.500 5.500 5"/>',
bell:'<path class="f" d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4M12 5V3"/>',
horn:'<path class="f" d="M4 10h5v5H4z"/><path d="M9 9.500L19 5v14l-10-4.500H5.500A1.500 1.500 0 0 1 4 13v-2a1.500 1.500 0 0 1 1.500-1.500zM7 14.500L8.500 20H11l-1-5M21.500 10.500v3"/>',
clock:'<path class="f" d="M12 3a9 9 0 0 1 9 9h-9z"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
cal:'<path class="f" d="M3 6h18v4H3z"/><rect x="3" y="5" width="18" height="16" rx="2.500"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17.500h2"/>',
people:'<circle class="f" cx="9" cy="8" r="3.500"/><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-3.700 3-5.500 6.500-5.500s6 1.800 6.500 5.500M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 15c2 .8 3.200 2.500 3.500 5"/>',
person:'<circle class="f" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.500 21c.6-4 3.300-6 7.500-6s6.900 2 7.500 6"/>',
warn:'<path class="f" d="M12 4l9 16H3z"/><path d="M10.700 4.700a1.500 1.500 0 0 1 2.600 0l7.500 13a1.500 1.500 0 0 1-1.300 2.300h-15a1.500 1.500 0 0 1-1.300-2.300zM12 9.500v4M12 16.700v.1"/>',
coins:'<ellipse class="f" cx="12" cy="6.500" rx="7.500" ry="3"/><ellipse cx="12" cy="6.500" rx="7.500" ry="3"/><path d="M4.500 6.500v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6.500M4.500 12v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V12"/>',
check:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 12.300l2.700 2.700L16 9.500"/>',
link:'<path class="f" d="M9 9h6v6H9z"/><path d="M10 14a4 4 0 0 0 5.700 0l3.100-3.100a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0l-3.100 3.100a4 4 0 0 0 5.700 5.700l1.100-1.100"/>',
film:'<path class="f" d="M3 10h18v10H3z"/><path d="M3 10h18v8.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500zM3 10l-.5-3.500L19.500 4l.8 3.300zM7.500 5.800l2.200 3M13 5l2.200 2.900"/>',
calc:'<path class="f" d="M8 6h8v4H8z"/><rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8.500 7h7v3h-7zM9 14v.1M12 14v.1M15 14v.1M9 17.500v.1M12 17.500v.1M15 17.500v.1"/>',
chat:'<path class="f" d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M6 4.500h12A2.500 2.500 0 0 1 20.500 7v7a2.500 2.500 0 0 1-2.500 2.500h-5.500L8 20.500v-4H6A2.500 2.500 0 0 1 3.500 14V7A2.500 2.500 0 0 1 6 4.500zM8 9h8M8 12.300h5"/>',
list:'<path class="f" d="M9 3h6v4H9z"/><rect x="5" y="4.500" width="14" height="16.500" rx="2.500"/><path d="M9 3h6v3.500H9zM9 11.500h6M9 15.500h4"/>',
camera:'<circle class="f" cx="12" cy="13" r="3.700"/><path d="M5 7.500h2.500L9 5h6l1.500 2.500H19A2 2 0 0 1 21 9.500V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.500a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="3.700"/>',
bin:'<path class="f" d="M6 7h12l-1 14H7z"/><path d="M4 7h16M9.500 7V4h5v3M6 7l.9 12.200A2 2 0 0 0 8.900 21h6.200a2 2 0 0 0 2-1.800L18 7M10 11v6M14 11v6"/>',
box:'<path class="f" d="M12 12l8.500-4.500v9L12 21z"/><path d="M12 3l8.500 4.500v9L12 21l-8.500-4.500v-9zM3.500 7.500L12 12l8.500-4.500M12 12v9"/>',
folder:'<path class="f" d="M3 10h18v9H3z"/><path d="M3 7.500A2 2 0 0 1 5 5.500h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10.500h18"/>',
mic:'<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
tools:'<path class="f" d="M3 11h18v3H3z"/><rect x="3" y="8" width="18" height="12" rx="2.500"/><path d="M8.500 8V6A1.500 1.500 0 0 1 10 4.500h4A1.500 1.500 0 0 1 15.500 6v2M3 13h18M8 12v2.500M16 12v2.500"/>',
spark:'<path class="f" d="M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4M19.500 17v3M18 18.500h3"/>',
broom:'<path class="f" d="M7 13h10l2 8H5z"/><path d="M12 3v7M8 10h8l1 3H7zM7 13l-2 8h14l-2-8M10 21v-4M14 21v-4"/>',
phone:'<path class="f" d="M5 4h4l1.500 4.500L8 10.500z"/><path d="M5.500 4H8.700l1.600 4.300-2.200 1.700a13 13 0 0 0 5.900 5.900l1.700-2.200 4.300 1.600v3.200A1.600 1.600 0 0 1 18.300 20 14.500 14.500 0 0 1 4 5.700 1.600 1.600 0 0 1 5.500 4z"/>',
help:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.700 2.200c-.8.4-1.200.9-1.200 1.800M12 16.700v.1"/>',
inbox:'<path class="f" d="M3 14h5l1.500 2.500h5L16 14h5v6H3z"/><path d="M3.500 14V18A2 2 0 0 0 5.500 20h13a2 2 0 0 0 2-2v-4h-5L14 16.500h-4L8.500 14zM12 3v8M8.700 8l3.300 3.300L15.300 8"/>',
send:'<path class="f" d="M3.500 14h17v6h-17z"/><path d="M3.500 14V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4M12 15V4M8.500 7.300L12 3.800l3.500 3.500"/>',
again:'<path d="M4 11a8 8 0 0 1 14-4.500L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.500L4 15M4 20v-5h5"/>',
rings:'<circle class="f" cx="8.500" cy="14.500" r="5.500"/><circle cx="8.500" cy="14.500" r="5.500"/><circle cx="15.500" cy="14.500" r="5.500"/><path d="M6.500 5.500L8.500 3l2 2.500-2 3z"/>',
bank:'<path class="f" d="M12 3l9 5.500H3z"/><path d="M12 3l9 5.500H3zM5.500 8.500V17M10 8.500V17M14 8.500V17M18.500 8.500V17M3 20.500h18M4 17h16"/>',
cloud:'<path class="f" d="M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 18z"/><path d="M7 18a4 4 0 0 1-.2-8 5.500 5.500 0 0 1 10.700 1.500A3.300 3.300 0 0 1 17 18z"/>',
rain:'<path class="f" d="M7 14a3.700 3.700 0 0 1 0-7.300A5.300 5.300 0 0 1 17 8a3 3 0 0 1 0 6z"/><path d="M7 14a3.700 3.700 0 0 1-.1-7.300A5.300 5.300 0 0 1 17 8a3 3 0 0 1 0 6zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>',
storm:'<path class="f" d="M7 14a3.700 3.700 0 0 1 0-7.300A5.300 5.300 0 0 1 17 8a3 3 0 0 1 0 6z"/><path d="M8.500 14H7a3.700 3.700 0 0 1-.1-7.300A5.300 5.300 0 0 1 17 8a3 3 0 0 1 0 6h-1M12.500 11.500L10 16h3.500L11 21"/>',
sun:'<circle class="f" cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
wait:'<path class="f" d="M8 20h8c0-3-1.500-5-4-7-2.500 2-4 4-4 7z"/><path d="M6 3h12M6 21h12M7.500 3v3c0 2.500 2 4 4.500 6 2.500-2 4.500-3.500 4.500-6V3M7.500 21v-3c0-2.500 2-4 4.500-6 2.500 2 4.500 3.500 4.500 6v3"/>',
no:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
clip:'<path d="M19.500 11.500l-7.800 7.800a5 5 0 0 1-7-7l8.200-8.300a3.300 3.300 0 0 1 4.700 4.700l-8 8a1.700 1.700 0 0 1-2.400-2.400l7.300-7.300"/>',
pin:'<path class="f" d="M12 21c4-4.500 7-8 7-11.500a7 7 0 0 0-14 0C5 13 8 16.500 12 21z"/><path d="M12 21c4-4.500 7-8 7-11.500a7 7 0 0 0-14 0C5 13 8 16.500 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
up:'<path class="f" d="M4 20l5.500-6 4 3L20 9v11z"/><path d="M4 16l5.500-5.500 4 3.500L20 7M15.500 7H20v4.500"/>',
save:'<path class="f" d="M8 14h8v7H8z"/><path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 21v-7h8v7M8 3v5h7"/>',
eye:'<circle class="f" cx="12" cy="12" r="3"/><path d="M2.500 12C5 7.500 8 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.500 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
tag:'<path class="f" d="M3.500 4h8l9 9-7.500 7.500-9.500-9z"/><path d="M3.500 4H11l9 9a1.700 1.700 0 0 1 0 2.400L15.400 20a1.700 1.700 0 0 1-2.400 0l-9.500-9zM8 8.500v.1"/>',
lock:'<path class="f" d="M5 11h14v10H5z"/><rect x="5" y="11" width="14" height="10" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
open:'<path class="f" d="M5 11h14v10H5z"/><rect x="5" y="11" width="14" height="10" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 7.700-1.500M12 15v2"/>',
find:'<circle class="f" cx="10.500" cy="10.500" r="6.500"/><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
mail:'<path class="f" d="M3 6l9 7 9-7z"/><rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3.500 7l8.500 6.500L20.500 7"/>',
book:'<path class="f" d="M12 6c2-1.500 5-2 9-2v14c-4 0-7 .5-9 2z"/><path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
globe:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z"/>',
gear:'<circle class="f" cx="15" cy="8" r="2.700"/><circle class="f" cx="9" cy="16" r="2.700"/><circle cx="15" cy="8" r="2.700"/><circle cx="9" cy="16" r="2.700"/><path d="M3.500 8h8.800M17.700 8h2.800M3.500 16h2.800M11.700 16h8.800"/>',
car:'<path class="f" d="M3 12h18v5H3z"/><path d="M3 17v-4l2.200-5.500A2 2 0 0 1 7 6h10a2 2 0 0 1 1.800 1.500L21 13v4zM3.500 12.500h17M5 17v2.500M19 17v2.500M7 15v.1M17 15v.1"/>',
screen:'<path class="f" d="M3 5h18v11H3z"/><rect x="3" y="4" width="18" height="12.500" rx="2"/><path d="M9 20.500h6M12 16.500v4"/>',
star:'<path class="f" d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
bulb:'<path class="f" d="M9 16c0-2-3-3.500-3-7a6 6 0 0 1 12 0c0 3.500-3 5-3 7z"/><path d="M9 16.500c0-2-3-3.700-3-7.500a6 6 0 0 1 12 0c0 3.800-3 5.500-3 7.500zM10 20h4"/>',
ill:'<path class="f" d="M7 9h10v6H7z"/><rect x="3.500" y="7" width="17" height="13" rx="2.500"/><path d="M9 7V4.500h6V7M12 10.500v6M9 13.500h6"/>',
palette:'<path class="f" d="M12 3a9 9 0 0 0 0 18c2 0 2-1.500 1.500-2.500-.6-1.500.5-2.500 2-2.500H18c2 0 3-1.500 3-4 0-5-4-9-9-9z"/><path d="M12 3a9 9 0 0 0 0 18c2 0 2-1.500 1.500-2.500-.6-1.500.5-2.500 2-2.500H18c2 0 3-1.500 3-4 0-5-4-9-9-9zM8 9v.1M12 7v.1M16 9v.1M7 13.500v.1"/>',
food:'<path class="f" d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M3.500 11h17a8.500 8.500 0 0 1-17 0zM9 3.500c-1 1.500 1 2.500 0 4M14 3.500c-1 1.500 1 2.500 0 4"/>',
beach:'<path class="f" d="M4 11a8.500 8.500 0 0 1 16 0z"/><path d="M4 11a8.500 8.500 0 0 1 16 0zM12 5v15M8 20.500h8"/>',
dot:'<circle class="d" cx="12" cy="12" r="6"/>',
stop:'<rect class="d" x="6" y="6" width="12" height="12" rx="2.500"/>'
};
const M={'🧾':'bill','💳':'card','📝':'note','📄':'note','🗒':'note','✎':'pen','✏':'pen','✍':'pen','➕':'plus','📇':'contact','🪪':'contact','🌙':'moon','📊':'chart','🖨':'print','💼':'case','🖼':'photo','🔔':'bell','📢':'horn','⏰':'clock','🕘':'clock','⏱':'clock','📅':'cal','🗓':'cal','📆':'cal','👥':'people','👤':'person','🧍':'person','🧑':'person','🗣':'person','⚠':'warn','💰':'coins','💵':'coins','💸':'coins','✅':'check','☑':'check','🔗':'link','🎬':'film','🧮':'calc','💬':'chat','📋':'list','📷':'camera','📸':'camera','🗑':'bin','📦':'box','📁':'folder','📂':'folder','🗂':'folder','🎤':'mic','🧰':'tools','🤖':'spark','✨':'spark','🆕':'spark','🧹':'broom','📞':'phone','📲':'phone','❓':'help','❔':'help','📥':'inbox','📤':'send','🔁':'again','💍':'rings','🏦':'bank','☁':'cloud','🌫':'cloud','⛅':'cloud','🌤':'sun','☀':'sun','🌡':'sun','🌧':'rain','🌦':'rain','⛈':'storm','⏳':'wait','🚫':'no','❌':'no','📎':'clip','📍':'pin','📌':'pin','📈':'up','💾':'save','👀':'eye','🏷':'tag','🔒':'lock','🔓':'open','🔍':'find','🔎':'find','📧':'mail','✉':'mail','📘':'book','📖':'book','📒':'book','📚':'book','📗':'book','🌐':'globe','⚙':'gear','🚗':'car','🚚':'car','🖥':'screen','⭐':'star','💡':'bulb','🤒':'ill','🎨':'palette','🍱':'food','🏖':'beach','🟢':'dot','🔴':'dot','⏹':'stop'};
/* the four signs that carry a meaning keep their colour */
const C={'⚠':'amb','✅':'grn','☑':'grn','🟢':'grn','🔴':'red','⏹':'red','🚫':'red','❌':'red'};
const RX=new RegExp('('+Object.keys(M).join('|')+')\\uFE0F?','gu');
/* what people type or read as a message stays as it was written */
const SKIP='textarea,input,select,option,script,style,pre,svg,.ci,.msgb,.cp-m,.qbar,.qb,.stnote,[contenteditable]';
const NAME={find:'Search',gear:'<circle class="f" cx="15" cy="8" r="2.700"/><circle class="f" cx="9" cy="16" r="2.700"/><circle cx="15" cy="8" r="2.700"/><circle cx="9" cy="16" r="2.700"/><path d="M3.500 8h8.800M17.700 8h2.800M3.500 16h2.800M11.700 16h8.800"/>',pen:'Change',bin:'Remove',chat:'Chat',mic:'Voice',clip:'Add a file'};
const NS='http://www.w3.org/2000/svg';
function make(sign,label){const s=document.createElementNS(NS,'svg'),k=sign.replace('\uFE0F','');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ci'+(C[k]?' ci-'+C[k]:''));s.dataset.e=sign;
  if(label){s.setAttribute('role','img');s.setAttribute('aria-label',label)}else s.setAttribute('aria-hidden','true');s.innerHTML=I[M[k]];return s}
function draw(root){
  if(root.nodeType===3){if(!root.parentElement||root.parentElement.closest(SKIP))return}else if(root.nodeType!==1||root.closest(SKIP))return;
  RX.lastIndex=0;if(!RX.test(root.nodeType===3?root.nodeValue:root.textContent))return;
  const L=[];if(root.nodeType===3)L.push(root);else{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode())L.push(w.currentNode)}
  for(const n of L){const t=n.nodeValue,p=n.parentElement;RX.lastIndex=0;if(!p||!RX.test(t)||p.closest(SKIP))continue;
    const f=document.createDocumentFragment(),b=p.closest('button,a,summary'),only=b&&!b.title&&!b.getAttribute('aria-label')&&!b.textContent.replace(RX,'').trim();let at=0;RX.lastIndex=0;   // matchAll goes on from lastIndex
    for(const m of t.matchAll(RX)){f.append(t.slice(at,m.index),make(m[0],only?NAME[M[m[1]]]||M[m[1]]:''));at=m.index+m[0].length}
    f.append(t.slice(at));n.replaceWith(f)}
}
const undo=root=>root.querySelectorAll('.ci').forEach(s=>s.replaceWith(s.dataset.e));
const on=()=>!!(window.GLOAPP&&GLOAPP.me&&GLOAPP.me()&&GLOAPP.inCCF());
let was=false;
function look(list){const now=on();
  if(now!==was){was=now;now?draw(document.body):undo(document.body);return}   // the search bar and the chat button stay on the page when the company changes
  if(now)for(const r of list)for(const n of r.addedNodes)if(n.isConnected)draw(n)}
new MutationObserver(look).observe(document.body,{childList:true,subtree:true});
return{I,M};
})();
