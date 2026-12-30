/* 跑道笔记 · account.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

  /* ---------- 本地存储占用 & 备份状态 ---------- */
  function pad2(n){ return String(n).padStart(2,"0"); }
  function formatBytes(b){
    if(b < 1024) return b + " B";
    if(b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    return (b / 1024 / 1024).toFixed(2) + " MB";
  }
  function renderStorage(){
    var u = PDStore.storageUsage();
    var pct = Math.min(100, u.bytes / u.limit * 100);
    $("storageFill").style.width = Math.max(pct, 0.5) + "%";
    $("storageText").textContent = formatBytes(u.bytes) + " / 约 5 MB（" + pct.toFixed(1) + "%）";
    var warn = pct >= 70;
    $("storageBar").className = "storage-bar" + (warn ? " warn" : "");
    $("storageWarn").style.display = warn ? "" : "none";
  }
  function renderBackupStatus(hasData){
    var el = $("backupStatus");
    var last = PDStore.getLastBackup();
    if(!last){
      if(hasData){
        el.className = "backup-status warn";
        el.textContent = "还没有导出过备份，建议现在备份一次（清除浏览器数据后记录无法找回）。";
      }else{
        el.className = "backup-status";
        el.textContent = "目前还没有可备份的数据；开始打卡或记成绩后再来导出。";
      }
      return;
    }
    var d = new Date(last);
    if(isNaN(d.getTime())){ el.className = "backup-status"; el.textContent = ""; return; }
    var text = d.getFullYear() + "-" + pad2(d.getMonth()+1) + "-" + pad2(d.getDate())
      + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    var days = Math.floor((Date.now() - d.getTime()) / 86400000);
    var ago = days <= 0 ? "今天" : (days + " 天前");
    if(days > 14){
      el.className = "backup-status warn";
      el.textContent = "上次导出备份：" + text + "（" + ago + "，已经超过两周，建议重新导出一次）";
    }else{
      el.className = "backup-status ok";
      el.textContent = "上次导出备份：" + text + "（" + ago + "）";
    }
  }

  /* ---------- 概况 + 收藏列表 ---------- */
  function render(){
    var checkins = PDStore.getCheckins();
    var km = checkins.reduce(function(s,c){ return s + (Number(c.distance_km)||0); }, 0);
    var plans = PDStore.listPlans();
    $("statCount").innerHTML = checkins.length + '<small> 次</small>';
    $("statKm").innerHTML = km.toFixed(1) + '<small> km</small>';
    $("statPlan").innerHTML = plans.length + '<small> 份</small>';
    // 成绩记录与恢复自查（由 records.html / recovery.html 写入的同一个键）
    var records = PDStore.getRecords();
    var recovery = PDStore.getRecovery();
    $("statRecord").innerHTML = records.length + '<small> 条</small>';

    renderStorage();
    renderBackupStatus(!!(checkins.length || plans.length || records.length || recovery.length));

    if(!plans.length){
      $("planList").innerHTML = '<div class="empty-line">还没有收藏，去 <a href="plan-generator.html">训练计划生成器</a> 生成后点“收藏计划”。</div>';
      return;
    }
    $("planList").innerHTML = plans.map(function(p){
      return '<div class="cloud-item"><div class="main">'
        + '<div class="t">'+esc(p.title||"训练计划")+'</div>'
        + '<div class="s">收藏于 '+esc(p.created_at||"—")+'</div>'
        + '</div><div class="ops">'
        + '<a class="mini-btn" href="plan-generator.html#'+esc(p.hash||"")+'">打开</a>'
        + '<button class="mini-btn del" type="button" data-id="'+esc(p.id)+'">删除</button>'
        + '</div></div>';
    }).join("");
  }

  /* 删除收藏（事件委托） */
  $("planList").addEventListener("click", function(e){
    var btn = e.target.closest ? e.target.closest("button.del") : null;
    if(!btn) return;
    if(!confirm("确定删除这份收藏吗？")) return;
    PDStore.removePlan(btn.getAttribute("data-id"));
    render();
  });

  /* ---------- 导出：备份码 ---------- */
  function copyText(text){
    if(navigator.clipboard && navigator.clipboard.writeText){
      return navigator.clipboard.writeText(text);
    }
    // 旧浏览器兜底
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); }catch(e){}
    document.body.removeChild(ta);
    return Promise.resolve();
  }
  $("copyCodeBtn").addEventListener("click", function(){
    var code = PDStore.encodeBackup(PDStore.buildBackup());
    $("codeBox").value = code;
    PDStore.markBackup();
    renderBackupStatus(true);
    var btn = this;
    copyText(code).then(function(){
      var old = btn.textContent;
      btn.textContent = "已复制，去保存好";
      setTimeout(function(){ btn.textContent = old; }, 1800);
    }).catch(function(){
      // 复制失败也已显示在文本框，可手动全选
      btn.textContent = "请手动全选复制";
      setTimeout(function(){ btn.textContent = "生成并复制备份码"; }, 1800);
    });
  });

  /* ---------- 导出：下载文件 ---------- */
  $("downloadBtn").addEventListener("click", function(){
    PDStore.downloadBackup();
    renderBackupStatus(true);
  });

  /* ---------- 导入：备份码 ---------- */
  function doImport(text){
    var msg = $("importMsg");
    try{
      var obj = PDStore.decodeBackup(text);
      var r = PDStore.mergeImport(obj);
      render();
      msg.className = "msg ok";
      msg.textContent = "恢复成功：新增打卡 " + r.checkinsAdded + " 条、成绩 " + (r.recordsAdded || 0)
        + " 条、自查 " + (r.recoveryAdded || 0) + " 次、收藏计划 " + r.plansAdded + " 份（重复的已自动跳过）。";
    }catch(e){
      msg.className = "msg err";
      msg.textContent = e.message || "恢复失败";
    }
  }
  $("importCodeBtn").addEventListener("click", function(){
    doImport($("importBox").value);
  });

  /* ---------- 导入：.json 文件 ---------- */
  $("fileInput").addEventListener("change", function(){
    var file = this.files && this.files[0];
    if(!file) return;
    var reader = new FileReader();
    reader.onload = function(){ doImport(String(reader.result || "")); };
    reader.onerror = function(){
      $("importMsg").className = "msg err";
      $("importMsg").textContent = "读取文件失败，请重试";
    };
    reader.readAsText(file);
    this.value = "";   // 允许重复选择同一文件
  });

  $("year").textContent = new Date().getFullYear();
  render();
})();
