import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Isi dua nilai ini setelah membuat project Supabase. Jangan masukkan service_role key.
const SUPABASE_URL = "https://lbjgawffkxpkfonldsfv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_675yX2vhUYQ0TvsnfSFaTw_ry3vHD50";

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") && !SUPABASE_ANON_KEY.includes("PASTE_");
const $ = (id) => document.getElementById(id);
const authView = $("authView"), appView = $("appView");
let supabase = null, currentUser = null, inventory = [], sales = [];

function message(id, text, error=false) {
  const el=$(id); el.textContent=text; el.classList.toggle("danger",error);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
}
function todayStart() {
  const d=new Date(); d.setHours(0,0,0,0); return d;
}
function showApp(user) {
  currentUser=user; authView.hidden=true; appView.hidden=false;
  $("userEmail").textContent=user.email || ""; $("todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{dateStyle:"full"}).format(new Date());
  refresh();
}
function showAuth() { appView.hidden=true; authView.hidden=false; }
async function refresh() {
  message("globalMessage","Memuat data…");
  const [stockResult,salesResult]=await Promise.all([
    supabase.from("products").select("*").order("model").order("color").order("size"),
    supabase.from("sales").select("*, products(model,color,size)").order("sold_at",{ascending:false}).limit(250)
  ]);
  if(stockResult.error || salesResult.error) {
    message("globalMessage",stockResult.error?.message || salesResult.error?.message,true); return;
  }
  inventory=stockResult.data || []; sales=salesResult.data || [];
  renderInventory(); renderSaleOptions(); renderHistory(); renderStats();
  message("globalMessage","");
}
function renderInventory() {
  const body=$("inventoryRows");
  if(!inventory.length){body.innerHTML='<tr><td colspan="7" class="empty">Belum ada stok. Tekan “Tambah stok” untuk mulai.</td></tr>';return;}
  const sizes=["S","M","L","XL"];
  const groups=new Map();
  inventory.forEach(item=>{
    const key=JSON.stringify([item.model,item.color]);
    if(!groups.has(key)) groups.set(key,{model:item.model,color:item.color,items:{}});
    groups.get(key).items[item.size]=item;
  });
  body.innerHTML=[...groups.values()].map(group=>{
    const cells=sizes.map(size=>{
      const item=group.items[size];
      return `<td class="stock-number">${item?Number(item.stock):'<span class="muted-dash">—</span>'}</td>`;
    }).join("");
    return `<tr><td>${escapeHtml(group.model)}</td><td>${escapeHtml(group.color)}</td>${cells}<td><button class="button small secondary" data-restock-group="${escapeHtml(JSON.stringify([group.model,group.color]))}">+ Tambah</button></td></tr>`;
  }).join("");
  body.querySelectorAll("[data-restock-group]").forEach(btn=>btn.addEventListener("click",()=>{
    const [model,color]=JSON.parse(btn.dataset.restockGroup);
    openStockForm(model,color);
  }));
}
function openStockForm(model="",color="") {
  $("stockForm").hidden=false;
  $("stockModel").value=model;
  $("stockColor").value=color;
  ["S","M","L","XL"].forEach(size=>$("stock"+size).value=0);
  $("stockModel").focus();
}

function renderSaleOptions() {
  const select=$("saleProduct");
  const old=select.value;
  select.innerHTML='<option value="">Pilih model / warna / ukuran</option>'+inventory.map(item=>`<option value="${item.id}" ${item.stock<1?"disabled":""}>${escapeHtml(item.model)} · ${escapeHtml(item.color)} · ${escapeHtml(item.size)} (stok ${item.stock})</option>`).join("");
  if(inventory.some(i=>i.id===old && i.stock>0)) select.value=old;
  updateAvailable();
}
function renderHistory() {
  const body=$("historyRows");
  if(!sales.length){body.innerHTML='<tr><td colspan="4" class="empty">Belum ada transaksi.</td></tr>';return;}
  body.innerHTML=sales.map(s=>`<tr><td>${formatDate(s.sold_at)}</td><td><span class="pill">${escapeHtml(s.platform)}</span></td><td>${escapeHtml(s.products?.model || "Produk")} · ${escapeHtml(s.products?.color || "")} · ${escapeHtml(s.products?.size || "")}</td><td class="stock-number">${s.quantity}</td></tr>`).join("");
}
function renderStats() {
  const total=inventory.reduce((sum,i)=>sum+Number(i.stock),0);
  const start=todayStart();
  const today=sales.filter(s=>new Date(s.sold_at)>=start).reduce((sum,s)=>sum+Number(s.quantity),0);
  const shopee=sales.filter(s=>s.platform==="Shopee").reduce((sum,s)=>sum+Number(s.quantity),0);
  const tiktok=sales.filter(s=>s.platform==="TikTok Seller").reduce((sum,s)=>sum+Number(s.quantity),0);
  $("totalStock").textContent=total; $("soldToday").textContent=today; $("shopeeTotal").textContent=shopee; $("tiktokTotal").textContent=tiktok;
}
function updateAvailable() {
  const item=inventory.find(i=>i.id===$("saleProduct").value);
  $("availableStock").textContent=item?item.stock+" unit":"—";
  $("saleQty").max=item?item.stock:1;
}

$("authForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!configured)return;
  message("authMessage","Sedang masuk…");
  const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error)message("authMessage",error.message,true); else showApp(data.user);
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();showAuth();});
$("showAddForm").addEventListener("click",()=>openStockForm());
$("cancelStock").addEventListener("click",()=>{$("stockForm").reset();$("stockForm").hidden=true;});
$("stockForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const model=$("stockModel").value.trim(), color=$("stockColor").value.trim();
  if(!model||!color)return;
  const sizes=["S","M","L","XL"];
  const additions=sizes.map(size=>({size,qty:Number($("stock"+size).value)}));
  if(additions.some(x=>!Number.isInteger(x.qty)||x.qty<0)){
    message("globalMessage","Isi jumlah ukuran dengan angka 0 atau lebih.",true);return;
  }
  if(!additions.some(x=>x.qty>0)){
    message("globalMessage","Masukkan minimal satu jumlah stok ukuran S, M, L, atau XL.",true);return;
  }
  for(const {size,qty} of additions){
    if(qty===0)continue;
    const existing=inventory.find(i=>i.model.toLowerCase()===model.toLowerCase()&&i.color.toLowerCase()===color.toLowerCase()&&i.size===size);
    const result=existing
      ? await supabase.from("products").update({stock:Number(existing.stock)+qty}).eq("id",existing.id)
      : await supabase.from("products").insert({owner_id:currentUser.id,model,color,size,stock:qty});
    if(result.error){message("globalMessage",`Gagal menyimpan ukuran ${size}: ${result.error.message}`,true);await refresh();return;}
  }
  $("stockForm").reset();["S","M","L","XL"].forEach(size=>$("stock"+size).value=0);$("stockForm").hidden=true;await refresh();
});
$("saleProduct").addEventListener("change",updateAvailable);
$("saleForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const item=inventory.find(i=>i.id===$("saleProduct").value), qty=Number($("saleQty").value);
  const platform=document.querySelector('input[name="platform"]:checked')?.value;
  if(!item){message("saleMessage","Pilih produk terlebih dahulu.",true);return;}
  if(!Number.isInteger(qty)||qty<1){message("saleMessage","Jumlah harus minimal 1.",true);return;}
  if(qty>item.stock){message("saleMessage","Stok tidak mencukupi.",true);return;}
  message("saleMessage","Menyimpan transaksi…");
  // RPC melakukan pengurangan stok dan pencatatan transaksi secara atomik.
  const {error}=await supabase.rpc("record_sale",{p_product_id:item.id,p_platform:platform,p_quantity:qty});
  if(error){message("saleMessage",error.message,true);return;}
  $("saleQty").value=1;message("saleMessage","Penjualan berhasil dicatat. Stok sudah diperbarui.");await refresh();
});
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b===btn));
  ["inventory","sale","history"].forEach(name=>$(name+"Panel").hidden=name!==btn.dataset.tab);
}));
if(!configured) {
  message("authMessage","Aplikasi belum terhubung ke Supabase. Ikuti panduan README untuk mengisi URL dan anon key.");
} else {
  supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  supabase.auth.getSession().then(({data})=>{if(data.session)showApp(data.session.user);});
  supabase.auth.onAuthStateChange((_event,session)=>{if(session)showApp(session.user);});
}
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
