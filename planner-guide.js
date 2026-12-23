/* Words of the planner: traditions guide and terms. Candid Cine Frame only.
   Tradition notes come from the owner (16 Dec 2026). Where families or priests differ, the text says so and never decides for them. */
window.PLANNER_TERMS={
  /* Hidden until the owner turns "Terms" on in couple-desk.html, Settings. The days come from the settings there and in the management app;
     these are only the fallback. Change "version" whenever a word below changes. Owner's answer 23 Dec 2026: 30 days to choose, about 60 to deliver. */
  version:'2026-12',balanceDays:14,chooseDays:30,filmDays:60,albumDays:60,
  /* {chooseDays} and the like are filled in from the settings. The owner can write other words in couple-desk.html, Settings; those are used instead. */
  list:t=>(t.termsText||window.PLANNER_TERMS.text).map(q=>q.map(x=>String(x).replace(/\{(\w+)\}/g,(m,k)=>t[k]??m))),
  text:[
    ['Booking','Your date is held once we receive the advance. The advance is not refundable.'],
    ['Balance',`Please pay the balance {balanceDays} days before the first event.`],
    ['If you need to cancel','The advance is kept. If you have paid in full, you can move to another free date within one year. Prices may differ on the new date.'],
    ['If we cannot come','We refund everything you paid and help you find another team.'],
    ['Outside Colombo','Travel, stay and food for the team are added to your quote before you agree to it.'],
    ['Extra time','Extra hours on the day are charged at the hourly price in your quote.'],
    ['Choosing photos',`Please choose your album photos within {chooseDays} days of getting your gallery. A later choice moves the album date.`],
    ['Your film','You can give us songs you love. One round of changes is included. More rounds are quoted first.'],
    ['Delivery',`Your film is ready about {filmDays} days after the wedding. Your album is ready about {albumDays} days after you choose your photos.`],
    ['Sharing your photos','We follow your choice under “Posting your photos” in this planner.'],
    ['Keeping your files','We keep your finished files and originals for 6 months after delivery. Please keep your own copy.']]};

