/* ============================================================
   跑道笔记 · 登录页交互（assets/js/login.js）
   输入昵称 -> 本机记住登录状态 -> 进入功能面板 dashboard.html
   若此前访问的是受保护页面（例如同学发来的分享计划链接），
   登录后会直接回到那一页。
   ============================================================ */
(function(){
  "use strict";

  var form = document.getElementById("loginForm");
  var input = document.getElementById("nickname");
  var errEl = document.getElementById("loginErr");
  var tipEl = document.getElementById("nextTip");
  var yearEl = document.getElementById("year");

  if(yearEl) yearEl.textContent = new Date().getFullYear();

  // 已经登录过：直接进功能面板
  if(window.PDAuth && window.PDAuth.getUser()){
    location.replace("dashboard.html");
    return;
  }

  // 预填上次用过的昵称；若此前被拦截，提示登录后会继续打开
  if(window.PDAuth){
    var last = window.PDAuth.getLastName();
    if(last) input.value = last;
    if(tipEl && window.PDAuth.peekNext()){
      tipEl.hidden = false;
      tipEl.textContent = "登录后会自动打开你刚才访问的页面";
    }
  }

  function showErr(msg){
    errEl.textContent = msg;
    input.classList.remove("shake");
    void input.offsetWidth;   // 强制回流，连续出错时抖动动画能重新播放
    input.classList.add("shake");
    input.focus();
  }

  input.addEventListener("input", function(){ errEl.textContent = ""; });

  form.addEventListener("submit", function(e){
    e.preventDefault();
    var name = input.value.replace(/\s+/g, " ").trim();
    if(!name){ showErr("先输入一个昵称，方便我们知道怎么称呼你"); return; }
    if(name.length > 16){ showErr("昵称最多 16 个字"); return; }
    window.PDAuth.setUser(name);
    var next = window.PDAuth.takeNext();
    location.replace(next || "dashboard.html");
  });
})();
