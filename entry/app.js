// Asrotex প্রবেশ ও খাবারের কুপন — Firebase সংস্করণ (আলাদা ডেটা: entry* কালেকশন)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  updatePassword, setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, collection, getDoc, getDocs, getDocsFromServer, setDoc, updateDoc, addDoc,
  onSnapshot, query, where, orderBy, limit, runTransaction, writeBatch,
  serverTimestamp, increment, getCountFromServer, Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const BN = "০১২৩৪৫৬৭৮৯";
const toBn = (n) => String(n).replace(/[0-9]/g, (d) => BN[d]);
const parseNum = (s) => {
  const en = String(s || "").replace(/[০-৯]/g, (d) => BN.indexOf(d)).replace(/[^0-9]/g, "");
  return en ? parseInt(en, 10) : NaN;
};
const fmtTime = (ts) => {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("bn-BD", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
function setMsg(id, text, ok) {
  const el = $(id);
  if (!el) return;
  el.textContent = text || "";
  el.className = "msg " + (ok ? "ok" : "bad");
}
// Firestore-এর নতুন নিয়ম (entry* কালেকশন) এখনো Publish না হলে বাংলায় জানানো
function isPermError(e) {
  return e && (e.code === "permission-denied" ||
    String(e.message || "").includes("permission"));
}
function showPermWarn() {
  const el = $("configWarn");
  if (el) {
    el.textContent = "অনুমতি মেলেনি: Firebase-এ নতুন নিয়ম এখনো চালু হয়নি। " +
      "সুপার অ্যাডমিনকে Firestore Rules Publish করতে বলুন, তারপর অ্যাপ আবার খুলুন।";
    el.hidden = false;
  }
}


// ---------- অ্যাডমিন প্যানেলের ভাষা (বাংলা / English) ----------
// মূল স্ক্যান পাতা সবসময় বাংলায় থাকে; ভাষা বদল শুধু অ্যাডমিন ও সুপার অ্যাডমিন প্যানেলে।
const STR = {
  bn: {
    adminPassTitle:"অ্যাডমিন পাসওয়ার্ড দিন", password:"পাসওয়ার্ড", login:"ঢুকুন",
    superAdmin:"সুপার অ্যাডমিন", logout:"বের হোন", createTitle:"কুপন তৈরি",
    createHint:"একসঙ্গে কতগুলো কুপন বানাবেন লিখুন।", create:"তৈরি করুন",
    printTitle:"ছাপানোর শিট", printHint:"A4 পাতায় ১৮টা করে কুপন। খুললে ছাপানো বা PDF হিসেবে রাখা যাবে।",
    openSheet:"শিট খুলুন", reactivateTitle:"ভুল স্ক্যান ফিরিয়ে নিন", couponNumber:"কুপন নম্বর",
    reactivate:"ফিরিয়ে নিন", superPassTitle:"সুপার অ্যাডমিন পাসওয়ার্ড দিন",
    superPassword:"সুপার অ্যাডমিন পাসওয়ার্ড", openControl:"কন্ট্রোল প্যানেল খুলুন",
    controlTitle:"কন্ট্রোল প্যানেল", masterLabel:"অ্যাপ চালু/বন্ধ (সব ফোনে)",
    totalPhones:"মোট ফোন", activeNow:"এখন সক্রিয়", enteredToday:"আজ ঢুকেছে", exitedToday:"আজ বের হয়েছে",
    refreshCounts:"হিসাব হালনাগাদ করুন", announceTitle:"ঘোষণার বার্তা",
    announceHint:"লিখে পাঠালে সবার ফোনের উপরে দেখাবে। খালি রেখে পাঠালে সরে যাবে।",
    announcePh:"ঘোষণা লিখুন", send:"পাঠান", mealTitle:"খাবারের সময়ের লেখা", save:"সংরক্ষণ করুন",
    phoneList:"ফোনের তালিকা", eventLog:"ঢোকা-বের হওয়ার লগ", reportTitle:"প্রতিবেদন",
    downloadReport:"প্রতিবেদন ডাউনলোড করুন", passChangeTitle:"পাসওয়ার্ড বদল",
    passChangeHint:"যে হিসাবে এখন লগইন আছেন, তার পাসওয়ার্ড বদলাবে। অনেকক্ষণ আগে লগইন করা থাকলে আবার লগইন করে তারপর বদলান।",
    newAdminPass:"নতুন সাধারণ অ্যাডমিন পাসওয়ার্ড", newSuperPass:"নতুন সুপার অ্যাডমিন পাসওয়ার্ড",
    newPassword:"নতুন পাসওয়ার্ড", change:"বদলান", deleteTitle:"সব কুপন মুছে ফেলা",
    deleteHint:"সব কুপন ও স্ক্যানের হিসাব মুছে যাবে। ফেরত আনা যাবে না।", deleteAll:"সব মুছে ফেলুন",
    superLogout:"সুপার অ্যাডমিন থেকে বের হোন", appOn:"চালু আছে", appOff:"বন্ধ আছে",
    enterPassword:"পাসওয়ার্ড দিন", wrongPassword:"পাসওয়ার্ড মেলেনি", noInternet:"ইন্টারনেট পাওয়া যাচ্ছে না, ইন্টারনেট চালু করে আবার চেষ্টা করুন", tooManyTries:"অনেকবার ভুল চেষ্টা হয়েছে, কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন", loginFailed:"ঢোকা যায়নি: ",
    countRange:"১ থেকে ৩০০০-এর মধ্যে সংখ্যা লিখুন",
    creating:"{a} / {b} তৈরি হয়েছে…", created:"{n}টি কুপন তৈরি হয়েছে (নম্বর {a}–{b})",
    createFailed:"তৈরি করা যায়নি: ", popupBlocked:"নতুন পাতা খোলা যায়নি, পপ-আপ অনুমতি দিন",
    sheetOpened:"{n}টি কুপনের শিট খোলা হয়েছে", enterCouponNumber:"কুপন নম্বর লিখুন",
    noSuchCoupon:"এমন কুপন নেই", reactivated:"কুপন {n} ফিরিয়ে নেওয়া হয়েছে",
    reactivateFailed:"ফিরিয়ে নেওয়া যায়নি", entered:"ঢুকেছে", exited:"বের হয়েছে",
    noLogToday:"আজ কোনো লগ নেই", phone:"ফোন", firstSeen:"প্রথম দেখা", lastSeen:"শেষ দেখা",
    totalEntered:"মোট ঢুকেছে", times:"বার", okScans:"সফল স্ক্যান", rejected:"বাতিল",
    state:"অবস্থা", blockedState:"বন্ধ করা", activeState:"চালু",
    unblockPhone:"এই ফোন চালু করুন", blockPhone:"এই ফোন বন্ধ করুন",
    noDevices:"এখনো কোনো ফোন নথিভুক্ত হয়নি", countsFailed:"হিসাব আনা যায়নি: ",
    changeFailed:"বদলানো যায়নি: ", announceSent:"ঘোষণা পাঠানো হয়েছে", announceFailed:"পাঠানো যায়নি",
    enterText:"লেখা দিন", saved:"সংরক্ষণ হয়েছে", saveFailed:"সংরক্ষণ করা যায়নি",
    reportMaking:"প্রতিবেদন তৈরি হচ্ছে…", reportDone:"প্রতিবেদন ডাউনলোড হয়েছে",
    reportFailed:"প্রতিবেদন তৈরি করা যায়নি: ", notLoggedIn:"{label} হিসাবে লগইন নেই",
    passMin:"পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে", passChanged:"{label} পাসওয়ার্ড বদলানো হয়েছে",
    relogin:"আগে বের হয়ে আবার লগইন করুন, তারপর পাসওয়ার্ড বদলান", passChangeFailed:"পাসওয়ার্ড বদলানো যায়নি",
    adminLabel:"সাধারণ অ্যাডমিনের", superLabel:"সুপার অ্যাডমিনের",
    confirmDelete1:"সব কুপন ও স্ক্যানের হিসাব মুছে যাবে। নিশ্চিত?",
    confirmDelete2:"আবার বলছি — ফেরত আনা যাবে না। মুছবেন?",
    deletedAll:"সব মুছে ফেলা হয়েছে", deleteFailed:"মোছা যায়নি: ",
    reportHead:"Asrotex প্রবেশ ও খাবারের কুপন — প্রতিবেদন", rTotal:"মোট কুপন", rUsed:"ভেতরে", rLeft:"বাইরে", rFood:"খাবার হয়েছে",
    rPhones:"ফোনের হিসাব:", rFirst:"প্রথম", rLast:"শেষ", rEntered:"ঢুকেছে", rOk:"সফল স্ক্যান",
    rBad:"বাতিল", rBlocked:"বন্ধ", rActive:"চালু", rRecent:"সাম্প্রতিক স্ক্যান (সর্বোচ্চ ২০০০):",
    rCoupon:"কুপন", rSuccess:"সফল", rRejected:"বাতিল", rPhone:"ফোন",
    adminPageTitle:"অ্যাডমিন", eventTitle:"অনুষ্ঠান শেষের ব্যবস্থা",
    eventHint:"Event Success চাপলে সবার ফোনে ধন্যবাদের নোটিফিকেশন যাবে। Complete চাপলে আগে প্রতিবেদনের আর্কাইভ রেখে তারপর সব কুপন মুছে হিসাব শূন্য হবে।",
    pinTitle:"অ্যাপ খোলার PIN ও লক",
    pinHint:"PIN বসালে সব ফোন লক হয়ে যাবে, PIN দিয়েই খুলতে হবে। ৬ অঙ্কের PIN ভালো। PIN বদলালেও সব ফোন আবার লক হবে।",
    newPinPh:"নতুন PIN (৪-৮ অঙ্ক)", setPin:"PIN বসান",
    lockAll:"সব ফোন এখনই লক করুন", pinLength:"PIN ৪ থেকে ৮ অঙ্কের হতে হবে",
    confirmSetPin:"নতুন PIN বসালে সব ফোন লক হয়ে যাবে। নিশ্চিত?",
    pinSetDone:"PIN বসানো হয়েছে, সব ফোন লক হয়েছে",
    confirmLockAll:"সব ফোন এখনই লক হয়ে যাবে। নিশ্চিত?",
    lockAllDone:"সব ফোন লক করা হয়েছে",
    archiveTitle:"Complete-এর আর্কাইভ প্রতিবেদন",
    archiveHint:"Complete করার সময়ের পুরো হিসাব এখানে থাকে। দেখা, PDF করা ও ফাইল রাখা যাবে।",
    noArchive:"এখনো কোনো আর্কাইভ নেই", viewArchive:"দেখুন", saveFile:"ফাইল রাখুন",
    cntEntry:"প্রবেশ", cntExit:"বের হওয়া", cntFood:"খাবার",
    deviceNamePh:"ফোনের নাম লিখুন", saveName:"নাম রাখুন", thisPhone:"এই ফোন",
    lockedState:"লক করা", lockPhone:"এই ফোন লক করুন", unlockPhone:"এই ফোনের লক খুলুন",
    confirmEventSuccess:"সবার ফোনে \"Thank you for help us\" নোটিফিকেশন যাবে। পাঠাবেন?",
    eventSuccessSent:"নোটিফিকেশন পাঠানো হয়েছে",
    confirmComplete1:"আগে পুরো হিসাবের আর্কাইভ প্রতিবেদন রাখা হবে, তারপর সব কুপন মুছে হিসাব শূন্য হবে। নিশ্চিত?",
    confirmComplete2:"আবার বলছি — আর্কাইভ ছাড়া কুপন ফেরত আনা যাবে না। Complete করবেন?",
    archiving:"আর্কাইভ প্রতিবেদন তৈরি হচ্ছে…",
    archiveVerifyFailed:"আর্কাইভ যাচাই হয়নি, কিছু মোছা হয়নি",
    archiveSavedClearing:"আর্কাইভ রাখা হয়েছে, এখন সব শূন্য করা হচ্ছে…",
    clearingProgress:"মোছা হচ্ছে… {n}টি মোছা হয়েছে",
    clearRemaining:"সব মোছা যায়নি, এখনো {n}টি বাকি আছে। আবার Complete চাপুন।",
    completeDone:"Complete হয়েছে। আর্কাইভ প্রতিবেদন রাখা আছে, সব হিসাব শূন্য।",
    completeFailed:"Complete করা যায়নি: ",
    sheetMaking:"শিট তৈরি হচ্ছে…", sheetNoCoupons:"কোনো কুপন নেই। আগে কুপন তৈরি করুন।", sheetFailed:"শিট তৈরি করা যায়নি: "
  },
  en: {
    adminPassTitle:"Enter admin password", password:"Password", login:"Log in",
    superAdmin:"Super admin", logout:"Log out", createTitle:"Create coupons",
    createHint:"Enter how many coupons to create at once.", create:"Create",
    printTitle:"Print sheet", printHint:"18 coupons per A4 page. Open it to print or save as PDF.",
    openSheet:"Open sheet", reactivateTitle:"Undo a mistaken scan", couponNumber:"Coupon number",
    reactivate:"Reactivate", superPassTitle:"Enter super admin password",
    superPassword:"Super admin password", openControl:"Open control panel",
    controlTitle:"Control panel", masterLabel:"App on/off (all phones)",
    totalPhones:"Total phones", activeNow:"Active now", enteredToday:"Entered today", exitedToday:"Exited today",
    refreshCounts:"Refresh counts", announceTitle:"Announcement message",
    announceHint:"Send a message to show at the top of everyone's phone. Send empty to remove it.",
    announcePh:"Write announcement", send:"Send", mealTitle:"Meal-time text", save:"Save",
    phoneList:"Phone list", eventLog:"Enter/exit log", reportTitle:"Report",
    downloadReport:"Download report", passChangeTitle:"Change password",
    passChangeHint:"This changes the password of the account you are logged in with. If you logged in long ago, log in again first.",
    newAdminPass:"New regular admin password", newSuperPass:"New super admin password",
    newPassword:"New password", change:"Change", deleteTitle:"Delete all coupons",
    deleteHint:"All coupons and scan records will be deleted. This cannot be undone.", deleteAll:"Delete all",
    superLogout:"Log out of super admin", appOn:"On", appOff:"Off",
    enterPassword:"Enter password", wrongPassword:"Password did not match", noInternet:"No internet connection, turn internet on and try again", tooManyTries:"Too many wrong attempts, wait a while and try again", loginFailed:"Could not log in: ",
    countRange:"Enter a number between 1 and 3000",
    creating:"{a} / {b} created…", created:"{n} coupons created (numbers {a}–{b})",
    createFailed:"Could not create: ", popupBlocked:"Could not open a new page, allow pop-ups",
    sheetOpened:"Sheet with {n} coupons opened", enterCouponNumber:"Enter coupon number",
    noSuchCoupon:"No such coupon", reactivated:"Coupon {n} reactivated",
    reactivateFailed:"Could not reactivate", entered:"Entered", exited:"Exited",
    noLogToday:"No log today", phone:"Phone", firstSeen:"First seen", lastSeen:"Last seen",
    totalEntered:"Total entries", times:"times", okScans:"Successful scans", rejected:"Rejected",
    state:"State", blockedState:"Blocked", activeState:"Active",
    unblockPhone:"Unblock this phone", blockPhone:"Block this phone",
    noDevices:"No phone registered yet", countsFailed:"Could not load counts: ",
    changeFailed:"Could not change: ", announceSent:"Announcement sent", announceFailed:"Could not send",
    enterText:"Enter text", saved:"Saved", saveFailed:"Could not save",
    reportMaking:"Preparing report…", reportDone:"Report downloaded",
    reportFailed:"Could not prepare report: ", notLoggedIn:"Not logged in as {label}",
    passMin:"Password must be at least 6 characters", passChanged:"{label} password changed",
    relogin:"Log out and log in again, then change the password", passChangeFailed:"Could not change password",
    adminLabel:"Regular admin", superLabel:"Super admin",
    confirmDelete1:"All coupons and scan records will be deleted. Are you sure?",
    confirmDelete2:"Again — this cannot be undone. Delete?",
    deletedAll:"Everything deleted", deleteFailed:"Could not delete: ",
    reportHead:"Asrotex entry & food coupon — report", rTotal:"Total coupons", rUsed:"Inside", rLeft:"Outside", rFood:"Food done",
    rPhones:"Phones:", rFirst:"First", rLast:"Last", rEntered:"Entries", rOk:"Successful scans",
    rBad:"Rejected", rBlocked:"Blocked", rActive:"Active", rRecent:"Recent scans (max 2000):",
    rCoupon:"Coupon", rSuccess:"Success", rRejected:"Rejected", rPhone:"Phone",
    adminPageTitle:"Admin", eventTitle:"End of event",
    eventHint:"Event Success sends a thank-you notification to every phone. Complete first archives the full report, then deletes all coupons and resets counts to zero.",
    pinTitle:"App unlock PIN & lock",
    pinHint:"Setting a PIN locks every phone; the PIN is needed to open the app. A 6-digit PIN is good. Changing the PIN locks every phone again.",
    newPinPh:"New PIN (4-8 digits)", setPin:"Set PIN",
    lockAll:"Lock all phones now", pinLength:"PIN must be 4 to 8 digits",
    confirmSetPin:"Setting a new PIN will lock every phone. Are you sure?",
    pinSetDone:"PIN set, every phone is locked",
    confirmLockAll:"Every phone will lock now. Are you sure?",
    lockAllDone:"All phones locked",
    archiveTitle:"Complete archive reports",
    archiveHint:"The full record from each Complete stays here. View it, make a PDF, or save the file.",
    noArchive:"No archive yet", viewArchive:"View", saveFile:"Save file",
    cntEntry:"Entry", cntExit:"Exit", cntFood:"Food",
    deviceNamePh:"Write phone name", saveName:"Save name", thisPhone:"this phone",
    lockedState:"Locked", lockPhone:"Lock this phone", unlockPhone:"Unlock this phone",
    confirmEventSuccess:"Send \"Thank you for help us\" to every phone?",
    eventSuccessSent:"Notification sent",
    confirmComplete1:"The full report will be archived first, then all coupons deleted and counts reset to zero. Are you sure?",
    confirmComplete2:"Again — coupons cannot be brought back except from the archive. Complete?",
    archiving:"Preparing archive report…",
    archiveVerifyFailed:"Archive could not be verified, nothing was deleted",
    archiveSavedClearing:"Archive saved, now resetting everything…",
    clearingProgress:"Clearing… {n} deleted",
    clearRemaining:"Not everything was deleted, {n} still remain. Press Complete again.",
    completeDone:"Complete done. Archive report saved, all counts are zero.",
    completeFailed:"Could not complete: ",
    sheetMaking:"Preparing sheet…", sheetNoCoupons:"No coupons yet. Create coupons first.", sheetFailed:"Could not prepare sheet: "
  }
};
let adminLang = localStorage.getItem("asrotex-entry-admin-lang") === "en" ? "en" : "bn";
const t = (key, vars) => {
  let text = (STR[adminLang] && STR[adminLang][key]) || STR.bn[key] || key;
  if (vars) for (const k in vars) text = text.replace("{" + k + "}", vars[k]);
  return text;
};
const fmtNum = (n) => adminLang === "en" ? String(n) : toBn(n);
const fmtTimeAdmin = (ts) => {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString(adminLang === "en" ? "en-GB" : "bn-BD",
    { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
function applyAdminLang() {
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll(".lang-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.lang === adminLang));
  const cc = $("createCount");
  if (cc) cc.value = fmtNum(parseNum(cc.value) || 3000);
  updateOverlays();
}
function setAdminLang(lang) {
  adminLang = lang === "en" ? "en" : "bn";
  localStorage.setItem("asrotex-entry-admin-lang", adminLang);
  document.querySelectorAll("#viewAdmin .msg").forEach((el) => { el.textContent = ""; });
  applyAdminLang();
  if (typeof renderDynamicAdmin === "function") renderDynamicAdmin();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest ? e.target.closest(".lang-btn") : null;
  if (b && b.dataset.lang) setAdminLang(b.dataset.lang);
});

// ---------- শব্দ ও কম্পন ----------
let audioCtx = null;
function beep(freq, dur, delay) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.25, audioCtx.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(audioCtx.currentTime + delay); o.stop(audioCtx.currentTime + delay + dur);
  } catch (e) { /* শব্দ না হলেও চলবে */ }
}
// দিয়ার রেকর্ড করা কণ্ঠে ঘোষণা (ডেমোর মতোই): সাকসেসফুলি স্ক্যান / অলরেডি স্ক্যান + প্রথম স্ক্যানের সময় / ফেক কুপন
let voiceToken = 0, voiceAudio = null, voiceDone = Promise.resolve();
const voiceBase = new URL("voice/", location.href).href;
function playClips(names) {
  const token = ++voiceToken;
  if (voiceAudio) { try { voiceAudio.pause(); } catch (e) {} }
  voiceDone = (async () => {
    for (const name of names) {
      if (token !== voiceToken) return;
      await new Promise((resolve) => {
        const a = new Audio((window.VOICE_DATA&&window.VOICE_DATA[name])||voiceBase+name);
        voiceAudio = a;
        a.onended = resolve; a.onerror = resolve;
        a.play().catch(resolve);
      });
    }
  })();
  return voiceDone;
}
function daypartClip(h) {
  if (h >= 4 && h <= 11) return "morning.mp3";
  if (h >= 12 && h <= 14) return "noon.mp3";
  if (h >= 15 && h <= 17) return "afternoon.mp3";
  if (h >= 18 && h <= 19) return "evening.mp3";
  return "night.mp3";
}
function announceAlready(usedAt) {
  const names = ["already.mp3"];
  const d = usedAt ? (usedAt.toDate ? usedAt.toDate() : new Date(usedAt)) : null;
  if (d && !isNaN(d)) {
    const h24 = d.getHours(), hour = h24 % 12 || 12, min = d.getMinutes();
    names.push("first-scan-natural.mp3", daypartClip(h24), `hour/${hour}.mp3`);
    if (min > 0) names.push(`minute/${min}.mp3`);
  }
  playClips(names);
}
function feedbackOk() { playClips(["success.mp3"]); if (navigator.vibrate) navigator.vibrate(250); }
function feedbackBad(fake = true) {
  if (fake) playClips(["fake.mp3"]);
  else { beep(220, 0.3, 0); beep(180, 0.35, 0.28); }
  if (navigator.vibrate) navigator.vibrate([90, 70, 90, 70, 90]);
}
// প্রথম ছোঁয়ায় মূল তিনটি ঘোষণা আগেই নামিয়ে রাখা, যাতে স্ক্যানের সঙ্গে সঙ্গে বাজে
document.addEventListener("pointerdown", () => {
  ["success.mp3", "already.mp3", "fake.mp3"].forEach((n) => { const a = new Audio((window.VOICE_DATA&&window.VOICE_DATA[n])||voiceBase+n); a.preload = "auto"; });
}, { once: true });

// ---------- অবস্থা ----------
const cfg = window.FIREBASE_CONFIG || {};
const ADMIN_EMAIL = (window.ADMIN_EMAIL || "").toLowerCase();
const SUPER_EMAIL = (window.SUPER_ADMIN_EMAIL || "").toLowerCase();
let db = null, dbSuper = null, dbScan = null, authAdmin = null, authSuper = null;
let adminUser = null, superUser = null;
let settings = { appOn: true, announcement: "", mealLine: "দুপুরের খাবার • ১২টা–২টা" };
let deviceBlocked = false;
let currentView = "scan";
let scanner = null, scanning = false;
let scanPageOpen = false;
function openScanPage() {
  scanPageOpen = true;
  document.querySelectorAll(".stats, .tabs, .mode-row").forEach((el) => { el.hidden = true; });
  $("scanBtn").hidden = true;
  $("scanPage2").hidden = false;
  const t = $("scanPageTitle");
  if (t) t.textContent = $("scanBtn").textContent;
  window.scrollTo(0, 0);
}
async function closeScanPage() {
  if (!scanPageOpen) return;
  await stopScanner();
  scanPageOpen = false;
  $("scanPage2").hidden = true;
  document.querySelectorAll(".stats, .tabs, .mode-row").forEach((el) => { el.hidden = false; });
  $("scanBtn").hidden = false;
  window.scrollTo(0, 0);
}
// যাচাই ও কণ্ঠের ঘোষণা শেষ না হলে পরের স্ক্যান নেওয়া হবে না; তারপর অল্প বিরতি
let scanGateBusy = false, scanCooldownUntil = 0, lastScanText = "", lastScanSeenAt = 0;
const SCAN_BUFFER_MS = 800;
// স্ক্যানের ধরন: entry (প্রবেশ) / exit (বের হওয়া) / food (খাবার)
let currentMode = "entry";
const MODE_LABEL = { entry: "প্রবেশ", exit: "বের হওয়া", food: "খাবার" };
function setMode(mode) {
  currentMode = mode;
  lastScanText = "";
  $("modeEntry").classList.toggle("active", mode === "entry");
  $("modeExit").classList.toggle("active", mode === "exit");
  $("modeFood").classList.toggle("active", mode === "food");
  $("scanBtn").textContent = "QR স্ক্যান করুন — " + MODE_LABEL[mode];
}
$("modeEntry").onclick = () => setMode("entry");
$("modeExit").onclick = () => setMode("exit");
$("modeFood").onclick = () => setMode("food");

let deviceId = localStorage.getItem("asrotex-entry-device-id");
if (!deviceId) {
  deviceId = (crypto.randomUUID ? crypto.randomUUID() :
    "dev-" + Date.now() + "-" + Math.random().toString(16).slice(2));
  localStorage.setItem("asrotex-entry-device-id", deviceId);
}

function updateOverlays() {
  const onHome = typeof currentPage === "undefined" || currentPage === "home";
  const unlocked = typeof lockState === "undefined" || lockState.unlocked;
  $("appOff").hidden = settings.appOn || !onHome || !unlocked;
  $("deviceBlocked").hidden = !deviceBlocked || !onHome || !unlocked;
  const ann = $("announcement");
  if (settings.announcement && onHome) { ann.textContent = settings.announcement; ann.hidden = false; }
  else ann.hidden = true;
  $("mealLine").textContent = settings.mealLine || "দুপুরের খাবার • ১২টা–২টা";
  const sw = $("masterSwitch");
  if (sw) {
    sw.textContent = settings.appOn ? t("appOn") : t("appOff");
    sw.classList.toggle("off", !settings.appOn);
  }
}

// ---------- পাতা বদল ----------
function showView(name) {
  currentView = name;
  $("viewScan").hidden = name !== "scan";
  $("viewList").hidden = name !== "list";
  $("viewAdmin").hidden = name !== "admin";
  $("tabScan").classList.toggle("active", name === "scan");
  $("tabList").classList.toggle("active", name === "list");
  $("adminBtn").classList.toggle("active", name === "admin");
  if (name === "list") { loadRecent(); refreshStats(); }
  updateOverlays();
}
$("tabScan").onclick = () => showView("scan");
$("tabList").onclick = async () => { await closeScanPage(); showView("list"); };
$("adminBtn").onclick = () => { if (lockState.unlocked) showPage("admin"); };

// ---------- হিসাব ----------
async function refreshStats() { renderStatsFromCache(); }

async function loadRecent() { renderRecentFromCache(); }

// ---------- স্ক্যান যাচাই ----------
function showResult(html, ok) {
  const el = $("scanResult");
  el.innerHTML = html;
  el.className = "result " + (ok ? "ok" : "bad");
  el.hidden = false;
}

async function recordBadScan(number) {
  try {
    const batch = writeBatch(dbScan || db);
    batch.update(doc(dbScan || db, "entryDevices", deviceId),
      { scanBad: increment(1), lastSeen: serverTimestamp() });
    batch.set(doc(collection(dbScan || db, "entryScanEvents")),
      { deviceId, number: number || 0, result: "bad", mode: currentMode, at: serverTimestamp() });
    await batch.commit();
  } catch (e) { /* লগ না হলেও মূল ফল দেখানো হবে */ }
}

async function redeemInner(mode, number, proof) {
  if (!lockState.unlocked) { showResult("আগে PIN দিয়ে অ্যাপ খুলুন", false); return; }
  if (!settings.appOn) { feedbackBad(false); showResult("অ্যাপ এখন বন্ধ আছে", false); return; }
  if (deviceBlocked) { feedbackBad(false); showResult("এই ফোনটি বন্ধ করা হয়েছে", false); return; }
  showResult("যাচাই হচ্ছে…", true);
  if (navigator.vibrate) navigator.vibrate(60);
  // অ্যাডমিন/সুপার লগইন থাকলে গোপন তথ্য পড়া যায়: লেখার আগেই মিলিয়ে দেখা।
  // লগইন না থাকলে নিচের লগইন-ছাড়া লেনদেনে Firestore নিয়মই প্রমাণ যাচাই করে।
  const secretDb = adminUser ? db : (superUser ? dbSuper : null);
  if (secretDb) {
    try {
      const secSnap = await getDoc(doc(secretDb, "entryCouponSecrets", String(number)));
      if (!secSnap.exists() ||
          (proof !== secSnap.data().token && proof !== secSnap.data().code)) {
        feedbackBad();
        showResult(`ফেক কুপন<div class="sub">QR বা গোপন কোড মেলেনি — কুপন ${toBn(number)}</div>`, false);
        recordBadScan(number);
        refreshStats();
        return;
      }
    } catch (e) { /* পড়া না গেলে নিয়মের যাচাইয়ের উপর ছেড়ে দেওয়া */ }
  }
  const scanDb = dbScan || db;
  const couponRef = doc(scanDb, "entryCouponsPublic", String(number));
  try {
    const outcome = await runTransaction(scanDb, async (tx) => {
      const snap = await tx.get(couponRef);
      if (!snap.exists()) return { kind: "notfound" };
      const c = snap.data();
      if (mode === "entry" && c.inside) return { kind: "already", at: c.enteredAt };
      if (mode === "exit" && !c.inside) return { kind: "notinside", at: c.exitedAt };
      if (mode === "food" && c.foodUsed) return { kind: "already", at: c.foodAt };
      const upd = {
        inside: c.inside, foodUsed: c.foodUsed,
        enteredAt: c.enteredAt, exitedAt: c.exitedAt, foodAt: c.foodAt,
        lastAction: mode, lastAt: serverTimestamp(),
        lastByDevice: deviceId, redeemProof: proof
      };
      if (mode === "entry") { upd.inside = true; upd.enteredAt = serverTimestamp(); }
      if (mode === "exit") { upd.inside = false; upd.exitedAt = serverTimestamp(); }
      if (mode === "food") { upd.foodUsed = true; upd.foodAt = serverTimestamp(); }
      tx.update(couponRef, upd);
      tx.update(doc(scanDb, "entryDevices", deviceId),
        { scanOk: increment(1), lastSeen: serverTimestamp() });
      tx.set(doc(collection(scanDb, "entryScanEvents")),
        { deviceId, number, result: "ok", mode, at: serverTimestamp() });
      return { kind: "ok" };
    });
    if (outcome.kind === "ok") {
      feedbackOk();
      const done = mode === "entry" ? "প্রবেশ হলো"
        : mode === "exit" ? "বের হওয়া নথিভুক্ত হলো" : "খাবার দেওয়া হলো";
      showResult(`${done}<div class="sub">কুপন নম্বর ${toBn(number)}</div>`, true);
    } else if (outcome.kind === "already") {
      announceAlready(outcome.at);
      if (navigator.vibrate) navigator.vibrate([90, 70, 90, 70, 90]);
      const msg = mode === "entry"
        ? "এই কুপনে আগেই প্রবেশ করা হয়েছে, এখনো ভেতরে আছে"
        : "এই কুপনে আগেই খাবার দেওয়া হয়েছে";
      showResult(`${msg}<div class="sub">কুপন ${toBn(number)} • ${fmtTime(outcome.at)}</div>`, false);
      recordBadScan(number);
    } else if (outcome.kind === "notinside") {
      feedbackBad(false);
      showResult(`এই কুপন এখন ভেতরে নেই, বের হওয়া যাবে না<div class="sub">কুপন ${toBn(number)}${outcome.at ? " • বের হয়েছে " + fmtTime(outcome.at) : " • এখনো প্রবেশ হয়নি"}</div>`, false);
      recordBadScan(number);
    } else {
      feedbackBad();
      showResult(`এমন কুপন পাওয়া যায়নি<div class="sub">নম্বর ${toBn(number)}</div>`, false);
      recordBadScan(number);
    }
  } catch (e) {
    // নিয়মে আটকেছে: টোকেন/কোড মেলেনি, অ্যাপ/ফোন বন্ধ, অথবা নতুন নিয়ম Publish হয়নি।
    feedbackBad();
    showResult(`ফেক কুপন<div class="sub">QR বা গোপন কোড মেলেনি — কুপন ${toBn(number)}</div>`, false);
    recordBadScan(number);
  }
  refreshStats();
}


// স্ক্যানের দরজা: একবারে একটাই যাচাই; কণ্ঠের ঘোষণা শেষ হওয়ার পর অল্প বিরতি,
// তারপর পরের (আলাদা) কুপন সঙ্গে সঙ্গেই স্ক্যান করা যাবে।
async function redeem(mode, number, proof) {
  if (scanGateBusy || Date.now() < scanCooldownUntil) return;
  scanGateBusy = true;
  try {
    await redeemInner(mode, number, proof);
    await Promise.race([voiceDone, new Promise((r) => setTimeout(r, 10000))]);
    scanCooldownUntil = Date.now() + SCAN_BUFFER_MS;
  } finally {
    scanGateBusy = false;
  }
}

$("manualBtn").onclick = () => {
  const number = parseNum($("manualNumber").value);
  const code = $("manualCode").value.trim().toUpperCase();
  if (!number || !code) { showResult("কুপন নম্বর ও গোপন কোড দুটোই লিখুন", false); return; }
  redeem(currentMode, number, code);
};

$("searchBtn").onclick = async () => {
  const number = parseNum($("searchNumber").value);
  const el = $("searchResult");
  el.hidden = false;
  if (!number) { el.className = "result bad"; el.textContent = "কুপন নম্বর লিখুন"; return; }
  try {
    const snap = await getDoc(doc(db, "entryCouponsPublic", String(number)));
    if (!snap.exists()) {
      el.className = "result bad";
      el.innerHTML = `এমন কুপন নেই<div class="sub">নম্বর ${toBn(number)}</div>`;
    } else {
      const c = snap.data();
      el.className = "result " + (c.inside ? "ok" : "bad");
      el.innerHTML =
        `${c.inside ? "এখন ভেতরে আছে" : "এখন বাইরে আছে"}<div class="sub">কুপন ${toBn(number)}` +
        `${c.enteredAt ? " • প্রবেশ " + fmtTime(c.enteredAt) : ""}` +
        `${c.exitedAt ? " • বের " + fmtTime(c.exitedAt) : ""}<br>` +
        `খাবার: ${c.foodUsed ? "হয়েছে " + fmtTime(c.foodAt) : "এখনো হয়নি"}</div>`;
    }
  } catch (e) {
    el.className = "result bad"; el.textContent = isPermError(e) ? "অনুমতি মেলেনি, নতুন নিয়ম চালু হয়নি" : "খোঁজা যায়নি, ইন্টারনেট দেখুন"; if (isPermError(e)) showPermWarn();
  }
};

// ক্যামেরা স্ক্যান
$("scanBtn").onclick = async () => {
  if (scanning) return;
  openScanPage();
  $("reader").hidden = false;
  $("stopScanBtn").hidden = false;
  scanner = scanner || new Html5Qrcode("reader");
  try {
    scanning = true;
    await scanner.start({ facingMode: "environment" }, { fps: 15, qrbox: 240 },
      (text) => {
        // একই QR ক্যামেরার সামনে থাকা অবস্থায় কখনোই দ্বিতীয়বার নেওয়া হবে না।
        // সরিয়ে আবার আনলে (নিচে অনুপস্থিতি ধরা পড়লে) তখন আবার যাচাই হবে।
        if (text === lastScanText) { lastScanSeenAt = Date.now(); return; }
        // যাচাই বা কণ্ঠ চললে পরের স্ক্যানও নেওয়া হবে না।
        if (scanGateBusy || Date.now() < scanCooldownUntil) return;
        lastScanText = text; lastScanSeenAt = Date.now();
        const m = /^ASROTEX2:(\d+):(.+)$/.exec(text.trim());
        if (!m) {
          scanGateBusy = true;
          feedbackBad();
          Promise.race([voiceDone, new Promise((r) => setTimeout(r, 10000))])
            .then(() => { scanCooldownUntil = Date.now() + SCAN_BUFFER_MS; scanGateBusy = false; });
          showResult("এটা আমাদের কুপনের QR নয়", false);
          recordBadScan(0);
          return;
        }
        redeem(currentMode, parseInt(m[1], 10), m[2]);
      },
      () => {
        // প্রায় ১ সেকেন্ড ধরে কোনো QR না দেখলেই কুপন সরে গেছে ধরা হবে;
        // হাত কাঁপা বা এক ফ্রেম মিস হলে আগের কুপন ভুলে যাওয়া হবে না।
        if (lastScanText && Date.now() - lastScanSeenAt >= 900) lastScanText = "";
      });
  } catch (e) {
    scanning = false;
    $("reader").hidden = true; $("stopScanBtn").hidden = true;
    showResult("ক্যামেরা খোলা যায়নি<div class=\"sub\">ক্যামেরার অনুমতি দিন, অথবা হাতে নম্বর ও কোড লিখে যাচাই করুন</div>", false);
  }
};
async function stopScanner() {
  if (scanner && scanning) { try { await scanner.stop(); } catch (e) {} }
  scanning = false;
  $("reader").hidden = true; $("stopScanBtn").hidden = true;
}
$("stopScanBtn").onclick = stopScanner;
const scanBackBtn = $("scanBackBtn");
if (scanBackBtn) scanBackBtn.onclick = () => closeScanPage();
const soundTestBtn = $("soundTestBtn");
if (soundTestBtn) soundTestBtn.onclick = () => playClips(["success.mp3"]);

function authErrorMsg(e) {
  const code = (e && e.code) || "";
  if (code.includes("network")) return t("noInternet");
  if (code.includes("too-many-requests")) return t("tooManyTries");
  if (code.includes("wrong-password") || code.includes("invalid-credential") || code.includes("user-not-found")) return t("wrongPassword");
  return t("loginFailed") + (code || "unknown");
}
// ---------- অ্যাডমিন ----------
function refreshAdminUI() {
  const isAdminUser = adminUser &&
    [ADMIN_EMAIL, SUPER_EMAIL].includes((adminUser.email || "").toLowerCase());
  $("adminLogin").hidden = !!isAdminUser;
  $("adminPanel").hidden = !isAdminUser;
  const isSuperUser = superUser &&
    (superUser.email || "").toLowerCase() === SUPER_EMAIL;
  $("superPanel").hidden = !isSuperUser;
  $("superLogin").hidden = !!isSuperUser;
  if (isSuperUser) loadControlPanel();
}

$("adminLoginBtn").onclick = async () => {
  const pass = $("adminPassword").value;
  if (!pass) { setMsg("adminLoginMsg", t("enterPassword"), false); return; }
  try {
    // ইমেইল config.js-এ বসানো থাকে, এখানে শুধু পাসওয়ার্ড লাগে।
    await signInWithEmailAndPassword(authAdmin, ADMIN_EMAIL, pass);
    $("adminPassword").value = "";
    setMsg("adminLoginMsg", "", true);
  } catch (e) {
    setMsg("adminLoginMsg", authErrorMsg(e), false);
  }
};
$("adminLogoutBtn").onclick = () => signOut(authAdmin);

function randomToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function randomCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

$("createBtn").onclick = async () => {
  const count = parseNum($("createCount").value);
  if (!count || count < 1 || count > 3000) {
    setMsg("createMsg", t("countRange"), false); return;
  }
  $("createBtn").disabled = true;
  try {
    const last = await getDocs(query(collection(db, "entryCouponsPublic"),
      orderBy("number", "desc"), limit(1)));
    let start = 1;
    last.forEach((d) => { start = d.data().number + 1; });
    let done = 0;
    while (done < count) {
      const batch = writeBatch(db);
      const chunk = Math.min(200, count - done);
      for (let i = 0; i < chunk; i++) {
        const number = start + done + i;
        batch.set(doc(db, "entryCouponsPublic", String(number)), {
          number, inside: false, foodUsed: false,
          enteredAt: null, exitedAt: null, foodAt: null,
          lastAction: "", lastAt: null, lastByDevice: "", redeemProof: ""
        });
        batch.set(doc(db, "entryCouponSecrets", String(number)), {
          number, token: randomToken(), code: randomCode()
        });
      }
      await batch.commit();
      done += chunk;
      setMsg("createMsg", t("creating", { a: fmtNum(done), b: fmtNum(count) }), true);
    }
    setMsg("createMsg",
      t("created", { n: fmtNum(count), a: fmtNum(start), b: fmtNum(start + count - 1) }), true);
    refreshStats();
  } catch (e) {
    setMsg("createMsg", t("createFailed") + e.message, false);
  }
  $("createBtn").disabled = false;
};

// ---------- ছাপানোর শিট (একই পাতায়, WebView-তেও চলবে) ----------
// window.open ব্যবহার করা হয় না: Android WebView-তে তা একই পাতা বদলে দেয়,
// ফলে অ্যাপের উপাদান হারিয়ে "Cannot set properties of null" আসত।
function ensureSheetOverlay() {
  let ov = document.getElementById("sheetOverlay");
  if (ov) return ov;
  const style = document.createElement("style");
  style.textContent = `
    #sheetOverlay{position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;font-family:"Hind Siliguri","Noto Sans Bengali",sans-serif}
    #sheetToolbar{position:sticky;top:0;background:#0b2a5b;color:#fff;display:flex;gap:8px;align-items:center;padding:10px;flex-wrap:wrap}
    #sheetToolbar .stitle{font-weight:700;margin-right:auto}
    #sheetToolbar button{background:#fff;color:#0b2a5b;border:0;border-radius:8px;padding:9px 14px;font-size:15px;font-weight:700}
    #sheetBody .page{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:6px;box-sizing:border-box;background:#fff}
    #sheetBody .coupon{border:1.5px dashed #14532d;border-radius:14px;text-align:center;padding:8px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden;box-sizing:border-box;background:#fff}
    #sheetBody .clogo{height:22px;max-width:90%}
    #sheetBody .ctitle{color:#0b2a5b;font-weight:700;font-size:10px;line-height:1.15}
    #sheetBody .cbrand{color:#0b2a5b;font-weight:800;font-size:16px;line-height:1.1}
    #sheetBody .csub{font-size:10px;color:#111;font-weight:600;line-height:1.25}
    #sheetBody .cevent,#sheetBody .cmeal{font-size:8.5px;color:#444;line-height:1.25}
    #sheetBody .coupon svg{width:22vw;height:22vw;max-width:22mm;max-height:22mm}
    #sheetBody .cnum{font-weight:800;font-size:12px;margin-top:2px;line-height:1.25}
    #sheetBody .ccode{font-size:11px;letter-spacing:.5px;font-weight:700}
    @media print{
      @page{size:A4;margin:8mm}
      body>*{display:none!important}
      #sheetOverlay{display:block!important;position:static;overflow:visible}
      #sheetToolbar{display:none!important}
      #sheetBody .page{grid-template-rows:repeat(6,1fr);gap:1.6mm;padding:0;height:281mm;page-break-after:always}
      #sheetBody .coupon{padding:1.6mm 1.5mm;border-radius:4mm}
      #sheetBody .clogo{height:5.5mm}
      #sheetBody .ctitle{font-size:9px}
      #sheetBody .cbrand{font-size:15px}
      #sheetBody .csub{font-size:10px}
      #sheetBody .cevent,#sheetBody .cmeal{font-size:8.5px}
      #sheetBody .coupon svg{width:17.5mm;height:17.5mm}
      #sheetBody .cnum{font-size:11.5px;margin-top:.6mm}
      #sheetBody .ccode{font-size:10.5px}
    }`;
  document.head.appendChild(style);
  ov = document.createElement("div");
  ov.id = "sheetOverlay";
  ov.hidden = true;
  ov.innerHTML = `<div id="sheetToolbar">
      <span class="stitle">কুপনের শিট</span>
      <button type="button" id="sheetPrintBtn">ছাপান / PDF</button>
      <button type="button" id="sheetSaveBtn">ফাইল রাখুন</button>
      <button type="button" id="sheetCloseBtn">বন্ধ করুন</button>
    </div><div id="sheetBody"></div>`;
  document.body.appendChild(ov);
  ov.querySelector("#sheetCloseBtn").onclick = () => { ov.hidden = true; };
  ov.querySelector("#sheetPrintBtn").onclick = () => {
    try {
      if (window.AndroidPrint && window.AndroidPrint.printPage) window.AndroidPrint.printPage();
      else window.print();
    } catch (e) { try { window.print(); } catch (_) {} }
  };
  ov.querySelector("#sheetSaveBtn").onclick = () => {
    const body = ov.querySelector("#sheetBody");
    const html = "<!DOCTYPE html><html lang=\"bn\"><head><meta charset=\"UTF-8\">" +
      "<title>কুপনের শিট — Asrotex</title><style>" +
      "@page{size:A4;margin:8mm}body{font-family:sans-serif;margin:0}" +
      ".page{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(6,1fr);gap:1.6mm;height:281mm;page-break-after:always}" +
      ".coupon{border:1.5px dashed #14532d;border-radius:4mm;text-align:center;padding:1.6mm 1.5mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden;box-sizing:border-box}" +
      ".clogo{height:5.5mm}.ctitle{color:#0b2a5b;font-weight:700;font-size:9px;line-height:1.15}" +
      ".cbrand{color:#0b2a5b;font-weight:800;font-size:15px;line-height:1.1}.csub{font-size:10px;color:#111;font-weight:600;line-height:1.25}.cevent,.cmeal{font-size:8.5px;color:#444;line-height:1.25}" +
      ".coupon svg{width:17.5mm;height:17.5mm}.cnum{font-weight:800;font-size:11.5px;margin-top:.6mm;line-height:1.25}" +
      ".ccode{font-size:10.5px;letter-spacing:.5px;font-weight:700}</style></head><body>" +
      (body ? body.innerHTML : "") +
      "<script>window.onload=()=>setTimeout(()=>window.print(),600)<\/script></body></html>";
    try {
      if (window.AndroidPrint && window.AndroidPrint.saveHtml) {
        window.AndroidPrint.saveHtml("asrotex-coupon-sheet.html", html);
        return;
      }
    } catch (e) { /* নিচের ডাউনলোড চেষ্টা */ }
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      a.download = "asrotex-coupon-sheet.html";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { setMsg("printMsg", t("sheetFailed") + e.message, false); }
  };
  return ov;
}

// Android ব্যাক বোতাম: আগে শিট বন্ধ, তারপর স্ক্যান পাতায় ফেরত; নইলে অ্যাপ বন্ধ হবে।
window.__asrotexBack = () => handleBack();

$("printBtn").onclick = async () => {
  setMsg("printMsg", t("sheetMaking"), true);
  try {
    const snap = await getDocs(query(collection(db, "entryCouponSecrets"), orderBy("number")));
    const coupons = [];
    snap.forEach((d) => coupons.push(d.data()));
    if (!coupons.length) { setMsg("printMsg", t("sheetNoCoupons"), false); return; }
    let pages = "";
    for (let p = 0; p < coupons.length; p += 18) {
      pages += "<div class='page'>";
      for (const c of coupons.slice(p, p + 18)) {
        const qr = qrcode(0, "M");
        qr.addData(`ASROTEX2:${c.number}:${c.token}`);
        qr.make();
        pages += `<div class="coupon">
          <img class="clogo" src="data:image/png;base64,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NFZpGu0WoXKU3sVPFO1EIzdUjrSR0+90wWis0qSNHHxMxVy8YGH8Go9N0IlF6rLm4jx5q4kvq4foR/1ecsoo4vcNiphmmZqUwhUYDDrRuMINWycOX3owkCc5nZl7uPfu7zFcXVuzuZT1kyLTXmS6EpnoiUwVIms3iWzYIjI4b1fb1m8VWT+x4/FtmJw9tnbzH/457l0f+1y3dbZds/GB41hfj/PONU5EhA1Tu+acr940O651c/Divg3zxzt43kdyG/S/fkJk4/T8eR78Xj/n/c+b7/raoQQYwLrJriwcayJSoQhMbJpg2ZLlv4ey/oeD9VsmZdnCsf8UY90Nf3jYNDkji8fa8/DjAWr48rGmuuG6G3nPu/+aow47jP1W7o1VSqxK5ClPerpse/7OhpNOOkmSJBOllOy75x4YY+SEE06Sz3zmM7vcWOfCBz/4fhkfHxetlSilZOXKveRd73rXLjnm888/X4466gg588wz543v9ttvl8c85lg55phj5KKLvr1Ljf3GG26VZmNUlEokz9qiVCJLxhfw9Kc9Wz79f/95ONYHLIS9+90fko/9w4cIvmC/fffi1a98FY2szZo1a7nt9tv/sE/xW8Cdq+5AIyxZtJjHPOYxbN26lWuu/jHXXP1j1t2/Vs74wPt3KYmwZvV9cuyxx7JlyxaWLVvG6ae9henpaT75yU/yf878GOd89my57bbbWLR46S4z7k0b13PzTbcwNTkxb793Jb+69joAJrZs2Qkj2zFsndhMv99DEXjRC1/I/vvvyzXX/Izvff9SLr/8+/z0mp/I57/wOTVPLzr3nC+I0ZmAls9+9rO7pA667bbffvtJkiRyyimnyAD+4R/+QbIskyc84Qm73DM85znPkWazKePj47Ju3Trx3ouIyPXXXy+AWGvlJS95yS417nPOOUcAec973jNvXDfffLMAkiSJnHvuubvUmK+44goxJhFArrzyR0PcOO6444TBJxpF5qtA/+/sT6FN4HnPew6ve93rhhxo1apVcu+998qqVatk9erVu5So63Q6VFU1/CokwNFHH01RFJx44ok7cWQPhDVr1siFF15It9vl4x//OMuWLRvG1B911FG8733vwznH17/+9Z080vnQaMRSmHmez9tflmX9+dPqEc99eLiQJLVLFBgfH6UoCoqiYHJyEgjD8c4jgOuuu46qqnjOc54z3HfttdfKIYccwsEHH8xhhx3GFVdc8Qd7iN8GkiSmDa5atYq3vOUtPPWpT+WZz3wmp512GmeeeeYu9VZuuOGG4Xgf9ahHIVK7k+uvl+y1117xW1vGcNddd+0yjKbX6wHEhdE5kKbpkCgG5+wqIBK/cQbwkY98hPe///3kec6vf/1rxsfHOfPMM4FtCKAoCkZHR7n66quH+1auXMnXv/51jj76aLTWjI+P/+Ge4reABQsWAPDyl7+cww8/nImJCfI859vf/jYbN27cZZAI4OCDDx5yy1tuuWXIhUKI+cNr167Fe49zjv3333+XIV6RGBIzV8pCHHe326XRaNBsNndw9c4BERmWQ7/sssv4xje+wYknnsjrX/96vvSlL/FXf/VXanjiYHvzm98s1lpRSsnPf/7zeTrdG9/4RlFKyfnnn79L6XrLly+XLMvkxhtvFBHhhz/8oQACyKc//eldaqz333+/rFixQkZGRuTJT36yiIj0ej0REel0OrLPPvtImqZywgkn7FLj/ta3viWAvOAFL5g3rgsvvHA41z/5yU92qTHPxYMHG9u8H7fccossXLhQAMnzXE4//XQ5++yz5ZxzzpHjjz9+l0SqlStXCiA/+9nPhuPae++9Jc9zOfbYY3epsYoIF1988dBwfP7zny+XX365fPnLX5aTTjpJWq2WAHLTTTftUuPeuHGjZFkmgPzN3/yNXH/99XLppZfK8uXLBZBDDz10lxqviHD55ZdLmqYPjwAG2/ve974h9QxuYq0VQK644opd6mEHY7z66quH4/rQhz4kgCil5LrrrtulxisSPRR77rnnkBAAabVa8oxnPEN+9atf7XLjFRGuuuoq0VoPCWGwHXHEEXLPPffscmP+xS9+MRzjxRdfvMPxPWAleC7ce++9sn79eprNJkuWLGHZsmW7jF7628CGDRtk6dJdx5++Ldx1112yevVqAJ74xCfusuOcCz/96U9l48aNlGXJgQceyNFHH71LjnvTpk3ivX9InH1QAtgNu+G/Ovy+Ecm7YTf8p4bdBLAb/lvDbgLYDf+tYTcB7Ib/1rCbAHbDf2vYTQC74b817CaA3fDfGnYTwG74rWHjxo2yadOm/1QLR+vXr3/Q8e4mgN3wANgekl9++eWyzz77sHXr1h1ed+qpp8qqVasE4Oqrr/6Dp3jedNNN8/q75ZZbZPny5bz0pS/d8Th2dszG7m3X32688Uax1srb3/52Gey77bbbZO45V111lQAy2H/sscfKX/7lX8ojNabtjRGQD37wg/Lxj39crrnmGgHkr//6r+Xaa6/d4Th2+uTu3nb97aCDDpLjjz9e7r//fhnse+1rXyv33nvv8PfjHve4QSqn/OAHP5A8z+X666+XR2pM5557rpxxxhnyuMc9To444ggxxsiznvUsufDCC+Wiiy4SQP73//7f8s///M8POoadPrm7t11zu/vuu+XGG2+UT3ziEwLIDTfcIDs698ILLxSllKxbt05ERI499lg566yzdnj+77uddtpp8rnPfU5++tOfSghBPvCBD8iznvWsYX+veMUr5DWveY28973vfcgx7PSJ3r3tetvLXvYyAeSggw6SRqMhn/vc52Rw7DOf+YycccYZw9/333+/WGsHCUlyxhlnyPHHHz88ftZZZ8mpp54q73rXu4b7fvSjH8mhhx4qt99+u8zt9+yzz5ZTTz1VXve61w33n3/++XLfffeJiHDppZfKT3/6U3HOiYiI917e+973DhPcRYRLLrlEAHnpS1863HfZZZfJqlWrRES444475N///d+Hx3b6ZO/e/uO21atXb7c6w+233y7nnHPOA/aLCBdccMG8/S9+8Yvlz//8z2X16tVy+umnCyDOObn00kvlTW96k7zqVa8actazzz5bAHnrW98qd955p7zkJS8RY4zcdddd8tnPflYOOeQQedrTniYXXnih3HLLLXLJJZfIy1/+cvnUpz4lK1askG9+85siEu2Jd7zjHXLiiSfKeeedJ3fffbd885vflFe96lUCyKtf/Wp505veJE960pPkhBNOkKqq5IYbbpDnPe958tWvflXe+c53Dp/hlFNOkUMOOURWr14td955pzz3uc+VvfbaS+644w5529veJsccc4yMj48Pz9/tBfovBJ///Od5wxvewIYNG+Z5Pc466yxe97rXPeD8N7/5zfKCF7xg+HvVqlVy/vnn86pXvYrzzz+f17zmNeR5zhlnnMHtt9/Opz71KfWrX/2KEAKnnXaa3HzzzSilcM7xla98ZZgb/NWvfhVrLevXr+c973kPMzMzvPnNb2bVqlX8y7/8i1qwYAF//ud/zsknn8z73/9++dKXvsTHPvYxPvzhD9NsNnnjG9/I1NQUrVYLrTUnnXQSn/rUp9Q73/lOfvKTn/DZz36WL37xi3zrW99SJ510Eueff/7wGbz3/OQnP+Eb3/gG55xzDjfddBPj4+Ocd955vP71r+cNb3gDb3jDG2YnYWdzrd3bzt3Wrl0rc39/9KMffdAMqk9/+tNy3nnnSVVV8vjHP14AOeecc2TLli0CyNOe9rThtd/4xjfkox/9qHz1q1+dd79zzz1XDjjgAHnve98rd955p4gI3/72t+UDH/jAUCqICJ/85CfnqUkbNmyQd7zjHQ/ISvzIRz4y/H3dddfJv/3bv8mPf/zj7T7DypUr5YILLpDvfOc7cv/998vuhJjd8DvBZZddJs9+9rO59dZbeetb38ro6Cj7778/T3rSk9i0aROvfOUrd7lMsRe+8IWycuVK3vrWt7J69WqUUtv7Rthu2A0PDc985jP5xCc+wZo1a5iZmeG73/0uU1NTHHzwwVxyySU7e3jz4KKLLpJLLrmE++67j/PPP18B7LfffsB2P5K3G3bDg0PtZ+ewww7j4osv5rDDDuOpT30qH/vYx7j00ks56qijdhnuf+WVV8pvfvMbms0mL3nJSx54ws7WQXdv//m2E088UY477rihbt9sNuUtb3nLLlkd4qlPfapccMEF81yzc7edPsDd23++7ZprrpG5v3dkcO7s7Uc/+pEAcuKJJ85bxZ677TaCd8N/abjrrrvkwcpM/v9gajdBzrnmzgAAAABJRU5ErkJggg==">
          <div class="ctitle">Thirty Years of Excellence</div>
          <div class="cbrand">Asrotex</div>
          <div class="csub">প্রবেশ ও দুপুরের খাবারের কুপন</div>
          ${qr.createSvgTag({ cellSize: 3, margin: 2 })}
          <div class="cnum">নম্বর: ${toBn(c.number)} <span class="ccode">• গোপন কোড: ${c.code}</span></div>
          <div class="cevent">৮ জানুয়ারি • অ্যাডভান্সড ল্যান্ড পার্ক, পঞ্চবটি</div>
          <div class="cmeal">${(settings.mealLine || "দুপুরের খাবার • ১২টা–২টা").replace("প্রবেশ ও খাবার • দুপুর ১২টা–২টা", "দুপুরের খাবার • ১২টা–২টা")}</div>
        </div>`;
      }
      pages += "</div>";
    }
    const ov = ensureSheetOverlay();
    const body = ov.querySelector("#sheetBody");
    if (body) body.innerHTML = pages;
    ov.hidden = false;
    ov.scrollTop = 0;
    setMsg("printMsg", t("sheetOpened", { n: fmtNum(coupons.length) }), true);
  } catch (e) {
    setMsg("printMsg", t("sheetFailed") + (e && e.message ? e.message : e), false);
  }
};

$("reactivateBtn").onclick = async () => {
  const number = parseNum($("reactivateNumber").value);
  if (!number) { setMsg("reactivateMsg", t("enterCouponNumber"), false); return; }
  try {
    const ref = doc(db, "entryCouponsPublic", String(number));
    const snap = await getDoc(ref);
    if (!snap.exists()) { setMsg("reactivateMsg", t("noSuchCoupon"), false); return; }
    await updateDoc(ref, {
      inside: false, foodUsed: false, enteredAt: null, exitedAt: null, foodAt: null,
      lastAction: "", lastAt: null, lastByDevice: "", redeemProof: ""
    });
    setMsg("reactivateMsg", t("reactivated", { n: fmtNum(number) }), true);
    refreshStats();
  } catch (e) { setMsg("reactivateMsg", t("reactivateFailed"), false); }
};

// ---------- সুপার অ্যাডমিন ----------
$("superBtn").onclick = () => showPage("super");
$("superLoginBtn").onclick = async () => {
  const pass = $("superPassword").value;
  if (!pass) { setMsg("superLoginMsg", t("enterPassword"), false); return; }
  try {
    // ইমেইল config.js-এ বসানো থাকে, এখানে শুধু পাসওয়ার্ড লাগে।
    await signInWithEmailAndPassword(authSuper, SUPER_EMAIL, pass);
    $("superPassword").value = "";
    setMsg("superLoginMsg", "", true);
    loadControlPanel();
  } catch (e) { setMsg("superLoginMsg", authErrorMsg(e), false); }
};
$("superLogoutBtn").onclick = () => signOut(authSuper);

async function ensureSettings() {
  const ref = doc(dbSuper, "entrySettings", "app");
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { appOn: true, announcement: "", mealLine: settings.mealLine });
  }
}

async function loadControlPanel() {
  if (!dbSuper) return;
  try { await ensureSettings(); } catch (e) { /* সেটিংস থাকলে চলবে */ }
  startSuperListeners();
  renderDynamicAdmin();
  const at = $("announceText"); if (at && document.activeElement !== at) at.value = settings.announcement || "";
  const mt = $("mealText"); if (mt && document.activeElement !== mt) mt.value = settings.mealLine || "";
}
$("cpRefresh").onclick = loadControlPanel;

$("masterSwitch").onclick = async () => {
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"), { appOn: !settings.appOn });
  } catch (e) { alert(t("changeFailed") + e.message); }
};
$("announceBtn").onclick = async () => {
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"),
      { announcement: $("announceText").value.trim() });
    setMsg("announceMsg", t("announceSent"), true);
  } catch (e) { setMsg("announceMsg", t("announceFailed"), false); }
};
$("mealBtn").onclick = async () => {
  const text = $("mealText").value.trim();
  if (!text) { setMsg("mealMsg", t("enterText"), false); return; }
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"), { mealLine: text });
    setMsg("mealMsg", t("saved"), true);
  } catch (e) { setMsg("mealMsg", t("saveFailed"), false); }
};

