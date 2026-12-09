(() => {
'use strict';
const $ = id => document.getElementById(id);
const SUPABASE_URL = 'https://vwapnekvffclveogeqkm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_lrsWM95rZcWpuq1hN7a_wQ_pcQIObTV';
const SHARED_AUTH_STORAGE_KEY = 'sb-vwapnekvffclveogeqkm-auth-token';
const client = window.supabase?.createClient ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { storageKey: SHARED_AUTH_STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
const state = { user:null, conversations:[], activeConversationId:null, activePeer:null, realtime:null, searchTimer:null, call:null, callRoom:null, callJoining:false, callMuted:false, callCamera:false, callPollTimer:null, callReconnectAt:0 };
const toast = message => { const el=$('toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2800); };
function authMessage(message,isError=false){$('authMessage').textContent=message;$('authMessage').style.color=isError?'#e58d99':'var(--accent2)';}
function showApp(user){state.user=user;$('authScreen').hidden=true;document.querySelector('.app-shell').classList.remove('hidden');$('accountBtn').textContent=(user.user_metadata?.display_name||user.email||user.phone||'A').trim()[0].toUpperCase();loadTheme();startRealtime();}
function showAuth(){state.user=null;state.activeConversationId=null;state.activePeer=null;stopRealtime();stopCallPolling();window.location.replace('../');}
async function submitAuth(){
 if(!client){authMessage('Could not load the connection library. Check your internet and refresh the page.',true);return;}
 const identifier=$('authIdentifier').value.trim(),password=$('authPassword').value;
 if(!identifier||!password){authMessage('Enter your email/phone and password.',true);return;}
 if(password.length<6){authMessage('Password must be at least 6 characters.',true);return;}
 const isEmail=identifier.includes('@');
 if(!isEmail&&!/^\+[1-9]\d{7,14}$/.test(identifier)){authMessage('Enter the number with its country code, e.g. +937XXXXXXXX.',true);return;}
 $('authSubmit').disabled=true;$('authSubmit').textContent='Checking...';
 try{
  const {data,error}=await client.auth.signInWithPassword(isEmail?{email:identifier,password}:{phone:identifier,password});
  if(error)throw error;
  showApp(data.user);await loadConversations();toast('Signed in.');
 }catch(error){authMessage(error.message||'Sign-in failed.',true);}
 finally{$('authSubmit').disabled=false;$('authSubmit').textContent='Sign in';}
}
function openModal(){$('modalBackdrop').classList.remove('hidden');$('newContactName').value='';$('contactResults').innerHTML='';$('newContactName').focus();}
function closeModal(){$('modalBackdrop').classList.add('hidden');}
function escapeText(value){return String(value??'');}
function renderContactList(){
 const host=$('contactList');host.innerHTML='';
 if(!state.conversations.length){host.innerHTML='<div class="empty-contacts"><span>✉</span><b>No conversations yet</b><small>Select New message and search for a contact username to get started.</small></div>';return;}
 const query=$('searchInput').value.trim().toLocaleLowerCase();
 const filtered=state.conversations.filter(c=>(c.peer.display_name+' '+c.peer.username).toLocaleLowerCase().includes(query));
 if(!filtered.length){host.innerHTML='<div class="empty-contacts"><b>No contact found</b></div>';return;}
 filtered.forEach(c=>{
  const b=document.createElement('button');b.type='button';b.className='contact-result'+(c.id===state.activeConversationId?' active':'');b.style.cssText='width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:12px 9px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);cursor:pointer;border-radius:10px';
  const avatar=document.createElement('span');avatar.textContent=(c.peer.display_name||c.peer.username||'A').trim()[0].toUpperCase();avatar.style.cssText='width:38px;height:38px;flex:0 0 38px;border-radius:50%;display:grid;place-items:center;background:var(--panel2);color:var(--accent);font-weight:bold';
  const label=document.createElement('span');label.style.cssText='min-width:0;display:block';const strong=document.createElement('b');strong.textContent=c.peer.display_name||c.peer.username;strong.style.display='block';const small=document.createElement('small');small.textContent='@'+c.peer.username;small.style.color='var(--muted)';label.append(strong,small);b.append(avatar,label);b.addEventListener('click',()=>openConversation(c.id,c.peer));host.appendChild(b);
 });
}
async function loadConversations(){
 if(!state.user)return;
 const uid=state.user.id;
 const [a,b]=await Promise.all([
  client.from('direct_conversations').select('id,user_a,user_b,created_at').eq('user_a',uid).order('created_at',{ascending:false}),
  client.from('direct_conversations').select('id,user_a,user_b,created_at').eq('user_b',uid).order('created_at',{ascending:false})
 ]);
 if(a.error||b.error){toast('Could not load conversations: '+(a.error||b.error).message);return;}
 const rows=[...(a.data||[]),...(b.data||[])];rows.sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));
 if(!rows.length){state.conversations=[];renderContactList();return;}
 // Only show conversations that contain a message, shared file, or call.
 const conversationIds=rows.map(r=>r.id);
 const [messages,media,calls]=await Promise.all([
  client.from('direct_messages').select('conversation_id').in('conversation_id',conversationIds).limit(1000),
  client.from('direct_message_media').select('conversation_id').in('conversation_id',conversationIds).limit(1000),
  client.from('azi_app_calls').select('conversation_id').in('conversation_id',conversationIds).limit(1000)
 ]);
 const activityError=messages.error||media.error||calls.error;
 if(activityError){toast('Could not load message and call history: '+activityError.message);return;}
 const activeIds=new Set([
  ...(messages.data||[]).map(x=>x.conversation_id),
  ...(media.data||[]).map(x=>x.conversation_id),
  ...(calls.data||[]).map(x=>x.conversation_id)
 ]);
 const activeRows=rows.filter(r=>activeIds.has(r.id));
 if(!activeRows.length){state.conversations=[];renderContactList();return;}
 const peerIds=[...new Set(activeRows.map(r=>r.user_a===uid?r.user_b:r.user_a))];
 const {data:profiles,error}=await client.from('profiles').select('id,username,display_name,avatar_url').in('id',peerIds);
 if(error){toast('Could not load contact details: '+error.message);return;}
 const byId=new Map((profiles||[]).map(p=>[p.id,p]));
 state.conversations=activeRows.map(r=>({id:r.id,peer:byId.get(r.user_a===uid?r.user_b:r.user_a)})).filter(c=>c.peer);
 renderContactList();
}
async function searchPeople(){
 const query=$('newContactName').value.trim(),host=$('contactResults');host.innerHTML='';
 if(query.length<2){host.textContent='Enter at least two characters to search.';return;}
 host.textContent='Searching...';
 const safe=query.replace(/[%,()]/g,' ').trim();if(!safe){host.textContent='Invalid search query.';return;}
 const [u,d]=await Promise.all([
  client.from('profiles').select('id,username,display_name,avatar_url').ilike('username','%'+safe+'%').limit(10),
  client.from('profiles').select('id,username,display_name,avatar_url').ilike('display_name','%'+safe+'%').limit(10)
 ]);
 if(u.error||d.error){host.textContent='Search failed: '+(u.error||d.error).message;return;}
 const matches=new Map();[...(u.data||[]),...(d.data||[])].forEach(p=>{if(p.id!==state.user.id)matches.set(p.id,p);});
 host.innerHTML='';
 if(!matches.size){host.textContent='No user found with that name or ID.';return;}
 matches.forEach(profile=>{
  const button=document.createElement('button');button.type='button';button.className='secondary-btn';button.style.cssText='width:100%;display:flex;justify-content:space-between;align-items:center;margin-top:7px;text-align:right';
  const label=document.createElement('span');label.textContent=(profile.display_name||profile.username)+' · @'+profile.username;
  const action=document.createElement('small');action.textContent='Start conversation';button.append(label,action);
  button.addEventListener('click',()=>startDirectConversation(profile));host.appendChild(button);
 });
}
async function startDirectConversation(profile){
 try{
  const {data,error}=await client.rpc('open_direct_conversation',{target_user:profile.id});
  if(error)throw error;
  closeModal();await loadConversations();await openConversation(data,profile);
 }catch(error){toast('Could not create conversation: '+error.message);}
}
function stopRealtime(){if(state.realtime&&client){client.removeChannel(state.realtime);state.realtime=null;}}
function startCallPolling(){if(state.callPollTimer||!client||!state.user)return;state.callPollTimer=setInterval(pollCallState,2200);void pollCallState();}
function stopCallPolling(){if(state.callPollTimer){clearInterval(state.callPollTimer);state.callPollTimer=null;}}
async function pollCallState(){
 if(!client||!state.user)return;
 try{
  if(state.call){
   const {data,error}=await client.from('azi_app_calls').select('*').eq('id',state.call.id).maybeSingle();
   if(error)throw error;
   if(!data){await cleanupGaopCall(true);return;}
   const previousStatus=state.call.status;
   state.call={...state.call,...data};
   if(data.status==='ringing'&&Date.now()-new Date(data.created_at).getTime()>60000){
    const {error:updateError}=await client.from('azi_app_calls').update({status:'missed',ended_at:new Date().toISOString()}).eq('id',data.id).eq('status','ringing');
    if(updateError)throw updateError;
    await handleCallRealtime({eventType:'UPDATE',new:{...data,status:'missed'}});return;
   }
   if(data.status!==previousStatus)await handleCallRealtime({eventType:'UPDATE',new:data});
   else if(data.status==='accepted'&&!state.callRoom&&!state.callJoining&&Date.now()-state.callReconnectAt>8000)await joinGaopCall();
   return;
  }
  const cutoff=new Date(Date.now()-60000).toISOString();
  const {data,error}=await client.from('azi_app_calls').select('*').eq('callee_id',state.user.id).eq('status','ringing').gte('created_at',cutoff).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(error)throw error;
  if(data)await handleCallRealtime({eventType:'INSERT',new:data});
 }catch(error){console.warn('AZi call polling failed',error);}
}
function startRealtime(){if(!client||!state.user||state.realtime)return;state.realtime=client.channel('gaop-user-inbox').on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},payload=>{loadConversations();if(payload.new.conversation_id===state.activeConversationId)renderMessage(payload.new);}).on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_message_media'},payload=>{if(payload.new.conversation_id===state.activeConversationId)renderMedia(payload.new);loadConversations();}).on('postgres_changes',{event:'*',schema:'public',table:'azi_app_calls'},payload=>handleCallRealtime(payload)).subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){toast('Live messaging disconnected. Call checks will continue through a fallback route.');}});startCallPolling();}
function renderMessage(message){
 const area=$('messagesArea');if(area.querySelector('[data-message-id="'+message.id+'"]'))return;
 const node=document.createElement('div');node.className='message-bubble'+(message.sender_id===state.user.id?' mine':'');node.dataset.messageId=message.id;
 node.textContent=message.deleted_for_everyone_at?'This message was deleted':message.body;
 const meta=document.createElement('small');meta.textContent=new Date(message.created_at).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});node.appendChild(meta);area.appendChild(node);area.scrollTop=area.scrollHeight;
}
async function loadMessages(conversationId){
 const area=$('messagesArea');area.innerHTML='<div class="date-pill">Conversation</div>';
 const [messages,media]=await Promise.all([
  client.from('direct_messages').select('id,conversation_id,sender_id,body,created_at,deleted_for_everyone_at').eq('conversation_id',conversationId).order('created_at',{ascending:false}).limit(200),
  client.from('direct_message_media').select('id,conversation_id,sender_id,media_kind,object_path,original_name,content_type,byte_size,play_count,created_at,delete_after').eq('conversation_id',conversationId).order('created_at',{ascending:false}).limit(100)
 ]);
 if(messages.error){toast('Could not load messages: '+messages.error.message);return;}
 if(media.error){toast('Could not load attachments: '+media.error.message);}
 (messages.data||[]).reverse().forEach(renderMessage);
 (media.data||[]).reverse().forEach(row=>{void renderMedia(row);});
 area.scrollTop=area.scrollHeight;
}
async function openConversation(id,peer){
 state.activeConversationId=id;state.activePeer=peer;$('chatName').textContent=peer.display_name||peer.username;$('chatAvatar').textContent=(peer.display_name||peer.username||'A').trim()[0].toUpperCase();$('chatStatus').textContent='Online messaging';$('welcomeState').classList.add('hidden');$('conversation').classList.remove('hidden');$('messageInput').focus();
 await loadMessages(id);renderContactList();
}
async function sendMessage(){
 const input=$('messageInput'),body=input.value.trim();if(!body)return;
 if(!state.activeConversationId){toast('Select a conversation first.');return;}
 if(body.length>4000){toast('Messages can contain up to 4,000 characters.');return;}
 $('sendBtn').disabled=true;
 try{
  const {data,error}=await client.from('direct_messages').insert({conversation_id:state.activeConversationId,sender_id:state.user.id,body}).select('id,conversation_id,sender_id,body,created_at,deleted_for_everyone_at').single();
  if(error)throw error;renderMessage(data);input.value='';
 }catch(error){toast('Could not send message: '+error.message);}
 finally{$('sendBtn').disabled=false;}
}
const PRIVATE_MEDIA_BUCKET='aziwish-private-media';
const MAX_MEDIA_BYTES=25*1024*1024;
const ALLOWED_MEDIA_TYPES=new Set(['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/aac','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
function mediaKind(file){if(file.type.startsWith('image/'))return 'image';if(file.type.startsWith('video/'))return 'video';if(file.type.startsWith('audio/'))return 'audio';return 'document';}
async function uploadMedia(file,forcedKind){
 if(!file)return;
 if(!state.activeConversationId){toast('Open a conversation first.');return;}
 if(file.size<1||file.size>MAX_MEDIA_BYTES){toast('File must be smaller than 25 MB.');return;}
 const kind=forcedKind||mediaKind(file);
 if(!ALLOWED_MEDIA_TYPES.has(file.type)){toast('This file type is not supported.');return;}
 const safeName=(file.name||('voice-'+Date.now()+'.webm')).normalize('NFKC').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-90)||'attachment';
 const path=state.activeConversationId+'/'+crypto.randomUUID()+'-'+safeName;
 const preview=$('attachmentPreview');preview.classList.remove('hidden');preview.textContent='Securely uploading file...';
 try{
  const {error:uploadError}=await client.storage.from(PRIVATE_MEDIA_BUCKET).upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError)throw uploadError;
  const expiresAt=kind==='audio'?null:new Date(Date.now()+(kind==='image'?20:12)*60*60*1000).toISOString();
  const {data,error}=await client.from('direct_message_media').insert({conversation_id:state.activeConversationId,sender_id:state.user.id,media_kind:kind,object_path:path,original_name:safeName,content_type:file.type,byte_size:file.size,play_count:0,delete_after:expiresAt,fallback_delete_at:null}).select('id,conversation_id,sender_id,media_kind,object_path,original_name,content_type,byte_size,created_at,delete_after').single();
  if(error){await client.storage.from(PRIVATE_MEDIA_BUCKET).remove([path]);throw error;}
  await renderMedia(data);toast('File sent to conversation.');
 }catch(error){preview.textContent='';preview.classList.add('hidden');toast('File upload failed: '+(error.message||'Unknown error'));}
 finally{if(preview.textContent==='Securely uploading file...'){preview.textContent='';preview.classList.add('hidden');}}
}
async function renderMedia(row){
 const area=$('messagesArea');if(!area||area.querySelector('[data-media-id="'+row.id+'"]'))return;
 const {data,error}=await client.storage.from(PRIVATE_MEDIA_BUCKET).createSignedUrl(row.object_path,3600);
 if(error){toast('Could not open file: '+error.message);return;}
 const node=document.createElement('div');node.className='message-bubble media-bubble'+(row.sender_id===state.user.id?' mine':'');node.dataset.mediaId=row.id;
 const title=document.createElement('div');title.className='media-title';title.textContent=row.original_name||'Attachment';node.appendChild(title);
 const url=data.signedUrl;
 if(row.media_kind==='image'){const img=document.createElement('img');img.src=url;img.alt=row.original_name||'Image';img.loading='lazy';img.className='chat-media';node.appendChild(img);}
 else if(row.media_kind==='video'){const video=document.createElement('video');video.src=url;video.controls=true;video.playsInline=true;video.className='chat-media';node.appendChild(video);}
 else if(row.media_kind==='audio'){const audio=document.createElement('audio');audio.src=url;audio.controls=true;audio.preload='metadata';let registering=false,replaying=false;audio.addEventListener('play',async()=>{if(replaying){replaying=false;return;}if(registering){audio.pause();return;}registering=true;audio.pause();try{const {data,error}=await client.rpc('register_direct_media_play',{target_media:row.id});if(error)throw error;const result=Array.isArray(data)?data[0]:data;meta.textContent='Play '+result.plays+' of 2'+(result.plays>=2?' · Expires in 2 minutes':'');if(result.plays>=2){setTimeout(()=>{audio.pause();audio.removeAttribute('src');audio.load();node.remove();},120000);}replaying=true;await audio.play();}catch(error){replaying=false;audio.pause();toast(error.message||'Could not register audio playback.');}finally{registering=false;}},{once:false});node.appendChild(audio);}
 else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Download file';link.className='media-download';node.appendChild(link);}
 const meta=document.createElement('small');meta.textContent=(row.byte_size/1024/1024).toFixed(2)+' MB'+(row.media_kind==='image'?' · 20-hour expiry':row.media_kind==='audio'?' · 2 plays, then 2-minute expiry':row.delete_after?' · Expiry scheduled':'');node.appendChild(meta);
 area.appendChild(node);area.scrollTop=area.scrollHeight;
}

