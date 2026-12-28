const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

global.window={};
const entry=fs.readFileSync(path.resolve(__dirname,"../index.html"),"utf8");
for (const file of entry.matchAll(/src="(data\/[\w-]+\.js)/g)) require("../"+file[1]);

const {compute,workings,format,formulas}=window.BIM_CAMPUS;
const {matchesNumber,byId}=window.BIM_LABS;
const courses=window.BIM_CONTENT.courses;
const tasks=courses.flatMap(course=>course.lessons.filter(l=>l.campus));

// Контрольные итоги по условию, без использования формул приложения.
// В строке примеры, задания и варианты для переноса навыка идут тройками.
const answers={
  revit:[
    [3300,3200,3350],[4200,7450,4250],[48,36,46],[580,350,420],[9,12,8],
    [18,16,27.6],[165,180,160],[1200,1050,1500],[1.8,3,3.2],[114,140,92.4]
  ],
  navisworks:[
    [180,90,70],[2800,2580,2860],[40,25,55],[640,980,550],[300,60,80],
    [8,26,15],[60,72,105],[24,28,40],[38,45,52],[5000,5100,6800]
  ],
  autocad:[
    [2,1.25,1.5],[72,130,90],[24,18,32],[222,137.5,146],[3000,2000,6500],
    [600,700,650],[2700,2300,3200],[3000,1000,2500],[1500,6450,9930],[250,175,500]
  ],
  civil3d:[
    [2,3,2.5],[102,114.18,98.3],[100.5,99,107.31],[11,13,9],[0.08,0.06,0.075],
    [240,285,150],[0.38,0.75,0.62],[72,56.7,110],[18,27,24],[400,450,270]
  ],
  practice:[
    [56,78,41],[15,21,16],[126,162,105.6],[21.5,31,35.8],[0.9,1.8,0.8],
    [530,740,1110],[222,360,238],[4,4.8,6],[2260,2900,2540],[4.5,8.2,5.1]
  ]
};

test("North campus has ten lessons in each course, stable IDs and working practice links",()=>{
  assert.equal(tasks.length,100);
  assert.equal(new Set(tasks.map(l=>l.id)).size,100);
  for (const course of courses) {
    const track=course.lessons.filter(l=>l.campus);
    assert.deepEqual(track.map(l=>l.campus.number),[1,2,3,4,5,6,7,8,9,10],course.id);
    for (const l of track) {
      assert.ok(l.id.startsWith("north-"+course.id+"-"),l.id);
      assert.equal(l.campus.type,answers[course.id]?"measure":"inspect");
      assert.equal(l.blocks.filter(b=>b.type==="campus").length,1);
      const lab=l.blocks.find(b=>b.type==="labset"&&b.supplement);
      assert.ok(lab && byId[lab.ids[0]],l.id);
      assert.ok(l.blocks.some(b=>b.type==="solution"&&b.text.length>20));
      assert.ok(l.blocks.some(b=>b.type==="steps"&&b.items.length>=3));
    }
  }
});

test("All 150 input sets match their control totals, worked examples and quiz answers",()=>{
  for (const course of courses.filter(c=>answers[c.id])) {
    for (const {campus:p,id,questions} of course.lessons.filter(l=>l.campus)) {
      assert.ok(formulas[p.rule]);
      const expected=answers[course.id][p.number-1];
      assert.equal(p.series.length,3);
      assert.equal(new Set(expected).size,3);
      for (const [i,values] of p.series.entries()) {
        assert.equal(values.length,p.fields.length,id);
        assert.equal(compute(p.rule,values),expected[i],id);
        assert.ok(workings(p.rule,values,p.unit).endsWith("= "+format(expected[i])+" "+p.unit),id);
        assert.ok(matchesNumber(format(expected[i]),expected[i]));
        assert.ok(!matchesNumber(format(expected[i])+" мм",expected[i]));
      }
      const q=Object.fromEntries(questions.map(item=>[item.key,item]));
      assert.equal(Number(q.example.answer[0]),expected[0]);
      assert.equal(Number(q.variant.answer[0]),expected[2]);
      assert.equal(q.result.options[q.result.answer],format(expected[1])+" "+p.unit);
    }
  }
  assert.ok(matchesNumber("3 200,00",3200));
  for (const invalid of [""," ","3.2.00","3200мм","32 00","3.2e3","NaN"]) assert.ok(!matchesNumber(invalid,3200));
});

test("Each review has one matching record, a separate decision and feedback for every row",()=>{
  const reports=tasks.filter(l=>l.campus.type==="inspect");
  assert.equal(reports.length,50);
  for (const {id,campus:p,questions} of reports) {
    assert.equal(p.records.length,3,id);
    assert.equal(new Set(p.records.map(r=>r[0])).size,3,id);
    assert.equal(p.records.filter(r=>r[0]===p.target).length,1,id);
    assert.equal(p.choices.filter(v=>v===p.answer).length,1,id);
    assert.equal(new Set(p.choices).size,3,id);
    assert.ok(p.records.every(row=>row.length===3&&row.every(Boolean)),id);
    const get=key=>questions.find(q=>q.key===key);
    const record=get("record");
    const action=get("action");
    const contrast=get("contrast");
    assert.ok(record.options[record.answer].startsWith(p.target+" · "),id);
    assert.equal(action.options[action.answer],p.answer,id);
    assert.equal(contrast.answer.length,2,id);
    assert.ok(contrast.answer.every(i=>contrast.options[i]!==record.options[record.answer]),id);
  }
});

test("Six distinct questions per task, stable keys, clear choices and explanations",()=>{
  const keys=new Set();
  for (const {id,questions} of tasks) {
    assert.equal(questions.length,6,id);
    assert.equal(new Set(questions.map(q=>q.q)).size,6,id);
    for(const q of questions) {
      assert.ok(q.key && q.explain && q.q,id);
      keys.add(id+"#"+q.key);
      if(q.options) {
        assert.equal(new Set(q.options).size,q.options.length,id);
        assert.ok(q.options.every(x=>typeof x==="string" && x.trim().length>0),id);
        const answer=[].concat(q.answer);
        assert.ok(answer.length>0&&answer.length<q.options.length,id);
        for(const i of answer) assert.ok(Number.isInteger(i)&&q.options[i],id);
      }else if(q.type==="bool")assert.equal(typeof q.answer,"boolean",id);
      else assert.ok(q.type==="input"&&q.numeric,id);
    }
  }
  assert.equal(keys.size,600);
});
