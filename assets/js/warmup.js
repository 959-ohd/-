/* 跑道笔记 · warmup.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ================= 动作数据：name=名称 sec=秒 tips=要点 side=换边提示（可选） ================= */
var WARMUP = [
  {name:"原地慢跑", sec:40, tips:"轻松原地踏步慢跑，手臂自然摆动，把心率慢慢提起来，先别冲。"},
  {name:"高抬腿", sec:30, tips:"膝盖向前提到接近水平，前脚掌着地，上身挺直，节奏由慢到快。"},
  {name:"后踢腿", sec:30, tips:"脚跟向臀部方向踢，两大腿尽量并拢，激活大腿后侧和臀部。"},
  {name:"开合跳", sec:30, tips:"双脚开合并配合手臂上下开合，落地轻、用前脚掌缓冲，呼吸自然。"},
  {name:"手臂绕环", sec:20, tips:"手臂伸直画大圆，向前 10 次、向后 10 次，活动开肩关节。"},
  {name:"转髋绕环", sec:20, tips:"双手叉腰或抱头，髋关节画大圈，左右各 10 圈，把髋部打开。"},
  {name:"弓步转体", sec:30, tips:"迈大步成弓步，前腿膝盖不超过脚尖，上身向前进腿一侧转，左右交替。"},
  {name:"直腿前踢", sec:30, tips:"一条腿直着向前上方踢、对侧手轻触脚尖，激活大腿后侧，左右交替。"},
  {name:"侧滑步", sec:30, tips:"半蹲姿势，左右横向滑步，重心压低，激活大腿内外侧和臀中肌。"},
  {name:"加速跑过渡", sec:40, tips:"在直道上做 2～3 次 20～30 米逐级加速：先 60%、再 80%、最后接近比赛速度，充分唤醒后再正式开跑。"}
];
var COOLDOWN = [
  {name:"小腿拉伸", sec:60, side:"左右各 30 秒", tips:"前腿弓、后腿伸直、后脚跟踩实，身体微前倾，感受小腿后侧牽拉。"},
  {name:"大腿前侧（勾脚）", sec:60, side:"左右各 30 秒", tips:"站姿单手抓同侧脚踝拉向臀部，膝盖朝下不外翻，另一只手扶墙保持平衡。"},
  {name:"大腿后侧（前屈）", sec:40, tips:"坐地一条腿伸直、另一条腿内收，上身从髋部向前压，背挺直，够不到脚没关系。"},
  {name:"臀部（盘腿）", sec:60, side:"左右各 30 秒", tips:"坐姿把一侧脚踝搭到对侧膝盖上方，上身前倾，或仰卧抱膝把大腿往胸口带。"},
  {name:"髋屈肌（弓步）", sec:60, side:"左右各 30 秒", tips:"后腿膝盖跪地、前腿 90 度，骨盆向前顶，感受后腿大腿根部前侧牽拉。"},
  {name:"大腿内侧（分腿）", sec:40, tips:"坐地两脚脚掌相对、或双腿尽量分开，上身前压，背挺直，膝部可轻压。"},
  {name:"胫骨前肌（跪坐）", sec:30, tips:"双膝跪坐、脚背贴地，身体微后坐，放松小腿前面；也可站姿勾脚尖顶地。"},
  {name:"腰背放松", sec:40, tips:"仰卧双手抱膝轻轻前后滚动，或做猫牛式，让紧张的腰背慢慢放松下来。"}
];

/* ================= 状态与播放器 ================= */
var MODES = { warm:{data:WARMUP, finish:"热身完成，再慢跑 1～2 分钟进入状态，准备开跑。"},
              cool:{data:COOLDOWN, finish:"拉伸完成，慢慢补水、走动放松，别立刻坐下不动。"} };
var mode = "warm";
var steps = WARMUP;
var idx = 0;
var remain = 0;
var total = 0;
var playing = false;
var timer = null;

var $ = function(id){ return document.getElementById(id); };
var R = 104;
var CIRC = 2 * Math.PI * R;
$("prog").style.strokeDasharray = CIRC.toFixed(1);
$("prog").style.strokeDashoffset = CIRC.toFixed(1);

function fmt(s){ var m = Math.floor(s/60); var x = s%60; return m + ":" + (x<10?"0":"") + x; }
function totalSec(arr){ return arr.reduce(function(a,b){ return a+b.sec; },0); }

