export const strategies = {
  corners: {
    title:'四角辯論', icon:'✥', color:'orange', purpose:'觀點與立場', statement:true,
    summary:'選擇同意程度，說出理由，聽見不同立場。',
    fields:[['options','四個立場','非常同意、同意、不同意、非常不同意，各寫一行']],
    example:{
      title:'老街交通與遊客安全',
      question:'假日全面禁止汽機車進入老街，是維護遊客安全最有效的方法。',
      options:'非常同意\n同意\n不同意\n非常不同意'
    }
  },
  spectrum: { title:'表態光譜', icon:'↔', color:'purple', purpose:'觀點與立場', statement:true, summary:'在光譜上找到自己的位置，說明程度和理由。', fields:[['left','光譜左端','完全反對'],['right','光譜右端','完全贊成']], example:{title:'老街該限制車流嗎？',question:'假日全面禁止汽機車進入老街，是維護遊客安全最有效的方法。',left:'完全反對',right:'完全贊成'} },
  quadrant: { title:'概念象限', icon:'▦', color:'teal', purpose:'分類與辨析', summary:'從四項材料找出性質不同的一項，說明判斷依據。', fields:[['cards','四張資料卡','每行輸入一張卡片，共四行']], example:{title:'哪個事件性質不同？',question:'閱讀四張資料卡。找出性質不同的一項。',cards:'朱一貴事件\n林爽文事件\n戴潮春事件\n芝山岩衝突事件'} },
  perspectives: { title:'多元觀點與比較分析', icon:'▤', color:'blue', purpose:'觀點與立場', summary:'用觀點圖表並排比較各方的主張、理由與影響。', fields:[['roles','觀點或角色','每行輸入一個角色，2–5 個'],['columns','比較欄位','每行輸入一個欄位，2–4 個']], example:{title:'土地改革的多元觀點',question:'佃農、地主和政府會怎麼看待土地改革？',roles:'佃農\n地主\n政府',columns:'主張與關切\n理由或證據\n受到的影響'} },
  crosscheck: {
    title:'交叉比對表', icon:'▦', color:'teal', purpose:'歸納與推論', reasonByDefault:false,
    summary:'用相同的欄位整理多筆資料，再從表格找出變化、差異或關聯。',
    fields:[
      ['rows','各列的比較對象','每行一個，依序填寫'],
      ['columns','各欄的比較項目','每行一個，依序填寫'],
      ['analysisPrompt','表格分析題','例如：哪一項變化最明顯？請引用表格中的證據。']
    ],
    example:{
      title:'交流道開通前後的土地利用',
      question:'閱讀補充資料，用表格整理交流道開通前後的情況。',
      rows:'交流道開通前\n交流道開通後',
      columns:'土地用途\n交通條件\n居民生活的變化',
      materials:'假想案例｜開通前：交流道預定地附近以農田與少量住家為主，農產品主要走地方道路運出，平時車流較少。開通後：往來其他城鎮更方便，部分農田改為工廠、住家或商店。居民多了就業與購物機會，也提到尖峰車流增加和道路噪音。',
      analysisPrompt:'交流道開通後，土地用途為什麼會改變？請從表格找出至少兩項資料支持你的推論。'
    }
  },
  relations: { title:'因果關係導圖', icon:'⑁', color:'orange', purpose:'歸納與推論', summary:'從概念詞庫選詞，沿著箭頭拼出原因、事件和影響。', fields:[['words','概念詞庫','每行輸入一個概念。詞卡要足夠填滿空格，也可加入干擾詞'],['nodes','空格提示','依序輸入原因、事件、影響一、影響二，各一行']], example:{title:'水圳如何改變地方？',question:'將概念放入適合的空格，說明水圳如何影響地方發展。',words:'開鑿水圳\n灌溉更加穩定\n農業產量增加\n聚落逐漸發展\n外海航運減少',nodes:'原因\n事件或變化\n影響一\n影響二'} },
  venn: { title:'文氏圖', icon:'◉', color:'purple', purpose:'分類與辨析', summary:'用 All–Some–None 判斷兩個集合的重疊關係。', fields:[['setA','集合 A','第一個比較對象'],['setB','集合 B','第二個比較對象'],['words','比較詞庫','每行一個特徵，至少 1 個']], example:{title:'社區公共設施怎麼用？',question:'根據補充資料，將活動放進文氏圖，再判斷圖書館的服務有多少也能在運動中心使用。',materials:'圖書館提供借書、使用飲水機和借用置物櫃。運動中心提供打室內籃球、使用飲水機和借用置物櫃。兩處都沒有郵寄包裹的服務。',setA:'社區圖書館',setB:'國民運動中心',words:'使用飲水機\n借書\n打室內籃球\n郵寄包裹\n借用置物櫃'} },
  attainment: {
    title:'概念獲取', icon:'◫', color:'teal', purpose:'分類與辨析',
    summary:'比較例子與非例子，找出共同特徵，再推想概念名稱。',
    fields:[['words','情境卡','把例子和非例子混在一起，每行一張，共 4–16 張']],
    example:{
      title:'哪些規定屬於同一類？',
      question:'哪些約定是為了讓一個班級順利運作而訂的？請分類，再找出這類約定的共同特徵，為它取個名字。',
      words:'每天整理自己的抽屜\n參加全校朝會時依路線入場\n班上借用共用文具後放回原處\n放學時全校依指定校門離校\n班級討論時輪流發言\n所有訪客進入校園前先在警衛室登記'
    }
  },
  grouping: {
    title:'分類—描述—命名', icon:'▥', color:'purple', purpose:'分類與辨析', reasonByDefault:false,
    summary:'自行決定類別數量，分類詞卡，描述各類的共同特徵並命名。',
    fields:[['words','要分類的詞卡','每行一張，輸入 3–16 張詞卡']],
    example:{
      title:'社區場所可以怎麼分？',
      question:'依你們選擇的方式，把這些社區場所分組。寫出每一組的共同特徵，再為它取一個名稱。',
      words:'圖書館\n公園\n消防隊\n傳統市場\n運動中心\n衛生所\n火車站\n超級市場'
    }
  },
  frayer: {
    title:'弗萊爾模型', icon:'▧', color:'blue', purpose:'歸納與推論',
    summary:'把一個概念的定義、特徵、例子和非例子整理成四格。',
    fields:[['concept','要探究的概念','例如：班級規範']],
    example:{
      title:'認識班級規範',
      question:'用自己的話說明這個概念，整理它的關鍵特徵，並各提供一個符合與不符合的情境。',
      concept:'班級規範',
      materials:'思考規定是由誰訂的、在哪裡適用，以及哪些人要遵守。可比較班上約定的發言順序與全校共同遵守的訪客登記規定。'
    }
  }
};

