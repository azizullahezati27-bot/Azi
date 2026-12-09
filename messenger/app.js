(() => {
'use strict';
const $ = id => document.getElementById(id);

const M_LANGS=['en','fa','prs','ps','ar','ur','uz','es','fr'];
const M_TEXT={
en:['Your AZi account','Sign in to AZi Messenger','Sign in with your main AZi account. Registration is handled in the main app.','Email or phone number','Email or phone with country code','Password','Sign in','Use your AZi account credentials to sign in.','To create an account, use the main AZi app.','Your connections','Messages','New conversation','Search contacts','No conversations yet','Your contacts will appear here when you start a conversation.','Your private connections in one place','AZi communications','Welcome to AZi Messenger','Your conversations, audio and video calls, and private files come together in one place. Select a contact to continue.','Secure, simple communication on AZi','New conversation','Ready to start','Today','Write a message...','Start a conversation','Enter the contact\'s name or ID to get started.','Contact display name or username','Cancel','Continue','Ready to call','Enable audio','Mute','Camera off','End call'],
fa:['حساب AZi شما','ورود به پیام‌رسان AZi','با حساب اصلی AZi وارد شوید. ثبت‌نام در برنامه اصلی انجام می‌شود.','ایمیل یا شماره تلفن','ایمیل یا شماره با کد کشور','رمز عبور','ورود','برای ورود از اطلاعات حساب AZi استفاده کنید.','برای ساخت حساب از برنامه اصلی AZi استفاده کنید.','ارتباطات شما','پیام‌ها','گفت‌وگوی تازه','جست‌وجوی مخاطبین','هنوز گفت‌وگویی ندارید','با آغاز گفتگو، مخاطبین شما اینجا نمایش داده می‌شوند.','ارتباطات خصوصی شما در یک جا','ارتباطات AZi','به پیام‌رسان AZi خوش آمدید','گفتگوها، تماس‌های صوتی و تصویری و فایل‌های خصوصی شما در یک جا گرد هم آمده‌اند. برای ادامه مخاطبی را انتخاب کنید.','ارتباط امن و ساده در AZi','گفت‌وگوی تازه','آماده شروع','امروز','پیام بنویسید...','شروع گفت‌وگو','نام یا شناسه مخاطب را وارد کنید.','نام نمایشی یا نام کاربری مخاطب','انصراف','ادامه','آماده تماس','فعال‌سازی صدا','بی‌صدا','دوربین خاموش','پایان تماس'],
prs:['حساب AZi شما','ورود به پیام‌رسان AZi','با حساب اصلی AZi وارد شوید. ثبت‌نام در برنامه اصلی انجام می‌شود.','ایمیل یا شماره تلفن','ایمیل یا شماره با کود کشور','رمز عبور','ورود','برای ورود از اطلاعات حساب AZi استفاده کنید.','برای ساخت حساب از برنامه اصلی AZi استفاده کنید.','ارتباطات شما','پیام‌ها','گفت‌وگوی تازه','جست‌وجوی مخاطبین','هنوز گفت‌وگویی ندارید','با آغاز گفتگو، مخاطبین شما اینجا نمایش داده می‌شوند.','ارتباطات خصوصی شما در یک جا','ارتباطات AZi','به پیام‌رسان AZi خوش آمدید','گفتگوها، تماس‌های صوتی و تصویری و فایل‌های خصوصی شما در یک جا گرد هم آمده‌اند. برای ادامه مخاطبی را انتخاب کنید.','ارتباط امن و ساده در AZi','گفت‌وگوی تازه','آماده شروع','امروز','پیام بنویسید...','شروع گفت‌وگو','نام یا شناسه مخاطب را وارد کنید.','نام نمایشی یا نام کاربری مخاطب','انصراف','ادامه','آماده تماس','فعال‌سازی صدا','بی‌صدا','دوربین خاموش','پایان تماس'],
ps:['ستاسو AZi حساب','AZi پیغام‌رسوونکي ته ننوتل','د خپل اصلي AZi حساب له لارې ننوځئ. ثبت‌نام په اصلي اپ کې کېږي.','برېښنالیک یا د تلیفون شمېره','برېښنالیک یا شمېره د هېواد له کوډ سره','پټنوم','ننوتل','د ننوتلو لپاره د خپل AZi حساب معلومات وکاروئ.','د حساب جوړولو لپاره اصلي AZi اپ وکاروئ.','ستاسو اړیکې','پیغامونه','نوې خبرې','اړیکې ولټوئ','تر اوسه خبرې نشته','ستاسو اړیکې به د خبرو له پیل وروسته دلته ښکاره شي.','ستاسو شخصي اړیکې په یوه ځای کې','د AZi اړیکې','AZi پیغام‌رسوونکي ته ښه راغلاست','ستاسو خبرې، غږیز او ویډیويي زنګونه او شخصي فایلونه دلته یوځای دي. د دوام لپاره اړیکه وټاکئ.','په AZi کې خوندي او ساده اړیکه','نوې خبرې','پیل ته چمتو','نن','پیغام ولیکئ...','خبرې پیل کړئ','د اړیکې نوم یا پېژند وکاروئ.','د اړیکې ښکاره نوم یا کارن نوم','لغوه','دوام','زنګ ته چمتو','غږ فعالول','غلی کول','کمره بنده','زنګ پای ته رسول'],
ar:['حساب AZi الخاص بك','تسجيل الدخول إلى مراسلة AZi','سجّل الدخول بحساب AZi الرئيسي. يتم التسجيل في التطبيق الرئيسي.','البريد الإلكتروني أو رقم الهاتف','البريد أو الهاتف مع رمز الدولة','كلمة المرور','تسجيل الدخول','استخدم بيانات حساب AZi لتسجيل الدخول.','لإنشاء حساب، استخدم تطبيق AZi الرئيسي.','جهات اتصالك','الرسائل','محادثة جديدة','البحث عن جهات الاتصال','لا توجد محادثات بعد','ستظهر جهات اتصالك هنا عند بدء محادثة.','اتصالاتك الخاصة في مكان واحد','اتصالات AZi','مرحباً بك في مراسلة AZi','تجتمع محادثاتك ومكالمات الصوت والفيديو وملفاتك الخاصة في مكان واحد. اختر جهة اتصال للمتابعة.','تواصل آمن وبسيط على AZi','محادثة جديدة','جاهز للبدء','اليوم','اكتب رسالة...','ابدأ محادثة','أدخل اسم جهة الاتصال أو المعرّف.','اسم العرض أو اسم المستخدم','إلغاء','متابعة','جاهز للاتصال','تفعيل الصوت','كتم','إيقاف الكاميرا','إنهاء المكالمة'],
ur:['آپ کا AZi اکاؤنٹ','AZi میسنجر میں سائن اِن','اپنے مرکزی AZi اکاؤنٹ سے سائن اِن کریں۔ رجسٹریشن مرکزی ایپ میں ہوتی ہے۔','ای میل یا فون نمبر','ملکی کوڈ کے ساتھ ای میل یا فون','پاس ورڈ','سائن اِن','سائن اِن کے لیے اپنے AZi اکاؤنٹ کی معلومات استعمال کریں۔','اکاؤنٹ بنانے کے لیے مرکزی AZi ایپ استعمال کریں۔','آپ کے رابطے','پیغامات','نئی گفتگو','رابطے تلاش کریں','ابھی کوئی گفتگو نہیں','گفتگو شروع کرنے پر آپ کے رابطے یہاں دکھائی دیں گے۔','آپ کے نجی رابطے ایک جگہ','AZi مواصلات','AZi میسنجر میں خوش آمدید','آپ کی گفتگو، آڈیو اور ویڈیو کالز اور نجی فائلیں ایک جگہ جمع ہیں۔ جاری رکھنے کے لیے رابطہ منتخب کریں۔','AZi پر محفوظ اور آسان رابطہ','نئی گفتگو','شروع کرنے کے لیے تیار','آج','پیغام لکھیں...','گفتگو شروع کریں','رابطے کا نام یا شناخت درج کریں۔','رابطے کا ڈسپلے نام یا صارف نام','منسوخ','جاری رکھیں','کال کے لیے تیار','آڈیو فعال کریں','خاموش کریں','کیمرہ بند','کال ختم کریں'],
uz:['AZi hisobingiz','AZi messenjeriga kirish','Asosiy AZi hisobingiz bilan kiring. Ro‘yxatdan o‘tish asosiy ilovada amalga oshiriladi.','Elektron pochta yoki telefon','Mamlakat kodi bilan email yoki telefon','Parol','Kirish','Kirish uchun AZi hisob ma’lumotlaridan foydalaning.','Hisob yaratish uchun asosiy AZi ilovasidan foydalaning.','Kontaktlaringiz','Xabarlar','Yangi suhbat','Kontaktlarni qidirish','Hozircha suhbatlar yo‘q','Suhbat boshlaganingizda kontaktlaringiz shu yerda ko‘rinadi.','Shaxsiy aloqalaringiz bir joyda','AZi aloqalari','AZi messenjeriga xush kelibsiz','Suhbatlar, audio va video qo‘ng‘iroqlar hamda shaxsiy fayllar bir joyda. Davom etish uchun kontakt tanlang.','AZi da xavfsiz va oddiy aloqa','Yangi suhbat','Boshlashga tayyor','Bugun','Xabar yozing...','Suhbatni boshlash','Kontakt nomi yoki ID sini kiriting.','Kontakt ko‘rinadigan nomi yoki foydalanuvchi nomi','Bekor qilish','Davom etish','Qo‘ng‘iroqqa tayyor','Audioni yoqish','Ovozni o‘chirish','Kamerani o‘chirish','Qo‘ng‘iroqni tugatish'],
es:['Tu cuenta de AZi','Iniciar sesión en AZi Messenger','Inicia sesión con tu cuenta principal de AZi. El registro se realiza en la aplicación principal.','Correo o teléfono','Correo o teléfono con código de país','Contraseña','Iniciar sesión','Usa tus credenciales de AZi para entrar.','Para crear una cuenta, usa la aplicación principal de AZi.','Tus contactos','Mensajes','Nueva conversación','Buscar contactos','Aún no hay conversaciones','Tus contactos aparecerán aquí cuando inicies una conversación.','Tus conexiones privadas en un solo lugar','Comunicaciones AZi','Te damos la bienvenida a AZi Messenger','Tus conversaciones, llamadas de audio y vídeo y archivos privados están en un solo lugar. Selecciona un contacto para continuar.','Comunicación segura y sencilla en AZi','Nueva conversación','Listo para empezar','Hoy','Escribe un mensaje...','Iniciar una conversación','Introduce el nombre o ID del contacto.','Nombre visible o usuario del contacto','Cancelar','Continuar','Listo para llamar','Activar audio','Silenciar','Apagar cámara','Finalizar llamada'],
fr:['Votre compte AZi','Connexion à AZi Messenger','Connectez-vous avec votre compte AZi principal. L’inscription se fait dans l’application principale.','E-mail ou téléphone','E-mail ou téléphone avec indicatif pays','Mot de passe','Connexion','Utilisez vos identifiants AZi pour vous connecter.','Pour créer un compte, utilisez l’application AZi principale.','Vos contacts','Messages','Nouvelle conversation','Rechercher des contacts','Aucune conversation','Vos contacts apparaîtront ici lorsque vous commencerez une conversation.','Vos relations privées au même endroit','Communications AZi','Bienvenue sur AZi Messenger','Vos conversations, appels audio et vidéo et fichiers privés sont réunis ici. Sélectionnez un contact pour continuer.','Communication sécurisée et simple sur AZi','Nouvelle conversation','Prêt à commencer','Aujourd’hui','Écrire un message...','Démarrer une conversation','Saisissez le nom ou l’identifiant du contact.','Nom affiché ou nom d’utilisateur','Annuler','Continuer','Prêt à appeler','Activer le son','Couper le son','Désactiver la caméra','Terminer l’appel']
};
const M_SELECTORS=['.auth-screen .eyebrow','#authTitle','.auth-copy','#authIdentifierLabel','#authIdentifier','#authPasswordLabel','#authSubmit','#authMessage','.auth-foot','.sidebar-head .eyebrow','.sidebar-head h1','#newChatBtn','.search input','.empty-contacts b','.empty-contacts small','.sidebar-footer','.welcome-state .eyebrow','.welcome-state h2','.welcome-state>p:not(.eyebrow)','.welcome-signature','#chatName','#chatStatus','.date-pill','#messageInput','#modalTitle','#modalText','#newContactName','#cancelModal','#createChatBtn','#callStatus','#callEnableAudio','#callMute','#callCamera','#callEnd','#authPassword'];
function setMessengerLanguage(lang){const arr=M_TEXT[M_LANGS.includes(lang)?lang:'en']||M_TEXT.en;M_SELECTORS.forEach((sel,i)=>{const el=document.querySelector(sel);if(!el)return;if(sel==='#authPassword'){el.placeholder=arr[5];return}if(arr[i]===undefined)return;if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')el.placeholder=arr[i];else if(el.tagName==='BUTTON')el.textContent=arr[i];else if(el.tagName==='LABEL'){const child=el.querySelector('input');el.textContent=arr[i];if(child)el.append(child);}else el.textContent=arr[i];});document.documentElement.lang=lang;document.documentElement.dir=['fa','prs','ps','ar','ur'].includes(lang)?'rtl':'ltr';document.body.dir=document.documentElement.dir;document.querySelectorAll('#languageSelectAuth,#languageSelectApp').forEach(el=>el.value=lang);localStorage.setItem('azi_language',lang);}
const initialLang=localStorage.getItem('azi_language')||'en';setMessengerLanguage(initialLang);
['languageSelectAuth','languageSelectApp'].forEach(id=>{const el=$(id);if(el)el.addEventListener('change',e=>setMessengerLanguage(e.target.value));});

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
 finally{$('authSubmit').disabled=false;$('authSubmit').textContent=(M_TEXT[localStorage.getItem('azi_language')||'en']||M_TEXT.en)[6];}
}
function openModal(){$('modalBackdrop').classList.remove('hidden');$('newContactName').value='';$('contactResults').innerHTML='';$('newContactName').focus();}
function closeModal(){$('modalBackdrop').classList.add('hidden');}
function escapeText(value){return String(value??'');}
function renderContactList(){
 const host=$('contactList');host.innerHTML='';
 if(!state.conversations.length){host.innerHTML='<div class="empty-contacts"><span>✉</span><b>هنوز گفت‌وگویی ندارید</b><small>برای آغاز، پیام تازه را انتخاب کنید و نام کاربری مخاطب را جست‌وجو کنید.</small></div>';return;}
 const query=$('searchInput').value.trim().toLocaleLowerCase();
 const filtered=state.conversations.filter(c=>(c.peer.display_name+' '+c.peer.username).toLocaleLowerCase().includes(query));
 if(!filtered.length){host.innerHTML='<div class="empty-contacts"><b>مخاطبی پیدا نشد</b></div>';return;}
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
 // فقط گفت‌وگوهایی نمایش داده شوند که در آن‌ها پیام، فایل ارسالی یا تماس ثبت شده باشد.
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
 const meta=document.createElement('small');meta.textContent=new Date(message.created_at).toLocaleTimeString(({fa:'fa-IR',prs:'fa-AF',ps:'ps-AF',ar:'ar',ur:'ur',uz:'uz',es:'es',fr:'fr',en:'en'})[localStorage.getItem('azi_language')||'en']||'en',{hour:'2-digit',minute:'2-digit'});node.appendChild(meta);area.appendChild(node);area.scrollTop=area.scrollHeight;
}
async function loadMessages(conversationId){
 const area=$('messagesArea');area.innerHTML='<div class="date-pill">گفت‌وگو</div>';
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
  const expiresAt=kind==='audio'?null:new Date(Date.now()+12*60*60*1000).toISOString();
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
 else if(row.media_kind==='audio'){const audio=document.createElement('audio');audio.src=url;audio.controls=true;audio.preload='metadata';let counted=false;audio.addEventListener('play',async()=>{if(counted)return;counted=true;audio.pause();try{const {data,error}=await client.rpc('register_direct_media_play',{target_media:row.id});if(error)throw error;const result=Array.isArray(data)?data[0]:data;meta.textContent='Play '+result.plays+' of 3'+(result.plays>=3?' · This audio expires after two minutes':'');audio.play().catch(()=>{});}catch(error){counted=false;audio.pause();toast(error.message||'Could not register audio playback.');}}, {once:false});node.appendChild(audio);}
 else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Download file';link.className='media-download';node.appendChild(link);}
 const meta=document.createElement('small');meta.textContent=(row.byte_size/1024/1024).toFixed(2)+' MB'+(row.delete_after?' · Automatically deleted after 12 hours':'');node.appendChild(meta);
 area.appendChild(node);area.scrollTop=area.scrollHeight;
}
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
function loadTheme(){const saved=localStorage.getItem('azi-messenger-theme')||localStorage.getItem('gaop-theme');document.body.classList.toggle('dark',saved==='dark');}
$('authSubmit').addEventListener('click',submitAuth);$('authPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();});
$('accountBtn').addEventListener('click',async()=>{if(!client)return;await client.auth.signOut();showAuth();authMessage('You have signed out.');});
$('newChatBtn').addEventListener('click',openModal);$('createChatBtn').addEventListener('click',searchPeople);$('newContactName').addEventListener('input',()=>{clearTimeout(state.searchTimer);state.searchTimer=setTimeout(searchPeople,450);});$('cancelModal').addEventListener('click',closeModal);$('modalClose').addEventListener('click',closeModal);$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
$('sendBtn').addEventListener('click',sendMessage);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});$('fileBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt';$('fileInput').click();});$('imageBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*';$('fileInput').click();});$('fileInput').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';await uploadMedia(file);});$('recordBtn').addEventListener('click',toggleRecording);$('locationBtn').addEventListener('click',shareLocation);$('audioCallBtn').addEventListener('click',()=>startGaopCall('audio'));$('videoCallBtn').addEventListener('click',()=>startGaopCall('video'));$('callAccept').addEventListener('click',acceptGaopCall);$('callEnableAudio').addEventListener('click',enableCallAudio);$('callMute').addEventListener('click',toggleCallMute);$('callCamera').addEventListener('click',toggleCallCamera);$('callEnd').addEventListener('click',endGaopCall);$('callClose').addEventListener('click',endGaopCall);$('detailsBtn').addEventListener('click',()=>toast('Contact ID: @'+(state.activePeer?.username||'')));$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('azi-messenger-theme',document.body.classList.contains('dark')?'dark':'light');});$('searchInput').addEventListener('input',renderContactList);
async function init(){
 loadTheme();if(!client){authMessage('Supabase connection is unavailable.',true);return;}
 const {data:{session},error}=await client.auth.getSession();if(error){authMessage(error.message,true);return;}
 if(session){showApp(session.user);await loadConversations();}else showAuth();
 client.auth.onAuthStateChange((event,session)=>{if(session&&event==='SIGNED_IN'){showApp(session.user);loadConversations();}if(!session&&event==='SIGNED_OUT')showAuth();});
 if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
})();