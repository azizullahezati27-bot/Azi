const APP_SCOPE='/Azi/';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('push',event=>{
 let payload={title:'AZi',body:'You have a new notification.',url:APP_SCOPE};
 try{if(event.data)payload={...payload,...event.data.json()}}catch(_){if(event.data)payload.body=event.data.text()}
 const title=String(payload.title||'AZi').slice(0,80);
 const options={
  body:String(payload.body||'You have a new notification.').slice(0,180),
  icon:APP_SCOPE+'azi-icon.svg',
  badge:APP_SCOPE+'azi-icon.svg',
  tag:String(payload.tag||'azi-notification'),
  renotify:false,
  data:{url:payload.url||APP_SCOPE}
 };
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||APP_SCOPE,self.location.origin).href;
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  for(const client of list){if('focus' in client){client.navigate(target);return client.focus()}}
  return self.clients.openWindow?self.clients.openWindow(target):undefined;
 }));
});