$("reportBtn").onclick = async () => {
  setMsg("reportMsg", t("reportMaking"), true);
  try {
    const total = (await getCountFromServer(collection(dbSuper, "entryCouponsPublic"))).data().count;
    const used = (await getCountFromServer(query(collection(dbSuper, "entryCouponsPublic"),
      where("inside", "==", true)))).data().count;
    const foodDone = (await getCountFromServer(query(collection(dbSuper, "entryCouponsPublic"),
      where("foodUsed", "==", true)))).data().count;
    const devices = await getDocs(query(collection(dbSuper, "entryDevices"), orderBy("lastSeen", "desc")));
    const scans = await getDocs(query(collection(dbSuper, "entryScanEvents"),
      orderBy("at", "desc"), limit(2000)));
    let text = `${t("reportHead")}\n${new Date().toLocaleString(adminLang === "en" ? "en-GB" : "bn-BD")}\n\n`;
    text += `${t("rTotal")}: ${total}\n${t("rUsed")}: ${used}\n${t("rLeft")}: ${total - used}\n${t("rFood")}: ${foodDone}\n\n${t("rPhones")}\n`;
    devices.forEach((d) => {
      const v = d.data();
      text += `- ${d.id} | ${t("rFirst")}: ${fmtTimeAdmin(v.firstSeen)} | ${t("rLast")}: ${fmtTimeAdmin(v.lastSeen)} | ${t("rEntered")}: ${v.enterCount || 0} | ${t("rOk")}: ${v.scanOk || 0} | ${t("rBad")}: ${v.scanBad || 0} | ${v.blocked ? t("rBlocked") : t("rActive")}\n`;
    });
    text += `\n${t("rRecent")}\n`;
    scans.forEach((d) => {
      const s = d.data();
      text += `- ${t("rCoupon")} ${s.number} | ${s.mode || ""} | ${s.result === "ok" ? t("rSuccess") : t("rRejected")} | ${fmtTimeAdmin(s.at)} | ${t("rPhone")} ${String(s.deviceId).slice(0, 13)}…\n`;
    });
    if (window.AndroidPrint && window.AndroidPrint.saveHtml) {
      window.AndroidPrint.saveHtml("asrotex-entry-report.txt", text);
    } else {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "asrotex-entry-report.txt";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    setMsg("reportMsg", t("reportDone"), true);
  } catch (e) { setMsg("reportMsg", t("reportFailed") + e.message, false); }
};

async function changePassword(auth, inputId, label) {
  const pass = $(inputId).value;
  if (!auth.currentUser) { setMsg("passwordMsg", t("notLoggedIn", { label }), false); return; }
  if (!pass || pass.length < 6) {
    setMsg("passwordMsg", t("passMin"), false); return;
  }
  try {
    await updatePassword(auth.currentUser, pass);
    $(inputId).value = "";
    setMsg("passwordMsg", t("passChanged", { label }), true);
  } catch (e) {
    setMsg("passwordMsg",
      e.code === "auth/requires-recent-login"
        ? t("relogin")
        : t("passChangeFailed"), false);
  }
}
$("changeAdminPasswordBtn").onclick = () =>
  changePassword(authAdmin, "newAdminPassword", t("adminLabel"));
$("changeSuperPasswordBtn").onclick = () =>
  changePassword(authSuper, "newSuperPassword", t("superLabel"));

$("resetBtn").onclick = async () => {
  if (!confirm(t("confirmDelete1"))) return;
  if (!confirm(t("confirmDelete2"))) return;
  $("resetBtn").disabled = true;
  try {
    for (const name of ["entryCouponsPublic", "entryCouponSecrets", "entryScanEvents"]) {
      await deleteCollection(name, name.includes("Secrets"));
    }
    setMsg("resetMsg", t("deletedAll"), true);
    refreshStats();
  } catch (e) { setMsg("resetMsg", t("deleteFailed") + e.message, false); }
  $("resetBtn").disabled = false;
};

// ---------- ফোন নথিভুক্ত করা ----------
async function registerDevice() {
  const ref = doc(db, "entryDevices", deviceId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        firstSeen: serverTimestamp(), lastSeen: serverTimestamp(),
        enterCount: 1, scanOk: 0, scanBad: 0, blocked: false
      });
    } else {
      await updateDoc(ref, { lastSeen: serverTimestamp(), enterCount: increment(1) });
    }
    await addDoc(collection(db, "entryDeviceEvents"),
      { deviceId, type: "enter", at: serverTimestamp() });
  } catch (e) { if (isPermError(e)) showPermWarn(); }
  onSnapshot(ref, handleDeviceDoc);
  setInterval(() => {
    updateDoc(ref, { lastSeen: serverTimestamp() }).catch(() => {});
  }, 60000);
  let exitSent = false;
  const sendExit = () => {
    if (exitSent) return;
    exitSent = true;
    addDoc(collection(db, "entryDeviceEvents"),
      { deviceId, type: "exit", at: serverTimestamp() }).catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") sendExit();
    else exitSent = false;
  });
  window.addEventListener("pagehide", sendExit);
}


