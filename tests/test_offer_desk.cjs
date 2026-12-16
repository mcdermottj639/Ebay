'use strict';
// UI helpers are inside the app's closure. Exercise them against generated
// records and the shipped planner without a DOM, network or owner data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const docs = path.resolve(__dirname,'..','docs');
const Selling = require(path.join(docs,'selling.js'));
const source = fs.readFileSync(path.join(docs,'app.js'),'utf8');
const helpers = source.slice(source.indexOf('  function deskFloor('),source.indexOf('  function offerDesk('));
const fees = {shipping:8,supplies:2,feeRate:13.25,orderFee:0.4,promotion:2,buyerTax:8,feeThreshold:7500,feeRateAbove:2.35};
const workspace = {plans:{}};
const {deskMath,deskRecords,deskStart} = new Function('Selling','workspace','defaultOfferAssumptions',
  helpers+';return {deskMath,deskRecords,deskStart};')(Selling,workspace,()=>({...fees}));
const card = {sku:'FIXTURE',listed:true,cost:71,asking_price:178,owner_listing:{status:'listed',asking_price:224,
  events:[{type:'offer_received',occurred_at:'2024-11-09T13:45:00-05:00',price:142},
    {type:'offer_received',occurred_at:'2024-11-12T10:15:00-05:00',price:170}]}};

test('archived offers use their own source and the existing planner, with no mutation',()=>{
  const before=JSON.stringify(card);
  for(const offer of Selling.emailOffers(card)){
    const t=deskStart(card,offer,null);
    assert.equal(t.price,Selling.builtPlan(card,fees,offer.at).counter);
    t.price=189.35;
    const result=deskMath(card,t,offer.amount);
    assert.equal(result.original.profit,Selling.lotQuote([card],{...fees,price:offer.amount}).profit);
    assert.equal(result.trial.proceeds,Selling.lotQuote([card],{...fees,price:t.price}).proceeds);
  }
  assert.equal(JSON.stringify(card),before);
});
test('floor price is the first cent that clears costs, including above the fee threshold',()=>{
  for (const cost of [0,107.33,6944.44,9280.76]){
    const t=deskStart(card,null,null);t.basis=cost;
    const price=deskMath(card,t,null).breakEven;
    const net=p=>Selling.lotQuote([card],{...fees,price:p}).proceeds;
    assert.ok(net(price)>=cost && net(Selling.round(price-.01))<cost);
  }
});
test('missing cost, incomplete private assumptions and sold records stay separate',()=>{
  const unknown={...card,cost:null},t=deskStart(unknown,null,null);
  const quote=deskMath(unknown,t,null);
  assert.equal(quote.trial.profit,null);
  assert.equal(quote.breakEven,null);
  assert.ok(quote.trial.proceeds>0);
  workspace.plans[card.sku]={offer:{amount:172,assumptions:{...fees,feeThreshold:null}}};
  const before=JSON.stringify(workspace);
  const rows=deskRecords([card,{...card,sku:'SOLD',sold:true}]);
  assert.equal(rows.length,1);
  const saved=rows[0].local,trial=deskStart(card,null,saved);
  assert.equal(deskMath(card,trial,saved.amount).trial.proceeds,null);
  trial.fees.feeThreshold=fees.feeThreshold;
  assert.ok(deskMath(card,trial,saved.amount).trial.proceeds>0);
  assert.equal(JSON.stringify(workspace),before);
});

