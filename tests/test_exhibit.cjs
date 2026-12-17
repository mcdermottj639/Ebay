'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const docs = path.resolve(__dirname, '..', 'docs');
const Selling = require(path.join(docs, 'selling.js'));
const app = require('node:fs').readFileSync(path.join(docs, 'app.js'), 'utf8');
test('The tracked Pages catalog and app ship the same release marker', () => {
  const data = JSON.parse(require('node:fs').readFileSync(path.join(docs, 'data.json'), 'utf8'));
  assert.equal(data.app_version, app.match(/var APP_VERSION = "([^"]+)"/)[1]);
});
const source = app.slice(app.indexOf('  function exhibitMetricData('),app.indexOf('  function exhibitLedger('));
const metrics = new Function('Selling','exhibitMoney','basisText','mySold','savedDate',source+';return exhibitMetricData;')(
  Selling,String,()=>'',()=>null,String);
const playerSource = app.slice(app.indexOf('  function exhibitPlayerData('),app.indexOf('  function exhibitStage('));
const playerData = new Function('Selling',playerSource+';return exhibitPlayerData;')(Selling);
const policy = {fee_rate:.1325,per_order_fee:.4,resale_buyer_tax_rate:.08,supplies:2,outbound_shipping:8,outbound_shipping_premium:16};
const held = {sku:'TEST-1',asking_price:100,cost:99,owner_listing:{status:'listed',asking_price:178}};
const sale = {sku:'TEST-2',sold:true,sold_price:200,cost:55,sale_costs:{fees:22.73,label:7.50}};

test('Today separates reported sales, asking prices, proceeds and profits', () => {
  const items = [held,sale,{sku:'MERCH-TEST',sold:'yes',cost:37,sold_price:501}];
  const before = JSON.stringify(items);
  const m = metrics(items,policy), split = Selling.moneySplit(items,policy);
  assert.equal(m.ask.value,178);
  assert.equal(m.cost.value,99);
  assert.equal(m.vault.value,100);
  assert.equal(m.sales.value,701);
  assert.equal(m.profit.value,split.net);
  assert.equal(m.proceeds.value,Selling.round(split.net+split.paid));
  assert.match(m.profit.rows[0].note,/recorded fees.*recorded label/);
  assert.equal(m.net.value,-23.71);
  assert.equal(m.loss.value,m.net.value);
  assert.equal(m.loss.rows[0].card,held);
  assert.equal(JSON.stringify(items),before);
});
test('Unknown cost, absent reference and empty totals stay distinct from zero', () => {
  const m = metrics([held,{sku:'TEST-3',asking_price:300},{sku:'TEST-4',cost:50},sale,{...sale,sku:'TEST-5',cost:null}],policy);
  assert.equal(m.vault.value,400);
  assert.equal(m.vault.sub,'2 of 3 valued');
  assert.equal(m.net.sub,'Net · 1 of 3');
  assert.equal(m.cost.value,149);
  assert.equal(m.profit.value,null);
  assert.equal(m.profit.rows[1].value,null);
  assert.equal(m.sales.value,400);
  assert.equal(m.proceeds.value,335.54);
  for (const metric of Object.values(metrics([],policy))) assert.equal(metric.value,null);
});
test('Missing expense policy or incomplete sale records cannot produce a false total', () => {
  const m = metrics([held,sale],{});
  assert.equal(m.net.value,null);
  assert.equal(m.profit.value,null);
  assert.equal(m.sales.value,200);
  const partial = metrics([sale,{...sale,sku:'TEST-6',sold_price:''}],policy);
  assert.equal(partial.sales.value,null);
  assert.equal(partial.profit.value,null);
  assert.equal(partial.proceeds.value,null);
});
test('Clubhouse profiles total exact held player records without inventing unknown value', () => {
  const rows = [
    {sku:'CJ-1',player:'CJ Stroud',asking_price:118,cost:50,owner_listing:{status:'listed',asking_price:150},image:'img/cj-1.jpg'},
    {sku:'CJ-2',player:'CJ Stroud',asking_price:34,cost:null},
    {sku:'CJ-3',player:'CJ Stroud',cost:20},
    {sku:'CJ-SOLD',player:'CJ Stroud',sold:true,sold_price:200},
    {sku:'CJ-MERCH',player:'CJ Stroud',is_merch:true,asking_price:500},
    {sku:'OTHER',player:'C.J. Stroud',asking_price:999}
  ];
  const before = JSON.stringify(rows), profile = playerData(rows[0],rows);
  assert.equal(profile.count,3);
  assert.equal(profile.value,152);
  assert.equal(profile.valued,2);
  assert.equal(profile.listed,1);
  assert.deepEqual(profile.rows.map(c=>c.sku),['CJ-1','CJ-2','CJ-3']);
  assert.equal(JSON.stringify(rows),before);
});
test('Clubhouse profiles keep an entirely unknown player total unavailable', () => {
  const card={sku:'U-1',player:'Unknown Player',cost:10};
  assert.deepEqual(playerData(card,[card]),{rows:[card],count:1,value:null,valued:0,listed:0});
});
