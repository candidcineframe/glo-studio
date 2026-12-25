/* The Christian wedding in the couple's planner: labels, guide and help. Used by couple.js only when the wedding is Christian (isChurch() there).
   The Hindu wedding never reads this file's words. Never a picture or drawing of a Hindu wedding here (owner, 25 Dec 2026). The photos are the studio's own, picked by the owner from the Candid Cine Frame Instagram, with the old GLO DIGITAL line cropped off.
   The guide words are a first version by Claude, for the owner to check. Churches differ, so the text always sends the couple to their own church.
   The sums for the day are in planner-day.js (kind 'church'). */
window.PLANNER_CHURCH={
  /* page: a list of [file in assets/planner, words for people who cannot see it]. One photo fills the width (4:3); more than one become a row to swipe (4:5). */
  photos:{home:[['church-couple.jpg','Bride in white with a veil and her groom beside a lake'],['church-walk.jpg','Bride in a white gown walking hand in hand with her groom'],['church-lace.jpg','Bride in white lace'],['church-tea.jpg','Couple in a tea garden']],
    'c-home':[['church-ready.jpg','Bride getting ready, in white'],['church-jewels.jpg','Bride with her jewellery']],'c-shoots':[['church-engaged.jpg','Engaged couple beside a green wall'],['church-together.jpg','Couple looking at each other, white flowers in her hair'],['church-close.jpg','Couple lying close together']],
    'c-service':[['church-rings.jpg','Couple holding up their wedding rings']],
    'c-family':[['church-friends.jpg','Couple kissing while their friends act surprised']],'c-reception':[['church-party.jpg','Bride pulling the groom away from his friends at an evening party']]},
  places:['Bride’s home','Groom’s home','Church','Reception','Photo shoot','Makeup artist','Getting-ready room','Other'],
  placesFoot:'Homes, church, reception hall, makeup artist and photo shoot. A Google Maps link helps everyone arrive on time.',
  vendors:['Makeup artist','Dress or saree draping','Church flowers and decoration','Reception decoration','Priest or pastor','Choir or church music','Band or DJ','Cake','Event management','Catering','Wedding car','Other'],
  vendorAsk:'Finish the church flowers one hour before the service',
  guide:[
   {id:'c-home',ic:'home',t:'Getting ready at home',s:'What we photograph, in order',h:`
    <ol><li><b>The details.</b> The dress, shoes, rings, jewellery, bouquet and invitation. Please keep them together in one place.</li><li><b>Makeup,</b> the last part.</li><li><b>Getting into the dress,</b> with her mother, sisters or bridesmaids.</li><li><b>Photos of the bride in her dress,</b> alone and with her bridesmaids.</li><li><b>Family photos</b> and a prayer or blessing at home, if you like.</li><li><b>Leaving for the church.</b></li></ol>
    <p>Plan makeup for the mother, sisters and bridesmaids too. It often decides when everyone can leave.</p>`},
   {id:'c-shoots',ic:'camera',t:'Engagement and outdoor photos',s:'Another day, with no hurry',h:`
    <p>Many couples also have photos taken at their engagement, or outdoors on a day before or after the wedding. There is more time, and you get used to the camera.</p><ul><li>Choose a place that means something to you both.</li><li>Early morning or late afternoon has the softest light.</li><li>Bring one change of clothes, if you like.</li></ul><p>Add places and styles you love to your <b>Mood board</b>. Ask us about dates and prices.</p>`},
   {id:'c-ask',ic:'doc',t:'What to ask your church early',s:'So nothing is a surprise on the day',h:`
    <ul><li>Where may the photographer stand, and are there moments with no photos?</li><li>Is flash allowed?</li><li>How long is the service, and what is the order?</li><li>From what time can the flowers and decoration go in?</li><li>Is there another service before or after yours?</li><li>Can we take family photos inside, or only outside?</li></ul><p>Write the answers in <b>Plan → Church service time</b>, under notes. Our team follows your church’s rules.</p>`},
   {id:'c-service',ic:'ring',t:'The church service',s:'The usual moments we plan for',h:`
    <ol><li>The groom and best man wait at the front</li><li>The bride walks in</li><li>Hymns, readings and the message</li><li>Vows</li><li>Rings</li><li>Signing the register</li><li>Final blessing</li><li>Walking out together</li></ol>
    <div class="note b" style="margin:14px 0">Every church has its own order. Your priest’s or pastor’s order always comes first. Tell us yours, and we plan around it.</div>`},
   {id:'c-thali',ic:'heart',t:'If your family also ties a thali',s:'Some Tamil Christian families do',h:`
    <p>Not every family does this. If yours does, ask your priest or pastor when it comes in the service.</p><p>Then choose <b>Yes</b> for it in <b>Day → Make our day plan</b>, so our cameras are ready for it.</p>`},
   {id:'c-family',ic:'people',t:'Family photos after the service',s:'A short list saves a lot of time',h:`
    <ul><li>Write down the groups you want, the closest family first.</li><li>Choose one person from each side who knows everyone and can call them.</li><li>Ask these people to stay near the church door after the service.</li></ul>`},
   {id:'c-reception',ic:'music',t:'The reception',s:'Entrance, cake, toast and first dance',h:`
    <p>Tell your event team and us the order you want: the couple’s entrance, cutting the cake, the toast, speeches, the first dance and dinner.</p><p>If someone plans a surprise, please tell us quietly, so we do not miss it.</p>`},
   {id:'c-vendors',ic:'clock',t:'Getting everyone’s times to match',s:'Makeup, flowers, music, cake',h:`
    <ul><li>Ask your makeup artist how long they need, and for how many people.</li><li>Ask when the flowers will be <b>finished</b>, not when they start.</li><li>Add each vendor under <b>Plan → Vendors</b>.</li></ul><p>We take no commission from any vendor.</p>`}],
  /* Help topics that speak of the thali or the priest's times are changed; null = not shown. Same screens as in planner-help.js. */
  help:{
   'h-home':{id:'c-h-home',h:'<p>Swipe the cards at the top: church service time, the day, places, and how much is filled. Tap a card to open it.</p><p>Below are your events, photos, payments and progress.</p>'},
   'h-times':{id:'c-h-times',ic:'clock',t:'Church service time',s:'Everything is planned around it',k:'church time priest pastor',h:'<p>Type the time the service starts, as your church gave it. Add when it ends if you know, and any rules your church has.</p>'},
   'h-mood':{id:'c-h-mood'},'h-vendors':{id:'c-h-vendors',k:'makeup flowers cake link'},'h-party':null}
};
