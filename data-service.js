
const IPA_FREE_MAX_DAYS=3;
function ipaFreeGuard(trip){
 if(String(trip?.plan||'').toLowerCase()!=='free')return;
 if((trip.stages||[]).length>1 || new Set((trip.stages||[]).map(x=>String(x.country||'').trim().toLowerCase()).filter(Boolean)).size>1)throw new Error('Free: somente um país e uma cidade.');
 if((trip.itinerary||[]).length>IPA_FREE_MAX_DAYS)throw new Error('Free: limite de três dias de roteiro.');
}
const IPA_PLAN_PRESETS = {
  Free:{itinerary:true,documents:true,luggage:true,checkin:true,preboardingSupport:true,bookingSupport:true,exchange:false,concierge:false,payments:false,community:true,live:true,album:true,movie:true,passport:true,groupManagement:false},
  Explore:{
    itinerary:true, documents:false, luggage:false, checkin:false,
    preboardingSupport:false, bookingSupport:false, exchange:false, concierge:false,
    payments:true, community:false, live:false,
    album:true, movie:true, passport:false, groupManagement:false
  },
  Signature:{
    itinerary:true, documents:true, luggage:true, checkin:true,
    preboardingSupport:true, bookingSupport:true, exchange:false, concierge:false,
    payments:true, community:false, live:false,
    album:true, movie:true, passport:false, groupManagement:false
  },
  Elite:{
    itinerary:true, documents:true, luggage:true, checkin:true,
    preboardingSupport:true, bookingSupport:true, exchange:true, concierge:true,
    payments:true, community:true, live:true,
    album:true, movie:true, passport:true, groupManagement:false
  },
  Groups:{
    itinerary:true, documents:true, luggage:true, checkin:true,
    preboardingSupport:true, bookingSupport:true, exchange:false, concierge:false,
    payments:true, community:true, live:true,
    album:true, movie:true, passport:true, groupManagement:true
  }
};
function ipaPlanModules(plan){
  return {...(IPA_PLAN_PRESETS[plan]||IPA_PLAN_PRESETS.Explore)};
}