let speechRecognition=null;
function speechPreferences(){return {enabled:localStorage.getItem('azi-speech-enabled')!=='false',language:localStorage.getItem('azi-speech-language')||'en-US'};}
function startDictation(){
 const prefs=speechPreferences();if(!prefs.enabled){toast('Speech-to-text is disabled in Settings.');return;}
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){toast('Speech recognition is not supported here. Try Chrome on Android.');return;}
 if(speechRecognition){speechRecognition.stop();speechRecognition=null;$('dictationBtn').classList.remove('recording');$('dictationBtn').textContent='🎤';return;}
 speechRecognition=new Speech();speechRecognition.lang=prefs.language;speechRecognition.continuous=true;speechRecognition.interimResults=true;
 const input=$('messageInput'),startText=input.value.trim();let finalText='';
 speechRecognition.onresult=event=>{let interim='';for(let i=event.resultIndex;i<event.results.length;i++){const phrase=event.results[i][0].transcript;if(event.results[i].isFinal)finalText+=phrase+' ';else interim+=phrase;}input.value=(startText?startText+' ':'')+finalText+interim;input.focus();};
 speechRecognition.onerror=event=>toast('Speech input: '+(event.error||'recognition error'));
 speechRecognition.onend=()=>{speechRecognition=null;$('dictationBtn').classList.remove('recording');$('dictationBtn').textContent='🎤';};
 try{speechRecognition.start();$('dictationBtn').classList.add('recording');$('dictationBtn').textContent='■';toast('Listening. Speak to type your message.');}catch(error){speechRecognition=null;toast('Could not start speech recognition.');}
}
function initSpeechSettings(){const p=speechPreferences(),t=$('speechSetting'),l=$('dictationLanguage');if(!t||!l)return;t.checked=p.enabled;l.value=p.language;t.addEventListener('change',()=>localStorage.setItem('azi-speech-enabled',String(t.checked)));l.addEventListener('change',()=>localStorage.setItem('azi-speech-language',l.value));}

