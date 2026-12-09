(() => {
'use strict';
const api = () => window.AZI_MESSENGER;
const $ = id => document.getElementById(id);
const state = { userId:null, channels:new Map(), call:null, pc:null, localStream:null, remoteStream:null, pendingIce:[], iceServers:null, iceExpiresAt:0, ringTimer:null, readyTimer:null, syncTimer:null, restarting:false };
const STUN_ONLY = [{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
const user = () => api()?.user || null;
const db = () => api()?.client || null;
function setStatus(s){ if($('callStatus')) $('callStatus').textContent=s; }
function overlay(title,status,incoming,type){
 $('callTitle').textContent=title;setStatus(status);$('callAccept').hidden=!incoming;
 $('callAccept').textContent='Accept call';$('callEnd').textContent=incoming?'Decline call':'End call';
 $('callCamera').hidden=type!=='video';$('callEnableAudio').hidden=true;$('callOverlay').hidden=false;
}
function closeOverlay(){
 $('callOverlay').hidden=true;$('callRemoteStage').replaceChildren();
 $('callAccept').hidden=true;$('callCamera').hidden=true;$('callEnableAudio').hidden=true;
 $('callEnd').textContent='End call';
}
async function loadIce(){
 if(state.iceServers&&Date.now()<state.iceExpiresAt-60000)return state.iceServers;
 try{
  const {data,error}=await db().functions.invoke('azi-webrtc-ice');
  if(error)throw error;
  if(Array.isArray(data?.iceServers)&&data.iceServers.length){
   state.iceServers=data.iceServers;state.iceExpiresAt=data.credentialExpiresAt?data.credentialExpiresAt*1000:Date.now()+300000;
   if(!data.turnConfigured)console.info('AZi WebRTC: TURN is not configured; some networks may block direct calls.');
   return state.iceServers;
  }
 }catch(e){console.warn('ICE configuration unavailable; using STUN only.',e);}
 state.iceServers=STUN_ONLY;state.iceExpiresAt=Date.now()+300000;return state.iceServers;
}
function topic(id){if(!/^[0-9a-f-]{36}$/i.test(String(id||'')))throw new Error('Invalid conversation ID.');return 'azi-call:'+id;}
async function ensureChannel(id){
 const old=state.channels.get(id);if(old){await old.joined;return old.channel;}
 if(!db()||!user())throw new Error('Sign in to AZi before calling.');
 const channel=db().channel(topic(id),{config:{private:true,broadcast:{ack:true,self:false}}});
 let resolveJoin,rejectJoin;
 const entry={channel,joined:new Promise((resolve,reject)=>{resolveJoin=resolve;rejectJoin=reject;})};
 const bind=(event,fn)=>channel.on('broadcast',{event},({payload})=>Promise.resolve(fn(payload||{})).catch(e=>{console.error('AZi call signal:',e);setStatus(e.message||'Call signaling error.');}));
 bind('call_ready',onReady);bind('call_offer',onOffer);bind('call_answer',onAnswer);
 bind('ice_candidate',onCandidate);bind('call_decline',onDecline);bind('call_end',onEnd);
 bind('call_busy',onBusy);bind('call_restart_request',onRestartRequest);
 bind('call_restart_offer',onRestartOffer);bind('call_restart_answer',onRestartAnswer);
 state.channels.set(id,entry);
 channel.subscribe(status=>{
  if(status==='SUBSCRIBED')resolveJoin(true);
  else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status))rejectJoin(new Error('Private call channel failed. Check Realtime authorization and internet.'));
 });
 try{await entry.joined;return channel;}catch(error){state.channels.delete(id);try{await db().removeChannel(channel);}catch{}throw error;}
}
async function signal(event,details={}){
 const c=state.call;if(!c)throw new Error('No active call.');
 const entry=state.channels.get(c.conversation_id);if(!entry)throw new Error('Call channel is not connected.');
 const to=c.caller_id===user().id?c.callee_id:c.caller_id;
 const result=await entry.channel.send({type:'broadcast',event,payload:{...details,call_id:c.id,conversation_id:c.conversation_id,from:user().id,to}});
 if(result!=='ok')throw new Error('Could not send call signal: '+result);
}
async function getMedia(type){
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Calls require HTTPS or the secure AZi app context and microphone/camera permission.');
 return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:type==='video'?{facingMode:'user',width:{ideal:1280},height:{ideal:720}}:false});
}
function mediaElements(){
 const stage=$('callRemoteStage');stage.replaceChildren();
 if(state.call.call_type==='video'){
  const remote=document.createElement('video');remote.className='call-video remote';remote.autoplay=true;remote.playsInline=true;
  const local=document.createElement('video');local.className='call-video local';local.autoplay=true;local.muted=true;local.playsInline=true;
  stage.append(remote,local);state.remoteVideo=remote;state.localVideo=local;
 }else{
  const remote=document.createElement('audio');remote.className='call-audio';remote.autoplay=true;stage.append(remote);state.remoteAudio=remote;
 }
}
function makePeer(){
 if(state.pc)return state.pc;
 const callId=state.call.id,pc=new RTCPeerConnection({iceServers:state.iceServers||STUN_ONLY,iceCandidatePoolSize:2});
 state.pc=pc;state.remoteStream=new MediaStream();mediaElements();
 if(state.localStream){state.localStream.getTracks().forEach(t=>pc.addTrack(t,state.localStream));if(state.localVideo)state.localVideo.srcObject=state.localStream;}
 pc.onicecandidate=e=>{if(e.candidate&&state.call?.id===callId)signal('ice_candidate',{candidate:e.candidate.toJSON()}).catch(err=>setStatus(err.message));};
 pc.ontrack=e=>{
  if(!state.remoteStream.getTracks().some(t=>t.id===e.track.id))state.remoteStream.addTrack(e.track);
  const target=state.call?.call_type==='video'?state.remoteVideo:state.remoteAudio;
  if(target){target.srcObject=state.remoteStream;target.play?.().catch(()=>{$('callEnableAudio').hidden=false;setStatus('Tap Enable audio to hear the contact.');});}
 };
 pc.onconnectionstatechange=()=>{
  if(state.pc!==pc||state.call?.id!==callId)return;
  if(pc.connectionState==='connected'){setStatus('Call connected.');$('callEnableAudio').hidden=false;}
  else if(pc.connectionState==='connecting')setStatus('Connecting securely…');
  else if(pc.connectionState==='disconnected'){setStatus('Network unstable. Restoring the call…');window.setTimeout(()=>{if(state.pc===pc&&pc.connectionState==='disconnected')restart();},5000);}
  else if(pc.connectionState==='failed')restart();
 };
 pc.oniceconnectionstatechange=()=>{if(state.pc===pc&&pc.iceConnectionState==='failed')restart();};
 return pc;
}
async function flushIce(){
 if(!state.pc?.remoteDescription)return;
 for(const c of state.pendingIce.splice(0)){try{await state.pc.addIceCandidate(c);}catch(e){console.warn('Queued ICE rejected:',e);}}
}
async function onCandidate(p){
 if(!state.call||p.call_id!==state.call.id||p.to!==user()?.id||!p.candidate)return;
 if(!state.pc?.remoteDescription)state.pendingIce.push(p.candidate);
 else try{await state.pc.addIceCandidate(p.candidate);}catch(e){console.warn('ICE candidate rejected:',e);}
}
async function onReady(p){
 if(!state.call||state.call.role!=='caller'||p.call_id!==state.call.id||p.to!==user()?.id||state.call.offerSent)return;
 state.call.offerSent=true;
 try{await loadIce();const pc=makePeer();const offer=await pc.createOffer();await pc.setLocalDescription(offer);await signal('call_offer',{sdp:pc.localDescription.toJSON()});setStatus('Ringing… waiting for the contact to answer.');}
 catch(e){setStatus('Could not start call: '+e.message);await finish('cancelled',false);}
}
async function onOffer(p){if(state.call?.role==='callee'&&p.call_id===state.call.id&&p.to===user()?.id&&p.sdp){if(state.readyTimer){window.clearInterval(state.readyTimer);state.readyTimer=null;}state.call.offer=p.sdp;setStatus('Incoming call. Accept to connect.');}}
async function onAnswer(p){
 if(!state.call||state.call.role!=='caller'||p.call_id!==state.call.id||p.to!==user()?.id||!p.sdp||!state.pc)return;
 await state.pc.setRemoteDescription(p.sdp);await flushIce();setStatus('Answer received. Connecting…');
}
async function onDecline(p){if(state.call&&p.call_id===state.call.id&&p.to===user()?.id){api()?.toast?.('The contact declined the call.');await cleanup();}}
async function onEnd(p){if(state.call&&p.call_id===state.call.id&&p.to===user()?.id){setStatus('The contact ended the call.');await cleanup();}}
async function onBusy(p){if(state.call&&p.call_id===state.call.id&&p.to===user()?.id){api()?.toast?.('The contact is already in another call.');await finish('cancelled',false);}}
async function onRestartRequest(p){if(state.call?.role==='caller'&&p.call_id===state.call.id&&p.to===user()?.id)await restart(true);}
async function onRestartOffer(p){
 if(!state.call||p.call_id!==state.call.id||p.to!==user()?.id||!p.sdp||!state.pc)return;
 await state.pc.setRemoteDescription(p.sdp);const answer=await state.pc.createAnswer();await state.pc.setLocalDescription(answer);
 await signal('call_restart_answer',{sdp:state.pc.localDescription.toJSON()});await flushIce();
}
async function onRestartAnswer(p){if(state.call?.role==='caller'&&p.call_id===state.call.id&&p.to===user()?.id&&p.sdp&&state.pc){await state.pc.setRemoteDescription(p.sdp);await flushIce();setStatus('Call connection restored.');}}
async function restart(force=false){
 if(!state.call||!state.pc||state.restarting)return;
 if(state.call.role!=='caller'){try{await signal('call_restart_request');}catch{}return;}
 state.restarting=true;
 try{state.pc.restartIce();const offer=await state.pc.createOffer({iceRestart:true});await state.pc.setLocalDescription(offer);await signal('call_restart_offer',{sdp:state.pc.localDescription.toJSON()});setStatus(force?'Refreshing network route…':'Restoring call connection…');}
 catch(e){setStatus('Could not restore connection: '+e.message);}
 finally{window.setTimeout(()=>{state.restarting=false;},2500);}
}
function ringTimeout(){
 clearRing();state.ringTimer=window.setTimeout(()=>{if(state.call?.status==='ringing')finish('missed',false);},45000);
}
function clearRing(){if(state.ringTimer)window.clearTimeout(state.ringTimer);if(state.readyTimer)window.clearInterval(state.readyTimer);state.ringTimer=null;state.readyTimer=null;}
async function onCallRow(payload){
 const row=payload?.new||payload?.old,u=user();if(!row||!u)return;
 if(payload.eventType==='INSERT'&&row.callee_id===u.id&&row.status==='ringing'){
  if(state.call){if(state.call.id!==row.id){try{const ch=await ensureChannel(row.conversation_id);await ch.send({type:'broadcast',event:'call_busy',payload:{call_id:row.id,conversation_id:row.conversation_id,from:u.id,to:row.caller_id}});}catch(e){console.warn('Could not send busy signal:',e);}}return;}
  state.call={...row,role:'callee',phase:'ringing'};
  try{await ensureChannel(row.conversation_id);overlay('Incoming '+row.call_type+' call','Incoming call from your AZi contact.',true,row.call_type);await signal('call_ready');state.readyTimer=window.setInterval(()=>{if(state.call?.role==='callee'&&state.call.status==='ringing')signal('call_ready').catch(()=>{});else{window.clearInterval(state.readyTimer);state.readyTimer=null;}},1400);ringTimeout();}
  catch(e){setStatus('Incoming call could not connect: '+e.message);await finish('missed',false);}
  return;
 }
 if(state.call&&row.id===state.call.id){
  state.call={...state.call,...row};
  if(['rejected','cancelled','ended','missed'].includes(row.status)){api()?.toast?.(row.status==='missed'?'The call was unanswered.':'Call ended.');await cleanup();}
  else if(row.status==='accepted'){clearRing();if(state.call.role==='caller')setStatus('Call accepted. Connecting…');}
 }
}
async function start(type){
 const u=user(),conversationId=api()?.activeConversationId;
 const peer=api()?.activePeer||api()?.conversations?.find(c=>c.id===conversationId)?.peer;
 if(!u||!conversationId||!peer?.id){api()?.toast?.('Open a private conversation before starting a call.');return;}
 if(state.call){api()?.toast?.('A call is already active.');return;}
 if(!['audio','video'].includes(type))return;
 try{
  overlay(type==='video'?'Video call':'Audio call','Requesting microphone permission…',false,type);
  state.iceServers=null;
  const [stream]=await Promise.all([getMedia(type),loadIce()]);
  state.localStream=stream;await ensureChannel(conversationId);
  const {data,error}=await db().from('azi_app_calls').insert({conversation_id:conversationId,caller_id:u.id,callee_id:peer.id,call_type:type,status:'ringing'}).select('*').single();
  if(error)throw error;
  state.call={...data,role:'caller',phase:'ringing',peer};
  overlay(type==='video'?'Video call':'Audio call','Calling '+(peer.display_name||peer.username||'contact')+'…',false,type);
  if(type==='video'){mediaElements();if(state.localVideo)state.localVideo.srcObject=stream;}
  ringTimeout();
 }catch(e){console.error('AZi WebRTC start failed:',e);api()?.toast?.('Could not start call: '+(e.message||e));await cleanup();}
}
async function accept(){
 if(!state.call||state.call.role!=='callee'||state.call.status!=='ringing')return;
 try{
  clearRing();setStatus('Requesting microphone/camera permission…');
  const [stream]=await Promise.all([getMedia(state.call.call_type),loadIce()]);state.localStream=stream;
  const {data,error}=await db().from('azi_app_calls').update({status:'accepted',accepted_at:new Date().toISOString()})
   .eq('id',state.call.id).eq('status','ringing').select('*').maybeSingle();
  if(error)throw error;if(!data)throw new Error('This call is no longer available.');
  state.call={...state.call,...data};const pc=makePeer();
  if(!state.call.offer)await new Promise((resolve,reject)=>{
   const timeout=window.setTimeout(()=>{window.clearInterval(check);reject(new Error('Caller offer timed out.'));},12000);
   const check=window.setInterval(()=>{if(state.call?.offer){window.clearTimeout(timeout);window.clearInterval(check);resolve(true);}},150);
  });
  await pc.setRemoteDescription(state.call.offer);await flushIce();
  const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await signal('call_answer',{sdp:pc.localDescription.toJSON()});
  $('callAccept').hidden=true;$('callEnd').textContent='End call';setStatus('Answer sent. Connecting…');
 }catch(e){api()?.toast?.('Could not accept call: '+e.message);await finish('rejected',false);}
}
async function updateStatus(status){
 if(!state.call||!db())return;
 const {error}=await db().from('azi_app_calls').update({status,ended_at:new Date().toISOString()})
  .eq('id',state.call.id).in('status',['ringing','accepted']);
 if(error)console.warn('Call status update failed:',error);
}
async function finish(status,notify=true){
 if(!state.call){await cleanup();return;}
 const c=state.call,u=user();
 const next=status||(c.status==='ringing'?(c.caller_id===u?.id?'cancelled':'rejected'):'ended');
 if(notify)try{await signal(next==='rejected'?'call_decline':'call_end');}catch{}
 await updateStatus(next);await cleanup();
}
async function cleanup(){
 clearRing();const pc=state.pc;state.pc=null;
 if(pc){pc.ontrack=null;pc.onicecandidate=null;try{pc.close();}catch{}}
 if(state.localStream)state.localStream.getTracks().forEach(t=>t.stop());
 state.localStream=null;state.remoteStream=null;state.pendingIce=[];
 state.localVideo=null;state.remoteVideo=null;state.remoteAudio=null;
 state.call=null;state.restarting=false;closeOverlay();
}
async function enableAudio(){
 for(const el of $('callRemoteStage').querySelectorAll('audio,video')){el.muted=false;try{await el.play();}catch{}}
 setStatus('Audio playback enabled.');
}
function toggleMute(){
 const track=state.localStream?.getAudioTracks()[0];if(!track)return;
 track.enabled=!track.enabled;$('callMute').textContent=track.enabled?'Mute':'Enable microphone';
}
function toggleCamera(){
 const track=state.localStream?.getVideoTracks()[0];if(!track)return;
 track.enabled=!track.enabled;$('callCamera').textContent=track.enabled?'Camera off':'Turn on camera';
}
async function pollActive(){
 if(!state.call||!db())return;
 const {data,error}=await db().from('azi_app_calls').select('*').eq('id',state.call.id).maybeSingle();
 if(error){console.warn('Active call status poll failed:',error);return;}
 if(!data){await cleanup();return;}
 if(data.status!==state.call.status)await onCallRow({eventType:'UPDATE',new:data});
}
async function pollIncoming(){
 const u=user();if(!u||state.call||!db())return;
 const cutoff=new Date(Date.now()-60000).toISOString();
 const {data,error}=await db().from('azi_app_calls').select('*').eq('callee_id',u.id).eq('status','ringing')
  .gte('created_at',cutoff).order('created_at',{ascending:false}).limit(1).maybeSingle();
 if(!error&&data)await onCallRow({eventType:'INSERT',new:data});
}
async function syncChannels(){
 const u=user();if(!u||!db())return;
 if(state.userId&&state.userId!==u.id)await stop();
 state.userId=u.id;
 const ids=new Set((api()?.conversations||[]).map(c=>c.id).filter(Boolean));
 if(api()?.activeConversationId)ids.add(api().activeConversationId);
 for(const id of ids)if(!state.channels.has(id))ensureChannel(id).catch(e=>console.warn('AZi call channel:',e));
}
async function stop(){
 clearRing();if(state.call)await cleanup();
 for(const entry of state.channels.values()){try{await db()?.removeChannel(entry.channel);}catch{}}
 state.channels.clear();state.userId=null;
}
function boot(){
 if(state.syncTimer)return;
 state.syncTimer=window.setInterval(()=>{syncChannels().catch(console.warn);if(state.call)pollActive().catch(console.warn);else pollIncoming().catch(console.warn);},2500);
 syncChannels().catch(console.warn);
}
window.AZI_CALLS={start,accept,enableAudio,toggleMute,toggleCamera,end:()=>finish(),stop,onCallRow};
boot();
window.addEventListener('pagehide',()=>{if(state.localStream)state.localStream.getTracks().forEach(t=>t.stop());if(state.pc)state.pc.close();});
})();