/* 简短提示音（WebAudio，无需外部音频文件） */
var actx = null;
function beep(freq, dur){
  try{
    if(!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = freq; o.type = "sine";
    o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.001, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.start(); o.stop(actx.currentTime + dur);
  }catch(e){}
}

/* 渲染列表 */
function renderList(){
  var html = "";
  steps.forEach(function(st, i){
    html += '<li data-i="'+i+'"><span class="idx">'+(i+1)+'</span>'
          + '<span class="nm">'+st.name+'</span>'
          + '<span class="sec">'+fmt(st.sec)+'</span></li>';
  });
  $("stepList").innerHTML = html;
  Array.prototype.forEach.call($("stepList").children, function(li){
    li.addEventListener("click", function(){
      goTo(parseInt(li.getAttribute("data-i"),10));
      if(!playing){ render(); }
    });
  });
}

/* 渲染当前一步 */
function render(){
  var st = steps[idx];
  $("stepName").textContent = st.name;
  $("stepNo").textContent = "第 " + (idx+1) + " / " + steps.length + " 步";
  $("tips").textContent = st.tips;
  if(st.side){ $("sideTip").style.display = "inline-block"; $("sideTip").textContent = st.side; }
  else { $("sideTip").style.display = "none"; }
  $("count").innerHTML = fmt(remain);
  var p = st.sec ? remain/st.sec : 0;
  $("prog").style.strokeDashoffset = (CIRC*(1-p)).toFixed(1);
  Array.prototype.forEach.call($("stepList").children, function(li, i){
    li.classList.toggle("active", i===idx);
    li.classList.toggle("done", i<idx);
  });
  $("playBtn").textContent = playing ? "暂停" : "开始";
  $("stage").classList.toggle("playing", playing);
  $("stage").classList.toggle("paused", !playing);
}

function tick(){
  if(remain > 0){
    remain--;
    if(remain <= 3 && remain > 0){ beep(720, 0.08); }   // 倒数 3、2、1 轻提示
    render();
  } else {
    beep(980, 0.25);                                     // 本步结束提示
    if(idx < steps.length-1){ idx++; remain = steps[idx].sec; render(); }
    else { finish(); }
  }
}

function start(){
  if(playing){ pause(); return; }
  if(idx >= steps.length){ reset(); }
  if(remain === 0){ remain = steps[idx].sec; }
  playing = true; beep(560, 0.1);
  render();
  timer = setInterval(tick, 1000);
}
function pause(){
  playing = false; clearInterval(timer); render();
}
function goTo(i){
  idx = Math.max(0, Math.min(steps.length-1, i));
  remain = steps[idx].sec;
  $("finishCard").style.display = "none";
  if(playing){ clearInterval(timer); timer = setInterval(tick, 1000); }
  render();
}
function next(){ if(idx < steps.length-1){ goTo(idx+1); } else { finish(); } }
function prev(){ if(idx > 0){ goTo(idx-1); } }
function reset(){
  pause(); idx = 0; remain = steps[0].sec;
  $("finishCard").style.display = "none";
  $("stepName").textContent = "准备开始";
  $("stepNo").textContent = "第 1 / " + steps.length + " 步";
  $("tips").textContent = "点“开始”后跟着节奏做，每一步会自动倒计时。";
  $("sideTip").style.display = "none";
  $("count").innerHTML = fmt(steps[0].sec);
  $("prog").style.strokeDashoffset = CIRC.toFixed(1);
  Array.prototype.forEach.call($("stepList").children, function(li){ li.classList.remove("active","done"); });
  $("stepList").children[0].classList.add("active");
  $("stage").classList.remove("playing","paused");
  $("playBtn").textContent = "开始";
}
function finish(){
  pause();
  idx = steps.length;
  $("prog").style.strokeDashoffset = "0";
  $("finishText").textContent = MODES[mode].finish;
  $("finishCard").style.display = "block";
  beep(880, 0.15); setTimeout(function(){ beep(1100, 0.3); }, 180);
}

/* 切换模式 */
function setMode(m){
  mode = m; steps = MODES[m].data;
  pause();
  $("modeWarm").classList.toggle("on", m==="warm");
  $("modeCool").classList.toggle("on", m==="cool");
  $("listTitle").textContent = m==="warm" ? "跑前动态热身动作" : "赛后静态拉伸动作";
  var t = totalSec(steps);
  $("modeMeta").textContent = (m==="warm" ? "跑前热身" : "赛后拉伸") + "共 " + steps.length + " 个动作，约 " + Math.round(t/60) + " 分钟";
  $("finishCard").style.display = "none";
  renderList();
  reset();
}

/* 事件绑定 */
$("playBtn").addEventListener("click", start);
$("prevBtn").addEventListener("click", prev);
$("nextBtn").addEventListener("click", next);
$("resetBtn").addEventListener("click", reset);
$("modeWarm").addEventListener("click", function(){ setMode("warm"); });
$("modeCool").addEventListener("click", function(){ setMode("cool"); });
$("year").textContent = new Date().getFullYear();

/* 屏幕保持常亮（支持的浏览器上生效） */
var wake = null;
if("wakeLock" in navigator){
  navigator.wakeLock.request("screen").then(function(l){ wake = l; }).catch(function(){});
  document.addEventListener("visibilitychange", function(){
    if(wake !== null && document.visibilityState === "visible"){
      navigator.wakeLock.request("screen").then(function(l){ wake = l; }).catch(function(){});
    }
  });
}

setMode("warm");