export const legacyEvidence = { title:'資料判讀與查證', icon:'⌕', color:'teal' };

export function vennRegions(fields) {
  return {a:'只有 '+fields.setA,both:'兩者共有',b:'只有 '+fields.setB,none:'兩者皆無'};
}

export const attainmentRegions={example:'例子',nonexample:'非例子'};

export const frayerScaffoldExample = {
  title:'認識班級規範',
  question:'先把規定分成班級規範的例子與非例子，再找出例子的共同特徵，寫出你對班級規範的定義。',
  concept:'班級規範',
  words:'班級討論時輪流發言\n全校朝會時依指定路線入場\n班上借用共用文具後放回原處\n放學時全校依指定校門離校\n每天整理自己的抽屜\n所有訪客進校前先到警衛室登記'
};

export function isFrayerScaffold(activity) {
  return activity.strategy==='frayer' && activity.fields.mode==='scaffold';
}

export function validFrayerSorting(fields, answers) {
  const regions=Object.values(attainmentRegions);
  const placed=lines(fields.words).map((_,i)=>answers['word'+i]);
  return placed.every(region=>regions.includes(region)) && regions.every(region=>placed.includes(region));
}

export const frayerFields=[
  ['definition','定義','用自己的話說明這個概念。'],
  ['features','特徵','寫出辨認這個概念的關鍵條件。'],
  ['examples','例子','舉出符合這個概念的具體情境。'],
  ['nonexamples','非例子','舉出看似相關但不符合的情境。']
];

export const lines = value => String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);

export const relationBranchLimit=8;
export const relationWordLimit=24;

export function relationCounts(fields) {
  if(!fields) return null;
  const {causeCount,effectCount}=fields;
  if(causeCount===undefined&&effectCount===undefined) return {cause:1,event:1,effect:2};
  const supported=count=>Number.isInteger(count)&&count>=1&&count<=relationBranchLimit;
  if(!supported(causeCount)||!supported(effectCount)) return null;
  return {cause:causeCount,event:1,effect:effectCount};
}

