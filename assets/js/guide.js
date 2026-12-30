/* 跑道笔记 · guide.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* tab 切换：纯显示/隐藏，不依赖任何框架 */
var tabs = document.querySelectorAll(".tabs button");
var panels = document.querySelectorAll(".panel");
tabs.forEach(function(btn){
  btn.addEventListener("click", function(){
    var t = btn.getAttribute("data-t");
    tabs.forEach(function(b){ b.classList.toggle("on", b===btn); });
    panels.forEach(function(p){ p.classList.toggle("show", p.getAttribute("data-panel")===t); });
    window.scrollTo({ top:0, behavior:"smooth" });
  });
});
document.getElementById("year").textContent = new Date().getFullYear();
