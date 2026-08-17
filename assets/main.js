
const b=document.querySelector(".menu-button"),l=document.querySelector(".links");
if(b) b.onclick=()=>l.classList.toggle("open");
document.querySelectorAll(".links a").forEach(a=>a.onclick=()=>l.classList.remove("open"));
