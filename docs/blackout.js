// A 72-hour cabinet game. Only the seed and the choices are saved.
// Replaying those choices reconstructs the entire crisis, including delayed effects.
const blackoutGame=(()=>{
 const keys=['Power','Trust','Order','Reserve'],goal=[80,50,50],initial=[24,58,62,45];
 const card=(desk,title,story,...choices)=>({desk,title,story,choices});
 const conditions=['Heat emergency · Peak demand will cost 6 power at hour 48.','Fragile coalition · Start with 10 less trust and $8B more reserve.','Budget impasse · Start with $10B less and 8 extra order.'];
 const frames=[
 ()=>card('Energy secretary','Half the coast goes dark','A heat wave just knocked out three power stations. A hospital has 43 minutes of battery left. Everyone wants the same mobile generators.',
 ['Send them to hospitals',[8,10,-6,-8],'ICUs stay online. The transit authority closes the subway.'],
 ['Restart the entire grid',[25,-8,4,-14],'Lights return downtown. The hospital runs on donated fuel.'],
 ['Ask governors to share power',[12,-3,-4,5],'Three governors lend you power. They expect a favor.']),
 s=>card('Governor Ruiz',s.a[0]===0?'Trapped underground':s.a[0]===1?'A restart at a price':s.a[0]===3?'A call from city hall':'The price of a favor',
 ['Two stalled trains still have passengers on board. One emergency crew can reach them before dark.','A rushed restart damaged a transformer. Engineers say the next surge could take out the whole district.','The governors want a guarantee that their districts will get power before the capital.','The mayor who backed you now wants crews sent to the airport district. Your own staff wants them downtown.'][s.a[0]],
 ['Divert the repair crews',[-5,10,9,-4],'Crews stabilize the district. The capital waits.'],
 ['Hire an emergency contractor',[10,-2,7,-14],'Crews arrive quickly. One reporter spots a familiar company logo.'],
 ['Keep the capital first',[14,-13,-7,4],'Federal offices reopen. Outside the capital, angry crowds gather.']),
 s=>s.seed%2?card('Domestic security','The water stops','A pumping station has lost power. Stores are rationing bottled water and a convoy is stuck in traffic.',
 ['Power the pumps',[-7,9,12,-3],'Water flows again. Nearby factories shut down.'],
 ['Open a relief corridor',[3,5,6,-11],'Trucks reach the shelters before dawn.'],
 ['Let the market set prices',[8,-10,-8,9],'Private deliveries arrive, but many families cannot afford them.']):
 card('Secretary of labor','The night shift walks','Line workers refuse another shift in the heat. Their union wants hazard pay and a mandatory rest period.',
 ['Agree to hazard pay',[15,7,4,-13],'Union crews return to the substations.'],
 ['Split the shifts',[5,4,-6,0],'Repairs slow. Crews get their first real break.'],
 ['Order a return to work',[17,-12,-8,3],'The picket line breaks up. Organizers call a march.']),
 s=>card('White House press pool',s.a[1]===1?'The contract leak':'A camera in every shelter',
 s.a[1]===1?'Your energy secretary’s brother owns the contractor. A reporter has the invoice. You are live in ten seconds.':'A video of an unlit emergency shelter is everywhere. Reporters want to know why the executive residence still has power.',
 ['Open the records and apologize',[0,13,-4,-4],'The press obtains the records. An independent inquiry opens.'],
 ['Give the press a restoration deadline',[7,6,4,0],'You promise 70% power by hour 48. The country starts a countdown.'],
 ['End the broadcast',[5,-11,8,5],'The cameras cut out. Unverified clips fill the gap.']),
 s=>card('Foreign minister','A call from Ottawa','Canada can send emergency power across the border. The agreement would tie up your energy exports through winter.',
 ['Sign the winter agreement',[20,4,4,-13],'Canadian power crosses the border. Exporters demand a hearing.'],
 ['Trade spare equipment',[12,-2,-6,3],'The swap works. Domestic repair teams are short on parts.'],
 ['Rely on local utilities',[4,5,-3,8],'Mayors pool their crews. Ottawa withdraws the offer.']),
 s=>card('National weather desk',s.seed%3===0?'A second heat dome':'Storm over the harbor',
 s.seed%3===0?'Air conditioners are pushing the grid toward a second failure. The demand peak is two hours away.':'Lightning hits the harbor just as a fuel shipment comes in. Unloading now puts the port crews at risk.',
 ['Shut down exposed lines',[-9,7,9,4],'The crews get home safely. A district goes dark.'],
 ['Buy backup capacity',[11,1,5,-12],'Extra power keeps the substations running.'],
 ['Keep everything running',[9,-7,-9,2],'The grid holds, barely. Repair crews report injuries.']),
 s=>card('Congressional leadership',s.v[3]<12?'The emergency fund runs dry':'A bill with strings attached','The speaker offers a new relief package in return for oversight of emergency contracts. The opposition wants your energy secretary to testify.',
 ['Accept independent oversight',[0,7,-4,16],'The bill passes. Hearings begin on Monday.'],
 ['Use presidential authority',[13,-10,7,-4],'A court agrees to review the order. Crews start work tonight.'],
 ['Build a bipartisan deal',[5,-2,6,7],'Both parties sign. Neither side gets everything.']),
 s=>card('Mayor Chen',s.a[0]===0?'The last train home':'The last dark district',
 'The city has one working transformer. The rail terminal needs it to bring workers home. The industrial district needs it to reopen factories.',
 ['Reopen commuter rail',[4,6,10,-6],'Commuters reunite with their families.'],
 ['Restart the industrial district',[13,-6,-4,7],'The docks reopen for the morning shift.'],
 ['Rotate power between both',[7,3,2,-3],'Both districts accept a rolling schedule.']),
 s=>card('Chief of staff','Your address to the nation','The emergency ends at dawn. There is time for one final order before the cameras roll. The country will remember whose lights came back first.',
 ['Guarantee power to every clinic',[8,10,-4,-8],'Every emergency ward has a working connection.'],
 ['Restore essential city services',[9,-3,11,-6],'Transit, traffic lights and dispatch centers come back online.'],
 ['Lift restrictions and hand over',[4,3,2,6],'Mayors take charge of the final repairs.'])
 ];
 function add(s,delta){s.v=s.v.map((n,i)=>Math.max(0,Math.min(i===3?99:100,n+delta[i])))}
 function result(seed,actions){
  const s={seed,v:[...initial],a:[],used:false,log:[]};
  if(seed%3===1)add(s,[0,-10,0,8]);
  if(seed%3===2)add(s,[0,0,8,-10]);
  for(const id of actions){
   if(s.end||!Number.isInteger(id)||id<0||id>3)throw Error('Invalid decision');
   const i=s.a.length,c=frames[i](s),before=[...s.v];
   const choice=id===3?['Call in a favor',[9,3,4,0],'Your coalition steps in. You have used your only favor.']:c.choices[id];
   if((id===3&&s.used)||s.v[3]+choice[1][3]<0)throw Error('Unavailable decision');
   if(id===3)s.used=true;
   add(s,choice[1]);s.a.push(id);
   let after='';
   if(i===3&&s.a[0]===1){add(s,[-8,0,0,0]);after='The rushed restart costs another 8 power.'}
   if(i===4&&s.a[1]===1&&s.a[3]!==0){add(s,[0,-9,0,0]);after='The unanswered contract leak costs 9 trust.'}
   if(i===5&&s.seed%3===0){add(s,[-6,0,0,0]);after='Peak demand cost 6 power. '}
   if(i===5&&s.a[3]===1){const ok=s.v[0]>=70;add(s,[0,ok?10:-15,0,0]);after+=ok?'Deadline met. Trust rises by 10.':'You missed the 70% deadline. Trust falls by 15.'}
   if(i===6&&s.a[2]===2){add(s,[0,0,-9,0]);after='Protests over day one cost 9 order.'}
   if(i===7&&s.a[4]===1){add(s,[-6,0,0,0]);after='Missing parts from the equipment swap cost 6 power.'}
   s.log.push({title:c.title,choice:choice[0],report:choice[2],after,delta:s.v.map((v,j)=>v-before[j])});
   if(!s.v[1]||!s.v[2])s.end='Resignation under pressure';
   else if(s.a.length===frames.length)s.end=s.v[0]<80?'Rolling blackouts':s.v[1]<50?'A broken mandate':s.v[2]<50?'An uneasy peace':'The lights come back';
  }
  s.won=!!s.end&&goal.every((v,i)=>s.v[i]>=v);
  s.score=Math.round(s.v[0]*4+s.v[1]*2.5+s.v[2]*2.5+Math.min(100,s.v[3]*2));
  return s;
 }
 const key='worldgame.blackout.1';
 let progress,best=0,warning=false;
 function resume(){
  if(progress)return progress;
  try{
   const data=JSON.parse(localStorage.getItem(key));
   if(data&&Number.isSafeInteger(data.seed)&&Array.isArray(data.a)&&data.a.length<=9){
    best=Number.isInteger(data.best)?data.best:0;progress=result(data.seed,data.a);
   }
  }catch{}
  return progress;
 }
 function persist(s){
  progress=s;if(s.won)best=Math.max(best,s.score);
  try{localStorage.setItem(key,JSON.stringify({seed:s.seed,a:s.a,best}));warning=false}catch{warning=true}
 }
 function city(power,hour){
  let skyline='',night=hour%24!==8;
  for(let i=0;i<36;i++){
   const x=i*29-8,h=35+(i*67%107)+(i%6===0?42:0),y=213-h;
   skyline+='<rect x="'+x+'" y="'+y+'" width="28" height="'+h+'" fill="'+(i%2?'#14283a':'#0b1c2e')+'"/>';
   if(i%5===0)skyline+='<path stroke="#132637" stroke-width="2" d="M'+(x+12)+' '+y+'v-23"/><circle cx="'+(x+12)+'" cy="'+(y-24)+'" r="2" fill="#ff776c"/>';
   for(let j=0;j<h/12-1;j++)for(let k=0;k<3;k++)if((i*37+j*13+k*59)%100<power)
    skyline+='<rect x="'+(x+4+k*8)+'" y="'+(y+j*12+5)+'" width="4" height="6" rx=".6" fill="'+((i+j)%4?'#ffdd99':'#92d9ef')+'"/>';
  }
  return '<svg class="bo-city" aria-hidden="true" viewBox="0 0 1024 245" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="boSky" x2="0" y2="1"><stop stop-color="#071a33"/><stop offset=".8" stop-color="'+(night?'#506184':'#ef9563')+'"/></linearGradient></defs><rect width="1024" height="245" fill="url(#boSky)"/><circle cx="724" cy="78" r="'+(night?26:52)+'" fill="#ffedc2"/>'+skyline+'<path fill="#081421" d="M0 211H1024V245H0Z"/><path stroke="#7592a8" stroke-width="2" fill="none" d="M0 204Q128 204 201 110Q385 291 570 110Q636 201 821 205M0 204H1024M201 235V100M570 235V100"/><path class="bo-road" stroke="#fcca83" stroke-width="2" stroke-dasharray="9 88 3 38" d="M0 201H1024"/></svg>';
 }
 return {result,frames,conditions,keys,goal,city,persist,resume,get best(){return best},get warning(){return warning}};
})();
