/* 跑道笔记 · dashboard.html 功能面板逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   跑道笔记 · 功能面板交互脚本（原生 JS，无任何依赖）
   ============================================================ */
(function(){
  "use strict";

  /* ---------- 0. 当前登录用户：昵称展示 + 退出登录 ---------- */
  var currentUser = window.PDAuth ? window.PDAuth.getUser() : null;
  var userNameEl = document.getElementById('userName');
  if(currentUser && userNameEl) userNameEl.textContent = currentUser.name;

  var logoutLink = document.getElementById('logoutLink');
  if(logoutLink){
    logoutLink.addEventListener('click', function(e){
      e.preventDefault();
      if(window.PDAuth) window.PDAuth.logout();
      location.replace('index.html');
    });
  }

  /* ---------- 1. 移动端导航：汉堡按钮展开 / 收起 ---------- */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');

  navToggle.addEventListener('click', function(){
    var opened = navLinks.classList.toggle('show');
    navToggle.classList.toggle('open', opened);
    navToggle.setAttribute('aria-expanded', opened ? 'true' : 'false');
  });

  function closeMenu(){
    navLinks.classList.remove('show');
    navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  // 点击菜单面板以外的空白区域，或按 Esc，自动收起移动端菜单
  document.addEventListener('click', function(e){
    if(!navLinks.classList.contains('show')) return;
    if(navLinks.contains(e.target) || navToggle.contains(e.target)) return;
    closeMenu();
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape') closeMenu();
  });

  // 点击菜单里的链接后自动收起面板（锚点链接）
  navLinks.addEventListener('click', function(e){
    if(e.target.tagName === 'A'){
      closeMenu();
    }
  });

  /* ---------- 2. 暂未上线板块的 toast 提示 ---------- */
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove('show'); }, 2200);
  }

  // 所有带 data-toast 的链接（如“训练笔记”）：阻止跳转并给出真实反馈
  document.querySelectorAll('[data-toast]').forEach(function(link){
    link.addEventListener('click', function(e){
      e.preventDefault();
      showToast(link.getAttribute('data-toast'));
    });
  });

  /* ---------- 3. 页脚年份自动更新 ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- 4. 滚动进入视口时淡入（只触发一次） ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('in');
          io.unobserve(entry.target); // 只播放一次
        }
      });
    }, { threshold:0.15 });
    revealEls.forEach(function(el){ io.observe(el); });
  }else{
    // 老浏览器直接显示，不依赖动画
    revealEls.forEach(function(el){ el.classList.add('in'); });
  }
})();