// ============================================================
// নতুন ব্যবস্থা: PIN লক, আলাদা পাতা (হোম/অ্যাডমিন/সুপার অ্যাডমিন),
// সব ফোনে একই লাইভ তথ্য, Event Success নোটিফিকেশন,
// Complete = আর্কাইভ রেখে সব শূন্য, ফোনের নাম ও ফোনভিত্তিক হিসাব।
// সব তথ্য আগের কালেকশনেই থাকে, তাই বর্তমান Publish করা নিয়মেই চলে।
// ============================================================
const APP_KIND = "entry"; // food | entry
const COL = {
  settings: "entrySettings", public: "entryCouponsPublic",
  secrets: "entryCouponSecrets", devices: "entryDevices",
  scan: "entryScanEvents", devEvents: "entryDeviceEvents"
};
const LS = "asrotex-entry";
const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const tsMs = (ts) => {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (ts.toMillis) return ts.toMillis();
  if (ts.toDate) return ts.toDate().getTime();
  const d = new Date(ts); return isNaN(d) ? 0 : d.getTime();
};

// ---------- PIN হ্যাশ (লবণসহ, বারবার SHA-256; আসল PIN কোথাও থাকে না) ----------
function sha256Hex(ascii) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const rr = (v, a) => (v >>> a) | (v << (32 - a));
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bytes = [];
  const utf8 = unescape(encodeURIComponent(ascii));
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);
  const w = new Array(64);
  for (let b = 0; b < bytes.length; b += 64) {
    for (let i = 0; i < 16; i++)
      w[i] = (bytes[b + i * 4] << 24) | (bytes[b + i * 4 + 1] << 16) |
             (bytes[b + i * 4 + 2] << 8) | bytes[b + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const mj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + mj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    h = [(h[0] + a) | 0, (h[1] + bb) | 0, (h[2] + c) | 0, (h[3] + d) | 0,
         (h[4] + e) | 0, (h[5] + f) | 0, (h[6] + g) | 0, (h[7] + hh) | 0];
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
function hashPin(pin, salt) {
  let x = sha256Hex(salt + ":" + pin);
  for (let i = 0; i < 20000; i++) x = sha256Hex(x + ":" + salt);
  return x;
}
function normalizePin(s) {
  return String(s || "").replace(/[০-৯]/g, (d) => BN.indexOf(d)).replace(/[^0-9]/g, "");
}

// আগে থেকে বসানো PIN (কোডে শুধু লবণ+হ্যাশ; সুপার অ্যাডমিন সার্ভারে PIN বসালে সেটাই চলবে)
const PRESET_PIN_SALT = "919d07b7e560e1920886f5113af7b2d4";
const PRESET_PIN_HASH = "b03745bb8c05a481eed4484b0de61f84dc5ffb4da62c05fa6384d1892aa6548b";
function activePinCred() {
  if (settings.pinHash && settings.pinSalt)
    return { salt: settings.pinSalt, hash: settings.pinHash };
  return { salt: PRESET_PIN_SALT, hash: PRESET_PIN_HASH };
}

// ---------- অবস্থা ----------
let currentPage = "home";
let pageStack = ["home"];
let adminSub = null, superSub = null;
const lockState = {
  settingsReady: false, pinSet: false, unlocked: false,
  deviceLocked: false, deviceName: "", lockEpoch: 0
};
let couponsCache = new Map();
let devicesCache = [];
let scanCounts = {}; // deviceId -> {entry, exit, food}
let archivesCache = [];
let superListenersStarted = false;
let todayEnter = 0, todayExit = 0, todayLogItems = [];

function isUnlockedNow() {
  if (!lockState.settingsReady || lockState.deviceLocked) return false;
  return localStorage.getItem(LS + "-unlocked-epoch") === String(lockState.lockEpoch);
}
function updateLockUI() {
  lockState.unlocked = isUnlockedNow();
  const ov = $("lockOverlay");
  if (ov) {
    ov.hidden = lockState.unlocked || currentPage !== "home";
    const hint = $("lockHint");
    if (hint) {
      hint.textContent = !lockState.settingsReady
        ? "একটু অপেক্ষা করুন, সার্ভার থেকে তথ্য আসছে…"
        : lockState.deviceLocked
          ? "সুপার অ্যাডমিন এই ফোনটি লক করে দিয়েছেন। খুলতে সুপার অ্যাডমিনের সঙ্গে যোগাযোগ করুন।"
          : "PIN দিয়ে অ্যাপ খুলুন। একবার খুললে সুপার অ্যাডমিন আবার লক না করা পর্যন্ত খোলা থাকবে।";
    }
    const nameEl = $("lockDeviceName");
    if (nameEl) {
      nameEl.textContent = lockState.deviceName ? "এই ফোন: " + lockState.deviceName : "";
      nameEl.hidden = !lockState.deviceName;
    }
    const pinBtn = $("pinUnlockBtn");
    if (pinBtn) pinBtn.disabled = !lockState.settingsReady || lockState.deviceLocked;
  }
  const badge = $("deviceNameBadge");
  if (badge) {
    badge.textContent = lockState.deviceName ? "ফোন: " + lockState.deviceName : "";
    badge.hidden = !lockState.deviceName;
  }
  if (!lockState.unlocked && scanning) stopScanner();
  updateOverlays();
}

// ---------- পাতা ব্যবস্থা ----------
function showPage(name, push) {
  currentPage = name;
  const home = $("pageHome"), admin = $("viewAdmin"), sup = $("pageSuper");
  if (home) home.hidden = name !== "home";
  if (admin) admin.hidden = name !== "admin";
  if (sup) sup.hidden = name !== "super";
  if (push !== false) {
    if (pageStack[pageStack.length - 1] !== name) pageStack.push(name);
  }
  window.scrollTo(0, 0);
  updateLockUI();
}
function goBackPage() {
  if (pageStack.length > 1) {
    pageStack.pop();
    showPage(pageStack[pageStack.length - 1], false);
    return true;
  }
  return false;
}
function showSub(which, sub) {
  if (which === "admin") adminSub = sub; else superSub = sub;
  const menu = $(which === "admin" ? "adminMenu" : "superMenu");
  if (menu) menu.hidden = !!sub;
  document.querySelectorAll("[data-subpage^='" + which + "-']").forEach((el) => {
    el.hidden = el.dataset.subpage !== which + "-" + sub;
  });
  window.scrollTo(0, 0);
}
function handleBack() {
  const sheet = document.getElementById("sheetOverlay");
  if (sheet && !sheet.hidden) { sheet.hidden = true; return true; }
  const rep = document.getElementById("reportOverlay");
  if (rep && !rep.hidden) { rep.hidden = true; return true; }
  const suc = $("successOverlay");
  if (suc && !suc.hidden) { suc.hidden = true; return true; }
  if (currentPage === "super" && superSub) { showSub("super", null); return true; }
  if (currentPage === "admin" && adminSub) { showSub("admin", null); return true; }
  if (currentPage !== "home") return goBackPage();
  if (scanPageOpen) { closeScanPage(); return true; }
  if (currentView === "list") { showView("scan"); return true; }
  return false;
}
function menuItem(which, sub, labelKey, fallback) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "menu-item";
  b.innerHTML = "<span data-i18n=\"" + labelKey + "\">" + esc(fallback) + "</span><span class=\"menu-arrow\">›</span>";
  b.onclick = () => showSub(which, sub);
  return b;
}
function subPage(which, sub, titleKey, fallback) {
  const wrap = document.createElement("div");
  wrap.dataset.subpage = which + "-" + sub;
  wrap.hidden = true;
  const head = document.createElement("div");
  head.className = "sub-head";
  const back = document.createElement("button");
  back.type = "button"; back.className = "back-btn"; back.textContent = "‹";
  back.setAttribute("aria-label", "ফিরে যান");
  back.onclick = () => showSub(which, null);
  const title = document.createElement("div");
  title.className = "sub-title";
  title.setAttribute("data-i18n", titleKey);
  title.textContent = fallback;
  head.appendChild(back); head.appendChild(title);
  wrap.appendChild(head);
  return wrap;
}
function pageHeader(titleKey, fallback, withLang) {
  const head = document.createElement("div");
  head.className = "page-head";
  const back = document.createElement("button");
  back.type = "button"; back.className = "back-btn"; back.textContent = "‹";
  back.setAttribute("aria-label", "ফিরে যান");
  back.onclick = () => { if (!goBackPage()) showPage("home", false); };
  const title = document.createElement("div");
  title.className = "page-title";
  title.setAttribute("data-i18n", titleKey);
  title.textContent = fallback;
  head.appendChild(back); head.appendChild(title);
  if (withLang) {
    const ls = document.createElement("div");
    ls.className = "lang-switch page-lang";
    ls.innerHTML = "<button type=\"button\" class=\"lang-btn\" data-lang=\"bn\">বাংলা</button>" +
      "<button type=\"button\" class=\"lang-btn\" data-lang=\"en\">English</button>";
    head.appendChild(ls);
  }
  return head;
}

function buildPages() {
  if ($("pageHome")) return;
  const main = document.querySelector("main");
  const admin = $("viewAdmin");
  // হোম পাতা: শিরোনাম, হিসাব, ট্যাব, স্ক্যান/তালিকা
  const home = document.createElement("div");
  home.id = "pageHome";
  document.body.insertBefore(home, document.body.firstChild);
  [".topbar", "#announcement", "#appOff", "#deviceBlocked", "#configWarn",
   ".stats", ".tabs"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) home.appendChild(el);
  });
  if (main) home.appendChild(main);
  const footer = document.querySelector(".footer");
  if (footer) home.appendChild(footer);
  if (admin) { admin.classList.add("page"); document.body.appendChild(admin); }

  // অ্যাডমিন পাতা
  const langSwitch = admin.querySelector(".lang-switch");
  if (langSwitch) langSwitch.remove();
  admin.insertBefore(pageHeader("adminPageTitle", "অ্যাডমিন", true), admin.firstChild);
  const adminPanel = $("adminPanel");
  const adminCards = Array.from(adminPanel.querySelectorAll(":scope > .card"));
  const adminHead = adminPanel.querySelector(".admin-head");
  const superLogin = $("superLogin"), superPanel = $("superPanel");
  const adminMenu = document.createElement("div");
  adminMenu.id = "adminMenu"; adminMenu.className = "menu-list";
  adminPanel.insertBefore(adminMenu, adminPanel.firstChild);
  const adminSubs = [
    ["create", "createTitle", "কুপন তৈরি", adminCards[0]],
    ["print", "printTitle", "ছাপানোর শিট", adminCards[1]],
    ["reactivate", "reactivateTitle", "ভুল স্ক্যান ফিরিয়ে নিন", adminCards[2]]
  ];
  adminSubs.forEach(([sub, key, fb, card]) => {
    adminMenu.appendChild(menuItem("admin", sub, key, fb));
    const sp = subPage("admin", sub, key, fb);
    if (card) sp.appendChild(card);
    adminPanel.appendChild(sp);
  });
  const superMenuBtn = menuItem("admin", "super", "superAdmin", "সুপার অ্যাডমিন");
  superMenuBtn.classList.add("menu-super");
  superMenuBtn.onclick = () => showPage("super");
  adminMenu.appendChild(superMenuBtn);
  if (adminHead) {
    adminHead.querySelector("#superBtn")?.remove();
    adminPanel.appendChild(adminHead);
  }

  // সুপার অ্যাডমিন পাতা (অ্যাডমিনের ভেতরে আলাদা পাতা)
  const sup = document.createElement("section");
  sup.id = "pageSuper"; sup.className = "page"; sup.hidden = true;
  sup.appendChild(pageHeader("superAdmin", "সুপার অ্যাডমিন", true));
  document.body.appendChild(sup);
  if (superLogin) sup.appendChild(superLogin);
  if (superPanel) sup.appendChild(superPanel);

  const superCards = Array.from(superPanel.querySelectorAll(":scope > .card"));
  // ক্রম: control, announce, meal, phones, log, report, password, danger
  const dangerCard = superCards[7];
  if (dangerCard) dangerCard.remove(); // Complete ব্যবস্থা এর জায়গা নেবে
  const superMenu = document.createElement("div");
  superMenu.id = "superMenu"; superMenu.className = "menu-list";
  superPanel.insertBefore(superMenu, superPanel.firstChild);

  const eventCard = document.createElement("div");
  eventCard.className = "card super-card";
  eventCard.innerHTML =
    "<h2 data-i18n=\"eventTitle\">অনুষ্ঠান শেষের ব্যবস্থা</h2>" +
    "<p class=\"hint\" data-i18n=\"eventHint\">Event Success চাপলে সবার ফোনে ধন্যবাদের নোটিফিকেশন যাবে। Complete চাপলে আগে PDF প্রতিবেদনের আর্কাইভ রেখে তারপর সব কুপন মুছে হিসাব শূন্য হবে।</p>" +
    "<button id=\"eventSuccessBtn\" class=\"primary-btn full\" type=\"button\">Event Success</button>" +
    "<button id=\"completeBtn\" class=\"danger-btn full\" type=\"button\" style=\"margin-top:10px\">Complete</button>" +
    "<div id=\"eventMsg\" class=\"msg\"></div>";
  const pinCard = document.createElement("div");
  pinCard.className = "card";
  pinCard.innerHTML =
    "<h2 data-i18n=\"pinTitle\">অ্যাপ খোলার PIN ও লক</h2>" +
    "<p class=\"hint\" data-i18n=\"pinHint\">PIN বসালে সব ফোন লক হয়ে যাবে, PIN দিয়েই খুলতে হবে। ৬ অঙ্কের PIN ভালো। PIN বদলালেও সব ফোন আবার লক হবে।</p>" +
    "<div class=\"row\"><input id=\"newPin\" inputmode=\"numeric\" maxlength=\"8\" data-i18n-ph=\"newPinPh\" placeholder=\"নতুন PIN (৪-৮ অঙ্ক)\">" +
    "<button id=\"setPinBtn\" class=\"primary-btn\" type=\"button\" data-i18n=\"setPin\">PIN বসান</button></div>" +
    "<button id=\"lockAllBtn\" class=\"ghost-btn full\" type=\"button\" data-i18n=\"lockAll\">সব ফোন এখনই লক করুন</button>" +
    "<div id=\"pinAdminMsg\" class=\"msg\"></div>";
  const archiveCard = document.createElement("div");
  archiveCard.className = "card";
  archiveCard.innerHTML =
    "<h2 data-i18n=\"archiveTitle\">Complete-এর আর্কাইভ প্রতিবেদন</h2>" +
    "<p class=\"hint\" data-i18n=\"archiveHint\">Complete করার সময়ের পুরো হিসাব এখানে থাকে। দেখা, PDF করা ও ফাইল রাখা যাবে।</p>" +
    "<div id=\"archiveList\"></div><div id=\"archiveMsg\" class=\"msg\"></div>";

  const superSubs = [
    ["control", "controlTitle", "কন্ট্রোল প্যানেল", [superCards[0], eventCard]],
    ["phones", "phoneList", "ফোনের তালিকা", [superCards[3]]],
    ["pin", "pinTitle", "অ্যাপ খোলার PIN ও লক", [pinCard]],
    ["announce", "announceTitle", "ঘোষণার বার্তা", [superCards[1], superCards[2]]],
    ["report", "reportTitle", "প্রতিবেদন", [superCards[5], archiveCard]],
    ["log", "eventLog", "ঢোকা-বের হওয়ার লগ", [superCards[4]]],
    ["password", "passChangeTitle", "পাসওয়ার্ড বদল", [superCards[6]]]
  ];
  superSubs.forEach(([sub, key, fb, cards]) => {
    superMenu.appendChild(menuItem("super", sub, key, fb));
    const sp = subPage("super", sub, key, fb);
    cards.forEach((c) => { if (c) sp.appendChild(c); });
    superPanel.appendChild(sp);
  });
  const superLogout = $("superLogoutBtn");
  if (superLogout) superPanel.appendChild(superLogout);

  // ভাষা বোতামে চিহ্ন
  document.querySelectorAll(".lang-btn").forEach((b) => {
    if (!b.dataset.lang) b.dataset.lang = b.id === "langEn" ? "en" : "bn";
  });
  bindNewButtons();
  applyAdminLang();
  showPage("home", false);
  updateLockUI();
}

