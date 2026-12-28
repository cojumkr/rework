(function(){
const root=document.getElementById('successManager');
if(!root)return;
let rows=[], editing=null, busy=false, generation=0;
const get=id=>document.getElementById(id);
const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
function reset(){editing=null;get('caseForm').reset();get('caseSave').textContent='사례 등록';get('caseApp').value='';}
function message(t){get('caseMessage').textContent=t;}
async function load(){const g=++generation;try{const data=await check(db.from('success_cases').select('*').order('created_at',{ascending:false}));if(g!==generation)return;rows=data;draw();message('등록 '+rows.length+'건 · 공개 '+rows.filter(r=>r.published).length+'건');}catch(e){if(g===generation)message('조회 실패: '+e.message+' (SQL 설치 여부 확인)');}}
function draw(){const list=get('caseList');list.replaceChildren();for(const r of rows){const a=make('article','');a.append(make('b',r.org+' · '+r.role),make('p',r.stage+' · '+r.source+' · '+(r.result_date||'날짜 미입력')+' · '+(r.published?'공개':'비공개')));const edit=make('button','수정');edit.type='button';edit.onclick=()=>{if(busy)return;editing=r.id;get('caseOrg').value=r.org;get('caseRole').value=r.role;get('caseStage').value=r.stage;get('caseSource').value=r.source;get('caseDate').value=r.result_date||'';get('casePublished').checked=r.published;get('caseApp').value=r.application_id||'';get('caseSave').textContent='수정 저장';root.scrollIntoView({behavior:'smooth'});};const del=make('button','삭제');del.type='button';del.onclick=async()=>{if(busy||!confirm('이 사례를 삭제할까요?'))return;await mutate(()=>check(db.from('success_cases').delete().eq('id',r.id)));};a.append(edit,del);list.append(a);}}
async function mutate(f){if(busy)return;busy=true;get('caseSave').disabled=true;try{await f();reset();await load();}catch(e){message('저장 실패: '+e.message);}finally{busy=false;get('caseSave').disabled=false;}}
get('caseForm').onsubmit=e=>{e.preventDefault();const v={org:get('caseOrg').value.trim(),role:get('caseRole').value.trim(),stage:get('caseStage').value,source:get('caseSource').value,result_date:get('caseDate').value||null,published:get('casePublished').checked,application_id:get('caseApp').value||null};if(!v.org||!v.role)return message('기관과 직무를 입력하세요.');if(v.published&&!confirm('당사자 공개 동의를 확인했으며 이름 등 식별정보가 없습니까?'))return;mutate(()=>check(editing?db.from('success_cases').update(v).eq('id',editing):db.from('success_cases').insert(v)));};
get('caseCancel').onclick=reset;get('caseReload').onclick=load;
window.prefillSuccessCase=function(a){if(busy)return;reset();get('caseOrg').value=a.org;get('caseRole').value=a.role;get('caseStage').value=a.status==='입사 완료'?'입사 완료':a.status==='최종 합격'?'최종 합격':'서류 합격';get('caseSource').value='컨설팅 고객';get('caseApp').value=a.id;root.scrollIntoView({behavior:'smooth'});};
const dashboard=get('dashboard');new MutationObserver(()=>{if(!dashboard.hidden){reset();load();}else{generation++;rows=[];reset();get('caseList').replaceChildren();message('');}}).observe(dashboard,{attributes:true,attributeFilter:['hidden']});if(!dashboard.hidden)load();
})();
