const key='star-archive.birth-profiles.v1';
const empty=()=>({profiles:[],selected:''});
function valid(p){
  if(!p || typeof p.alias!=='string' || !p.alias.trim() || p.alias.length>40 ||
    typeof p.date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.date) ||
    typeof p.unknown!=='boolean' || !(p.unknown?p.time==='':/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)) ||
    typeof p.zone!=='string' || !p.zone || typeof p.offset!=='string')return false;
  if(p.zone==='manual')return /^[+−-](?:0\d|1[0-4]):[0-5]\d$/.test(p.offset);
  try{new Intl.DateTimeFormat('ko',{timeZone:p.zone});return p.offset==='';}catch{return false;}
}
export function profileStore(storage){
  function read(){
    try{
      const data=JSON.parse(storage().getItem(key));
      if(Array.isArray(data?.profiles) && data.profiles.every(p=>valid(p)&&typeof p.id==='string') &&
          typeof data.selected==='string')return data;
    }catch{}
    return empty();
  }
  function write(profiles,selected){
    if(!profiles.length)storage().removeItem(key);
    else storage().setItem(key,JSON.stringify({profiles,selected}));
  }
  return {read,
    save(draft,id=''){
      const {alias,date,time,unknown,zone,offset}=draft;
      const p={alias,date,time:unknown?'':time,unknown,zone,offset:zone==='manual'?offset:''};
      if(!valid(p))throw Error('invalid');
      const {profiles}=read();
      if(id&&!profiles.some(item=>item.id===id))throw Error('missing');
      const previous=profiles.find(item=>item.id===id);
      const unchanged=previous && ['date','time','unknown','zone','offset'].every(k=>previous[k]===p[k]);
      p.id=unchanged?id:crypto.randomUUID();
      write(id?profiles.map(item=>item.id===id?p:item):[...profiles,p],p.id);
      return p.id;
    },
    select(id){const {profiles}=read();if(profiles.some(p=>p.id===id)||!id)write(profiles,id);},
    remove(id){const {profiles,selected}=read();write(profiles.filter(p=>p.id!==id),selected===id?'':selected);},
    clear(){storage().removeItem(key);}
  };
}
export function connectProfiles(form,listen,refresh){
  const byId=id=>form.querySelector('#'+id);
  const choice=byId('profile-choice'),alias=byId('profile-alias'),status=byId('profile-status');
  const date=byId('birth-date'),time=byId('birth-time'),unknown=byId('unknown-time'),zone=byId('birth-zone'),offset=byId('birth-offset');
  const store=profileStore(()=>window.localStorage);
  function load(){
    const {profiles,selected}=store.read();
    choice.replaceChildren(new Option('직접 입력', ''));
    for(const p of profiles)choice.add(new Option(p.alias,p.id));
    const active=profiles.find(p=>p.id===selected);
    choice.value=active?.id??'';alias.value=active?.alias??'';
    date.value=active?.date??'';time.value=active?.time??'';unknown.checked=active?.unknown??false;
    zone.value=active?.zone??'Asia/Seoul';offset.value=active?.offset??'';
    byId('profile-delete').disabled=!active;byId('profile-clear').disabled=!profiles.length;
    refresh();
  }
  function change(action,message){
    try{action();load();status.textContent=message;}
    catch{status.textContent='브라우저에 저장하거나 변경할 수 없어요. 직접 입력으로 계속할 수 있어요.';}
  }
  listen(choice,'change',()=>change(()=>store.select(choice.value),''));
  listen(byId('profile-save'),'click',()=>{
    if(!alias.value.trim()||!date.value||!date.validity.valid||(!unknown.checked&&!time.value)){
      status.textContent='별칭과 생년월일을 입력하고, 태어난 시간 또는 시간 모름을 선택해 주세요.';return;
    }
    change(()=>store.save({alias:alias.value.trim(),date:date.value,time:time.value,unknown:unknown.checked,zone:zone.value,offset:offset.value},choice.value),'이 브라우저에 저장했어요.');
  });
  listen(byId('profile-delete'),'click',()=>change(()=>store.remove(choice.value),'선택한 프로필을 삭제했어요.'));
  listen(byId('profile-clear'),'click',()=>{if(window.confirm('이 브라우저의 출생 프로필을 모두 지울까요?'))change(()=>store.clear(),'모든 프로필을 지웠어요.');});
  load();
  return {reload:load,identity(){
    const selected=store.read().profiles.find(p=>p.id===choice.value);
    const fields=[date.value,unknown.checked?'':time.value,unknown.checked,zone.value,zone.value==='manual'?offset.value:''];
    if(selected && JSON.stringify(fields)===JSON.stringify([selected.date,selected.time,selected.unknown,selected.zone,selected.offset]))
      return {profileId:selected.id,profileAlias:selected.alias};
    return {profileId:'',profileAlias:'직접 입력',manualProfileFields:fields};
  }};
}