// ---------- লাইভ কুপন তথ্য (সব ফোনে একই, সঙ্গে সঙ্গে) ----------
function renderStatsFromCache() {
  const total = couponsCache.size;
  if (APP_KIND === "food") {
    let used = 0;
    couponsCache.forEach((c) => { if (c.used) used++; });
    if ($("statTotal")) $("statTotal").textContent = toBn(total);
    if ($("statUsed")) $("statUsed").textContent = toBn(used);
    if ($("statLeft")) $("statLeft").textContent = toBn(Math.max(0, total - used));
  } else {
    let inside = 0, food = 0;
    couponsCache.forEach((c) => { if (c.inside) inside++; if (c.foodUsed) food++; });
    if ($("statTotal")) $("statTotal").textContent = toBn(total);
    if ($("statInside")) $("statInside").textContent = toBn(inside);
    if ($("statOutside")) $("statOutside").textContent = toBn(Math.max(0, total - inside));
    if ($("statFood")) $("statFood").textContent = toBn(food);
  }
}
function renderRecentFromCache() {
  const list = $("recentList");
  if (!list) return;
  const rows = Array.from(couponsCache.values())
    .filter((c) => APP_KIND === "food" ? c.usedAt : c.lastAt)
    .sort((a, b) => tsMs(APP_KIND === "food" ? b.usedAt : b.lastAt) -
                     tsMs(APP_KIND === "food" ? a.usedAt : a.lastAt))
    .slice(0, 10);
  list.innerHTML = rows.length ? rows.map((c) => APP_KIND === "food"
    ? `<li><span>কুপন ${toBn(c.number)}</span><span>${fmtTime(c.usedAt)}</span></li>`
    : `<li><span>কুপন ${toBn(c.number)} — ${MODE_LABEL[c.lastAction] || ""}</span><span>${fmtTime(c.lastAt)}</span></li>`
  ).join("") : "<li>এখনো কোনো স্ক্যান হয়নি</li>";
}
function startCouponsListener() {
  onSnapshot(collection(db, COL.public), (snap) => {
    couponsCache = new Map();
    snap.forEach((d) => couponsCache.set(d.id, d.data()));
    renderStatsFromCache();
    renderRecentFromCache();
  }, (e) => { if (typeof isPermError === "function" && isPermError(e)) showPermWarn(); });
}

