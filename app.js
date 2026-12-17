const WA_NUMBER = "6282215871426";
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("nav").classList.remove("open")));
document.getElementById("bookingForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);const msg=`Halo ARF Studio, saya ingin konsultasi.%0ANama: ${encodeURIComponent(f.get("name"))}%0ALayanan: ${encodeURIComponent(f.get("service"))}%0ATanggal: ${encodeURIComponent(f.get("date")||"-")}%0ADetail: ${encodeURIComponent(f.get("details")||"-")}`;window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`,"_blank","noopener");});