const _p='fill="none" stroke="#5F7A8F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
window.PLANNER_GUIDE=[
 {id:'niraikudam',ic:'pot',t:'Setting up the niraikudam',s:'What you need, and six steps',h:`
  <div class="pic"><svg viewBox="0 0 400 250" role="img" aria-label="Niraikudam on a banana leaf with rice, mango leaves and a coconut, and a lamp on each side">
   <path d="M30 214c60-24 280-24 340 0-60 24-280 24-340 0z" fill="#CFE0D2" stroke="#2E7D5B" stroke-width="2"/><path d="M34 214h332" stroke="#2E7D5B" stroke-width="1.6"/>
   <ellipse cx="200" cy="203" rx="78" ry="13" fill="#FFFDFA" stroke="#DCCDB6" stroke-width="2"/>
   <path d="M168 128c-34 16-36 70 0 74h64c36-4 34-58 0-74z" fill="#E9D7AE" stroke="#9C8256" stroke-width="2.4"/><path d="M164 126h72" stroke="#9C8256" stroke-width="5" stroke-linecap="round"/>
   <circle cx="200" cy="168" r="6" fill="#A8433A"/><path d="M182 158h36M182 178h36" stroke="#FFFDFA" stroke-width="3"/>
   ${[-62,-38,-14,14,38,62].map(a=>`<path d="M200 124c-9-16-9-34 0-50 9 16 9 34 0 50z" transform="rotate(${a} 200 124)" fill="#9CC2A6" stroke="#2E7D5B" stroke-width="1.6"/>`).join('')}
   <path d="M200 60c-19 12-27 32-22 52 6 12 38 12 44 0 5-20-3-40-22-52z" fill="#B99768" stroke="#7D6741" stroke-width="2.4"/><path d="M180 98q20 20 40 0" ${_p} stroke="#fff" stroke-dasharray="1 7" stroke-width="6"/>
   ${[78,322].map(x=>`<g transform="translate(${x} 0)"><path d="M0 206V112M-20 208h40M-12 200h24M-22 112h44c-3 11-41 11-44 0zM-9 160h18" ${_p} stroke="#9C8256" stroke-width="3.4"/><path d="M0 104c-9-10-3-17 0-27 3 10 9 17 0 27z" fill="#E7A93F"/></g>`).join('')}
  </svg></div>
  <h3>What you need</h3><ul><li>Banana leaf, the top part with the tip</li><li>Raw rice</li><li>Two kuthu vilakku (lamps)</li><li>One sombu (pot) and water</li><li>Mango leaves and one coconut</li><li>Bananas and a small garland</li><li>Sandanam, kungumam and manjal</li><li>Panneer (rosewater) and incense sticks</li></ul>
  <h3>Steps</h3><ol><li>Lay the top part of the banana leaf.</li><li>Spread raw rice on the leaf.</li><li>Set the pot on the rice.</li><li>Fill the pot with water.</li><li>Put mango leaves around the mouth and the coconut on top.</li><li>Place a small garland on the coconut, with the lamps beside it. Light them, and the incense.</li></ol>
  <div class="note b" style="margin:14px 0">Families differ on which way the leaf tip and the pot should face. Please ask your priest or an elder at home.</div>`},
 {id:'bride',ic:'home',t:'The morning at the bride’s home',s:'What we film, in order',h:`
  <ol><li><b>Lighting the kuthu vilakku.</b> This is where our coverage starts, with the niraikudam in place.</li><li><b>Family photos,</b> if you like, before or after the prayers.</li><li><b>Prayers</b> in the prayer room.</li><li><b>Blessing</b> from father and mother.</li><li><b>The veil and the bouquet.</b> Her mother, an auntie, her friends or the Tholi place the veil and give her the flowers she carries.</li><li><b>Leaving the house,</b> to the hall or to the photo shoot.</li></ol>
  <p>If you like, we also photograph the photo frames, ornaments and decorations at home.</p><p>Group shots are photos only. Our film keeps the natural moments.</p><p>Plan makeup for the mother and sisters too. It often decides when everyone can leave.</p>`},
 {id:'groom',ic:'people',t:'The groom’s home and Paal Arugu',s:'For Jaffna-style weddings',h:`
  <p>The niraikudam and kuthu vilakku are set up at the groom’s home in the same way.</p><h3>Paal Arugu</h3><p>Paal is milk. Arugu is the grass sacred to Lord Ganesha. Milk, arugu grass and some coins are placed on a tray for the blessing.</p>
  <p>In the morning a small party comes from the bride’s home. It is always an <b>odd number</b>: 3, 5, 7 or 9 people. For example, the Tolan with four aunties and uncles.</p><p>Add their names under <b>Plan → Paal Arugu party</b>. The page tells you if the number is even.</p>`},
 {id:'ponnurukku',ic:'ring',t:'Why some couples stay apart after Ponnurukku',s:'Ask both families early',h:`
  <p>Ponnurukku is the day the gold for the thali is melted. In some families the bride and groom do not see each other from that day until the wedding.</p><p>Not everyone follows this now. If one family does, a couple photo shoot before the ceremony is not possible, and we plan it after lunch.</p><p>Please ask the elders on both sides, then set your answer in <b>Day → Make our day plan</b>.</p>`},
 {id:'shoot',ic:'camera',t:'Photo shoot before the ceremony',s:'About two hours at most',h:`
  <ul><li><b>One hour</b> for the bride alone and with her friends.</li><li><b>One hour</b> for the couple, if both families agree.</li></ul><p>It can be at another place or at the hall itself. Tell us which, so we can plan the travel.</p><p>For an early muhurtham there may not be enough daylight. Then a short shoot after lunch works better.</p>`},
 {id:'times',ic:'sun',t:'Auspicious times, simply explained',s:'Muhurtham, Rahu kalam, Yamagandam',h:`
  <p><b>Muhurtham</b> is the auspicious time for tying the thali. It never moves. Everything else is planned around it.</p><p><b>Rahu kalam</b> and <b>Yamagandam</b> are parts of each day that many families avoid for new beginnings, such as leaving home or entering the hall. Each is one eighth of the time between sunrise and sunset, so it changes with the weekday.</p>
  <p>This planner works them out for Colombo as a guide. Calendars can differ by a few minutes.</p><div class="note b" style="margin:14px 0">The time your priest gives you is always the right one. Type it in, and we use it.</div>`},
 {id:'vendors',ic:'clock',t:'Getting everyone’s times to match',s:'Makeup, decoration, music',h:`
  <ul><li>Ask your decorator when the manavarai will be <b>finished</b>, not when they start.</li><li>Ask your makeup artist how long they need, and for how many people.</li><li>Add each vendor under <b>Plan → Vendors</b> and send them their link. They confirm with one tap.</li></ul><p>We take no commission from any vendor.</p>`}];