// ---------- সেটিংস: PIN, লক, Event Success ----------
function handleSettings(data) {
  if (data) settings = { ...settings, ...data };
  lockState.settingsReady = true;
  lockState.pinSet = !!(settings.pinHash && settings.pinSalt);
  lockState.lockEpoch = settings.lockEpoch || 0;
  updateLockUI();
  const at = tsMs(settings.eventSuccessAt);
  if (at) {
    const seen = parseInt(localStorage.getItem(LS + "-success-seen") || "0", 10);
    if (at > seen) showEventSuccess(at);
  }
}
function showEventSuccess(at) {
  const ov = $("successOverlay");
  if (ov) {
    $("successText").textContent = settings.eventSuccessMsg || "Thank you for help us";
    ov.hidden = false;
  }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  try {
    if (window.AndroidPrint && window.AndroidPrint.notify)
      window.AndroidPrint.notify("Asrotex", settings.eventSuccessMsg || "Thank you for help us");
  } catch (e) { /* নোটিফিকেশন না গেলেও পর্দায় দেখাবে */ }
  const close = $("successCloseBtn");
  if (close) close.onclick = () => {
    ov.hidden = true;
    localStorage.setItem(LS + "-success-seen", String(at));
  };
}
function handleDeviceDoc(snap) {
  if (!snap.exists()) return;
  const v = snap.data();
  deviceBlocked = !!v.blocked;
  lockState.deviceName = v.name || "";
  const wasLocked = lockState.deviceLocked;
  lockState.deviceLocked = !!v.lockedFlag;
  if (lockState.deviceLocked && !wasLocked)
    localStorage.removeItem(LS + "-unlocked-epoch");
  updateLockUI();
}

