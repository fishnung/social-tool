export const strategies = {
  corners: { title:'四角辯論', icon:'✥', color:'orange', purpose:'觀點與立場', summary:'選擇一項主張，說出理由，聽見其他立場。', fields:[['options','四個立場','每行輸入一個立場，共四行']], example:{title:'臺灣的能源未來',question:'如果現在只能優先推動一項方案，你會選哪一個？',options:'維持火力供電\n加速發展綠能\n重新評估核能\n優先推動節能'} },
  spectrum: { title:'表態光譜', icon:'↔', color:'purple', purpose:'觀點與立場', summary:'在光譜上找到自己的位置，說明程度和理由。', fields:[['left','光譜左端','完全反對'],['right','光譜右端','完全贊成']], example:{title:'老街該限制車流嗎？',question:'假日全面禁止汽機車進入老街，是維護遊客安全最有效的方法。',left:'完全反對',right:'完全贊成'} },
  quadrant: { title:'概念象限', icon:'▦', color:'teal', purpose:'分類與辨析', summary:'從四項材料找出性質不同的一項，說明判斷依據。', fields:[['cards','四張資料卡','每行輸入一張卡片，共四行']], example:{title:'哪個事件性質不同？',question:'閱讀四張資料卡。找出性質不同的一項。',cards:'朱一貴事件\n林爽文事件\n戴潮春事件\n芝山岩衝突事件'} },
  perspectives: { title:'多元觀點與比較分析', icon:'▤', color:'blue', purpose:'觀點與立場', summary:'用觀點圖表並排比較各方的主張、理由與影響。', fields:[['roles','觀點或角色','每行輸入一個角色，2–5 個'],['columns','比較欄位','每行輸入一個欄位，2–4 個']], example:{title:'土地改革的多元觀點',question:'佃農、地主和政府會怎麼看待土地改革？',roles:'佃農\n地主\n政府',columns:'主張與關切\n理由或證據\n受到的影響'} },
  relations: { title:'因果關係導圖', icon:'⑁', color:'orange', purpose:'歸納與推論', summary:'從概念詞庫選詞，沿著箭頭拼出原因、事件和影響。', fields:[['words','概念詞庫','每行輸入一個概念，至少 4 個，可加入干擾詞'],['nodes','四個空格的提示','依序輸入原因、事件、影響一、影響二，各一行']], example:{title:'水圳如何改變地方？',question:'將概念放入適合的空格，說明水圳如何影響地方發展。',words:'開鑿水圳\n灌溉更加穩定\n農業產量增加\n聚落逐漸發展\n外海航運減少',nodes:'原因\n事件或變化\n影響一\n影響二'} },
  venn: { title:'文氏圖', icon:'◉', color:'purple', purpose:'分類與辨析', summary:'用 All–Some–None 判斷兩個集合的重疊關係。', fields:[['setA','集合 A','第一個比較對象'],['setB','集合 B','第二個比較對象'],['words','比較詞庫','每行一個特徵，至少 1 個']], example:{title:'社區公共設施怎麼用？',question:'根據補充資料，將活動放進文氏圖，再判斷圖書館的服務有多少也能在運動中心使用。',materials:'圖書館提供借書、使用飲水機和借用置物櫃。運動中心提供打室內籃球、使用飲水機和借用置物櫃。兩處都沒有郵寄包裹的服務。',setA:'社區圖書館',setB:'國民運動中心',words:'使用飲水機\n借書\n打室內籃球\n郵寄包裹\n借用置物櫃'} },

};

export const legacyEvidence = { title:'資料判讀與查證', icon:'⌕', color:'teal' };

export function vennRegions(fields) {
  return {a:'只有 '+fields.setA,both:'兩者共有',b:'只有 '+fields.setB,none:'兩者皆無'};
}

export const lines = value => String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);

export function prompts(activity) {
  const f = activity.fields;
  switch (activity.strategy) {
    case 'relations': return lines(f.nodes).map((label,i)=>[`node${i}`,label]);
    case 'venn': return [['relation','All–Some–None'],...lines(f.words).map((label,i)=>[`word${i}`,label])];
    case 'perspectives': return lines(f.roles).flatMap((role,i)=>lines(f.columns).map((column,j)=>[`cell${i}-${j}`,`${role}／${column}`]));
    case 'evidence': return lines(f.statements).flatMap((label,i)=>[[`category${i}`,`${label}／判斷`],[`check${i}`,`${label}／查證方式`]]);
    default: return [['choice','選擇']];
  }
}
