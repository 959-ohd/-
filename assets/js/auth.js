/* ============================================================
   跑道笔记 · 本地登录状态（assets/js/auth.js）
   纯前端本地登录：不联网、不设密码，只在本机 localStorage 记住昵称。
   受保护页面在 <head> 同步加载本文件（<html data-auth="required">），
   未登录会自动跳回登录页 index.html，并记住原本想访问的页面。
   ============================================================ */
(function(){
  "use strict";

  var USER_KEY = "track_notes_user_v1";      // 当前登录用户 { name, login_at }
  var LAST_KEY = "track_notes_last_name_v1"; // 上次用过的昵称（退出后仍保留，用于登录页预填）
  var NEXT_KEY = "track_notes_next_v1";      // 未登录时想访问的页面（sessionStorage）
  var MAX_NAME = 16;

  function getUser(){
    try{
      var u = JSON.parse(localStorage.getItem(USER_KEY));
      if(u && typeof u.name === "string" && u.name.trim()) return u;
    }catch(e){}
    return null;
  }

  function getLastName(){
    try{ return localStorage.getItem(LAST_KEY) || ""; }catch(e){ return ""; }
  }

  function setUser(name){
    var clean = String(name == null ? "" : name).replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
    var u = { name: clean, login_at: new Date().toISOString() };
    try{
      localStorage.setItem(USER_KEY, JSON.stringify(u));
      localStorage.setItem(LAST_KEY, clean);
    }catch(e){}
    return u;
  }

  function logout(){
    try{ localStorage.removeItem(USER_KEY); }catch(e){}
  }

  /* 只接受本站的 .html 页面，避免被拼进外部地址 */
  function isLocalPage(u){
    return /^[A-Za-z0-9_-]+\.html([?#].*)?$/.test(u);
  }

  /* 记住未登录时想访问的页面（路径里的 html 名 + 查询串 + 锚点） */
  function saveNext(){
    var page = location.pathname.split("/").pop() || "";
    if(!/^[A-Za-z0-9_-]+\.html$/.test(page)) return;
    try{ sessionStorage.setItem(NEXT_KEY, page + location.search + location.hash); }catch(e){}
  }

  function peekNext(){
    try{
      var n = sessionStorage.getItem(NEXT_KEY) || "";
      return isLocalPage(n) ? n : "";
    }catch(e){ return ""; }
  }

  function takeNext(){
    var n = peekNext();
    try{ sessionStorage.removeItem(NEXT_KEY); }catch(e){}
    return n;
  }

  window.PDAuth = {
    USER_KEY: USER_KEY,
    getUser: getUser,
    getLastName: getLastName,
    setUser: setUser,
    logout: logout,
    saveNext: saveNext,
    peekNext: peekNext,
    takeNext: takeNext
  };

  /* 受保护页面：未登录 -> 记下想去的页面并回到登录页 */
  if(document.documentElement.getAttribute("data-auth") === "required" && !getUser()){
    saveNext();
    location.replace("index.html");
  }
})();