// ---------- PIN দিয়ে খোলা ----------
async function tryUnlock() {
  const msg = (text, ok) => setMsg("pinMsg", text, ok);
  if (lockState.deviceLocked) { msg("সুপার অ্যাডমিন এই ফোন লক করেছেন, তাঁর সঙ্গে যোগাযোগ করুন", false); return; }
  const until = parseInt(localStorage.getItem(LS + "-pin-wait") || "0", 10);
  if (Date.now() < until) {
    msg("অনেকবার ভুল PIN হয়েছে, " + toBn(Math.ceil((until - Date.now()) / 1000)) + " সেকেন্ড অপেক্ষা করুন", false);
    return;
  }
  const pin = normalizePin($("pinInput").value);
  if (pin.length < 4) { msg("PIN লিখুন", false); return; }
  const btn = $("pinUnlockBtn");
  btn.disabled = true;
  await new Promise((r) => setTimeout(r, 30));
  const cred = activePinCred();
  const ok = hashPin(pin, cred.salt) === cred.hash;
  btn.disabled = false;
  if (ok) {
    localStorage.setItem(LS + "-unlocked-epoch", String(lockState.lockEpoch));
    localStorage.removeItem(LS + "-pin-fails");
    localStorage.removeItem(LS + "-pin-wait");
    $("pinInput").value = "";
    msg("", true);
    updateLockUI();
    if (navigator.vibrate) navigator.vibrate(120);
  } else {
    const fails = parseInt(localStorage.getItem(LS + "-pin-fails") || "0", 10) + 1;
    localStorage.setItem(LS + "-pin-fails", String(fails));
    if (fails >= 5) {
      const wait = Math.min(300, 30 * Math.pow(2, fails - 5)) * 1000;
      localStorage.setItem(LS + "-pin-wait", String(Date.now() + wait));
      msg("ভুল PIN। " + toBn(wait / 1000) + " সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন", false);
    } else {
      msg("ভুল PIN, আবার চেষ্টা করুন", false);
    }
    if (navigator.vibrate) navigator.vibrate([90, 70, 90]);
  }
}

