/* Member-only pages: send visitors who aren't signed in to the login page.
   Loaded at the top of <head> on every portal page except the sign-in,
   password and public-facing form pages. It only checks that this browser
   holds a Supabase session; the database rules still decide what each
   account can read or change. */
(function () {
  var KEY = "sb-eithccduveikejdhvnmq-auth-token";
  var signedIn = false;
  try {
    var raw = window.localStorage.getItem(KEY);
    var s = raw ? JSON.parse(raw) : null;
    if (s && (s.refresh_token || s.access_token || (s.currentSession && s.currentSession.refresh_token))) signedIn = true;
  } catch (e) {
    signedIn = true; // storage blocked: let the page's own checks and the database rules handle it
  }
  if (!signedIn) {
    var next = window.location.pathname + window.location.search + window.location.hash;
    window.location.replace("/portal/login.html?next=" + encodeURIComponent(next));
  }
})();

/* Site analytics (see /js/track.js) */
(function(){if(window.__dlaTrackLoaded)return;window.__dlaTrackLoaded=1;var s=document.createElement('script');s.src='/js/track.js';s.async=true;(document.head||document.documentElement).appendChild(s);})();
