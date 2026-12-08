// Marquee animation - JS driven, bypasses broken CSS keyframe
(function(){
var track=document.querySelector(".marquee-track");
if(!track)return;
track.style.animation="none";
track.style.width="max-content";
var speed=0.6,pos=0,last=performance.now();
function step(now){
var dt=now-last;last=now;
pos-=speed*dt/16;
if(Math.abs(pos)>=track.scrollWidth/2)pos=0;
track.style.transform="translateX("+pos+"px)";
requestAnimationFrame(step);
}
requestAnimationFrame(step);
})();

// Utility: click QQ numbers to copy
// 旧实现边遍历边替换节点，替换进去的 <span> 又会被父级循环再走一遍，
// 于是同一个号码被套成两层 span（两条虚线、两套事件）。这里先把所有
// 文本节点收集出来再统一替换，改完全局只跑一次。
(function(){
var qqNumbers=["1070422968","1104609299"];
var TITLE="点击复制QQ群号";

function makePill(qq){
  var span=document.createElement("span");
  span.textContent=qq;
  span.className="qq-copy";
  span.title=TITLE;
  span.setAttribute("role","button");
  span.setAttribute("tabindex","0");
  span.addEventListener("click",function(){ copy(this); });
  span.addEventListener("keydown",function(e){
    if(e.key==="Enter"||e.key===" "){ e.preventDefault(); copy(this); }
  });
  return span;
}

function copy(el){
  var num=el.textContent;
  var done=function(){
    var orig=el.textContent;
    el.textContent="已复制!";
    el.classList.add("is-copied");
    setTimeout(function(){ el.textContent=orig; el.classList.remove("is-copied"); },1500);
  };
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(num).then(done).catch(function(){ legacy(num,done); });
  }else{
    legacy(num,done);
  }
}

function legacy(num,done){
  var ta=document.createElement("textarea");
  ta.value=num;
  ta.setAttribute("readonly","");
  ta.style.cssText="position:fixed;top:-1000px;opacity:0";
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand("copy"); done(); }catch(e){}
  document.body.removeChild(ta);
}

function collect(root){
  var out=[], walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false), n;
  while((n=walker.nextNode())){
    if(n.parentNode&&n.parentNode.classList&&n.parentNode.classList.contains("qq-copy"))continue;
    var t=n.textContent;
    for(var i=0;i<qqNumbers.length;i++){
      if(t.indexOf(qqNumbers[i])>=0){ out.push(n); break; }
    }
  }
  return out;
}

function wrap(node){
  var t=node.textContent, frag=document.createDocumentFragment(), rest=t, guard=0;
  while(guard++<50){
    var hit=-1, qq=null;
    for(var i=0;i<qqNumbers.length;i++){
      var idx=rest.indexOf(qqNumbers[i]);
      if(idx>=0&&(hit<0||idx<hit)){ hit=idx; qq=qqNumbers[i]; }
    }
    if(hit<0)break;
    if(hit>0)frag.appendChild(document.createTextNode(rest.slice(0,hit)));
    frag.appendChild(makePill(qq));
    rest=rest.slice(hit+qq.length);
  }
  if(rest)frag.appendChild(document.createTextNode(rest));
  if(frag.childNodes.length&&node.parentNode)node.parentNode.replaceChild(frag,node);
}

var nodes=collect(document.body);
for(var i=0;i<nodes.length;i++)wrap(nodes[i]);
})();