// ---------- সুপার অ্যাডমিন: লাইভ ফোন ও হিসাব ----------
function deviceCounts(id) {
  return scanCounts[id] || { entry: 0, exit: 0, food: 0 };
}
function renderControlStats() {
  const active = devicesCache.filter(
    (d) => tsMs(d.data.lastSeen) >= Date.now() - 3 * 60 * 1000).length;
  if ($("cpDevices")) $("cpDevices").textContent = fmtNum(devicesCache.length);
  if ($("cpActive")) $("cpActive").textContent = fmtNum(active);
  if ($("cpEnter")) $("cpEnter").textContent = fmtNum(todayEnter);
  if ($("cpExit")) $("cpExit").textContent = fmtNum(todayExit);
  const log = $("eventLog");
  if (log) log.innerHTML = todayLogItems.length
    ? todayLogItems.join("") : "<li>" + t("noLogToday") + "</li>";
}
function renderDeviceList() {
  const list = $("deviceList");
  if (!list) return;
  const activeEl = document.activeElement;
  const typingId = activeEl && activeEl.classList.contains("dev-name-input")
    ? activeEl.dataset.device : null;
  const typingVal = typingId ? activeEl.value : null;
  if (!devicesCache.length) {
    list.innerHTML = "<p class='hint'>" + t("noDevices") + "</p>";
    return;
  }
  list.innerHTML = devicesCache.map((d) => {
    const v = d.data, c = deviceCounts(d.id);
    const name = v.name || "";
    const counts = APP_KIND === "entry"
      ? `${t("cntEntry")}: ${fmtNum(c.entry)} • ${t("cntExit")}: ${fmtNum(c.exit)} • ${t("cntFood")}: ${fmtNum(c.food)}`
      : `${t("cntFood")}: ${fmtNum(c.food)}`;
    return `<div class="device">
      <div class="dev-id">${name ? esc(name) : t("phone")} <span class="dev-short">(${esc(d.id.slice(0, 8))}…${d.id === deviceId ? " • " + t("thisPhone") : ""})</span></div>
      <div class="row dev-name-row">
        <input class="dev-name-input" data-device="${esc(d.id)}" maxlength="40"
          placeholder="${esc(t("deviceNamePh"))}" value="${esc(name)}">
        <button class="primary-btn dev-rename" data-device="${esc(d.id)}" type="button">${t("saveName")}</button>
      </div>
      ${counts}<br>
      ${t("okScans")}: ${fmtNum(v.scanOk || 0)} • ${t("rejected")}: ${fmtNum(v.scanBad || 0)}<br>
      ${t("firstSeen")}: ${fmtTimeAdmin(v.firstSeen)} • ${t("lastSeen")}: ${fmtTimeAdmin(v.lastSeen)}<br>
      ${t("state")}: ${v.blocked ? t("blockedState") : t("activeState")}${v.lockedFlag ? " • " + t("lockedState") : ""}
      <br>
      <button class="block-btn dev-lock ${v.lockedFlag ? "unblock" : ""}" data-device="${esc(d.id)}" data-locked="${v.lockedFlag ? 1 : 0}" type="button">
        ${v.lockedFlag ? t("unlockPhone") : t("lockPhone")}</button>
      <button class="block-btn dev-block ${v.blocked ? "unblock" : ""}" data-device="${esc(d.id)}" data-blocked="${v.blocked ? 1 : 0}" type="button">
        ${v.blocked ? t("unblockPhone") : t("blockPhone")}</button>
    </div>`;
  }).join("");
  list.querySelectorAll(".dev-rename").forEach((btn) => {
    btn.onclick = async () => {
      const input = list.querySelector(
        ".dev-name-input[data-device='" + CSS.escape(btn.dataset.device) + "']");
      const name = (input ? input.value : "").trim().slice(0, 40);
      btn.disabled = true;
      try {
        await updateDoc(doc(dbSuper, COL.devices, btn.dataset.device), { name });
      } catch (e) { alert(t("changeFailed") + e.message); }
      btn.disabled = false;
    };
  });
  list.querySelectorAll(".dev-lock").forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await updateDoc(doc(dbSuper, COL.devices, btn.dataset.device),
          { lockedFlag: btn.dataset.locked !== "1" });
      } catch (e) { alert(t("changeFailed") + e.message); btn.disabled = false; }
    };
  });
  list.querySelectorAll(".dev-block").forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await updateDoc(doc(dbSuper, COL.devices, btn.dataset.device),
          { blocked: btn.dataset.blocked !== "1" });
      } catch (e) { alert(t("changeFailed") + e.message); btn.disabled = false; }
    };
  });
  if (typingId) {
    const input = list.querySelector(
      ".dev-name-input[data-device='" + CSS.escape(typingId) + "']");
    if (input) { input.value = typingVal; input.focus(); }
  }
}
function renderArchives() {
  const list = $("archiveList");
  if (!list) return;
  if (!archivesCache.length) {
    list.innerHTML = "<p class='hint'>" + t("noArchive") + "</p>";
    return;
  }
  list.innerHTML = archivesCache.map((a, i) => {
    const when = new Date(a.createdAtMs || tsMs(a.createdAt))
      .toLocaleString(adminLang === "en" ? "en-GB" : "bn-BD");
    return `<div class="device">
      <div class="dev-id">${esc(when)}</div>
      ${t("rTotal")}: ${fmtNum(a.totals ? a.totals.total : 0)} •
      ${APP_KIND === "entry" ? t("rUsed") + ": " + fmtNum(a.totals ? a.totals.inside : 0) + " • " : ""}
      ${t("rFood")}: ${fmtNum(a.totals ? (APP_KIND === "entry" ? a.totals.food : a.totals.used) : 0)}
      <br>
      <button class="block-btn unblock arc-view" data-i="${i}" type="button">${t("viewArchive")}</button>
      <button class="block-btn unblock arc-pdf" data-i="${i}" type="button">PDF</button>
      <button class="block-btn unblock arc-save" data-i="${i}" type="button">${t("saveFile")}</button>
    </div>`;
  }).join("");
  list.querySelectorAll(".arc-view").forEach((b) =>
    b.onclick = () => openReportOverlay(archivesCache[+b.dataset.i], false));
  list.querySelectorAll(".arc-pdf").forEach((b) =>
    b.onclick = () => openReportOverlay(archivesCache[+b.dataset.i], true));
  list.querySelectorAll(".arc-save").forEach((b) =>
    b.onclick = () => saveArchiveFile(archivesCache[+b.dataset.i]));
}
function startSuperListeners() {
  if (superListenersStarted || !dbSuper) return;
  superListenersStarted = true;
  onSnapshot(query(collection(dbSuper, COL.devices), orderBy("lastSeen", "desc")),
    (snap) => {
      devicesCache = [];
      snap.forEach((d) => devicesCache.push({ id: d.id, data: d.data() }));
      renderControlStats(); renderDeviceList();
    }, () => {});
  onSnapshot(query(collection(dbSuper, COL.scan), where("result", "==", "ok")),
    (snap) => {
      scanCounts = {};
      snap.forEach((d) => {
        const s = d.data();
        const mode = APP_KIND === "food" ? "food" : (s.mode || "food");
        if (!scanCounts[s.deviceId]) scanCounts[s.deviceId] = { entry: 0, exit: 0, food: 0 };
        if (scanCounts[s.deviceId][mode] != null) scanCounts[s.deviceId][mode]++;
      });
      renderDeviceList();
    }, () => {});
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  onSnapshot(query(collection(dbSuper, COL.devEvents),
      where("at", ">=", Timestamp.fromDate(startOfDay))),
    (snap) => {
      const events = [];
      snap.forEach((d) => events.push(d.data()));
      events.sort((a, b) => tsMs(b.at) - tsMs(a.at));
      todayEnter = events.filter((e) => e.type === "enter").length;
      todayExit = events.filter((e) => e.type === "exit").length;
      todayLogItems = events.slice(0, 50).map((ev) =>
        `<li><span>${ev.type === "enter" ? t("entered") : t("exited")}</span><span>${fmtTimeAdmin(ev.at)}</span></li>`);
      renderControlStats();
    }, () => {});
  onSnapshot(query(collection(dbSuper, COL.secrets), where("type", "==", "archive")),
    (snap) => {
      archivesCache = [];
      snap.forEach((d) => archivesCache.push({ id: d.id, ...d.data() }));
      archivesCache.sort((a, b) =>
        (b.createdAtMs || tsMs(b.createdAt)) - (a.createdAtMs || tsMs(a.createdAt)));
      renderArchives();
    }, () => {});
  setInterval(renderControlStats, 60000);
}
function renderDynamicAdmin() {
  renderControlStats(); renderDeviceList(); renderArchives();
}