let recorder=null,recordStream=null,recordChunks=[];
async function toggleRecording(){
 if(recorder&&recorder.state==='recording'){recorder.stop();$('recordBtn').classList.remove('recording');$('recordBtn').textContent='🎙';return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('Audio recording is not supported in this browser.');return;}
 try{recordStream=await navigator.mediaDevices.getUserMedia({audio:true});recordChunks=[];recorder=new MediaRecorder(recordStream);recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data);};recorder.onstop=async()=>{const blob=new Blob(recordChunks,{type:recorder.mimeType||'audio/webm'});recordStream?.getTracks().forEach(t=>t.stop());if(blob.size){const audioFile=new File([blob],'voice-'+Date.now()+'.webm',{type:blob.type||'audio/webm'});await uploadMedia(audioFile,'audio');}};recorder.start();$('recordBtn').classList.add('recording');$('recordBtn').textContent='■';}catch(e){toast('Microphone permission was not granted.');}
}

function showCallOverlay(title,status,canAnswer=false){
 $('callTitle').textContent=title;$('callStatus').textContent=status;$('callAccept').hidden=!canAnswer;
 $('callCamera').hidden=state.call?.call_type!=='video';$('callOverlay').hidden=false;
}
function closeCallOverlay(){ $('callOverlay').hidden=true;$('callRemoteStage').innerHTML=''; }
async function getCallPeerName(call){
 const peerId=call.caller_id===state.user.id?call.callee_id:call.caller_id;
 const {data}=await client.from('profiles').select('display_name,username').eq('id',peerId).maybeSingle();
 return data?.display_name||data?.username||'Contact';
}
async function startGaopCall(type){
 if(!state.user||!state.activeConversationId||!state.activePeer){toast('Open a conversation first.');return;}
 if(state.call){toast('A call is already in progress.');return;}
 const calleeId=state.conversations.find(c=>c.id===state.activeConversationId)?.peer?.id;
 if(!calleeId){toast('Contact ID not found. Refresh the list.');return;}
 try{
  const {data,error}=await client.from('azi_app_calls').insert({conversation_id:state.activeConversationId,caller_id:state.user.id,callee_id:calleeId,call_type:type,status:'ringing'}).select('*').single();
  if(error)throw error;state.call=data;showCallOverlay(type==='video'?'Video call':'Audio call','Calling '+(state.activePeer.display_name||state.activePeer.username)+'…');
 }catch(error){toast('Could not start call: '+(error.message||'Unknown error'));}
}
async function handleCallRealtime(payload){
 const row=payload.new||payload.old;if(!row||!state.user)return;
 if(row.caller_id!==state.user.id&&row.callee_id!==state.user.id)return;
 if(payload.eventType==='INSERT'&&row.callee_id===state.user.id&&row.status==='ringing'&&!state.call){
  state.call=row;const peer=await getCallPeerName(row);
  showCallOverlay(row.call_type==='video'?'Incoming video call':'Incoming audio call','Call from '+peer,true);return;
 }
 if(!state.call||row.id!==state.call.id)return;
 state.call={...state.call,...row};
 if(row.status==='accepted'){ $('callAccept').hidden=true;$('callStatus').textContent='Connecting securely...';await joinGaopCall();}
 else if(['rejected','cancelled','ended','missed'].includes(row.status)){
  toast(row.status==='rejected'?'Call declined.':row.status==='missed'?'Call was unanswered.':'Call ended.');
  await cleanupGaopCall(true);
 }
}
async function acceptGaopCall(){
 if(!state.call)return;
 if(state.call.status!=='accepted'){
  const {data,error}=await client.from('azi_app_calls').update({status:'accepted',accepted_at:new Date().toISOString()}).eq('id',state.call.id).eq('status','ringing').select('*').maybeSingle();
  if(error){toast('Could not accept call: '+error.message);return;}
  if(!data){toast('This call is no longer ringing. Refresh its status.');return;}
  state.call={...state.call,...data};
 }
 $('callAccept').hidden=true;$('callStatus').textContent='Joining call room...';
 await joinGaopCall();
}
async function getLiveKitClient(){return await import('https://esm.sh/livekit-client@2.26.2');}
function normalizeLiveKitServerUrl(value){const raw=String(value||'').trim();if(!raw)throw new Error('Call server URL is missing.');const candidate=/^https?:\/\//i.test(raw)?raw.replace(/^http:/i,'ws:').replace(/^https:/i,'wss:'):(/^(wss?|https?):\/\//i.test(raw)?raw:'wss://'+raw);const parsed=new URL(candidate);if(!['ws:','wss:'].includes(parsed.protocol)||!parsed.hostname)throw new Error('Call server URL is invalid.');return parsed.toString().replace(/\/$/,'');}
async function joinGaopCall(){
 if(state.callJoining||!state.call||state.callRoom)return;
 if(state.call.status!=='accepted'){toast('Accept the call first.');return;}
 state.callJoining=true;state.callReconnectAt=Date.now();$('callAccept').hidden=true;$('callStatus').textContent='Connecting to secure room...';
 let room=null;
 try{
  const LiveKit=await getLiveKitClient();
  if(!LiveKit?.Room||!LiveKit?.RoomEvent)throw new Error('LiveKit library did not load. Refresh the page and try again.');
  const {data,error}=await client.functions.invoke('azi-app-call-token',{body:{callId:state.call.id}});
  if(error)throw new Error('Requesting call room token: '+(error.message||'Failed'));
  if(!data?.serverUrl||!data?.token||!data?.roomName)throw new Error(data?.error||'Call room information is incomplete.');
  room=new LiveKit.Room({adaptiveStream:true,dynacast:true});
  state.callRoom=room;
  room.on(LiveKit.RoomEvent.ConnectionStateChanged,(connectionState)=>{
   if(state.callRoom!==room)return;
   if(connectionState==='connecting')$('callStatus').textContent='Connecting to room...';
   if(connectionState==='reconnecting')$('callStatus').textContent='Connection is unstable. Reconnecting...';
   if(connectionState==='connected')$('callStatus').textContent='Joined the call room. Waiting for the contact...';
  });
  room.on(LiveKit.RoomEvent.Reconnecting,()=>{$('callStatus').textContent='Network is unstable. Reconnecting the call...';});
  room.on(LiveKit.RoomEvent.Reconnected,()=>{$('callStatus').textContent='Call connection restored.';});
  room.on(LiveKit.RoomEvent.ParticipantConnected,()=>{$('callStatus').textContent='Call connected';});
  room.on(LiveKit.RoomEvent.TrackSubscribed,(track,publication,participant)=>{
   const el=track.attach();el.dataset.callTrack='remote';
   el.className=track.kind===LiveKit.Track.Kind.Video?'call-video':'call-audio';
   if(track.kind===LiveKit.Track.Kind.Audio){el.autoplay=true;el.playsInline=true;el.muted=false;el.volume=1;}
   $('callRemoteStage').appendChild(el);
   el.play?.().catch(()=>{$('callStatus').textContent='Select Enable Audio to hear sound.';});
   $('callStatus').textContent='Call connected';
  });
  room.on(LiveKit.RoomEvent.TrackUnsubscribed,(track)=>track.detach().forEach(el=>el.remove()));
  room.on(LiveKit.RoomEvent.Disconnected,(reason)=>{
   if(state.callRoom!==room||!state.call)return;
   state.callRoom=null;
   $('callStatus').textContent='Room connection lost. Automatic reconnection is continuing.';
   $('callAccept').textContent='Retry';
   $('callAccept').hidden=false;
   if(reason)console.warn('AZi LiveKit disconnected:',reason);
  });
  await room.connect(normalizeLiveKitServerUrl(data.serverUrl),data.token,{autoSubscribe:true,maxRetries:2,websocketTimeout:30000,peerConnectionTimeout:30000});
  await room.startAudio().catch(()=>{});
  if(state.call.call_type==='video'){
   await room.localParticipant.setCameraEnabled(true);
   state.callCamera=true;$('callCamera').textContent='Camera off';
   const pub=[...room.localParticipant.videoTrackPublications.values()].find(x=>x.track);
   if(pub?.track){const local=pub.track.attach();local.muted=true;local.className='call-video local';local.dataset.callTrack='local';$('callRemoteStage').appendChild(local);}
  }
  await room.localParticipant.setMicrophoneEnabled(true);
  state.callMuted=false;$('callMute').textContent='Muted';
  $('callStatus').textContent=room.remoteParticipants.size?'Call connected':'Joined the room. Waiting for the contact...';
 }catch(error){
  console.error('AZi LiveKit room connection failed:',error);
  if(room){if(state.callRoom===room)state.callRoom=null;try{await room.disconnect();}catch{}}
  const reason=error?.message||String(error)||'Unknown error';
  $('callStatus').textContent='Connection failed: '+reason;
  $('callAccept').textContent='Retry';
  $('callAccept').hidden=false;
  toast('Could not connect to call room: '+reason);
 }finally{state.callJoining=false;}
}
async function enableCallAudio(){
 if(!state.callRoom)return;
 try{
  await state.callRoom.startAudio();
  const elements=$('callRemoteStage').querySelectorAll('audio,video');
  for(const el of elements){if(el.tagName==='AUDIO'){el.muted=false;el.volume=1;}await el.play().catch(()=>{});}
  $('callStatus').textContent='Call audio enabled.';
 }catch(error){toast('Could not enable audio: '+(error.message||error));}
}
async function toggleCallMute(){
 if(!state.callRoom)return;
 state.callMuted=!state.callMuted;await state.callRoom.localParticipant.setMicrophoneEnabled(!state.callMuted);
 $('callMute').textContent=state.callMuted?'Enable audio':'Muted';
}
async function toggleCallCamera(){
 if(!state.callRoom)return;
 state.callCamera=!state.callCamera;await state.callRoom.localParticipant.setCameraEnabled(state.callCamera);
 $('callCamera').textContent=state.callCamera?'Camera off':'Turn on camera';
}
async function cleanupGaopCall(clearRecord=true){
 const room=state.callRoom;state.callRoom=null;
 if(room){try{await room.disconnect();}catch{}}
 state.callJoining=false;state.callMuted=false;state.callCamera=false;closeCallOverlay();
 if(clearRecord)state.call=null;
}
async function endGaopCall(){
 const call=state.call;if(!call){await cleanupGaopCall();return;}
 const nextStatus=call.status==='ringing'?(call.caller_id===state.user.id?'cancelled':'rejected'):'ended';
 const {error}=await client.from('azi_app_calls').update({status:nextStatus,ended_at:new Date().toISOString()}).eq('id',call.id).in('status',['ringing','accepted']);
 if(error)toast('Could not register call end on the server: '+error.message);
 await cleanupGaopCall();
}

function shareLocation(){if(!navigator.geolocation){toast('Location sharing is not supported.');return;}navigator.geolocation.getCurrentPosition(pos=>{const url='https://maps.google.com/?q='+pos.coords.latitude.toFixed(5)+','+pos.coords.longitude.toFixed(5);$('messageInput').value=url;toast('Location link added to the message box. Press Send to share it.');},()=>toast('Location permission was denied or location could not be retrieved.'),{enableHighAccuracy:true,timeout:12000});}
function applyAccent(color,save=true){if(!/^#[0-9a-f]{6}$/i.test(color))return;document.documentElement.style.setProperty('--accent',color);document.documentElement.style.setProperty('--accent2',color);document.documentElement.style.setProperty('--accent-rgb',color);const picker=$('accentPicker');if(picker)picker.value=color;const preset=$('palettePreset');if(preset)preset.value=['#b6a078','#537f70','#647c9b','#987b9d','#b87872'].includes(color.toLowerCase())?color.toLowerCase():'';if(save)localStorage.setItem('azi-messenger-accent',color);}
function loadTheme(){const saved=localStorage.getItem('azi-messenger-theme')||localStorage.getItem('gaop-theme');document.body.classList.toggle('dark',saved==='dark');applyAccent(localStorage.getItem('azi-messenger-accent')||'#b6a078',false);}
$('authSubmit').addEventListener('click',submitAuth);$('authPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();});
$('accountBtn').addEventListener('click',async()=>{if(!client)return;await client.auth.signOut();showAuth();authMessage('You have signed out.');});
$('newChatBtn').addEventListener('click',openModal);$('createChatBtn').addEventListener('click',searchPeople);$('newContactName').addEventListener('input',()=>{clearTimeout(state.searchTimer);state.searchTimer=setTimeout(searchPeople,450);});$('cancelModal').addEventListener('click',closeModal);$('modalClose').addEventListener('click',closeModal);$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
$('sendBtn').addEventListener('click',sendMessage);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});$('fileBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt';$('fileInput').click();});$('imageBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*';$('fileInput').click();});$('fileInput').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';await uploadMedia(file);});$('recordBtn').addEventListener('click',toggleRecording);$('dictationBtn').addEventListener('click',startDictation);$('locationBtn').addEventListener('click',shareLocation);$('audioCallBtn').addEventListener('click',()=>startGaopCall('audio'));$('videoCallBtn').addEventListener('click',()=>startGaopCall('video'));$('callAccept').addEventListener('click',acceptGaopCall);$('callEnableAudio').addEventListener('click',enableCallAudio);$('callMute').addEventListener('click',toggleCallMute);$('callCamera').addEventListener('click',toggleCallCamera);$('callEnd').addEventListener('click',endGaopCall);$('callClose').addEventListener('click',endGaopCall);$('detailsBtn').addEventListener('click',()=>toast('Contact ID: @'+(state.activePeer?.username||'')));$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('azi-messenger-theme',document.body.classList.contains('dark')?'dark':'light');});
$('paletteBtn').addEventListener('click',()=>$('accentPicker').click());
$('accentPicker').addEventListener('input',e=>applyAccent(e.target.value));
$('palettePreset').addEventListener('change',e=>{if(e.target.value)applyAccent(e.target.value);});
$('searchInput').addEventListener('input',renderContactList);
async function init(){
 loadTheme();initSpeechSettings();if(!client){authMessage('Supabase connection is unavailable.',true);return;}
 const {data:{session},error}=await client.auth.getSession();if(error){authMessage(error.message,true);return;}
 if(session){showApp(session.user);await loadConversations();}else showAuth();
 client.auth.onAuthStateChange((event,session)=>{if(session&&event==='SIGNED_IN'){showApp(session.user);loadConversations();}if(!session&&event==='SIGNED_OUT')showAuth();});
 if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
})();