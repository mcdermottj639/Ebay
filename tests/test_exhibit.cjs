'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const docs = path.resolve(__dirname, '..', 'docs');
const Selling = require(path.join(docs, 'selling.js'));
const app = require('node:fs').readFileSync(path.join(docs, 'app.js'), 'utf8');
const source = app.slice(app.indexOf('  function exhibitMetricData('),app.indexOf('  function exhibitLedger('));
const metrics = new Function('Selling','exhibitMoney','basisText','mySold','savedDate',source+';return exhibitMetricData;')(
  Selling,String,()=>'',()=>null,String);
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
