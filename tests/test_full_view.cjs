'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const docs=path.resolve(__dirname,'..','docs');
const Selling=require(path.join(docs,'selling.js'));
const source=fs.readFileSync(path.join(docs,'app.js'),'utf8');
const pick=(start,end)=>source.slice(source.indexOf('  function '+start+'('),source.indexOf('  function '+end+'('));
const {screenLayout,cardTrial}=new Function('Selling',
  pick('preferredLayout','chooseLayout')+pick('cardTrial','cardCalculator')+
  ';return {screenLayout,cardTrial};')(Selling);
const policy={fee_rate:.13,per_order_fee:.4,resale_buyer_tax_rate:.08,supplies:2,outbound_shipping:8,
  outbound_shipping_premium:16,fee_rate_above:.025,fee_threshold:7500};
const c={sku:'TEST-RECORD',cost:84,asking_price:128,owner_listing:{status:'listed',asking_price:149},
         sale_costs:{fees:7,label:2}};

test('Full replaces automatic Book at unfolded widths, retaining explicit preferences',()=>{
  for (const width of [680,744,820,951,1079,1280]) {
    for(const mode of [undefined,'auto','full','unrecognized'])assert.equal(screenLayout(width,mode),'full');
    for(const mode of ['book','stack','phone'])assert.equal(screenLayout(width,mode),mode);
  }
  for(const mode of ['full','auto','book','stack'])assert.equal(screenLayout(390,mode),'phone');
});
test('Card trials use the normal selling calculation without past transaction fees or mutation',()=>{
  const before=JSON.stringify({c,policy});
  for (const price of [1,84,128.23,149,500,500.01,8200]) {
    const q=cardTrial(c,price,policy);
    const actual=Selling.saleBreakdown({sku:c.sku,cost:c.cost,sold:true,sold_price:price},policy);
    assert.equal(q.net,actual.net);
    assert.equal(q.proceeds,Selling.round(actual.net+c.cost));
    assert.equal(q.label,price>500?16:8);
    assert.equal(q.feesReal,false);
    assert.equal(q.labelReal,false);
  }
  assert.equal(cardTrial(c,149,policy,'11.5').net,cardTrial(c,149,{...policy,fee_rate:.115}).net);
  assert.equal(JSON.stringify({c,policy}),before);
});
test('Trial preserves missing, zero, invalid and sold values',()=>{
  assert.equal(cardTrial({...c,cost:null},149,policy).net,null);
  const zero=cardTrial({...c,cost:0},149,policy);
  assert.equal(zero.net,zero.proceeds);
  assert.equal(cardTrial({...c,sold:true},149,policy),null);
  assert.equal(cardTrial(c,149,null),null);
  assert.equal(cardTrial(c,149,{}),null);
  for(const amount of ['',null,0,-5,'2.001','NaN','1e21']) assert.equal(cardTrial(c,amount,policy),null);
  for(const fee of ['',null,'-1','100'])assert.equal(cardTrial(c,190,policy,fee),null);
  assert.ok(cardTrial(c,20,policy).net<0);
});
test('Every local script, stylesheet and manifest uses the active offline shell',()=>{
  const read=f=>fs.readFileSync(path.join(docs,f),'utf8');
  const worker=read('sw.js');
  const version=source.match(/APP_VERSION = "v(\d+)"/)[1];
  assert.ok(worker.includes('card-vault-v'+version+'"'));
  for (const file of ['index.html','manifest.webmanifest']) {
    const refs=[...read(file).matchAll(/"(\.\/[^"]+\?v=(\d+))"/g)];
    assert.ok(refs.length>0);
    for(const [,url,ver] of refs){
      assert.equal(ver,version);
      assert.ok(worker.includes('"'+url+'"'));
    }
  }
});