// ---------- আর্কাইভ প্রতিবেদন ----------
function archiveReportHtml(a) {
  const when = new Date(a.createdAtMs || tsMs(a.createdAt))
    .toLocaleString("bn-BD");
  const devRows = (a.devices || []).map((d) =>
    `<tr><td>${esc(d.name || d.id.slice(0, 8))}</td>` +
    (APP_KIND === "entry"
      ? `<td>${d.entry || 0}</td><td>${d.exit || 0}</td><td>${d.food || 0}</td>`
      : `<td>${d.food || 0}</td>`) +
    `<td>${d.scanOk || 0}</td><td>${d.scanBad || 0}</td></tr>`).join("");
  const couponRows = String(a.coupons || "").split("\n").filter(Boolean).map((line) => {
    const p = line.split("|");
    return `<tr><td>${esc(p[0])}</td><td>${esc(p[1] || "")}</td><td>${esc(p[2] || "")}</td></tr>`;
  }).join("");
  const totals = a.totals || {};
  return `<div class="report-doc">
    <h1>Asrotex — ${APP_KIND === "entry" ? "প্রবেশ ও খাবারের কুপন" : "খাবারের কুপন"} প্রতিবেদন</h1>
    <p>Thirty Years of Excellence • ৮ জানুয়ারি • অ্যাডভান্সড ল্যান্ড পার্ক, পঞ্চবটি</p>
    <p>Complete করা হয়েছে: ${esc(when)}</p>
    <h2>মোট হিসাব</h2>
    <p>মোট কুপন: ${totals.total || 0}` +
    (APP_KIND === "entry"
      ? ` • শেষে ভেতরে: ${totals.inside || 0} • বাইরে: ${totals.outside || 0} • খাবার হয়েছে: ${totals.food || 0}`
      : ` • খাবার দেওয়া হয়েছে: ${totals.used || 0} • বাকি ছিল: ${totals.left || 0}`) +
    `</p>
    <h2>ফোন অনুযায়ী হিসাব</h2>
    <table><tr><th>ফোন</th>` +
    (APP_KIND === "entry" ? "<th>প্রবেশ</th><th>বের হওয়া</th><th>খাবার</th>" : "<th>খাবার</th>") +
    `<th>সফল স্ক্যান</th><th>বাতিল</th></tr>${devRows}</table>
    <h2>কুপন অনুযায়ী অবস্থা</h2>
    <table><tr><th>নম্বর</th><th>অবস্থা</th><th>সময়</th></tr>${couponRows}</table>
  </div>`;
}
function ensureReportOverlay() {
  let ov = document.getElementById("reportOverlay");
  if (ov) return ov;
  const style = document.createElement("style");
  style.textContent =
    "#reportOverlay{position:fixed;inset:0;background:#fff;z-index:9998;overflow:auto;" +
    "font-family:\"Hind Siliguri\",\"Noto Sans Bengali\",sans-serif}" +
    "#reportToolbar{position:sticky;top:0;background:#0b2a5b;color:#fff;display:flex;gap:8px;" +
    "align-items:center;padding:10px;flex-wrap:wrap}" +
    "#reportToolbar .stitle{font-weight:700;margin-right:auto}" +
    "#reportToolbar button{background:#fff;color:#0b2a5b;border:0;border-radius:8px;" +
    "padding:9px 14px;font-size:15px;font-weight:700}" +
    ".report-doc{padding:18px;color:#123}.report-doc h1{color:#0b2a5b;font-size:22px}" +
    ".report-doc h2{color:#0b2a5b;font-size:17px;margin-top:20px}" +
    ".report-doc table{border-collapse:collapse;width:100%;font-size:13px}" +
    ".report-doc th,.report-doc td{border:1px solid #cfdef7;padding:5px 7px;text-align:left}" +
    "@media print{@page{size:A4;margin:10mm}body>*{display:none!important}" +
    "#reportOverlay{display:block!important;position:static;overflow:visible}" +
    "#reportToolbar{display:none!important}}";
  document.head.appendChild(style);
  ov = document.createElement("div");
  ov.id = "reportOverlay"; ov.hidden = true;
  ov.innerHTML = "<div id=\"reportToolbar\"><span class=\"stitle\">প্রতিবেদন</span>" +
    "<button type=\"button\" id=\"reportPrintBtn\">ছাপান / PDF</button>" +
    "<button type=\"button\" id=\"reportSaveBtn\">ফাইল রাখুন</button>" +
    "<button type=\"button\" id=\"reportCloseBtn\">বন্ধ করুন</button></div>" +
    "<div id=\"reportBody\"></div>";
  document.body.appendChild(ov);
  ov.querySelector("#reportCloseBtn").onclick = () => { ov.hidden = true; };
  ov.querySelector("#reportPrintBtn").onclick = () => {
    try {
      if (window.AndroidPrint && window.AndroidPrint.printPage) window.AndroidPrint.printPage();
      else window.print();
    } catch (e) { try { window.print(); } catch (_) {} }
  };
  ov.querySelector("#reportSaveBtn").onclick = () => {
    if (ov._archive) saveArchiveFile(ov._archive);
  };
  return ov;
}
function openReportOverlay(a, printNow) {
  if (!a) return;
  const ov = ensureReportOverlay();
  ov._archive = a;
  ov.querySelector("#reportBody").innerHTML = archiveReportHtml(a);
  ov.hidden = false;
  ov.scrollTop = 0;
  if (printNow) setTimeout(() => ov.querySelector("#reportPrintBtn").click(), 350);
}
function saveArchiveFile(a) {
  if (!a) return;
  const html = "<!DOCTYPE html><html lang=\"bn\"><head><meta charset=\"UTF-8\">" +
    "<title>Asrotex প্রতিবেদন</title><style>body{font-family:sans-serif;margin:18px}" +
    "h1,h2{color:#0b2a5b}table{border-collapse:collapse;width:100%;font-size:13px}" +
    "th,td{border:1px solid #cfdef7;padding:5px 7px;text-align:left}</style></head><body>" +
    archiveReportHtml(a) + "</body></html>";
  const name = "asrotex-" + APP_KIND + "-report-" +
    new Date(a.createdAtMs || Date.now()).toISOString().slice(0, 10) + ".html";
  try {
    if (window.AndroidPrint && window.AndroidPrint.saveHtml) {
      window.AndroidPrint.saveHtml(name, html);
      return;
    }
  } catch (e) { /* নিচে ডাউনলোড */ }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  link.download = name;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

// ---------- Complete: আগে আর্কাইভ, যাচাই, তারপর সব শূন্য ----------
async function deleteCollection(name, keepArchives, onProgress) {
  // সার্ভার থেকে পড়ে ছোট ছোট ভাগে মোছা হয়, শেষে সার্ভারেই গুনে যাচাই
  // করা হয় যে কিছু বাকি নেই — বাকি থাকলে সফল বলা হয় না।
  let deleted = 0;
  for (let round = 0; round < 500; round++) {
    const q = keepArchives
      ? query(collection(dbSuper, name), orderBy("number"), limit(300))
      : query(collection(dbSuper, name), limit(300));
    const snap = await getDocsFromServer(q);
    const docs = [];
    snap.forEach((d) => {
      if (keepArchives && d.data().type === "archive") return;
      docs.push(d);
    });
    if (!docs.length) break;
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const batch = writeBatch(dbSuper);
        docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
        lastErr = null;
        break;
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
    if (lastErr) throw lastErr;
    deleted += docs.length;
    if (onProgress) onProgress(deleted);
  }
  const verifyQ = keepArchives
    ? query(collection(dbSuper, name), orderBy("number"))
    : collection(dbSuper, name);
  const remaining = (await getCountFromServer(verifyQ)).data().count;
  if (remaining > 0) throw new Error(t("clearRemaining", { n: fmtNum(remaining) }));
  return deleted;
}
async function completeEvent() {
  if (!confirm(t("confirmComplete1"))) return;
  if (!confirm(t("confirmComplete2"))) return;
  const btn = $("completeBtn");
  btn.disabled = true;
  const progress = (text) => setMsg("eventMsg", text, true);
  try {
    progress(t("archiving"));
    const [couponSnap, deviceSnap, scanSnap] = await Promise.all([
      getDocs(query(collection(dbSuper, COL.public), orderBy("number"))),
      getDocs(collection(dbSuper, COL.devices)),
      getDocs(query(collection(dbSuper, COL.scan), where("result", "==", "ok")))
    ]);
    const counts = {};
    scanSnap.forEach((d) => {
      const s = d.data();
      const mode = APP_KIND === "food" ? "food" : (s.mode || "food");
      if (!counts[s.deviceId]) counts[s.deviceId] = { entry: 0, exit: 0, food: 0 };
      if (counts[s.deviceId][mode] != null) counts[s.deviceId][mode]++;
    });
    const devices = [];
    deviceSnap.forEach((d) => {
      const v = d.data(), c = counts[d.id] || { entry: 0, exit: 0, food: 0 };
      devices.push({
        id: d.id, name: v.name || "", entry: c.entry, exit: c.exit, food: c.food,
        scanOk: v.scanOk || 0, scanBad: v.scanBad || 0,
        lastSeenMs: tsMs(v.lastSeen)
      });
    });
    const lines = [];
    let inside = 0, food = 0, used = 0;
    couponSnap.forEach((d) => {
      const c = d.data();
      if (APP_KIND === "entry") {
        if (c.inside) inside++;
        if (c.foodUsed) food++;
        const state = (c.inside ? "ভেতরে" : "বাইরে") +
          (c.foodUsed ? ", খাবার হয়েছে" : ", খাবার হয়নি");
        const times = [c.enteredAt ? "প্রবেশ " + fmtTime(c.enteredAt) : "",
          c.exitedAt ? "বের " + fmtTime(c.exitedAt) : "",
          c.foodAt ? "খাবার " + fmtTime(c.foodAt) : ""].filter(Boolean).join("; ");
        lines.push(c.number + "|" + state + "|" + times);
      } else {
        if (c.used) used++;
        lines.push(c.number + "|" + (c.used ? "খাবার দেওয়া হয়েছে" : "ব্যবহার হয়নি") +
          "|" + (c.usedAt ? fmtTime(c.usedAt) : ""));
      }
    });
    const total = couponSnap.size;
    const archive = {
      type: "archive", app: APP_KIND,
      createdAt: serverTimestamp(), createdAtMs: Date.now(),
      totals: APP_KIND === "entry"
        ? { total, inside, outside: total - inside, food }
        : { total, used, left: total - used },
      devices, coupons: lines.join("\n"),
      mealLine: settings.mealLine || ""
    };
    const archiveRef = doc(dbSuper, COL.secrets, "archive-" + archive.createdAtMs);
    await setDoc(archiveRef, archive);
    const verify = await getDoc(archiveRef);
    if (!verify.exists() ||
        String(verify.data().coupons || "").split("\n").filter(Boolean).length !== total) {
      throw new Error(t("archiveVerifyFailed"));
    }
    progress(t("archiveSavedClearing"));
    let clearedBase = 0;
    const clearing = (n) => progress(t("clearingProgress", { n: fmtNum(clearedBase + n) }));
    clearedBase += await deleteCollection(COL.public, false, clearing);
    clearedBase += await deleteCollection(COL.secrets, true, clearing);
    clearedBase += await deleteCollection(COL.scan, false, clearing);
    // ফোনের স্ক্যান হিসাব শূন্য (নাম ও লক/ব্লক অবস্থা থাকবে)
    const devs = await getDocs(collection(dbSuper, COL.devices));
    let batch = writeBatch(dbSuper), n = 0;
    for (const d of devs.docs) {
      batch.update(d.ref, { scanOk: 0, scanBad: 0 });
      if (++n >= 400) { await batch.commit(); batch = writeBatch(dbSuper); n = 0; }
    }
    if (n) await batch.commit();
    await ensureSettings();
    await updateDoc(doc(dbSuper, COL.settings, "app"),
      { completedAt: serverTimestamp() });
    progress(t("completeDone"));
    setMsg("eventMsg", t("completeDone"), true);
  } catch (e) {
    setMsg("eventMsg", t("completeFailed") + (e && e.message ? e.message : e), false);
  }
  btn.disabled = false;
}

// ---------- নতুন বোতাম ----------
function bindNewButtons() {
  const pinBtn = $("pinUnlockBtn");
  if (pinBtn) pinBtn.onclick = tryUnlock;
  const pinInput = $("pinInput");
  if (pinInput) pinInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock();
  });
  const lockSuper = $("lockSuperBtn");
  if (lockSuper) lockSuper.onclick = () => showPage("super");
  const setPin = $("setPinBtn");
  if (setPin) setPin.onclick = async () => {
    const pin = normalizePin($("newPin").value);
    if (pin.length < 4 || pin.length > 8) {
      setMsg("pinAdminMsg", t("pinLength"), false); return;
    }
    if (!confirm(t("confirmSetPin"))) return;
    setPin.disabled = true;
    try {
      await ensureSettings();
      const saltBytes = new Uint8Array(16);
      crypto.getRandomValues(saltBytes);
      const salt = Array.from(saltBytes, (b) =>
        b.toString(16).padStart(2, "0")).join("");
      await new Promise((r) => setTimeout(r, 30));
      await updateDoc(doc(dbSuper, COL.settings, "app"), {
        pinSalt: salt, pinHash: hashPin(pin, salt),
        pinSetAt: serverTimestamp(), lockEpoch: increment(1)
      });
      $("newPin").value = "";
      setMsg("pinAdminMsg", t("pinSetDone"), true);
    } catch (e) {
      setMsg("pinAdminMsg", t("saveFailed") + ": " + e.message, false);
    }
    setPin.disabled = false;
  };
  const lockAll = $("lockAllBtn");
  if (lockAll) lockAll.onclick = async () => {
    if (!confirm(t("confirmLockAll"))) return;
    lockAll.disabled = true;
    try {
      await ensureSettings();
      await updateDoc(doc(dbSuper, COL.settings, "app"),
        { lockEpoch: increment(1) });
      setMsg("pinAdminMsg", t("lockAllDone"), true);
    } catch (e) {
      setMsg("pinAdminMsg", t("changeFailed") + e.message, false);
    }
    lockAll.disabled = false;
  };
  const success = $("eventSuccessBtn");
  if (success) success.onclick = async () => {
    if (!confirm(t("confirmEventSuccess"))) return;
    success.disabled = true;
    try {
      await ensureSettings();
      await updateDoc(doc(dbSuper, COL.settings, "app"), {
        eventSuccessAt: serverTimestamp(),
        eventSuccessMsg: "Thank you for help us"
      });
      setMsg("eventMsg", t("eventSuccessSent"), true);
    } catch (e) {
      setMsg("eventMsg", t("announceFailed") + ": " + e.message, false);
    }
    success.disabled = false;
  };
  const complete = $("completeBtn");
  if (complete) complete.onclick = completeEvent;
}
buildPages();

// ---------- শুরু ----------
async function init() {
  if (!cfg.apiKey || !cfg.projectId) {
    $("configWarn").hidden = false;
    return;
  }
  const app = initializeApp(cfg);
  const superApp = initializeApp(cfg, "superApp");
  // স্ক্যান যাচাই সবসময় লগইন-ছাড়া আলাদা সংযোগে: অ্যাডমিন লগইন থাকলেও
  // Firestore নিয়মের টোকেন/গোপন-কোড যাচাই এড়ানো যাবে না।
  const scanApp = initializeApp(cfg, "scanApp");
  db = getFirestore(app);
  dbSuper = getFirestore(superApp);
  dbScan = getFirestore(scanApp);
  authAdmin = getAuth(app);
  authSuper = getAuth(superApp);
  await setPersistence(authAdmin, browserLocalPersistence).catch(() => {});
  await setPersistence(authSuper, browserLocalPersistence).catch(() => {});
  onAuthStateChanged(authAdmin, (user) => { adminUser = user; refreshAdminUI(); });
  onAuthStateChanged(authSuper, (user) => { superUser = user; refreshAdminUI(); });

  onSnapshot(doc(db, "entrySettings", "app"), (snap) => {
    handleSettings(snap.exists() ? snap.data() : null);
  }, (e) => { if (typeof isPermError === "function" && isPermError(e)) showPermWarn(); });
  startCouponsListener();

  await registerDevice();
  refreshStats();
  setInterval(refreshStats, 30000);
  updateOverlays();
}
applyAdminLang();
init();
