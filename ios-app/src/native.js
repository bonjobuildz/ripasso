/* Ripasso native layer (iOS build only). Loaded before the app script.
 * 1. Durable storage: every ripasso_* localStorage write is mirrored to native
 *    Preferences (UserDefaults). If iOS ever clears the web view's storage, the
 *    data is restored from Preferences on the next launch.
 * 2. Daily review reminder via local notifications (no server, no account).
 */
(function(){
  var C = window.Capacitor;
  var isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  var Prefs = window.capacitorPreferences && window.capacitorPreferences.Preferences;
  var LN = window.capacitorLocalNotifications && window.capacitorLocalNotifications.LocalNotifications;
  var PREFIX = 'ripasso_';
  var REMINDER_KEY = 'ripasso_reminder_v1';
  var REMINDER_ID = 1001;

  window.RipassoNative = { isNative: isNative, renderReminder: function(){} };
  if(!isNative || !Prefs) return;

  /* ---------- storage mirror ---------- */
  var pending = {}, timer = null;
  function flush(){
    timer = null;
    var keys = Object.keys(pending);
    keys.forEach(function(k){ Prefs.set({ key:k, value:pending[k] }).catch(function(){}); });
    pending = {};
    Prefs.set({ key:'_ripasso_keys', value: JSON.stringify(ownKeys()) }).catch(function(){});
  }
  function ownKeys(){
    var out = [];
    for(var i=0;i<localStorage.length;i++){ var k = localStorage.key(i); if(k && k.indexOf(PREFIX) === 0) out.push(k); }
    return out;
  }
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function(k, v){
    origSet.call(this, k, v);
    if(this === window.localStorage && String(k).indexOf(PREFIX) === 0){
      pending[k] = String(v);
      if(!timer) timer = setTimeout(flush, 1200);
    }
  };
  document.addEventListener('visibilitychange', function(){ if(document.hidden && timer){ clearTimeout(timer); flush(); } });

  // Restore once if the web view's storage was emptied but a native copy exists.
  if(ownKeys().length === 0 && !sessionStorage.getItem('ripasso_restored')){
    Prefs.get({ key:'_ripasso_keys' }).then(function(r){
      var keys = []; try{ keys = JSON.parse(r.value) || []; }catch(e){}
      if(!keys.length) return;
      return Promise.all(keys.map(function(k){ return Prefs.get({ key:k }).then(function(x){ if(x.value != null) origSet.call(localStorage, k, x.value); }); }))
        .then(function(){ sessionStorage.setItem('ripasso_restored','1'); location.reload(); });
    }).catch(function(){});
  } else {
    // Make sure existing data has a native copy (first launch after an update).
    ownKeys().forEach(function(k){ pending[k] = localStorage.getItem(k); });
    timer = setTimeout(flush, 1500);
  }

  /* ---------- daily reminder ---------- */
  function loadReminder(){
    try{ return JSON.parse(localStorage.getItem(REMINDER_KEY)) || { on:false, time:'19:30' }; }catch(e){ return { on:false, time:'19:30' }; }
  }
  function saveReminder(r){ localStorage.setItem(REMINDER_KEY, JSON.stringify(r)); }
  function schedule(r){
    if(!LN) return Promise.resolve(false);
    return LN.cancel({ notifications:[{ id:REMINDER_ID }] }).catch(function(){}).then(function(){
      if(!r.on) return true;
      var hm = r.time.split(':').map(Number);
      return LN.schedule({ notifications:[{
        id: REMINDER_ID,
        title: 'Ripasso',
        body: 'Your Italian review is ready. A few minutes keeps your streak going.',
        schedule: { on: { hour: hm[0], minute: hm[1] }, allowWhileIdle: true }
      }]}).then(function(){ return true; });
    });
  }
  function fmt(t){
    var hm = t.split(':').map(Number), d = new Date(2000,0,1,hm[0],hm[1]);
    return d.toLocaleTimeString(undefined, { hour:'numeric', minute:'2-digit' });
  }

  window.RipassoNative.renderReminder = function(slot){
    if(!slot || !LN) return;
    var r = loadReminder();
    slot.innerHTML =
      '<div class="d-label">Daily reminder</div>' +
      '<div class="d-list"><div class="d-row">' +
        '<label class="d-sec-name" for="remTime">' + (r.on ? 'Every day at ' + fmt(r.time) : 'Off') + '</label>' +
        '<div style="display:flex;gap:10px;align-items:center">' +
          '<input id="remTime" type="time" value="' + r.time + '" class="d-time"' + (r.on ? '' : ' disabled') + '>' +
          '<button id="remToggle" class="d-switch' + (r.on ? ' on' : '') + '" role="switch" aria-checked="' + r.on + '" aria-label="Daily reminder"><span></span></button>' +
        '</div>' +
      '</div></div>';
    var toggle = slot.querySelector('#remToggle'), time = slot.querySelector('#remTime');
    toggle.addEventListener('click', function(){
      var next = loadReminder(); next.on = !next.on;
      var go = next.on ? LN.requestPermissions().then(function(p){ return p.display === 'granted'; }) : Promise.resolve(true);
      go.then(function(ok){
        if(!ok){ next.on = false; }
        saveReminder(next);
        return schedule(next);
      }).then(function(){ window.RipassoNative.renderReminder(slot); });
    });
    time.addEventListener('change', function(){
      var next = loadReminder(); next.time = time.value || next.time;
      saveReminder(next);
      schedule(next).then(function(){ window.RipassoNative.renderReminder(slot); });
    });
  };
  // Keep the scheduled reminder in line with the saved setting on every launch.
  var r0 = loadReminder(); if(r0.on) schedule(r0).catch(function(){});
})();
