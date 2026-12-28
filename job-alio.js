(() => {
  const byId = id => document.getElementById(id);
  let generation = 0;
  const buttons = [byId('jobTest'), byId('jobLoad')];
  function clear() {
    generation++;
    buttons.forEach(b => b.disabled = false);
    byId('jobStatus').textContent = '아직 조회하지 않았습니다.';
    byId('jobResults').replaceChildren();
    byId('jobRaw').textContent = '';
    byId('jobRawBox').hidden = true;
  }
  byId('logout').addEventListener('click', clear);
  const safe = value => String(value ?? '').replace(/https?:\/\/[^\s"<>]*[?&]serviceKey=[^\s"<>]*/gi,'[인증정보 제거]').replace(/([?&]serviceKey=)[^&\s"<>]+/gi,'$1[삭제]');
  function findRows(x, depth = 0) {
    if (!x || depth > 6) return null;
    if (Array.isArray(x)) return x.every(v => v && typeof v === 'object') ? x : null;
    if (typeof x !== 'object') return null;
    for (const k of ['result','items','item','body','response','data','list','recruitmentList']) {
      const r = findRows(x[k], depth + 1); if (r !== null) return r;
    }
    if (x.recrutPbancTtl || x.recruitmentTitle) return [x];
    return null;
  }
  function showRows(rows) {
    for (const r of rows) {
      const a = document.createElement('article');
      const h = document.createElement('h3');
      h.textContent = safe(r.recrutPbancTtl || r.recruitmentTitle || r.title || '공고명 미확인');
      const p = document.createElement('p');
      p.textContent = [r.instNm || r.institutionName, r.workRgnNmLst, r.hireTypeNmLst, r.pbancEndYmd && '마감: '+r.pbancEndYmd].filter(Boolean).map(safe).join(' · ');
      a.append(h,p);
      try { const u = new URL(r.srcUrl || r.recruitmentUrl || r.url); if (u.protocol === 'https:' || u.protocol === 'http:') { const link = document.createElement('a'); link.href=u.href; link.target='_blank'; link.rel='noopener noreferrer'; link.textContent='공고 원문'; a.append(link); } } catch {}
      byId('jobResults').append(a);
    }
  }
  async function load(count) {
    clear(); const token = generation;
    buttons.forEach(b => b.disabled = true);
    byId('jobStatus').textContent = '잡알리오 연결 중…';
    try {
      const {data,error} = await db.functions.invoke('job-alio',{body:{pageNo:1,numOfRows:count}});
      if(token !== generation) return;
      if(error) {
        let msg=error.message;
        if(error.context instanceof Response) { const e=await error.context.json().catch(()=>null); if(e) msg=[e.error,e.upstreamStatus].filter(Boolean).join(' · ') || msg; }
        throw Error(msg);
      }
      if(!data?.success) throw Error(data?.error || '서버 성공 응답 없음');
      const raw=data.data;
      const head=raw?.response?.header || raw?.header || {};
      const code=head.resultCode ?? raw?.resultCode;
      byId('jobRaw').textContent=safe(JSON.stringify(raw,null,2)); byId('jobRawBox').hidden=false;
      if(code != null && !['0','00','0000','200','NORMAL_SERVICE'].includes(String(code))) throw Error('API 응답 코드 '+code+' '+(head.resultMsg || raw.resultMsg || ''));
      const rows=findRows(raw);
      if(rows===null) { byId('jobStatus').textContent='서버 응답 수신 · 공고 목록 구조 미확인. 응답 상세를 확인하세요.'; return; }
      byId('jobStatus').textContent='공고 목록 수신 · '+rows.length+'건 (현재 페이지)'; showRows(rows);
    } catch(e) { if(token===generation) byId('jobStatus').textContent='조회 실패: '+safe(e.message); }
    finally { if(token===generation) buttons.forEach(b=>b.disabled=false); }
  }
  buttons[0].onclick=()=>load(5); buttons[1].onclick=()=>load(20);
})();
