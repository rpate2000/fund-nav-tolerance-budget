import fs from 'node:fs/promises';
import path from 'node:path';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
const root=process.argv[2]||process.cwd();
const raw=JSON.parse(await fs.readFile(path.join(root,'sample.json'),'utf8'));
const w=Workbook.create({defaultFont:'Calibri'});
const [out,driver,build,source,check]=['Decision','Policy','Build','Marks','Checks'].map(n=>w.worksheets.add(n));
const title=(s,t,cols)=>{s.getRange('B2').values=[[t]];s.getRange('B2').format.font.size=14;s.getRange('B2:'+cols+'2').format.fill='#5B2633';s.getRange('B2:'+cols+'2').format.font.color='#FFFFFF';s.getRange('A:A').format.columnWidth=22;};
const vs=(s,a,v)=>s.getRange(a).values=v;
const fsx=(s,a,v)=>s.getRange(a).formulas=v;
title(out,'NAV release decision','D');title(driver,'Tolerance policy','D');title(build,'Fund-day control build','J');title(source,'Synthetic mark evidence','H');title(check,'Independent reconciliations','D');
for(const [s,a] of [[out,'B:B'],[driver,'B:B'],[check,'B:B']])s.getRange(a).format.columnWidth=235;
vs(out,'B4:B9',[['Synthetic sample: 18 funds × 12 sessions'],['Fund-days in scope'],['Held by policy'],['Clear under model'],['Hold rate'],['Do not use for actual fund release']]);
vs(driver,'B4:C7',[['Editable caps','Value'],['Absolute net gap (bps)',2],['Gross gap (bps)',9],['Stale securities (count)',2]]);driver.getRange('C5:C7').format.font.color='#164B9B';
vs(source,'B4:H4',[['Day','Fund','Sleeve','Net bps','Gross bps','Stale marks','Ref. NAV cents']]);vs(source,'B5:H220',raw);
vs(build,'B4:J4',[['Day','Fund','Sleeve','Net bps','Gross bps','Stale marks','Ref. NAV cents','Hold flag','Reason']]);
const f=raw.map((_,i)=>{let j=i+5;return [...'BCDEFGH'].map(c=>'=Marks!'+c+j).concat([
`=IF(OR(ABS(E${j})>Policy!$C$5,F${j}>Policy!$C$6,G${j}>Policy!$C$7),1,0)`,
`=IF(G${j}>Policy!$C$7,"Stale marks",IF(F${j}>Policy!$C$6,"Gross gap",IF(ABS(E${j})>Policy!$C$5,"Net gap","Clear")))`])});
fsx(build,'B5:J220',f);
fsx(out,'C5:C8',[['=COUNT(Build!B5:B220)'],['=SUM(Build!I5:I220)'],['=C5-C6'],['=C6/C5']]);out.getRange('C8').numberFormat=[['0.0%']];
vs(check,'B4:B5',[['Source row count difference'],['Hold + clear less source count']]);
fsx(check,'C4:C5',[['=Decision!C5-COUNT(Marks!B5:B220)'],['=Decision!C6+Decision!C7-COUNT(Marks!B5:B220)']]);
function confirm(n){w.recalculate();const v=out.getRange('C5:C7').values.flat();if(v[0]!==216||v[1]!==n||v[2]!==216-n||check.getRange('C4:C5').values.flat().some(x=>x!==0))throw Error(JSON.stringify(v));console.log(v);}
confirm(94);vs(driver,'C5:C7',[[1],[7],[0]]);confirm(174);vs(driver,'C5:C7',[[2],[9],[2]]);confirm(94);
const file=await SpreadsheetFile.exportXlsx(w);await file.save(path.join(root,'Fund-NAV-Tolerance.xlsx'));