export function relationNodes(fields) {
  const counts=relationCounts(fields);
  if(!counts) return [];
  const labels=lines(fields.nodes);
  const roles=Object.entries(counts).flatMap(([role,count])=>Array.from({length:count},(_,offset)=>({role,offset})));
  return roles.map((node,index)=>({...node,index,label:labels[index]}));
}

export function validRelationFields(fields) {
  if(typeof fields?.nodes!=='string'||typeof fields?.words!=='string') return false;
  const nodes=relationNodes(fields);
  const words=lines(fields.words);
  return nodes.length>0 && lines(fields.nodes).length===nodes.length &&
    words.length>=nodes.length &&
    words.length<=relationWordLimit && new Set(words).size===words.length;
}

export const crosscheckLimits={min:1,max:8,cellLength:150};

export function crosscheckValidSize(fields) {
  const {min,max}=crosscheckLimits;
  return ['rows','columns'].every(name=>{
    const size=fields?.[name+'Count'];
    return Number.isInteger(size)&&size>=min&&size<=max&&
      typeof fields?.[name]==='string'&&lines(fields[name]).length===size;
  }) && fields.rowsCount*fields.columnsCount>=2;
}

export const crosscheckNeedsAnalysis = activity => activity.strategy==='crosscheck'&&activity.requireAnalysis!==false;

export const supportsGroupTable = activity => ['crosscheck','perspectives'].includes(activity.strategy);

export const materialImageLimits={count:3,chars:120000,alt:120};

export function validMaterialImages(images) {
  if(images===undefined) return true;
  return Array.isArray(images)&&images.length<=materialImageLimits.count&&images.every(image=>
    image&&typeof image.alt==='string'&&image.alt.length<=materialImageLimits.alt&&
    typeof image.src==='string'&&image.src.length<=materialImageLimits.chars&&
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(image.src));
}

export function prompts(activity) {
  const f = activity.fields;
  switch (activity.strategy) {
    case 'relations': return relationNodes(f).map(({index,label})=>[`node${index}`,label]);
    case 'venn': return [['relation','All–Some–None'],...lines(f.words).map((label,i)=>[`word${i}`,label])];
    case 'crosscheck': return [
      ...lines(f.rows).flatMap((row,i)=>lines(f.columns).map((column,j)=>[`cell${i}-${j}`,`${row}／${column}`])),
      ...(crosscheckNeedsAnalysis(activity)?[['analysis','分析結論']]:[])
    ];
    case 'perspectives': return lines(f.roles).flatMap((role,i)=>lines(f.columns).map((column,j)=>[`cell${i}-${j}`,`${role}／${column}`]));
    case 'attainment': return [...lines(f.words).map((label,i)=>[`word${i}`,label]),['features','共同特徵'],['conceptName','推想的概念名稱']];
    case 'grouping': return [['grouping','分類—描述—命名']];
    case 'frayer':
      return isFrayerScaffold(activity)?
        [...lines(f.words).map((label,i)=>[`word${i}`,label]),['features','特徵'],['definition','定義']]:
        frayerFields.map(([key,label])=>[key,label]);
    case 'evidence': return lines(f.statements).flatMap((label,i)=>[[`category${i}`,`${label}／判斷`],[`check${i}`,`${label}／查證方式`]]);
    default: return [['choice','選擇']];
  }
}


export function readGrouping(activity, value) {
  if(typeof value!=='string' || value.length>10000) return null;
  let groups;
  try { groups=JSON.parse(value); } catch { return null; }
  const words=lines(activity.fields.words);
  if(!Array.isArray(groups)||!groups.length||groups.length>words.length) return null;
  const used=new Set();
  for(const entry of groups) {
    if(!entry || typeof entry.name!=='string' || !entry.name.trim() || entry.name.length>80 ||
      typeof entry.description!=='string' || !entry.description.trim() || entry.description.length>300 ||
      !Array.isArray(entry.cards) || !entry.cards.length) return null;
    for(const index of entry.cards) {
      if(!Number.isInteger(index)||index<0||index>=words.length||used.has(index)) return null;
      used.add(index);
    }
  }
  return used.size===words.length?groups:null;
}
