(() => {
'use strict';
const $ = id => document.getElementById(id);
const SUPABASE_URL = 'https://vwapnekvffclveogeqkm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_lrsWM95rZcWpuq1hN7a_wQ_pcQIObTV';
const SHARED_AUTH_STORAGE_KEY = 'sb-vwapnekvffclveogeqkm-auth-token';
const client = window.supabase?.createClient ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { storageKey: SHARED_AUTH_STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
const state = { user:null, conversations:[], activeConversationId:null, activePeer:null, realtime:null, searchTimer:null, call:null, callRoom:null, callJoining:false, callMuted:false, callCamera:false, callPollTimer:null, callReconnectAt:0, groups:[], channels:[], activeGroupId:null, activeChannelId:null };
window.AZI_MESSENGER = {
 get client(){return client;},
 get user(){return state.user;},
 get conversations(){return state.conversations;},
 get activeConversationId(){return state.activeConversationId;},
 get activePeer(){return state.activePeer;},
 toast(message){toast(message);}
};
const toast = message => { const el=$('toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2800); };
function authMessage(message,isError=false){$('authMessage').textContent=message;$('authMessage').style.color=isError?'#e58d99':'var(--accent2)';}
function showApp(user){state.user=user;renderNamePulse();$('authScreen').hidden=true;document.querySelector('.app-shell').classList.remove('hidden');$('accountBtn').textContent=(user.user_metadata?.display_name||user.email||user.phone||'A').trim()[0].toUpperCase();loadTheme();startRealtime();}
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
  const avatar=document.createElement('span');avatar.className='contact-list-avatar';avatar.style.cssText='width:44px;height:44px;flex:0 0 44px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:var(--panel2);color:var(--accent);font-weight:bold';if(c.peer.avatar_url){const photo=document.createElement('img');photo.src=c.peer.avatar_url;photo.alt='';photo.loading='lazy';photo.style.cssText='width:100%;height:100%;object-fit:cover';avatar.appendChild(photo)}else avatar.textContent=(c.peer.display_name||c.peer.username||'A').trim()[0].toUpperCase();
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
function stopCallPolling(){window.AZI_CALLS?.stop();}
function startRealtime(){if(!client||!state.user||state.realtime)return;state.realtime=client.channel('gaop-user-inbox').on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},payload=>{loadConversations();if(payload.new.conversation_id===state.activeConversationId)renderMessage(payload.new);}).on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_message_media'},payload=>{if(payload.new.conversation_id===state.activeConversationId)renderMedia(payload.new);loadConversations();}).on('postgres_changes',{event:'*',schema:'public',table:'azi_app_calls'},payload=>window.AZI_CALLS?.onCallRow(payload)).on('postgres_changes',{event:'INSERT',schema:'public',table:'azi_messenger_group_messages'},payload=>{if(payload.new.group_id===state.activeGroupId)loadGroupMessages();}).on('postgres_changes',{event:'INSERT',schema:'public',table:'azi_messenger_channel_posts'},payload=>{if(payload.new.channel_id===state.activeChannelId)loadChannelPosts();}).subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){toast('Live messaging disconnected. Call checks will continue through a fallback route.');}});}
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
 if(row.media_kind==='image'){const img=document.createElement('img');img.src=url;img.alt=row.original_name||'Image';img.loading='lazy';img.className='chat-media media-open';img.tabIndex=0;img.setAttribute('role','button');img.title='Tap to enlarge';img.addEventListener('click',()=>openImageViewer(url,row.original_name||'AZi image'));img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openImageViewer(url,row.original_name||'AZi image');}});node.appendChild(img);const download=document.createElement('a');download.href=url;download.download=row.original_name||'azi-image';download.className='media-download media-download-modern';download.textContent='↓ Download image';download.rel='noopener';node.appendChild(download);}
 else if(row.media_kind==='video'){const video=document.createElement('video');video.src=url;video.controls=true;video.playsInline=true;video.preload='metadata';video.className='chat-media';node.appendChild(video);const download=document.createElement('a');download.href=url;download.download=row.original_name||'azi-video.mp4';download.className='media-download media-download-modern';download.textContent='↓ Download video';download.rel='noopener';node.appendChild(download);}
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

function startGaopCall(type){window.AZI_CALLS?.start(type);}
function acceptGaopCall(){window.AZI_CALLS?.accept();}
function enableCallAudio(){window.AZI_CALLS?.enableAudio();}
function toggleCallMute(){window.AZI_CALLS?.toggleMute();}
function toggleCallCamera(){window.AZI_CALLS?.toggleCamera();}
function endGaopCall(){window.AZI_CALLS?.end();}

function shareLocation(){if(!navigator.geolocation){toast('Location sharing is not supported.');return;}navigator.geolocation.getCurrentPosition(pos=>{const url='https://maps.google.com/?q='+pos.coords.latitude.toFixed(5)+','+pos.coords.longitude.toFixed(5);$('messageInput').value=url;toast('Location link added to the message box. Press Send to share it.');},()=>toast('Location permission was denied or location could not be retrieved.'),{enableHighAccuracy:true,timeout:12000});}
function applyAccent(color,save=true){if(!/^#[0-9a-f]{6}$/i.test(color))return;const legacyGold=['#b6a078','#d8b66d','#f0d89e','#e9cf91','#c49b52'].includes(color.toLowerCase());if(legacyGold)color='#6658d3';document.documentElement.style.setProperty('--accent',color);document.documentElement.style.setProperty('--accent2',color);document.documentElement.style.setProperty('--accent-rgb',color);const picker=$('accentPicker');if(picker)picker.value=color;const preset=$('palettePreset');if(preset)preset.value=['#6658d3','#229ed9','#537f70','#647c9b','#987b9d'].includes(color.toLowerCase())?color.toLowerCase():'';if(save)localStorage.setItem('azi-messenger-accent',color);}
function loadTheme(){const saved=localStorage.getItem('azi-messenger-theme')||localStorage.getItem('gaop-theme');document.body.classList.toggle('dark',saved==='dark');applyAccent(localStorage.getItem('azi-messenger-accent')||'#6658d3',false);}

function renderNamePulse(){
 const host=$('namePulse');if(!host)return;
 const names=[...new Set(state.conversations.map(c=>c.peer?.display_name||c.peer?.username).filter(Boolean))];
 const values=names.length?names:['AZi Messenger','Your community','Stay connected'];
 host.querySelectorAll('.pulse-track').forEach((track,index)=>{
  track.replaceChildren();
  const laneNames=[...values.slice(index),...values,...values];
  laneNames.forEach(name=>{const chip=document.createElement('span');chip.className='pulse-name';chip.textContent=name;track.appendChild(chip);});
 });
}
function openImageViewer(url,name){
 const modal=$('imageViewer'),img=$('viewerImage'),download=$('viewerDownload');
 if(!modal||!img||!download)return;
 img.src=url;img.alt=name||'Expanded image';download.href=url;download.download=(name||'azi-image').replace(/[\\/]/g,'_');modal.classList.remove('hidden');
}
function closeImageViewer(){const modal=$('imageViewer');if(!modal)return;modal.classList.add('hidden');$('viewerImage').removeAttribute('src');}
function communityToast(message){toast(message);}
function renderCommunityList(host,items,kind,members){
 host.replaceChildren();
 if(!items.length){const p=document.createElement('p');p.className='feature-note';p.textContent=kind==='group'?'No groups yet. Create the first group.':'No channels yet. Create a channel or explore public channels.';host.appendChild(p);return;}
 items.forEach(item=>{
  const card=document.createElement('article');card.className='community-card';
  const main=document.createElement('button');main.type='button';main.className='community-card-main';
  const title=document.createElement('b');title.textContent=item.name;
  const desc=document.createElement('small');desc.textContent=item.description|| (kind==='group'?'Community group':'Broadcast channel');
  const meta=document.createElement('span');meta.textContent=kind==='group'?(item.is_private?'Private group':'Public group'):(item.is_public?'Public channel':'Private channel');
  main.append(title,desc,meta);main.addEventListener('click',()=>kind==='group'?openGroup(item):openChannel(item));card.appendChild(main);
  const isMember=members.has(item.id)||(kind==='group'?item.created_by===state.user.id:item.owner_id===state.user.id);
  if(!isMember){
   const join=document.createElement('button');join.type='button';join.className='secondary-btn community-join';join.textContent='Join';
   join.addEventListener('click',()=>kind==='group'?joinGroup(item):joinChannel(item));card.appendChild(join);
  }
  host.appendChild(card);
 });
}
async function loadCommunityData(){
 if(!state.user)return;
 const [g,m,c,cm]=await Promise.all([
  client.from('azi_messenger_groups').select('id,name,description,created_by,is_private,created_at').order('created_at',{ascending:false}),
  client.from('azi_messenger_group_members').select('group_id,role').eq('user_id',state.user.id),
  client.from('azi_messenger_channels').select('id,name,description,owner_id,is_public,created_at').order('created_at',{ascending:false}),
  client.from('azi_messenger_channel_members').select('channel_id,role').eq('user_id',state.user.id)
 ]);
 if(g.error||m.error||c.error||cm.error){communityToast('Could not load communities: '+(g.error||m.error||c.error||cm.error).message);return;}
 state.groups=g.data||[];state.channels=c.data||[];
 renderCommunityList($('groupList'),state.groups,'group',new Set((m.data||[]).map(x=>x.group_id)));
 renderCommunityList($('channelList'),state.channels,'channel',new Set((cm.data||[]).map(x=>x.channel_id)));
}
async function createCommunity(kind){
 const name=prompt(kind==='group'?'Group name':'Channel name');if(!name||name.trim().length<2)return;
 const description=prompt('Short description (optional)')||'';
 const isPrivate=kind==='group'?confirm('Make this group private? Press Cancel for public.'):!confirm('Make this channel public? Press Cancel for private.');
 const table=kind==='group'?'azi_messenger_groups':'azi_messenger_channels';
 const ownerField=kind==='group'?'created_by':'owner_id';
 const privacyField=kind==='group'?'is_private':'is_public';
 const payload={name:name.trim(),description:description.trim(),[ownerField]:state.user.id,[privacyField]:kind==='group'?isPrivate:!isPrivate};
 const {data,error}=await client.from(table).insert(payload).select('id').single();
 if(error){communityToast('Could not create '+kind+': '+error.message);return;}
 const memberTable=kind==='group'?'azi_messenger_group_members':'azi_messenger_channel_members';
 const idField=kind==='group'?'group_id':'channel_id';
 const {error:memberError}=await client.from(memberTable).insert({[idField]:data.id,user_id:state.user.id,role:'owner'});
 if(memberError){communityToast('Created, but owner membership failed: '+memberError.message);return;}
 communityToast((kind==='group'?'Group':'Channel')+' created.');await loadCommunityData();
}
async function joinGroup(group){
 const {error}=await client.from('azi_messenger_group_members').insert({group_id:group.id,user_id:state.user.id,role:'member'});
 if(error){communityToast('Could not join group: '+error.message);return;}
 await loadCommunityData();openGroup(group);
}
async function joinChannel(channel){
 const {error}=await client.from('azi_messenger_channel_members').insert({channel_id:channel.id,user_id:state.user.id,role:'subscriber'});
 if(error){communityToast('Could not subscribe: '+error.message);return;}
 await loadCommunityData();openChannel(channel);
}
async function openGroup(group){
 state.activeGroupId=group.id;$('groupDetail').classList.remove('hidden');$('groupDetailName').textContent=group.name;$('groupDetailMeta').textContent=group.is_private?'Private group':'Public group';
 const {data:membership}=await client.from('azi_messenger_group_members').select('role').eq('group_id',group.id).eq('user_id',state.user.id).maybeSingle();const admin=['owner','admin','moderator'].includes(membership?.role);$('groupInviteBtn').classList.toggle('hidden',!admin);$('groupManageBtn').classList.toggle('hidden',!admin);await loadGroupMessages();
}
async function loadGroupMessages(){
 if(!state.activeGroupId)return;
 const host=$('groupMessages');host.replaceChildren();
 const {data,error}=await client.from('azi_messenger_group_messages').select('id,sender_id,body,created_at').eq('group_id',state.activeGroupId).order('created_at',{ascending:true}).limit(150);
 if(error){communityToast('Could not load group messages: '+error.message);return;}
 (data||[]).forEach(row=>{const item=document.createElement('article');item.className='community-message'+(row.sender_id===state.user.id?' mine':'');const body=document.createElement('p');body.textContent=row.body;const meta=document.createElement('small');meta.textContent=new Date(row.created_at).toLocaleString();item.append(body,meta);host.appendChild(item);});
 host.scrollTop=host.scrollHeight;
}
async function sendGroupMessage(){
 const input=$('groupMessageInput'),body=input.value.trim();if(!body||!state.activeGroupId)return;
 const {error}=await client.from('azi_messenger_group_messages').insert({group_id:state.activeGroupId,sender_id:state.user.id,body});
 if(error){communityToast('Could not send group message: '+error.message);return;}input.value='';await loadGroupMessages();
}
async function openChannel(channel){
 state.activeChannelId=channel.id;$('channelDetail').classList.remove('hidden');$('channelDetailName').textContent=channel.name;$('channelDetailMeta').textContent=channel.is_public?'Public channel':'Private channel';const owner=channel.owner_id===state.user.id;$('channelOwnerTag').textContent=owner?'Owner · Manage':'Subscriber';$('channelComposer').classList.toggle('hidden',!owner);$('channelInviteBtn').classList.toggle('hidden',!owner);$('channelManageBtn').classList.toggle('hidden',!owner);$('channelLeaveBtn').classList.toggle('hidden',owner);await loadChannelPosts();
}
async function loadChannelPosts(){
 if(!state.activeChannelId)return;
 const host=$('channelPosts');host.replaceChildren();
 const {data,error}=await client.from('azi_messenger_channel_posts').select('id,author_id,body,created_at').eq('channel_id',state.activeChannelId).order('created_at',{ascending:true}).limit(150);
 if(error){communityToast('Could not load channel posts: '+error.message);return;}
 (data||[]).forEach(row=>{const item=document.createElement('article');item.className='community-message';const body=document.createElement('p');body.textContent=row.body;const meta=document.createElement('small');meta.textContent=new Date(row.created_at).toLocaleString();item.append(body,meta);host.appendChild(item);});
 host.scrollTop=host.scrollHeight;
}
async function publishChannelPost(){
 const input=$('channelPostInput'),body=input.value.trim();if(!body||!state.activeChannelId)return;
 const {error}=await client.from('azi_messenger_channel_posts').insert({channel_id:state.activeChannelId,author_id:state.user.id,body});
 if(error){communityToast('Could not publish: '+error.message);return;}input.value='';await loadChannelPosts();
}
async function inviteCommunityMember(kind){
 const username=prompt('Enter the AZi username to invite');if(!username||username.trim().length<2)return;
 const {data:profile,error}=await client.from('profiles').select('id,username').eq('username',username.trim()).maybeSingle();
 if(error||!profile){communityToast('User not found.');return;}
 const table=kind==='group'?'azi_messenger_group_members':'azi_messenger_channel_members',key=kind==='group'?'group_id':'channel_id',id=kind==='group'?state.activeGroupId:state.activeChannelId;
 if(!id)return;
 const role=kind==='group'?'member':'subscriber';
 const {error:inviteError}=await client.from(table).insert({[key]:id,user_id:profile.id,role});
 if(inviteError){communityToast('Invite failed: '+inviteError.message);return;}
 communityToast('Member added.');
}

async function manageGroupMember(){
 const username=prompt('Enter the group member username');if(!username||!state.activeGroupId)return;
 const {data:user}=await client.from('profiles').select('id,username').eq('username',username.trim()).maybeSingle();if(!user){communityToast('User not found.');return;}
 const action=(prompt('Choose role: admin, moderator, member, or remove','member')||'').trim().toLowerCase();
 if(action==='remove'){const {error}=await client.from('azi_messenger_group_members').delete().eq('group_id',state.activeGroupId).eq('user_id',user.id);if(error)communityToast('Could not remove member: '+error.message);else communityToast('Member removed.');return;}
 if(!['admin','moderator','member'].includes(action)){communityToast('Role not recognized.');return;}
 const {error}=await client.from('azi_messenger_group_members').update({role:action}).eq('group_id',state.activeGroupId).eq('user_id',user.id);
 communityToast(error?'Could not update role: '+error.message:'Member role updated.');
}
async function manageChannelMember(){
 const username=prompt('Enter the subscriber username');if(!username||!state.activeChannelId)return;
 const {data:user}=await client.from('profiles').select('id,username').eq('username',username.trim()).maybeSingle();if(!user){communityToast('User not found.');return;}
 const action=(prompt('Choose role: moderator, subscriber, or remove','subscriber')||'').trim().toLowerCase();
 if(action==='remove'){const {error}=await client.from('azi_messenger_channel_members').delete().eq('channel_id',state.activeChannelId).eq('user_id',user.id);communityToast(error?'Could not remove subscriber: '+error.message:'Subscriber removed.');return;}
 if(!['moderator','subscriber'].includes(action)){communityToast('Role not recognized.');return;}
 const {error}=await client.from('azi_messenger_channel_members').update({role:action}).eq('channel_id',state.activeChannelId).eq('user_id',user.id);
 communityToast(error?'Could not update subscriber: '+error.message:'Subscriber role updated.');
}
async function leaveChannel(){
 if(!state.activeChannelId||!confirm('Leave this channel?'))return;
 const {error}=await client.from('azi_messenger_channel_members').delete().eq('channel_id',state.activeChannelId).eq('user_id',state.user.id);
 if(error){communityToast('Could not leave channel: '+error.message);return;}
 state.activeChannelId=null;$('channelDetail').classList.add('hidden');await loadCommunityData();communityToast('You left the channel.');
}

window.AZI_MESSENGER_UI={inviteGroup:()=>inviteCommunityMember('group'),inviteChannel:()=>inviteCommunityMember('channel'),manageGroup:manageGroupMember,manageChannel:manageChannelMember,leaveChannel};
async function loadCreatorDashboard(){
 if(!state.user)return;
 const status=$('creatorStatus');status.textContent='Loading your video statistics…';
 const [v,e,m]=await Promise.all([
  client.from('azi_user_videos').select('id,title,views_count,downloads_count,created_at').eq('user_id',state.user.id).order('created_at',{ascending:false}).limit(50),
  client.from('azi_creator_earnings').select('amount,currency_code,status,source,created_at').eq('creator_id',state.user.id),
  client.from('azi_creator_monetization').select('status,preferred_payout_method,country_code,review_note').eq('user_id',state.user.id).maybeSingle()
 ]);
 if(v.error||e.error||m.error){status.textContent='Some creator statistics could not be loaded: '+(v.error||e.error||m.error).message;return;}
 const videos=v.data||[],earnings=e.data||[];
 $('creatorVideoCount').textContent=String(videos.length);
 $('creatorViews').textContent=videos.reduce((n,x)=>n+Number(x.views_count||0),0).toLocaleString();
 $('creatorDownloads').textContent=videos.reduce((n,x)=>n+Number(x.downloads_count||0),0).toLocaleString();
 const total=earnings.filter(x=>x.status!=='reversed').reduce((n,x)=>n+Number(x.amount||0),0);
 const currency=earnings[0]?.currency_code||'USD';$('creatorEarnings').textContent=total.toFixed(2)+' '+currency;
 status.textContent=m.data?'Creator program status: '+m.data.status:'Creator monetization application is not registered.';
 const host=$('creatorVideoList');host.replaceChildren();
 if(!videos.length){const p=document.createElement('p');p.className='feature-note';p.textContent='No uploaded videos are linked to this account yet.';host.appendChild(p);}
 videos.forEach(video=>{const card=document.createElement('article');card.className='creator-video-card';const title=document.createElement('b');title.textContent=video.title||'Untitled video';const stats=document.createElement('small');stats.textContent=Number(video.views_count||0).toLocaleString()+' views · '+Number(video.downloads_count||0).toLocaleString()+' downloads';card.append(title,stats);host.appendChild(card);});
}

$('authSubmit').addEventListener('click',submitAuth);$('authPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();});
$('accountBtn').addEventListener('click',async()=>{if(!client)return;await client.auth.signOut();showAuth();authMessage('You have signed out.');});
$('newChatBtn').addEventListener('click',openModal);$('createChatBtn').addEventListener('click',searchPeople);$('newContactName').addEventListener('input',()=>{clearTimeout(state.searchTimer);state.searchTimer=setTimeout(searchPeople,450);});$('cancelModal').addEventListener('click',closeModal);$('modalClose').addEventListener('click',closeModal);$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
$('sendBtn').addEventListener('click',sendMessage);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});$('fileBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt';$('fileInput').click();});$('imageBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*';$('fileInput').click();});$('fileInput').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';await uploadMedia(file);});$('recordBtn').addEventListener('click',toggleRecording);$('dictationBtn').addEventListener('click',startDictation);$('locationBtn').addEventListener('click',shareLocation);$('audioCallBtn').addEventListener('click',()=>startGaopCall('audio'));$('videoCallBtn').addEventListener('click',()=>startGaopCall('video'));$('callAccept').addEventListener('click',acceptGaopCall);$('callEnableAudio').addEventListener('click',enableCallAudio);$('callMute').addEventListener('click',toggleCallMute);$('callCamera').addEventListener('click',toggleCallCamera);$('callEnd').addEventListener('click',endGaopCall);$('callClose').addEventListener('click',endGaopCall);$('detailsBtn').addEventListener('click',()=>toast('Contact ID: @'+(state.activePeer?.username||'')));$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('azi-messenger-theme',document.body.classList.contains('dark')?'dark':'light');});
$('paletteBtn').addEventListener('click',()=>$('accentPicker').click());
$('accentPicker').addEventListener('input',e=>applyAccent(e.target.value));
$('palettePreset').addEventListener('change',e=>{if(e.target.value)applyAccent(e.target.value);});
$('searchInput').addEventListener('input',renderContactList);
$('createGroupBtn')?.addEventListener('click',()=>createCommunity('group'));$('createChannelBtn')?.addEventListener('click',()=>createCommunity('channel'));$('sendGroupMessageBtn')?.addEventListener('click',sendGroupMessage);$('groupMessageInput')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sendGroupMessage();}});$('publishChannelPostBtn')?.addEventListener('click',publishChannelPost);$('refreshCreatorBtn')?.addEventListener('click',loadCreatorDashboard);$('groupConferenceBtn')?.addEventListener('click',()=>communityToast('Group conference needs an SFU media service. One-to-one calling is available now.'));$('groupManageBtn')?.addEventListener('click',manageGroupMember);$('channelManageBtn')?.addEventListener('click',manageChannelMember);$('channelLeaveBtn')?.addEventListener('click',leaveChannel);$('viewerClose')?.addEventListener('click',closeImageViewer);$('imageViewer')?.addEventListener('click',e=>{if(e.target===$('imageViewer'))closeImageViewer();});document.querySelectorAll('[data-community-tab]').forEach(btn=>btn.addEventListener('click',()=>{const groups=btn.dataset.communityTab==='groups';document.querySelectorAll('[data-community-tab]').forEach(x=>x.classList.toggle('active',x===btn));$('groupsPanel').classList.toggle('hidden',!groups);$('channelsPanel').classList.toggle('hidden',groups);}));
async function init(){
 loadTheme();initSpeechSettings();if(!client){authMessage('Supabase connection is unavailable.',true);return;}
 const {data:{session},error}=await client.auth.getSession();if(error){authMessage(error.message,true);return;}
 if(session){showApp(session.user);await loadConversations();await loadCommunityData();await loadCreatorDashboard();}else showAuth();
 client.auth.onAuthStateChange((event,session)=>{if(session&&event==='SIGNED_IN'){showApp(session.user);loadConversations();loadCommunityData();loadCreatorDashboard();}if(!session&&event==='SIGNED_OUT')showAuth();});
 if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
})();