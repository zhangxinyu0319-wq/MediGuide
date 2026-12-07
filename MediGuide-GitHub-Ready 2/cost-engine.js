/* MediGuide Singapore cost engine.
   Premium tables below are transcribed from the user's supplied Data.pdf.
   They are historical/indicative source figures, not live quotations; verify
   each age-next-birthday premium and policy version with the insurer.
   No health-condition premium multiplier is applied: underwriting cannot be
   inferred from this questionnaire.
*/
(function(){
'use strict';

const ranges={
'medishield-life':[[1,20,145,190],[21,30,250,310],[31,40,395,525],[41,50,600,705],[51,60,890,1150],[61,70,1380,1740],[71,80,1820,2015]],
'aia-a':[[21,25,550],[26,30,686],[31,35,773],[36,40,843],[41,45,1050],[46,50,1320],[51,55,1780],[56,60,2366],[61,65,3150]],
'aia-b':[[21,25,400],[26,30,499],[31,35,568],[36,40,607],[41,45,716],[46,50,890],[51,55,1180],[56,60,1644],[61,65,2120]],
'ge-p':[[21,25,520],[26,30,640],[31,35,740],[36,40,820],[41,45,1010],[46,50,1280],[51,55,1710],[56,60,2280],[61,65,3020]],
'ge-a':[[21,25,360],[26,30,420],[31,35,480],[36,40,540],[41,45,650],[46,50,810],[51,55,1080],[56,60,1490],[61,65,1980]],
'income-p':[[1,20,310],[21,30,450],[31,35,520],[36,40,600],[41,50,1050],[51,60,1850],[61,65,3100]],
'income-a':[[1,20,220],[21,30,320],[31,35,370],[36,40,420],[41,50,710],[51,60,1180],[61,65,1980]],
'income-b':[[1,20,180],[21,30,270],[31,35,310],[36,40,350],[41,50,580],[51,60,910],[61,65,1420]],
'pru-premier':[[1,20,330],[21,30,480],[31,35,560],[36,40,650],[41,50,1120],[51,60,2050],[61,65,3350]],
'pru-plus':[[1,20,230],[21,30,330],[31,35,380],[36,40,440],[41,50,740],[51,60,1250],[61,65,2080]],
'pru-standard':[[1,20,170],[21,30,260],[31,35,300],[36,40,340],[41,50,560],[51,60,880],[61,65,1380]],
'singlife-1':[[1,20,155,310],[21,30,360,445],[31,40,465,635],[41,50,740,960],[51,60,1400,1870],[61,70,2500,3800]],
'singlife-2':[[1,20,90,180],[21,30,270,370],[31,40,325,400],[41,50,430,560],[51,60,820,1100],[61,70,1900,2500]],
'raffles-private':[[21,30,222,225],[31,40,345,348],[41,50,620,780],[51,60,1180,1550],[61,65,2100,2800]],
'raffles-a':[[21,30,180,200],[31,40,260,290],[41,50,450,530],[51,60,820,980],[61,65,1450,1800]],
'hsbc-a':[[1,20,310,330],[21,30,410,450],[31,35,510,530],[36,40,600,620],[41,50,900,1100],[51,60,1800,2300],[61,65,3290,4453]]
};

const bands={
'0-20':[0,20],'21-30':[21,30],'31-40':[31,40],'41-50':[41,50],
'51-60':[51,60],'61-70':[61,70],'70-80':[70,80],'80-90':[80,90],
'>90':[91,120],'Below 60':[0,59],'60–69':[60,69],'70–79':[70,79],
'80 or above':[80,120]
};

const money=n=>'S$'+Number(n).toLocaleString('en-SG',{maximumFractionDigits:2,minimumFractionDigits:0});

/**
 * Returns source-table premium figures for the selected plan and age band.
 * Age is "age next birthday" where the source schedule uses that convention.
 * The engine never interpolates missing ages or extrapolates beyond the table.
 */
function estimate(planId,age,residency){
 const band=bands[age],rows=ranges[planId];
 if(!rows||!band)return {status:'missing',message:'Choose an age band and a listed plan.'};
 if(planId==='medishield-life'&&residency==='No')
  return {status:'ineligible',message:'MediShield Life is for Singapore citizens and Permanent Residents.'};
 const matching=rows.filter(r=>r[0]<=band[1]&&r[1]>=band[0]);
 if(!matching.length)return {status:'missing',message:'The supplied document has no premium figures for this age band.'};
 const lo=Math.min(...matching.map(r=>r[2]));
 const hi=Math.max(...matching.map(r=>r[3]??r[2]));
 const coveredFrom=Math.min(...matching.map(r=>r[0]));
 const coveredTo=Math.max(...matching.map(r=>r[1]));
 const unquoted=(band[0]===0?1:band[0])<coveredFrom||band[1]>coveredTo;
 return {
  status:unquoted?'partial':'quoted',lo,hi,monthlyLo:lo/12,monthlyHi:hi/12,
  currency:'SGD',frequency:'annual',source:'user-supplied Data.pdf',
  message:unquoted
   ?'Only part of your selected age band has quoted rates in the supplied document. The range is incomplete; no missing ages have been estimated.'
   :'Indicative annual premium transcribed from the user-supplied policy schedule; not a current insurer quotation.',
  rows:matching.map(r=>({age:r[0]+'–'+r[1],lo:r[2],hi:r[3]??r[2]}))
 };
}

/**
 * Simplified single-claim illustration for a flat co-insurance rate.
 * `bill` must already be the eligible amount after policy-specific exclusions,
 * benefit limits and pro-ration. `deductible` is the deductible still unpaid
 * for this policy year. An annual benefit limit is only applied when a
 * remaining limit is explicitly supplied; the app intentionally does not
 * infer it from a plan's headline annual limit.
 */
function scenario(bill,deductible,coinsurance,remainingBenefitLimit){
 if(!Number.isFinite(bill)||bill<0||!Number.isFinite(deductible)||deductible<0||
    !Number.isFinite(coinsurance)||coinsurance<0||coinsurance>1||
    (remainingBenefitLimit!==undefined&&(!Number.isFinite(remainingBenefitLimit)||remainingBenefitLimit<0)))return null;
 const deductibleApplied=Math.min(bill,deductible);
 const afterDeductible=Math.max(0,bill-deductibleApplied);
 const theoreticalInsurer=afterDeductible*(1-coinsurance);
 const paid=remainingBenefitLimit===undefined?theoreticalInsurer:Math.min(theoreticalInsurer,remainingBenefitLimit);
 return {
  eligibleBill:bill,deductibleApplied,afterDeductible,
  coinsuranceRate:coinsurance,insurerPayment:paid,paid,
  patient:bill-paid,patientShare:bill-paid,
  remainingBenefitLimit:remainingBenefitLimit===undefined?null:remainingBenefitLimit,
  note:'Simplified single-claim arithmetic only; not a policy quotation or integrated MediShield Life/IP claim calculation.'
 };
}

/**
 * MediShield Life co-insurance illustration for a claimable amount AFTER
 * MOH benefit limits and pro-ration have been applied. `priorClaimable` is
 * claimable amount already accumulated in the same policy year. The
 * deductible parameter is the amount still unpaid in that policy year.
 * This does not calculate the claimable amount or the PR/ward pro-ration.
 */
function medishieldLifeScenario(claimableBill,deductibleRemaining,priorClaimable=0){
 if(!Number.isFinite(claimableBill)||claimableBill<0||
    !Number.isFinite(deductibleRemaining)||deductibleRemaining<0||
    !Number.isFinite(priorClaimable)||priorClaimable<0)return null;
 const deductibleApplied=Math.min(claimableBill,deductibleRemaining);
 let remaining=claimableBill-deductibleApplied;
 let cursor=priorClaimable+deductibleApplied;
 let coinsurance=0;
 const tiers=[
  {upTo:5000,rate:.10},
  {upTo:10000,rate:.05},
  {upTo:Infinity,rate:.03}
 ];
 for(const tier of tiers){
  if(remaining<=0)break;
  const capacity=Math.max(0,tier.upTo-cursor);
  const slice=Math.min(remaining,capacity);
  coinsurance+=slice*tier.rate;
  remaining-=slice;
  cursor+=slice;
 }
 const insurerPayment=Math.max(0,claimableBill-deductibleApplied-coinsurance);
 return {
  claimableBill,deductibleApplied,coinsurance,insurerPayment,
  patient:deductibleApplied+coinsurance,
  priorClaimable,
  note:'Illustration only. The claimable amount must first be determined under current MOH limits and applicable pro-ration; claim accumulation and policy-year rules must be checked.'
 };
}

const riderRules={
 effectiveFrom:'2026-04-01',
 newRiders:{
  minimumDeductibleCovered:false,
  minimumCopaymentRate:0.05,
  minimumAnnualCopaymentCap:6000,
  capExcludesDeductible:true,
  capConditions:'Eligible panel or pre-authorised claims; confirm insurer wording.'
 },
 warning:'Do not apply these new-rider rules automatically to legacy riders or every policy. Confirm rider purchase/issue date and the insurer contract.'
};

window.MG_COST={estimate,scenario,medishieldLifeScenario,money,ranges,bands,riderRules};
})();