const IPA_DEFAULT_DATA = {
  instagramFollowers:26000,
  client:{id:"",name:"",plan:"",trip:""},
  experiences:[],
  plans:{
    Free:["Uma cidade em um país","Até três dias de roteiro","Mapas, GPS e Explorar","Entre no Clima e Spotify","Álbum e memórias","Mochilito demonstrativo"],
    Explore:["Roteiros configurados","Acesso ao app","Diário da viagem","Álbum e filme","Passaporte e selos","Comunidade Indo por Aí"],
    Signature:["Tudo do Explore","Suporte pré-embarque","Compra de passagens","Reserva de hotéis","Planejamento personalizado","Benefícios exclusivos"],
    Elite:["Tudo do Signature","Concierge durante a viagem","Suporte em tempo real","Experiências premium","Live e grupo","Acesso full à plataforma"],
    Groups:["Experiência para grandes grupos","Avisos do guia","Lista de presença","Subgrupos","Live","Álbum e filme compartilhados","Gestão de grupos"]
  },
  placeCatalog:[],
  hotelCatalog:[],
  travelLeads:[],
  benefits:[],
  exchange:{requestedEuro:0,buyRate:0,sellRate:0,status:"",partner:""},
  prep:{purchase:[],documents:[],checkin:[],luggage:[]},
  clients:[],
  trips:[],
  itineraryTemplates:[],
  paymentPlans:[],
  recommendations:[],
  tripDocuments:[],
  memories:[],
  journeyPlaces:{},
  conciergeRequests:[],
  payments:[],
  visitReviews:{},
  ratings:{}
};
function clone(x){return JSON.parse(JSON.stringify(x))}
function readData(){
 try{
   const s=localStorage.getItem("ipa-v2-demo-db");
   if(!s)return clone(IPA_DEFAULT_DATA);
   const saved=JSON.parse(s);
   const defaults=clone(IPA_DEFAULT_DATA);
   return {
     ...defaults,
     ...saved,
     client:{...defaults.client,...(saved.client||{})},
     plans:{...defaults.plans,...(saved.plans||{})},
     exchange:{...defaults.exchange,...(saved.exchange||{})},
     prep:{...defaults.prep,...(saved.prep||{})},
     benefits:Array.isArray(saved.benefits)?saved.benefits:defaults.benefits,
     payments:Array.isArray(saved.payments)?saved.payments:defaults.payments,
     visitReviews:{...defaults.visitReviews,...(saved.visitReviews||{})},
     ratings:{...defaults.ratings,...(saved.ratings||{})},
     clients:Array.isArray(saved.clients)&&saved.clients.length?saved.clients:defaults.clients,
     trips:Array.isArray(saved.trips)&&saved.trips.length?saved.trips:defaults.trips,
     itineraryTemplates:Array.isArray(saved.itineraryTemplates)&&saved.itineraryTemplates.length?saved.itineraryTemplates:defaults.itineraryTemplates
   };
 }catch(e){return clone(IPA_DEFAULT_DATA)}
}
function writeData(d,source="local"){
 localStorage.setItem("ipa-v2-demo-db",JSON.stringify(d));
 window.dispatchEvent(new CustomEvent("ipa-data-updated",{detail:{data:d,source}}));
}
window.IPAData={
 getAll(){return readData()},
 reset(){writeData(clone(IPA_DEFAULT_DATA))},
 updateClient(p){const d=readData();d.client={...d.client,...p};writeData(d)},
 saveExperiences(items){const d=readData();d.experiences=(items||[]).map(x=>({...x}));writeData(d);},
 setInstagramFollowers(count){const d=readData();d.instagramFollowers=Math.max(0,Math.floor(Number(count)||0));writeData(d);},
 setBenefit(id,en){const d=readData();const b=d.benefits.find(x=>x.id===id);if(b)b.enabled=en;writeData(d)},
 updateExchange(p){const d=readData();d.exchange={...d.exchange,...p};writeData(d)},
 togglePrep(section,index){const d=readData();if(d.prep[section]?.[index])d.prep[section][index].done=!d.prep[section][index].done;writeData(d)},
 saveVisitReview(id,patch){const d=readData();if(!d.visitReviews)d.visitReviews={};d.visitReviews[id]={...(d.visitReviews[id]||{visited:false,stars:0,note:""}),...patch};writeData(d);return d.visitReviews[id]},
 addRating(id,stars,tip){const d=readData();const r=d.ratings[id];if(!r)return;const total=r.score*r.count+stars;r.count+=1;r.score=Math.round((total/r.count)*10)/10;if(tip)r.tips.unshift(tip);writeData(d)},
 saveJourneyPlace(tripId,dayNo,placeId,patch){const d=readData();d.journeyPlaces=d.journeyPlaces||{};const k=[tripId,dayNo,placeId].join(":");d.journeyPlaces[k]={...(d.journeyPlaces[k]||{}),...patch,updatedAt:new Date().toISOString(),pendingSync:true};writeData(d);return d.journeyPlaces[k]},
 markJourneyPlaceSynced(tripId,dayNo,placeId,updatedAt){const d=readData(),k=[tripId,dayNo,placeId].join(":");const row=d.journeyPlaces?.[k];if(row&&row.updatedAt===updatedAt){row.pendingSync=false;writeData(d);return true;}return false},
 addMemory(memory){const d=readData();d.memories=d.memories||[];memory.id=memory.id||("mem-"+Date.now()+"-"+Math.random().toString(36).slice(2,6));memory.createdAt=memory.createdAt||new Date().toISOString();d.memories.unshift(memory);writeData(d);return memory},
 createConciergeRequest(req){const d=readData();d.conciergeRequests=d.conciergeRequests||[];req.id=req.id||("conc-"+Date.now());req.status=req.status||"Enviado";req.createdAt=new Date().toISOString();d.conciergeRequests.unshift(req);writeData(d);return req},
 addRecommendation(rec){const d=readData();d.recommendations=d.recommendations||[];rec.id=rec.id||("rec-"+Date.now());rec.createdAt=new Date().toISOString();d.recommendations.unshift(rec);writeData(d);return rec},
 addCatalogPlace(place){const d=readData();d.placeCatalog=d.placeCatalog||[];place.id=place.id||("catalog-"+Date.now());place.createdAt=place.createdAt||new Date().toISOString();place.updatedAt=new Date().toISOString();d.placeCatalog.unshift(place);writeData(d);return place},
 updateCatalogPlace(id,patch){const d=readData();d.placeCatalog=d.placeCatalog||[];const place=d.placeCatalog.find(x=>x.id===id);if(place)Object.assign(place,patch,{updatedAt:new Date().toISOString()});writeData(d);return place},
 removeCatalogPlace(id){const d=readData();d.placeCatalog=(d.placeCatalog||[]).filter(x=>x.id!==id);writeData(d);return true},
 addHotel(hotel){const d=readData();d.hotelCatalog=d.hotelCatalog||[];hotel.id=hotel.id||("hotel-"+Date.now());hotel.createdAt=hotel.createdAt||new Date().toISOString();hotel.updatedAt=new Date().toISOString();d.hotelCatalog.unshift(hotel);writeData(d);return hotel},
 updateHotel(id,patch){const d=readData();d.hotelCatalog=d.hotelCatalog||[];const h=d.hotelCatalog.find(x=>x.id===id);if(h)Object.assign(h,patch,{updatedAt:new Date().toISOString()});writeData(d);return h},
 removeHotel(id){const d=readData();d.hotelCatalog=(d.hotelCatalog||[]).filter(x=>x.id!==id);writeData(d);return true},
 addTravelLead(lead){const d=readData();d.travelLeads=d.travelLeads||[];lead.id=lead.id||("lead-"+Date.now());lead.createdAt=new Date().toISOString();d.travelLeads.unshift(lead);writeData(d);return lead},
 updateTravelLead(id,patch){const d=readData();d.travelLeads=d.travelLeads||[];const lead=d.travelLeads.find(x=>x.id===id);if(lead)Object.assign(lead,patch,{updatedAt:new Date().toISOString()});writeData(d);return lead},
 createPaymentPlan(plan){const d=readData();d.paymentPlans=d.paymentPlans||[];plan.id=plan.id||("plan-"+Date.now());plan.installments=Math.max(1,Number(plan.installments)||1);plan.createdAt=new Date().toISOString();d.paymentPlans.unshift(plan);const total=Number(plan.totalAmount)||0;const base=Math.floor((total/plan.installments)*100)/100;const start=new Date((plan.firstDueDate||new Date().toISOString().slice(0,10))+"T12:00:00");for(let i=1;i<=plan.installments;i++){const due=new Date(start);due.setMonth(start.getMonth()+i-1);const amount=i===plan.installments?Math.round((total-base*(plan.installments-1))*100)/100:base;d.payments.unshift({id:"pay-"+Date.now()+"-"+i,paymentPlanId:plan.id,installmentNumber:i,installmentTotal:plan.installments,clientId:plan.clientId,clientName:plan.clientName,tripId:plan.tripId,trip:plan.trip,title:`${i}ª parcela · ${plan.title||"Viagem"}`,description:plan.description||"",amount,dueDate:due.toISOString().slice(0,10),methods:plan.methods||["PIX"],status:"Pendente",createdAt:new Date().toISOString().slice(0,10),paidAt:null})}writeData(d);return plan},
 updateTripDocumentCountry(id,country){const d=readData();const x=(d.tripDocuments||[]).find(y=>y.id===id);if(x)x.country=country;writeData(d);return x},
 removeTripDocument(id){const d=readData();d.tripDocuments=(d.tripDocuments||[]).filter(x=>x.id!==id);writeData(d);return true},
 addTripDocument(docu){const d=readData();d.tripDocuments=d.tripDocuments||[];docu.id=docu.id||("doc-"+Date.now());docu.createdAt=new Date().toISOString();d.tripDocuments.unshift(docu);writeData(d);return docu},
 createPayment(payment){const d=readData();payment.id=payment.id||("pay-"+Date.now());payment.status=payment.status||"Pendente";payment.createdAt=new Date().toISOString().slice(0,10);payment.paidAt=null;d.payments.unshift(payment);writeData(d);return payment},
 updatePayment(id,patch){const d=readData();const p=d.payments.find(x=>x.id===id);if(p)Object.assign(p,patch);writeData(d);return p},
 createClient(client){const d=readData();client.id=client.id||("cli-"+Date.now());client.status=client.status||"Ativo";d.clients=d.clients||[];d.clients.push(client);writeData(d);return client},
 removeClient(id){const d=readData();d.clients=(d.clients||[]).filter(c=>String(c.id)!==String(id));writeData(d);return true},
 updateClientById(id,patch){const d=readData();const c=(d.clients||[]).find(x=>x.id===id);if(c)Object.assign(c,patch);writeData(d);return c},
 createTrip(trip){const d=readData();ipaFreeGuard(trip);if(trip.plan==='Free'&&(d.trips||[]).some(x=>x.clientId===trip.clientId&&x.plan==='Free'))throw new Error('Este cliente já possui uma viagem Free.');trip.id=trip.id||("trip-"+Date.now());trip.status=trip.status||"Em preparação";trip.published=false;trip.country=trip.country||"";trip.plan=trip.plan||"Explore";trip.modules=trip.modules||ipaPlanModules(trip.plan);trip.itinerary=trip.itinerary||[];trip.stages=Array.isArray(trip.stages)?trip.stages:[];if(!trip.stages.length&&trip.destination){trip.stages=[{id:"stage-"+Date.now(),destination:trip.destination,country:trip.country||"",startDate:trip.startDate||"",endDate:trip.endDate||"",order:1}]};d.trips=d.trips||[];d.trips.push(trip);writeData(d);return trip},
 applyPlanPreset(id,plan){const d=readData();const t=(d.trips||[]).find(x=>x.id===id);if(!t)return null;ipaFreeGuard({...t,plan});if(plan==='Free'&&(d.trips||[]).some(x=>x.id!==id&&x.clientId===t.clientId&&x.plan==='Free'))throw new Error('Este cliente já possui uma viagem Free.');t.plan=plan;t.modules=ipaPlanModules(plan);writeData(d);return t},
 removeTrip(id){const d=readData();d.trips=(d.trips||[]).filter(t=>t.id!==id);writeData(d);return true},
 updateTripItineraryFastLocal(id,itinerary){const d=readData();const t=(d.trips||[]).find(x=>String(x.id)===String(id));if(!t)return null;ipaFreeGuard({...t,itinerary});t.itinerary=itinerary;writeData(d,'route-fast');return t},
 updateTrip(id,patch){const d=readData();const t=(d.trips||[]).find(x=>x.id===id);if(t){ipaFreeGuard({...t,...patch});Object.assign(t,patch);}writeData(d);return t},
 toggleTripModule(tripId,module,enabled){const d=readData();const t=(d.trips||[]).find(x=>x.id===tripId);if(t){t.modules=t.modules||{};t.modules[module]=enabled}writeData(d);return t},
 publishTrip(id,published=true){return this.updateTrip(id,{published,status:published?"Publicado":"Em preparação"})},
 applyTemplate(tripId,templateId){const d=readData();const t=(d.trips||[]).find(x=>x.id===tripId);const tpl=(d.itineraryTemplates||[]).find(x=>x.id===templateId);if(t&&tpl){t.templateId=templateId;t.itinerary=t.itinerary?.length?t.itinerary:[
   {day:1,title:"Chegada e ambientação",places:["Check-in","Passeio de boas-vindas"]},
   {day:2,title:"Centro histórico",places:["Principais atrações","Experiência local"]},
   {day:3,title:"Gastronomia e cultura",places:["Mercado local","Restaurante recomendado"]}
 ]}writeData(d);return t},
 addItineraryDay(tripId,dayData){const d=readData();const t=(d.trips||[]).find(x=>x.id===tripId);if(!t)return null;if(t.plan==='Free'&&(t.itinerary||[]).length>=3)throw new Error('Free: o roteiro permite somente três dias.');t.itinerary=t.itinerary||[];const next=Math.max(0,...t.itinerary.map(x=>Number(x.day)||0))+1;t.itinerary.push({day:dayData.day||next,title:dayData.title||("Dia "+next),date:dayData.date||"",country:dayData.country||"",places:[]});writeData(d);return t},
 addItineraryPlace(tripId,dayNumber,place){const d=readData();const t=(d.trips||[]).find(x=>x.id===tripId);if(!t)return null;t.itinerary=t.itinerary||[];let day=t.itinerary.find(x=>Number(x.day)===Number(dayNumber));if(!day){day={day:Number(dayNumber),title:"Dia "+dayNumber,date:"",places:[]};t.itinerary.push(day)}day.places=day.places||[];day.places.push({...place,id:place.id&&String(place.id).startsWith('place-')?place.id:("place-"+Date.now()+"-"+Math.random().toString(36).slice(2,6)),name:place.name||"Novo local",address:place.address||"",time:place.time||"",note:place.note||"",placeId:place.placeId||"",mapsUrl:place.mapsUrl||"",category:place.category||"Atração",smartTip:place.smartTip||place.tip||"",networkRecommended:!!place.networkRecommended});writeData(d);return t},
 createItineraryTemplate(template){const d=readData();template.id=template.id||("tpl-"+Date.now());template.days=Number(template.days)||1;template.itinerary=template.itinerary||[];d.itineraryTemplates=d.itineraryTemplates||[];d.itineraryTemplates.push(template);writeData(d);return template},
 markPaymentPaid(id){const d=readData();const p=d.payments.find(x=>x.id===id);if(p){p.status="Pago";p.paidAt=new Date().toISOString().slice(0,10)}writeData(d);return p},
 replaceFromCloud(cloudData){
  // Beta 6.29.5: Firestore is authoritative. Never merge stale operational
  // browser data back into an intentionally empty cloud state.
  const defaults=clone(IPA_DEFAULT_DATA);
  const incoming=cloudData||{};
  const clean={
    ...defaults,
    ...incoming,
    client:{...defaults.client,...(incoming.client||{})},
    plans:{...defaults.plans,...(incoming.plans||{})},
    exchange:{...defaults.exchange,...(incoming.exchange||{})},
    prep:{...defaults.prep,...(incoming.prep||{})},
    clients:Array.isArray(incoming.clients)?incoming.clients:[],
    trips:Array.isArray(incoming.trips)?incoming.trips:[],
    payments:Array.isArray(incoming.payments)?incoming.payments:[],
    paymentPlans:Array.isArray(incoming.paymentPlans)?incoming.paymentPlans:[],
    travelLeads:Array.isArray(incoming.travelLeads)?incoming.travelLeads:[],
    tripDocuments:Array.isArray(incoming.tripDocuments)?incoming.tripDocuments:[],
    // Preserve locally cached memories for this same client and these trips.
    // A failed cloud read must never erase the only copy on this device.
    memories:(()=>{
      const cloud=Array.isArray(incoming.memories)?incoming.memories:[];
      const ids=new Set((incoming.trips||[]).map(t=>String(t.id)));
      const clientId=String(incoming.activeClientId||incoming.client?.id||"");
      const local=readData().memories||[];
      const scoped=local.filter(m=>ids.has(String(m.tripId)) && (!m.clientId||String(m.clientId)===clientId));
      const merged=new Map(scoped.filter(m=>m.id).map(m=>[String(m.id),m]));
      cloud.forEach(m=>{if(m.id)merged.set(String(m.id),m)});
      return [...merged.values()].sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
    })(),
    journeyPlaces:(()=>{
      // Só reaproveitar dados locais quando pertencem à mesma conta/viagem;
      // dados confirmados no servidor têm precedência sobre o cache.
      const cid=String(incoming.activeClientId||incoming.client?.id||'');
      const previousCid=localStorage.getItem('ipa-active-client-id')||'';
      const old=previousCid===cid ? (readData().journeyPlaces||{}) : {};
      const validIds=new Set((incoming.trips||[]).map(t=>String(t.id)));
      const safe=Object.fromEntries(Object.entries(old).filter(([k])=>validIds.has(k.split(':')[0])));
      const remote=incoming.journeyPlaces||{};
      // Gravações ainda não confirmadas não são descartadas por um refresh.
      const pending=Object.fromEntries(Object.entries(safe).filter(([,v])=>v?.pendingSync===true));
      return {...safe,...remote,...pending};
    })(),
    recommendations:Array.isArray(incoming.recommendations)?incoming.recommendations:[],
    conciergeRequests:Array.isArray(incoming.conciergeRequests)?incoming.conciergeRequests:[],
    benefits:Array.isArray(incoming.benefits)?incoming.benefits:[],
    itineraryTemplates:Array.isArray(incoming.itineraryTemplates)?incoming.itineraryTemplates:[],
    placeCatalog:Array.isArray(incoming.placeCatalog)?incoming.placeCatalog:[],
    hotelCatalog:Array.isArray(incoming.hotelCatalog)?incoming.hotelCatalog:[]
  };
  writeData(clean,"cloud");
  return clean
}
};
