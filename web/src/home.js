import './home.css'
const list=document.getElementById('recentList'),account=document.getElementById('homeAccount')
const message=(text,link=false)=>{const p=document.createElement('p');p.textContent=text;if(link){const a=document.createElement('a');a.href='/editor.html?action=login';a.className='text-link';a.textContent=' 로그인하기 →';p.append(a)}list.replaceChildren(p)}
async function setup(){
 try{
  const {initCloud,listCloud}=await import('./cloud.js')
  let generation=0
  const ready=await initCloud({apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID,messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET},async u=>{
   const current=++generation
   account.textContent=u?'내 계정':'로그인'
   if(!u){message('로그인하면 클라우드에 저장한 최근 문서를 확인할 수 있습니다.',true);return}
   message('최근 문서를 불러오고 있습니다.')
   try{
    const rows=(await listCloud()).slice(0,6);if(current!==generation)return
    if(!rows.length){message('저장한 문서가 없습니다. 새 문서를 작성하고 클라우드에 저장해 보세요.');return}
    const items=rows.map(r=>{const a=document.createElement('a');a.className='recent-item';a.href='/editor.html?action=recent&id='+encodeURIComponent(r.id);const mark=document.createElement('span');mark.className='mini-icon '+(r.kind==='hwpx'?'teal':'blue');mark.textContent=r.kind==='hwpx'?'한':'W';const info=document.createElement('div'),name=document.createElement('b'),date=document.createElement('small');name.textContent=r.name||'이름 없는 문서';const d=r.updatedAt?.toDate?.();date.textContent=(r.kind||'docx').toUpperCase()+' · '+(d?d.toLocaleDateString('ko-KR'):'저장 문서');info.append(name,date);a.append(mark,info);return a});list.replaceChildren(...items)
   }catch{if(current===generation)message('최근 문서를 조회하지 못했습니다. 편집기의 내 문서에서 다시 확인해 주세요.')}
  })
  if(!ready)message('클라우드 연결 설정 후 최근 문서를 이용할 수 있습니다.')
 }catch{message('계정 연결을 확인할 수 없습니다. 편집기에서 로그인해 주세요.',true)}
}
void setup()
