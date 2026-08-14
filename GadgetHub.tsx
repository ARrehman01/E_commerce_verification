import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Clock3, Eye, LogOut, Minus, Plus, Search, ShieldCheck, ShoppingCart, Star, User, X } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID || "";
const PUBLIC_PRODUCTS_API = "https://dummyjson.com/products?limit=24&select=title,category,price,rating,thumbnail,description,brand,stock";
const SHOP_STORES = [
  { name: "Zero Lifestyle", url: "https://zerolifestyle.com", note: "Official brand storefront" },
  { name: "Amazon", url: "https://www.amazon.com", note: "Compare global listings" },
  { name: "Daraz", url: "https://www.daraz.pk", note: "Browse local deals" },
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\-\s]{7,}$/;
const ZERO_LIFE_PRODUCTS = [
  { id: "zl-001", title: "Zero Life Signature Chrono", category: "watches", price: 189, rating: 4.9, thumbnail: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80", description: "Minimal steel chronograph with a clean black dial.", brand: "GadgetHub", stock: 18, badge: "Best seller" },
  { id: "zl-002", title: "Moonphase Silver Mesh", category: "watches", price: 214, rating: 4.8, thumbnail: "https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=900&q=80", description: "Slim profile with moonphase detail and mesh band.", brand: "GadgetHub", stock: 12, badge: "Limited" },
  { id: "zl-003", title: "Apex Smartwatch Pro", category: "smartwatches", price: 259, rating: 4.7, thumbnail: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80", description: "Performance tracking, calls, and all-day battery.", brand: "GadgetHub", stock: 21, badge: "New" },
  { id: "zl-004", title: "Heritage Leather Strap", category: "straps", price: 29, rating: 4.9, thumbnail: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80", description: "Italian leather strap for everyday watches.", brand: "GadgetHub", stock: 48, badge: "Accessory" },
  { id: "zl-005", title: "Orbit Polarized Shades", category: "eyewear", price: 79, rating: 4.6, thumbnail: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80", description: "Sharp frame with polarized lenses and UV protection.", brand: "GadgetHub", stock: 26, badge: "Summer" },
  { id: "zl-006", title: "Steel Link Bracelet", category: "jewelry", price: 64, rating: 4.8, thumbnail: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=80", description: "Polished bracelet that pairs with watches and rings.", brand: "GadgetHub", stock: 31, badge: "Gift pick" },
  { id: "zl-007", title: "Everyday Card Wallet", category: "wallets", price: 42, rating: 4.7, thumbnail: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80", description: "Slim wallet with stitched edges and card slots.", brand: "GadgetHub", stock: 35, badge: "Essentials" },
  { id: "zl-008", title: "Transit Watch Roll", category: "travel", price: 88, rating: 4.9, thumbnail: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80", description: "Travel case for watches, straps, and daily carry.", brand: "GadgetHub", stock: 16, badge: "Travel" },
];
const ZERO_LIFE_CATEGORIES = ["all", "watches", "smartwatches", "straps", "jewelry", "eyewear", "wallets", "travel"];

async function fetchWithJson(url, opts) {
  const response = await fetch(url, opts);
  const ct = response.headers.get("content-type") || "";
  let payload;
  if (ct.includes("application/json")) {
    try {
      payload = await response.json();
    } catch (e) {
      payload = await response.text();
    }
  } else {
    payload = await response.text();
  }
  return { response, payload };
}

function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap');
      :root{ --bg:#0b0d10; --surface:#151b22; --surface-2:#1d2530; --border:rgba(255,255,255,0.08); --text:#f3f0e8; --text-muted:#a0a8b7; --accent:#d8b56a; --accent-2:#8bd3c7; --warm:#f7e6bf; }
      .zl-root[data-theme="light"]{ --bg:#f4efe6; --surface:#ffffff; --surface-2:#efe8dc; --border:rgba(17,24,39,0.12); --text:#10151c; --text-muted:#5b6473; --accent:#9b6a2f; --accent-2:#0b6f67; --warm:#6a4314; }
      *{box-sizing:border-box} html{scroll-behavior:smooth} body{margin:0;background:linear-gradient(180deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 82%, black 18%) 100%); color:var(--text); font-family:'Inter',sans-serif;} button,input,textarea{font:inherit}
      .zl-root{min-height:100vh} .zl-shell{max-width:1220px;margin:0 auto;padding:0 22px} .zl-display{font-family:'Instrument Serif',serif; letter-spacing:-0.02em}
      .zl-header{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:16px;padding:14px 0;background:rgba(11,13,16,0.8);backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,0.05)}
      .zl-root[data-theme="light"] .zl-header{background:rgba(244,239,230,0.85);border-bottom:1px solid rgba(17,24,39,0.08)}
      .zl-brand{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;cursor:pointer;white-space:nowrap}.zl-brand-mark{width:38px;height:38px;border-radius:12px;background:linear-gradient(145deg, rgba(216,181,106,0.95), rgba(139,211,199,0.85));color:#11161c;display:grid;place-items:center;font-size:13px;font-weight:900}
      .zl-search{flex:1;display:flex;align-items:center;gap:10px;max-width:520px;margin:0 auto;background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:999px;padding:10px 16px;color:var(--text-muted)} .zl-search input{width:100%;background:transparent;border:none;outline:none;color:var(--text)}
      .zl-actions{display:flex;align-items:center;gap:8px;margin-left:auto} .zl-icon-btn{position:relative;width:42px;height:42px;border-radius:14px;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:var(--text);display:grid;place-items:center;cursor:pointer;transition:transform .15s ease, border-color .15s ease, background .15s ease} .zl-icon-btn:hover{transform:translateY(-1px);border-color:rgba(216,181,106,0.45);background:rgba(255,255,255,0.07)}
      .zl-badge{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--accent);color:#17130a;font-size:10px;font-weight:800;display:grid;place-items:center}
      .zl-hero{display:grid;grid-template-columns:1.1fr .9fr;gap:28px;padding:48px 0 26px;align-items:center} .zl-kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;border:1px solid rgba(216,181,106,0.3);background:rgba(216,181,106,0.08);color:var(--warm);font-size:12px;letter-spacing:0.08em;text-transform:uppercase}
      .zl-hero h1{margin:18px 0 16px;font-size:clamp(3rem, 6vw, 5.5rem);line-height:.9;font-weight:400;max-width:10ch} .zl-hero h1 span{color:var(--accent)} .zl-hero p{margin:0;max-width:56ch;color:var(--text-muted);line-height:1.75;font-size:16px}
      .zl-cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px} .zl-cta{display:inline-flex;align-items:center;gap:8px;border:none;border-radius:999px;padding:13px 18px;font-weight:700;cursor:pointer;transition:transform .15s ease, box-shadow .15s ease} .zl-cta.primary{background:linear-gradient(135deg, var(--accent), #efcf90);color:#14110b;box-shadow:0 18px 40px rgba(216,181,106,0.22)} .zl-cta.secondary{background:rgba(255,255,255,0.04);color:var(--text);border:1px solid var(--border)} .zl-cta:hover{transform:translateY(-1px)}
      .zl-metrics{display:flex;gap:28px;margin-top:30px;flex-wrap:wrap} .zl-metric b{display:block;font-size:22px;font-weight:800;margin-bottom:4px} .zl-metric span{font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.08em}
      .zl-story-card{position:relative;padding:24px;border-radius:26px;background:linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));border:1px solid rgba(255,255,255,0.08);box-shadow:0 20px 60px rgba(0,0,0,0.35);overflow:hidden} .zl-story-card::before{content:'';position:absolute;inset:-40% auto auto 50%;width:320px;height:320px;background:radial-gradient(circle, rgba(216,181,106,0.22), transparent 58%);transform:translateX(-50%);pointer-events:none}
      .zl-story-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px} .zl-live{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--accent-2);text-transform:uppercase;letter-spacing:.08em} .zl-live::before{content:'';width:7px;height:7px;border-radius:999px;background:var(--accent-2);box-shadow:0 0 0 6px rgba(139,211,199,0.12)}
      .zl-spec-list{display:grid;gap:10px;position:relative} .zl-spec{display:flex;justify-content:space-between;gap:14px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:13px} .zl-spec span:first-child{color:var(--text-muted)}
      .zl-collections{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:12px 0 20px} .zl-collection{padding:18px;border-radius:22px;background:rgba(255,255,255,0.035);border:1px solid var(--border);min-height:132px;display:flex;flex-direction:column;justify-content:space-between} .zl-collection .label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)} .zl-collection b{font-size:22px;line-height:1.1} .zl-collection span{color:var(--text-muted);font-size:13px;line-height:1.5}
      .zl-store-links{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:0 0 28px} .zl-store-card{padding:18px;border-radius:22px;background:linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.025));border:1px solid var(--border);text-decoration:none;color:var(--text);min-height:132px;display:flex;flex-direction:column;justify-content:space-between;transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease} .zl-store-card:hover{transform:translateY(-3px);border-color:rgba(216,181,106,0.35);box-shadow:0 18px 40px rgba(0,0,0,0.18)} .zl-store-card .label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)} .zl-store-card b{font-size:22px;line-height:1.1} .zl-store-card span{color:var(--text-muted);font-size:13px;line-height:1.5}
      .zl-filters{display:flex;gap:10px;overflow-x:auto;padding:0 0 24px;scrollbar-width:none} .zl-filters::-webkit-scrollbar{display:none} .zl-chip{flex:0 0 auto;padding:9px 16px;border-radius:999px;border:1px solid var(--border);background:rgba(255,255,255,0.04);color:var(--text-muted);cursor:pointer;text-transform:capitalize;transition:all .15s ease} .zl-chip.active{background:var(--accent);border-color:var(--accent);color:#15110a;font-weight:800}
      .zl-section{padding:16px 0 88px} .zl-section-head{display:flex;align-items:end;justify-content:space-between;gap:18px;margin:0 0 18px} .zl-section-head h2{margin:0;font-size:32px;font-weight:400} .zl-section-head p{margin:0;color:var(--text-muted);max-width:48ch;line-height:1.6}
      .zl-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px} .zl-card{background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:24px;overflow:hidden;display:flex;flex-direction:column;transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease} .zl-card:hover{transform:translateY(-4px);border-color:rgba(216,181,106,0.35);box-shadow:0 18px 40px rgba(0,0,0,0.22)} .zl-card-media{aspect-ratio:1/1;background:linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));display:grid;place-items:center;padding:16px} .zl-card-media img{width:100%;height:100%;object-fit:cover;border-radius:18px}
      .zl-card-body{padding:16px;display:flex;flex-direction:column;gap:10px;flex:1} .zl-card-meta{display:flex;justify-content:space-between;gap:12px;align-items:flex-start} .zl-card-tag{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)} .zl-card-badge{font-size:11px;color:var(--accent-2);background:rgba(139,211,199,0.08);border:1px solid rgba(139,211,199,0.18);padding:5px 8px;border-radius:999px;white-space:nowrap} .zl-card-title{font-size:17px;font-weight:700;line-height:1.35} .zl-card-desc{font-size:13px;line-height:1.55;color:var(--text-muted);min-height:40px} .zl-card-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto} .zl-price{font-size:18px;font-weight:800;color:var(--warm)} .zl-rating{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-muted)} .zl-add{width:40px;height:40px;border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,0.05);color:var(--text);display:grid;place-items:center;cursor:pointer;transition:all .15s ease} .zl-add:hover{background:var(--accent);border-color:var(--accent);color:#17110a} .zl-link-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:2px} .zl-link-btn{display:inline-flex;align-items:center;justify-content:center;padding:9px 10px;border-radius:12px;border:1px solid var(--border);background:rgba(255,255,255,0.03);color:var(--text);font-size:12px;text-decoration:none;transition:transform .15s ease,border-color .15s ease,background .15s ease} .zl-link-btn:hover{transform:translateY(-1px);border-color:rgba(216,181,106,0.35);background:rgba(255,255,255,0.06)}
      .zl-empty{padding:70px 20px;text-align:center;color:var(--text-muted)} .zl-empty b{display:block;color:var(--text);font-size:18px;margin-bottom:6px}
      .zl-overlay{position:fixed;inset:0;background:rgba(6,8,12,0.62);z-index:50} .zl-drawer{position:fixed;top:0;right:0;height:100%;width:420px;max-width:92vw;background:rgba(13,17,22,0.98);border-left:1px solid var(--border);z-index:51;display:flex;flex-direction:column;backdrop-filter:blur(12px)} .zl-drawer-head,.zl-drawer-foot{padding:20px;border-color:var(--border)} .zl-drawer-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border)} .zl-drawer-head h3{margin:0;font-size:20px;font-weight:400} .zl-drawer-body{flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:16px}
      .zl-cart-item{display:flex;gap:12px;align-items:center} .zl-cart-item img{width:66px;height:66px;object-fit:cover;border-radius:16px;border:1px solid var(--border)} .zl-cart-info{flex:1} .zl-cart-info .t{font-weight:700;margin-bottom:4px} .zl-qty{display:flex;align-items:center;gap:8px;margin-top:8px} .zl-qty button{width:26px;height:26px;border-radius:8px;border:1px solid var(--border);background:rgba(255,255,255,0.05);color:var(--text);display:grid;place-items:center;cursor:pointer} .zl-qty span{min-width:16px;text-align:center;font-size:13px}
      .zl-panel{padding:16px;border-radius:18px;background:rgba(255,255,255,0.04);border:1px solid var(--border)} .zl-pay-grid{display:grid;gap:10px;margin-bottom:14px} .zl-pay-option{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,0.03);cursor:pointer} .zl-pay-option.active{border-color:rgba(216,181,106,0.45);background:rgba(216,181,106,0.08)} .zl-field{margin-top:12px} .zl-field label{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px} .zl-field input,.zl-field textarea{width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--border);border-radius:14px;padding:12px 14px;color:var(--text);outline:none} .zl-field input:focus,.zl-field textarea:focus{border-color:rgba(216,181,106,0.45)} .zl-status{padding:12px 14px;border-radius:14px;background:rgba(139,211,199,0.08);border:1px solid rgba(139,211,199,0.18);color:#cceee8;font-size:13px;line-height:1.6} .zl-total{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;font-family:'Space Mono',monospace} .zl-checkout{width:100%;border:none;border-radius:14px;background:linear-gradient(135deg, var(--accent), #efcf90);color:#17110a;font-weight:800;padding:14px 16px;cursor:pointer}
      .zl-auth-wrap{max-width:460px;margin:72px auto;padding:0 22px} .zl-auth-card{padding:30px;border-radius:28px;background:rgba(255,255,255,0.04);border:1px solid var(--border)} .zl-auth-card h2{margin:0 0 8px;font-size:32px;font-weight:400} .zl-auth-card p.sub{margin:0 0 24px;color:var(--text-muted);line-height:1.6} .zl-submit{width:100%;margin-top:8px;border:none;border-radius:14px;background:linear-gradient(135deg, var(--accent), #efcf90);color:#17110a;font-weight:800;padding:13px 16px;cursor:pointer} .zl-toggle{margin-top:14px;text-align:center;color:var(--text-muted)} .zl-toggle button{background:none;border:none;color:var(--accent);cursor:pointer;padding:0}
      .zl-social-divider{display:flex;align-items:center;gap:12px;margin:22px 0 14px;color:var(--text-muted);font-size:12px;text-transform:uppercase;letter-spacing:.06em} .zl-social-divider::before,.zl-social-divider::after{content:'';flex:1;height:1px;background:var(--border)}
      .zl-social-row{display:grid;grid-template-columns:1fr 1fr;gap:10px} .zl-google-slot{min-height:40px;display:flex;align-items:stretch;justify-content:stretch} .zl-google-slot > div{width:100% !important}
      .zl-social-btn{border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,0.04);color:var(--text);font-weight:700;padding:10px 12px;cursor:pointer;transition:transform .15s ease,border-color .15s ease} .zl-social-btn:hover{transform:translateY(-1px);border-color:rgba(216,181,106,0.35)} .zl-social-btn:disabled{opacity:.5;cursor:not-allowed;transform:none} .zl-social-btn.facebook{color:#1877f2;border-color:rgba(24,119,242,0.35)}
      .zl-profile-wrap{max-width:920px;margin:0 auto;padding:56px 0 88px} .zl-profile-head{display:flex;align-items:center;gap:18px;margin-bottom:28px} .zl-avatar{width:68px;height:68px;border-radius:22px;background:linear-gradient(135deg, var(--accent), #efcf90);color:#17110a;display:grid;place-items:center;font-weight:900;font-size:22px} .zl-profile-head h2{margin:0 0 4px;font-size:28px;font-weight:400} .zl-profile-head span{color:var(--text-muted)} .zl-dashboard-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:18px} .zl-card-small{padding:16px;border-radius:20px;background:rgba(255,255,255,0.04);border:1px solid var(--border)} .zl-card-small b{display:block;margin-top:6px;font-size:24px}
      .zl-order-list{display:flex;flex-direction:column;gap:12px} .zl-order-item{padding:16px;border-radius:18px;background:rgba(255,255,255,0.04);border:1px solid var(--border)} .zl-order-item .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px} .zl-order-empty{padding:40px;border-radius:18px;text-align:center;background:rgba(255,255,255,0.03);border:1px dashed var(--border);color:var(--text-muted)} .zl-logout{margin-top:28px;display:inline-flex;align-items:center;gap:8px;border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,0.03);color:var(--text);padding:11px 16px;cursor:pointer} .zl-logout:hover{border-color:rgba(216,181,106,0.45)}
      .zl-admin-wrap{max-width:1080px;margin:0 auto;padding:56px 0 88px} .zl-admin-top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px} .zl-admin-badge{display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;border:1px solid rgba(139,211,199,0.18);background:rgba(139,211,199,0.08);color:var(--accent-2);font-size:12px;letter-spacing:.08em;text-transform:uppercase} .zl-admin-list{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-top:18px}
      @media (max-width:1080px){ .zl-hero{grid-template-columns:1fr} .zl-collections,.zl-grid{grid-template-columns:repeat(2,1fr)} .zl-admin-list{grid-template-columns:1fr} }
      @media (max-width:768px){ .zl-header{flex-wrap:wrap} .zl-search{order:3;max-width:none;width:100%} .zl-hero{padding:34px 0 20px} .zl-collections,.zl-grid,.zl-dashboard-grid{grid-template-columns:1fr} .zl-section-head{flex-direction:column;align-items:flex-start} .zl-drawer{width:100%} }
    `}</style>
  );
}

function normalizeProduct(product, index = 0) {
  return {
    id: product.id || product._id || `item-${index}`,
    title: product.title,
    category: product.category || "accessories",
    price: Number(product.price) || 0,
    rating: Number(product.rating) || 4.7,
    thumbnail: product.thumbnail || product.image || product.images?.[0] || "",
    description: product.description || "GadgetHub selection.",
    brand: product.brand || "GadgetHub",
    stock: Number(product.stock) || 0,
    badge: product.badge || "",
  };
}

function buildStoreLinks(product) {
  const query = encodeURIComponent(`${product.title} ${product.category}`.trim());
  return {
    zero: "https://zerolifestyle.com",
    amazon: `https://www.amazon.com/s?k=${query}`,
    daraz: `https://www.daraz.pk/catalog/?q=${query}`,
  };
}

function validateCustomerAuth(values, mode) {
  const errors = {};
  if (mode === "register" && String(values.name || "").trim().length < 2) errors.name = "Name must be at least 2 characters";
  if (!EMAIL_RE.test(String(values.email || "").trim())) errors.email = "Enter a valid email address";
  const password = String(values.password || "").trim();
  if (!password) errors.password = "Password is required";
  else if (mode === "register" && password.length < 6) errors.password = "Password must be at least 6 characters";
  if (mode === "register" && password && String(values.confirmPassword || "").trim() !== password) errors.confirmPassword = "Passwords do not match";
  return errors;
}

function validateAdminAuth(values) {
  const errors = {};
  if (!EMAIL_RE.test(String(values.email || "").trim())) errors.email = "Enter a valid email address";
  if (!String(values.password || "").trim()) errors.password = "Password is required";
  return errors;
}

function validateForgotPassword(values) {
  const errors = {};
  if (!EMAIL_RE.test(String(values.email || "").trim())) errors.email = "Enter a valid email address";
  return errors;
}

function validateResetPassword(values) {
  const errors = {};
  if (!/^\d{6}$/.test(String(values.otp || "").trim())) errors.otp = "Enter the 6-digit code from your email";
  const password = String(values.newPassword || "").trim();
  if (password.length < 6) errors.newPassword = "Password must be at least 6 characters";
  if (String(values.confirmPassword || "").trim() !== password) errors.confirmPassword = "Passwords do not match";
  return errors;
}

function validateProfile(values) {
  const errors = {};
  if (String(values.name || "").trim().length < 2) errors.name = "Name is required";
  if (!String(values.address || "").trim()) errors.address = "Address is required";
  if (!String(values.city || "").trim()) errors.city = "City is required";
  if (values.phone && !PHONE_RE.test(String(values.phone))) errors.phone = "Phone number looks invalid";
  return errors;
}

function validateProduct(values) {
  const errors = {};
  if (!String(values.title || "").trim()) errors.title = "Title is required";
  if (!String(values.category || "").trim()) errors.category = "Category is required";
  if (!(Number(values.price) > 0)) errors.price = "Price must be greater than 0";
  if (!(Number(values.stock) >= 0)) errors.stock = "Stock must be 0 or more";
  if (!(Number(values.rating) >= 0 && Number(values.rating) <= 5)) errors.rating = "Rating must be between 0 and 5";
  if (!String(values.thumbnail || "").trim()) errors.thumbnail = "Thumbnail URL is required";
  if (!String(values.description || "").trim()) errors.description = "Description is required";
  return errors;
}

function Header({ query, setQuery, cartCount, onCartClick, onCustomerClick, onAdminClick, onToggleTheme, theme, onLogoClick }) {
  return (
    <header className="zl-header">
      <div className="zl-brand" onClick={onLogoClick}>
        <div className="zl-brand-mark">ZL</div>
        <span>GadgetHub</span>
      </div>
      <div className="zl-search">
        <Search size={16} />
        <input placeholder="Search watches, straps, eyewear, and gifts" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="zl-actions">
        <button className="zl-icon-btn" onClick={onAdminClick} aria-label="Admin sign in" title="Admin">
          <ShieldCheck size={18} />
        </button>
        <button className="zl-icon-btn" onClick={onCustomerClick} aria-label="Profile" title="Profile">
          <User size={18} />
        </button>
        <button className="zl-icon-btn" onClick={onToggleTheme} aria-label="Toggle theme" title="Theme">
          {theme === "dark" ? "Bright" : "Dark"}
        </button>
        <button className="zl-icon-btn" onClick={onCartClick} aria-label="Cart" title="Cart">
          <ShoppingCart size={18} />
          {cartCount > 0 && <span className="zl-badge">{cartCount}</span>}
        </button>
      </div>
    </header>
  );
}

function Hero({ total, categoryCount }) {
  return (
    <section className="zl-hero">
      <div>
        <div className="zl-kicker">luxury essentials · ready to ship</div>
        <h1 className="zl-display">Style your <span>time</span> with GadgetHub.</h1>
        <p>A refined ecommerce store for watches and accessories. Discover statement watches, smart pieces, premium straps, and clean daily carry items built for a minimal lifestyle.</p>
        <div className="zl-cta-row">
          <button className="zl-cta primary" onClick={() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            Shop the collection <ChevronRight size={16} />
          </button>
          <button className="zl-cta secondary" onClick={() => document.getElementById("collections")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            Explore collections
          </button>
        </div>
        <div className="zl-metrics">
          <div className="zl-metric"><b>{total || "—"}</b><span>curated products</span></div>
          <div className="zl-metric"><b>{categoryCount || "—"}</b><span>collections</span></div>
          <div className="zl-metric"><b>4.8/5</b><span>customer rating</span></div>
        </div>
      </div>
      <div className="zl-story-card">
        <div className="zl-story-top">
          <strong className="zl-display">Featured piece</strong>
          <span className="zl-live">in stock</span>
        </div>
        <div className="zl-spec-list">
          <div className="zl-spec"><span>Product</span><span>Zero Life Signature Chrono</span></div>
          <div className="zl-spec"><span>Case</span><span>316L brushed steel</span></div>
          <div className="zl-spec"><span>Movement</span><span>Quartz chronograph</span></div>
          <div className="zl-spec"><span>Strap</span><span>Integrated steel bracelet</span></div>
          <div className="zl-spec"><span>Water resistance</span><span>5 ATM</span></div>
          <div className="zl-spec"><span>Price</span><span style={{ color: "var(--warm)" }}>$189.00</span></div>
        </div>
      </div>
    </section>
  );
}

function CollectionCards() {
  const cards = [
    ["watches", "Statement watches", "Premium pieces that anchor the entire look."],
    ["smartwatches", "Smartwear", "Connected timepieces with a minimal UI."],
    ["straps", "Straps & bands", "Swap materials to match the day."],
    ["accessories", "Daily carry", "Wallets, shades, rings, and travel cases."],
  ];

  return (
    <section id="collections" className="zl-collections">
      {cards.map(([label, title, text]) => (
        <article key={label} className="zl-collection">
          <div className="label">{label}</div>
          <div><b className="zl-display">{title}</b></div>
          <span>{text}</span>
        </article>
      ))}
    </section>
  );
}

function StoreLinks() {
  return (
    <section className="zl-store-links">
      {SHOP_STORES.map((store) => (
        <a key={store.name} className="zl-store-card" href={store.url} target="_blank" rel="noreferrer">
          <div className="label">shop now</div>
          <b className="zl-display">{store.name}</b>
          <span>{store.note}</span>
        </a>
      ))}
    </section>
  );
}

function CategoryFilter({ active, setActive }) {
  return <div className="zl-filters">{ZERO_LIFE_CATEGORIES.map((item) => <button key={item} className={`zl-chip ${active === item ? "active" : ""}`} onClick={() => setActive(item)}>{item}</button>)}</div>;
}

function ProductCard({ product, onAdd }) {
  const storeLinks = buildStoreLinks(product);
  return (
    <article className="zl-card">
      <div className="zl-card-media">
        <img src={product.thumbnail} alt={product.title} />
      </div>
      <div className="zl-card-body">
        <div className="zl-card-meta">
          <span className="zl-card-tag">{product.category}</span>
          <span className="zl-card-badge">{product.badge || `${product.stock} in stock`}</span>
        </div>
        <div className="zl-card-title">{product.title}</div>
        <div className="zl-card-desc">{product.description}</div>
        <div className="zl-card-foot">
          <div>
            <div className="zl-price">${product.price}</div>
            <div className="zl-rating"><Star size={12} fill="var(--accent)" color="var(--accent)" /> {product.rating}</div>
          </div>
          <button className="zl-add" onClick={() => onAdd(product)} aria-label={`Add ${product.title}`}>
            <Plus size={16} />
          </button>
        </div>
        <div className="zl-link-row">
          <a className="zl-link-btn" href={storeLinks.amazon} target="_blank" rel="noreferrer">Amazon</a>
          <a className="zl-link-btn" href={storeLinks.daraz} target="_blank" rel="noreferrer">Daraz</a>
          <a className="zl-link-btn" href={storeLinks.zero} target="_blank" rel="noreferrer">Zero Lifestyle</a>
        </div>
      </div>
    </article>
  );
}

function ProductGrid({ products, loading, onAdd }) {
  if (loading) return <div className="zl-empty">Loading the collection…</div>;
  if (products.length === 0) return <div className="zl-empty"><b>No matches</b>Try another collection or search term.</div>;
  return <div className="zl-grid">{products.map((item) => <ProductCard key={item.id} product={item} onAdd={onAdd} />)}</div>;
}

function CartDrawer({ items, onClose, onQty, onCheckout, paymentMethod, setPaymentMethod, shippingName, setShippingName, shippingAddress, setShippingAddress, shippingPhone, setShippingPhone, checkoutMessage }) {
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return (
    <>
      <div className="zl-overlay" onClick={onClose} />
      <div className="zl-drawer">
        <div className="zl-drawer-head">
          <h3 className="zl-display">Your cart</h3>
          <button className="zl-icon-btn" onClick={onClose} aria-label="Close cart"><X size={18} /></button>
        </div>
        <div className="zl-drawer-body">
          {checkoutMessage ? <div className="zl-status">{checkoutMessage}</div> : null}
          {items.length === 0 && !checkoutMessage && <div className="zl-empty"><b>Cart is empty</b>Add a watch or accessory to begin.</div>}
          {items.map((item) => (
            <div className="zl-cart-item" key={item.id}>
              <img src={item.thumbnail} alt={item.title} />
              <div className="zl-cart-info">
                <div className="t">{item.title}</div>
                <div className="zl-price" style={{ fontSize: 14 }}>${item.price}</div>
                <div className="zl-qty">
                  <button onClick={() => onQty(item.id, -1)}><Minus size={12} /></button>
                  <span>{item.qty}</span>
                  <button onClick={() => onQty(item.id, 1)}><Plus size={12} /></button>
                </div>
              </div>
            </div>
          ))}
          {items.length > 0 && (
            <div className="zl-panel">
              <div className="zl-pay-grid">
                <label className={`zl-pay-option ${paymentMethod === "cod" ? "active" : ""}`}><input type="radio" name="payment" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} /> Cash on delivery</label>
                <label className={`zl-pay-option ${paymentMethod === "card" ? "active" : ""}`}><input type="radio" name="payment" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} /> Card payment</label>
                <label className={`zl-pay-option ${paymentMethod === "bank" ? "active" : ""}`}><input type="radio" name="payment" checked={paymentMethod === "bank"} onChange={() => setPaymentMethod("bank")} /> Bank transfer</label>
              </div>
              <div className="zl-field"><label>Full name</label><input value={shippingName} onChange={(e) => setShippingName(e.target.value)} placeholder="Your name" /></div>
              <div className="zl-field"><label>Shipping address</label><input value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="Street, city, country" /></div>
              <div className="zl-field"><label>Phone</label><input value={shippingPhone} onChange={(e) => setShippingPhone(e.target.value)} placeholder="03xx-xxxxxxx" /></div>
            </div>
          )}
        </div>
        <div className="zl-drawer-foot">
          <div className="zl-total"><span>Total</span><span>${total.toFixed(2)}</span></div>
          <button className="zl-checkout" onClick={onCheckout}>Place order</button>
        </div>
      </div>
    </>
  );
}

function AuthForm({ mode, errors, onSubmit, onSwitchMode, onAdminLogin, onForgotPassword, message, socialBusy, onGoogleButtonReady, onFacebookLogin }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const googleButtonRef = useRef(null);

  useEffect(() => {
    if (googleButtonRef.current) onGoogleButtonReady?.(googleButtonRef.current);
  }, [onGoogleButtonReady, mode]);

  return (
    <div className="zl-auth-wrap">
      <div className="zl-auth-card">
        <h2 className="zl-display">{mode === "login" ? "Sign in" : "Create account"}</h2>
        <p className="sub">Access your GadgetHub profile, checkout history, and saved orders.</p>
        {message ? <p className="sub" style={{ color: "var(--accent)" }}>{message}</p> : null}
        <form onSubmit={(e) => { e.preventDefault(); onSubmit({ name, email, password, confirmPassword }); }}>
          {mode === "register" && <div className="zl-field"><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.name || ""}</div></div>}
          <div className="zl-field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.email || ""}</div></div>
          <div className="zl-field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.password || ""}</div></div>
          {mode === "register" && <div className="zl-field"><label>Confirm password</label><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.confirmPassword || ""}</div></div>}
          {mode === "login" && <div style={{ textAlign: "right", marginTop: -4 }}><button type="button" onClick={onForgotPassword} style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontSize: 13, padding: 0 }}>Forgot password?</button></div>}
          <button className="zl-submit" type="submit">{mode === "login" ? "Sign in" : "Register"}</button>
        </form>
        <div className="zl-social-divider"><span>or continue with</span></div>
        <div className="zl-social-row">
          <div ref={googleButtonRef} className="zl-google-slot" />
          <button type="button" className="zl-social-btn facebook" onClick={onFacebookLogin} disabled={socialBusy || !FACEBOOK_APP_ID}>
            Facebook
          </button>
        </div>
        {!GOOGLE_CLIENT_ID && !FACEBOOK_APP_ID ? <p className="sub" style={{ fontSize: 12, marginTop: 10 }}>Social sign-in isn't configured yet.</p> : null}
      </div>
      <div className="zl-toggle">
        {mode === "login" ? (
          <span>New here? <button onClick={() => onSwitchMode("register")}>Create account</button></span>
        ) : (
          <span>Already have an account? <button onClick={() => onSwitchMode("login")}>Sign in</button></span>
        )}
        <div style={{ marginTop: 10 }}><button onClick={onAdminLogin}>Admin sign in</button></div>
      </div>
    </div>
  );
}

function ForgotPasswordForm({ errors, message, onSubmit, onBack }) {
  const [email, setEmail] = useState("");
  return (
    <div className="zl-auth-wrap">
      <div className="zl-auth-card">
        <h2 className="zl-display">Forgot password</h2>
        <p className="sub">Enter your account email and we'll send a 6-digit code to reset your password.</p>
        {message ? <p className="sub" style={{ color: "var(--accent)" }}>{message}</p> : null}
        <form onSubmit={(e) => { e.preventDefault(); onSubmit({ email }); }}>
          <div className="zl-field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.email || ""}</div></div>
          <button className="zl-submit" type="submit">Send verification code</button>
        </form>
      </div>
      <div className="zl-toggle"><button onClick={onBack}>Back to sign in</button></div>
    </div>
  );
}

function ResetPasswordForm({ email, errors, message, onSubmit, onResend, onBack }) {
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  return (
    <div className="zl-auth-wrap">
      <div className="zl-auth-card">
        <h2 className="zl-display">Reset password</h2>
        <p className="sub">Enter the code sent to <strong>{email}</strong> and choose a new password.</p>
        {message ? <p className="sub" style={{ color: "var(--accent)" }}>{message}</p> : null}
        <form onSubmit={(e) => { e.preventDefault(); onSubmit({ otp, newPassword, confirmPassword }); }}>
          <div className="zl-field"><label>Verification code</label><input inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.otp || ""}</div></div>
          <div className="zl-field"><label>New password</label><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.newPassword || ""}</div></div>
          <div className="zl-field"><label>Confirm new password</label><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.confirmPassword || ""}</div></div>
          <button className="zl-submit" type="submit">Reset password</button>
        </form>
      </div>
      <div className="zl-toggle">
        <button onClick={onResend}>Resend code</button>
        <div style={{ marginTop: 10 }}><button onClick={onBack}>Back to sign in</button></div>
      </div>
    </div>
  );
}

function AdminAuthForm({ onSubmit, onCustomerLogin, errors, message }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="zl-auth-wrap">
      <div className="zl-auth-card">
        <div className="zl-admin-badge"><ShieldCheck size={14} /> Admin access</div>
        <h2 className="zl-display">Administrator login</h2>
        <p className="sub">Manage products and orders after connecting your MongoDB database.</p>
        {message ? <p className="sub" style={{ color: "var(--accent)" }}>{message}</p> : null}
        <form onSubmit={(e) => { e.preventDefault(); onSubmit({ email, password }); }}>
          <div className="zl-field"><label>Admin email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.email || ""}</div></div>
          <div className="zl-field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{errors?.password || ""}</div></div>
          <button className="zl-submit" type="submit">Sign in as admin</button>
        </form>
      </div>
      <div className="zl-toggle"><button onClick={onCustomerLogin}>Back to customer sign in</button></div>
    </div>
  );
}

function ProfilePage({ user, orders, profileForm, profileErrors, profileMessage, onProfileChange, onProfileSave, onLogout }) {
  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  const totalSpent = orders.reduce((sum, order) => sum + (order.total || 0), 0);

  return (
    <div className="zl-profile-wrap">
      <div className="zl-profile-head">
        <div className="zl-avatar">{initials}</div>
        <div>
          <h2>{user.name || user.email.split("@")[0]}</h2>
          <span>{user.email} · member since 2026</span>
        </div>
      </div>
      <div className="zl-dashboard-grid">
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Orders</span><b>{orders.length}</b></div>
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Total spent</span><b>${totalSpent.toFixed(2)}</b></div>
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Status</span><b>Active</b></div>
      </div>
      <div className="zl-panel" style={{ marginBottom: 24 }}>
        <h3 className="zl-display" style={{ marginTop: 0 }}>Profile details</h3>
        {profileMessage ? <div className="zl-status" style={{ marginBottom: 12 }}>{profileMessage}</div> : null}
        <div className="zl-field"><label>Full name</label><input value={profileForm.name} onChange={(e) => onProfileChange('name', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{profileErrors?.name || ""}</div></div>
        <div className="zl-field"><label>Phone</label><input value={profileForm.phone} onChange={(e) => onProfileChange('phone', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{profileErrors?.phone || ""}</div></div>
        <div className="zl-field"><label>City</label><input value={profileForm.city} onChange={(e) => onProfileChange('city', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{profileErrors?.city || ""}</div></div>
        <div className="zl-field"><label>Address</label><input value={profileForm.address} onChange={(e) => onProfileChange('address', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{profileErrors?.address || ""}</div></div>
        <div className="zl-field"><label>Bio</label><textarea rows={3} value={profileForm.bio} onChange={(e) => onProfileChange('bio', e.target.value)} placeholder="Short store profile or delivery notes" /></div>
        <button className="zl-submit" type="button" onClick={onProfileSave}>Save profile</button>
      </div>
      <h3 className="zl-section-head zl-display" style={{ marginBottom: 16 }}>Recent orders</h3>
      {orders.length === 0 ? (
        <div className="zl-order-empty">No orders yet. Place an order and it will appear here.</div>
      ) : (
        <div className="zl-order-list">
          {orders.map((order) => (
            <div key={order.id || order._id || order.createdAt} className="zl-order-item">
              <div className="top"><strong>{order.items?.length || 0} items</strong><span className="zl-price" style={{ fontSize: 16 }}>${(order.total || 0).toFixed(2)}</span></div>
              <div style={{ color: "var(--text-muted)", fontSize: 13 }}>{new Date(order.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}
      <button className="zl-logout" onClick={onLogout}><LogOut size={15} /> Log out</button>
    </div>
  );
}

function AdminDashboard({ admin, products, orders, productForm, productErrors, productMessage, onProductChange, onAddProduct, onLogout }) {
  return (
    <div className="zl-admin-wrap">
      <div className="zl-admin-top">
        <div>
          <div className="zl-admin-badge"><ShieldCheck size={14} /> Administrator</div>
          <h2 className="zl-display" style={{ margin: '12px 0 4px', fontSize: 34, fontWeight: 400 }}>Store management</h2>
          <div style={{ color: 'var(--text-muted)' }}>Signed in as {admin.email}</div>
        </div>
        <button className="zl-logout" onClick={onLogout}><LogOut size={15} /> Log out</button>
      </div>
      <div className="zl-dashboard-grid">
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Products</span><b>{products.length}</b></div>
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Orders</span><b>{orders.length}</b></div>
        <div className="zl-card-small"><span style={{ color: "var(--text-muted)" }}>Role</span><b>Admin</b></div>
      </div>
      <div className="zl-panel">
        <h3 className="zl-display" style={{ marginTop: 0 }}>Add product</h3>
        {productMessage ? <div className="zl-status" style={{ marginBottom: 12 }}>{productMessage}</div> : null}
        <div className="zl-field"><label>Title</label><input value={productForm.title} onChange={(e) => onProductChange('title', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.title || ""}</div></div>
        <div className="zl-field"><label>Category</label><input value={productForm.category} onChange={(e) => onProductChange('category', e.target.value)} placeholder="watches, straps, eyewear..." /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.category || ""}</div></div>
        <div className="zl-field"><label>Price</label><input type="number" value={productForm.price} onChange={(e) => onProductChange('price', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.price || ""}</div></div>
        <div className="zl-field"><label>Rating</label><input type="number" step="0.1" min="0" max="5" value={productForm.rating} onChange={(e) => onProductChange('rating', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.rating || ""}</div></div>
        <div className="zl-field"><label>Stock</label><input type="number" min="0" value={productForm.stock} onChange={(e) => onProductChange('stock', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.stock || ""}</div></div>
        <div className="zl-field"><label>Thumbnail URL</label><input value={productForm.thumbnail} onChange={(e) => onProductChange('thumbnail', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.thumbnail || ""}</div></div>
        <div className="zl-field"><label>Description</label><textarea rows={3} value={productForm.description} onChange={(e) => onProductChange('description', e.target.value)} /><div style={{ color: "var(--accent)", fontSize: 12, minHeight: 16 }}>{productErrors?.description || ""}</div></div>
        <div className="zl-field"><label>Badge</label><input value={productForm.badge} onChange={(e) => onProductChange('badge', e.target.value)} placeholder="Best seller / Limited / New" /></div>
        <button className="zl-submit" type="button" onClick={onAddProduct}><Plus size={16} style={{ marginRight: 8, verticalAlign: '-2px' }} />Add product</button>
      </div>
      <div className="zl-admin-list">
        {products.slice(0, 6).map((product) => (
          <article key={product.id} className="zl-card" style={{ minHeight: 0 }}>
            <div className="zl-card-media"><img src={product.thumbnail} alt={product.title} /></div>
            <div className="zl-card-body">
              <div className="zl-card-meta"><span className="zl-card-tag">{product.category}</span><span className="zl-card-badge">${product.price}</span></div>
              <div className="zl-card-title">{product.title}</div>
              <div className="zl-card-desc">{product.description}</div>
            </div>
          </article>
        ))}
      </div>
      <h3 className="zl-section-head zl-display" style={{ marginBottom: 16, marginTop: 28 }}>Recent orders</h3>
      {orders.length === 0 ? <div className="zl-order-empty">No orders yet.</div> : <div className="zl-order-list">{orders.slice(0, 8).map((order) => <div key={order.id || order._id || order.createdAt} className="zl-order-item"><div className="top"><strong>{order.email}</strong><span className="zl-price" style={{ fontSize: 16 }}>${(order.total || 0).toFixed(2)}</span></div><div style={{ color: "var(--text-muted)", fontSize: 13 }}>{new Date(order.createdAt).toLocaleString()}</div></div>)}</div>}
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useState(ZERO_LIFE_PRODUCTS);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("gadgethub-theme") || "dark");
  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem("gadgethub-cart");
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [view, setView] = useState("home");
  const [customerMode, setCustomerMode] = useState("login");
  const [customerErrors, setCustomerErrors] = useState({});
  const [customerMessage, setCustomerMessage] = useState("");
  const [adminErrors, setAdminErrors] = useState({});
  const [adminMessage, setAdminMessage] = useState("");
  const [forgotErrors, setForgotErrors] = useState({});
  const [forgotMessage, setForgotMessage] = useState("");
  const [resetErrors, setResetErrors] = useState({});
  const [resetMessage, setResetMessage] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [socialBusy, setSocialBusy] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileMessage, setProfileMessage] = useState("");
  const [productErrors, setProductErrors] = useState({});
  const [productMessage, setProductMessage] = useState("");
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("zero-life-user")); } catch { return null; } });
  const [admin, setAdmin] = useState(() => { try { return JSON.parse(localStorage.getItem("zero-life-admin")); } catch { return null; } });
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [shippingName, setShippingName] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [profileForm, setProfileForm] = useState({ name: "", phone: "", address: "", city: "", bio: "" });
  const [productForm, setProductForm] = useState({ title: "", category: "watches", price: "", rating: "4.7", stock: "0", thumbnail: "", description: "", badge: "" });

  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      setLoading(true);
      try {
        const backendResult = await fetchWithJson(`${API_BASE}/products`);
        const backendProducts = Array.isArray(backendResult.payload)
          ? backendResult.payload.map((item, index) => normalizeProduct(item, index))
          : [];

        if (!cancelled && backendProducts.length > 0) {
          setProducts(backendProducts);
          return;
        }

        const { payload: publicData } = await fetchWithJson(PUBLIC_PRODUCTS_API);
        const source = Array.isArray(publicData?.products) ? publicData.products : Array.isArray(publicData) ? publicData : [];
        const normalized = source.map((item, index) => normalizeProduct(item, index));
        if (!cancelled && normalized.length > 0) setProducts(normalized);
        else if (!cancelled) setProducts(ZERO_LIFE_PRODUCTS);
      } catch (error) {
        console.error("Failed to load products", error);
        if (!cancelled) setProducts(ZERO_LIFE_PRODUCTS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadProducts();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    localStorage.setItem("gadgethub-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (user?.email) {
      (async () => {
        try {
          const { payload: list } = await fetchWithJson(`${API_BASE}/orders/${encodeURIComponent(user.email)}`);
          setOrders(Array.isArray(list) ? list : []);
        } catch (e) {
          setOrders([]);
        }
      })();
      (async () => {
        try {
          const { payload: data } = await fetchWithJson(`${API_BASE}/profile/${encodeURIComponent(user.email)}`);
          const profile = data?.user || {};
          setProfileForm({
            name: profile.name || user.name || "",
            phone: profile.phone || "",
            address: profile.address || "",
            city: profile.city || "",
            bio: profile.bio || "",
          });
        } catch (e) {
          setProfileForm({
            name: user.name || "",
            phone: user.phone || "",
            address: user.address || "",
            city: user.city || "",
            bio: user.bio || "",
          });
        }
      })();
    }
  }, [user]);

  useEffect(() => {
    if (user?.name) setShippingName(user.name);
  }, [user]);

  useEffect(() => {
    if (admin?.email) {
      (async () => {
        try {
          const { payload: list } = await fetchWithJson(`${API_BASE}/admin/orders?email=${encodeURIComponent(admin.email)}&password=${encodeURIComponent(admin.password || "")}`);
          setAdminOrders(Array.isArray(list) ? list : []);
        } catch (e) {
          setAdminOrders([]);
        }
      })();
    }
  }, [admin]);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "all" || product.category === category;
    const haystack = `${product.title} ${product.category} ${product.description} ${product.brand}`.toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  }), [products, category, query]);

  const cartItems = useMemo(() => Object.entries(cart)
    .map(([id, qty]) => {
      const product = products.find((item) => item.id === id);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean), [cart, products]);

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + Number(qty || 0), 0);

  function addToCart(product) {
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
  }

  useEffect(() => {
    try {
      localStorage.setItem("gadgethub-cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  function changeQty(id, delta) {
    setCart((current) => {
      const next = { ...current };
      const newQty = (next[id] || 0) + delta;
      if (newQty <= 0) delete next[id];
      else next[id] = newQty;
      return next;
    });
  }

  async function submitCustomerAuth(payload) {
    const errors = validateCustomerAuth(payload, customerMode);
    setCustomerErrors(errors);
    if (Object.keys(errors).length) return;

    setCustomerMessage("");
    try {
      const endpoint = customerMode === "login" ? "/login" : "/register";
      const { response, payload: data } = await fetchWithJson(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        if (data && data.errors) setCustomerErrors(data.errors);
        throw new Error(typeof data === "string" ? data : data?.message || "Request failed");
      }
      localStorage.setItem("zero-life-user", JSON.stringify(data.user));
      setUser(data.user);
      setProfileForm({
        name: data.user?.name || payload.name || "",
        phone: data.user?.phone || "",
        address: data.user?.address || "",
        city: data.user?.city || "",
        bio: data.user?.bio || "",
      });
      setView("profile");
      setCustomerMode("login");
      setCustomerMessage("");
      setCustomerErrors({});
    } catch (error) {
      setCustomerMessage(error.message || "Authentication failed");
    }
  }

  async function submitAdminAuth(payload) {
    const errors = validateAdminAuth(payload);
    setAdminErrors(errors);
    if (Object.keys(errors).length) return;

    setAdminMessage("");
    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Request failed");
      const session = { ...data.user, password: payload.password };
      localStorage.setItem("zero-life-admin", JSON.stringify(session));
      setAdmin(session);
      setView("admin");
      setAdminMessage("");
      setAdminErrors({});
    } catch (error) {
      setAdminMessage(error.message || "Admin authentication failed");
    }
  }

  function applySignedInUser(nextUser) {
    localStorage.setItem("zero-life-user", JSON.stringify(nextUser));
    setUser(nextUser);
    setProfileForm({
      name: nextUser?.name || "",
      phone: nextUser?.phone || "",
      address: nextUser?.address || "",
      city: nextUser?.city || "",
      bio: nextUser?.bio || "",
    });
    setView("profile");
    setCustomerMode("login");
    setCustomerMessage("");
    setCustomerErrors({});
  }

  async function submitForgotPassword({ email }) {
    const errors = validateForgotPassword({ email });
    setForgotErrors(errors);
    if (Object.keys(errors).length) return;

    setForgotMessage("Sending verification code...");
    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Request failed");
      setResetEmail(email.trim().toLowerCase());
      setResetErrors({});
      setResetMessage("");
      setView("reset-password");
    } catch (error) {
      setForgotMessage(error.message || "Unable to send verification code");
    }
  }

  async function submitResetPassword({ otp, newPassword, confirmPassword }) {
    const errors = validateResetPassword({ otp, newPassword, confirmPassword });
    setResetErrors(errors);
    if (Object.keys(errors).length) return;

    setResetMessage("");
    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp, newPassword }),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Reset failed");
      setView("login");
      setCustomerMode("login");
      setCustomerMessage("Password reset successfully. Please sign in.");
    } catch (error) {
      setResetMessage(error.message || "Reset failed");
    }
  }

  async function resendResetOtp() {
    if (!resetEmail) return;
    setResetMessage("Sending a new code...");
    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Request failed");
      setResetMessage("A new code has been sent to your email.");
    } catch (error) {
      setResetMessage(error.message || "Unable to resend code");
    }
  }

  const handleGoogleCredential = useCallback(async (response) => {
    setSocialBusy(true);
    setCustomerMessage("Signing in with Google...");
    try {
      const { response: httpResponse, payload: data } = await fetchWithJson(`${API_BASE}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      if (!httpResponse.ok) throw new Error(typeof data === "string" ? data : data?.message || "Google sign-in failed");
      applySignedInUser(data.user);
    } catch (error) {
      setCustomerMessage(error.message || "Google sign-in failed");
    } finally {
      setSocialBusy(false);
    }
  }, []);

  const handleGoogleButtonReady = useCallback((node) => {
    if (!GOOGLE_CLIENT_ID || !node || !window.google?.accounts?.id) return;
    window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredential });
    node.innerHTML = "";
    window.google.accounts.id.renderButton(node, { theme: "outline", size: "large", width: 200 });
  }, [handleGoogleCredential]);

  useEffect(() => {
    if (!FACEBOOK_APP_ID || window.FB || document.getElementById("facebook-jssdk")) return;
    const script = document.createElement("script");
    script.id = "facebook-jssdk";
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      window.FB?.init({ appId: FACEBOOK_APP_ID, cookie: true, xfbml: false, version: "v19.0" });
    };
    document.body.appendChild(script);
  }, []);

  function handleFacebookLogin() {
    if (!FACEBOOK_APP_ID || !window.FB) {
      setCustomerMessage("Facebook sign-in isn't configured yet.");
      return;
    }
    setSocialBusy(true);
    window.FB.login(async (loginResponse) => {
      if (loginResponse.status !== "connected") {
        setSocialBusy(false);
        setCustomerMessage("Facebook sign-in was cancelled.");
        return;
      }
      setCustomerMessage("Signing in with Facebook...");
      try {
        const { response, payload: data } = await fetchWithJson(`${API_BASE}/auth/facebook`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accessToken: loginResponse.authResponse.accessToken,
            userID: loginResponse.authResponse.userID,
          }),
        });
        if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Facebook sign-in failed");
        applySignedInUser(data.user);
      } catch (error) {
        setCustomerMessage(error.message || "Facebook sign-in failed");
      } finally {
        setSocialBusy(false);
      }
    }, { scope: "public_profile,email" });
  }

  async function saveProfile() {
    const errors = validateProfile(profileForm);
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    if (!user?.email) return;
    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/profile/${encodeURIComponent(user.email)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Profile save failed");
      const updatedUser = data.user;
      localStorage.setItem("zero-life-user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setProfileMessage("Profile saved to MongoDB.");
    } catch (error) {
      setProfileMessage(error.message || "Profile save failed");
    }
  }

  function updateProfileField(field, value) {
    setProfileForm((current) => ({ ...current, [field]: value }));
  }

  function updateProductField(field, value) {
    setProductForm((current) => ({ ...current, [field]: value }));
  }

  async function addProduct() {
    const errors = validateProduct(productForm);
    setProductErrors(errors);
    if (Object.keys(errors).length) return;
    if (!admin?.email || !admin?.password) {
      setProductMessage("Please sign in as admin first.");
      return;
    }

    try {
      const { response, payload: data } = await fetchWithJson(`${API_BASE}/admin/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...productForm,
          price: Number(productForm.price),
          rating: Number(productForm.rating),
          stock: Number(productForm.stock),
          adminEmail: admin.email,
          adminPassword: admin.password,
          brand: "GadgetHub",
        }),
      });
      if (!response.ok) throw new Error(typeof data === "string" ? data : data?.message || "Product create failed");
      const created = normalizeProduct(data.product);
      setProducts((current) => [created, ...current]);
      setProductMessage("Product added successfully.");
      setProductForm({ title: "", category: "watches", price: "", rating: "4.7", stock: "0", thumbnail: "", description: "", badge: "" });
      setAdminOrders((current) => current);
    } catch (error) {
      setProductMessage(error.message || "Product create failed");
    }
  }

  async function checkout() {
    if (!user?.email) {
      setView("login");
      setCustomerMessage("Please sign in before checkout.");
      return;
    }
    if (cartItems.length === 0) return;
    if (!shippingName.trim() || !shippingAddress.trim() || !shippingPhone.trim()) {
      setCheckoutMessage("Please complete your shipping details before placing the order.");
      return;
    }

    const paymentLabel = paymentMethod === "card" ? "Card payment" : paymentMethod === "bank" ? "Bank transfer" : "Cash on delivery";
    const payload = {
      email: user.email,
      items: cartItems.map((item) => ({ title: item.title, price: item.price, qty: item.qty })),
      total: cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
      paymentMethod: paymentLabel,
      shippingName,
      shippingAddress,
      shippingPhone,
    };

    try {
      const { response: postResp, payload: postData } = await fetchWithJson(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!postResp.ok) throw new Error(typeof postData === "string" ? postData : postData?.message || "Order failed");
      setCheckoutMessage(`Order placed successfully via ${paymentLabel}.`);
      setCart({});
      try {
        const { payload: list } = await fetchWithJson(`${API_BASE}/orders/${encodeURIComponent(user.email)}`);
        setOrders(Array.isArray(list) ? list : []);
      } catch (e) {
        setOrders([]);
      }
      setView("profile");
    } catch (error) {
      setCheckoutMessage("Checkout failed. Please try again.");
      console.error("Checkout failed", error);
    }
  }

  function customerLogout() {
    localStorage.removeItem("zero-life-user");
    setUser(null);
    setOrders([]);
    setView("home");
  }

  function adminLogout() {
    localStorage.removeItem("zero-life-admin");
    setAdmin(null);
    setAdminOrders([]);
    setView("home");
  }

  return (
    <div className="zl-root" data-theme={theme}>
      <GlobalStyles />
      <div className="zl-shell">
        <Header
          query={query}
          setQuery={setQuery}
          cartCount={cartCount}
          onCartClick={() => setCartOpen(true)}
          onCustomerClick={() => setView(user ? "profile" : "login")}
          onAdminClick={() => setView(admin ? "admin" : "admin-login")}
          theme={theme}
          onToggleTheme={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          onLogoClick={() => setView("home")}
        />

        {view === "home" && (
          <>
            <Hero total={products.length} categoryCount={ZERO_LIFE_CATEGORIES.length - 1} />
            <CollectionCards />
            <StoreLinks />
            <CategoryFilter active={category} setActive={setCategory} />
            <section id="catalog" className="zl-section">
              <div className="zl-section-head">
                <div>
                  <h2 className="zl-display">Curated collection</h2>
                  <p>Shop the latest watches and accessories selected for a clean, modern lifestyle.</p>
                </div>
                <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
                  <Clock3 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Updated daily
                </div>
              </div>
              <ProductGrid products={filtered} loading={loading} onAdd={addToCart} />
            </section>
          </>
        )}

        {view === "login" && (
          <AuthForm
            mode={customerMode}
            errors={customerErrors}
            message={customerMessage}
            onSubmit={submitCustomerAuth}
            onSwitchMode={setCustomerMode}
            onAdminLogin={() => setView("admin-login")}
            onForgotPassword={() => { setForgotErrors({}); setForgotMessage(""); setView("forgot-password"); }}
            socialBusy={socialBusy}
            onGoogleButtonReady={handleGoogleButtonReady}
            onFacebookLogin={handleFacebookLogin}
          />
        )}

        {view === "forgot-password" && (
          <ForgotPasswordForm
            errors={forgotErrors}
            message={forgotMessage}
            onSubmit={submitForgotPassword}
            onBack={() => setView("login")}
          />
        )}

        {view === "reset-password" && (
          <ResetPasswordForm
            email={resetEmail}
            errors={resetErrors}
            message={resetMessage}
            onSubmit={submitResetPassword}
            onResend={resendResetOtp}
            onBack={() => setView("login")}
          />
        )}

        {view === "admin-login" && (
          <AdminAuthForm
            errors={adminErrors}
            message={adminMessage}
            onSubmit={submitAdminAuth}
            onCustomerLogin={() => setView("login")}
          />
        )}

        {view === "profile" && user && (
          <ProfilePage
            user={user}
            orders={orders}
            profileForm={profileForm}
            profileErrors={profileErrors}
            profileMessage={profileMessage}
            onProfileChange={updateProfileField}
            onProfileSave={saveProfile}
            onLogout={customerLogout}
          />
        )}

        {view === "admin" && admin && (
          <AdminDashboard
            admin={admin}
            products={products}
            orders={adminOrders}
            productForm={productForm}
            productErrors={productErrors}
            productMessage={productMessage}
            onProductChange={updateProductField}
            onAddProduct={addProduct}
            onLogout={adminLogout}
          />
        )}

        {cartOpen && (
          <CartDrawer
            items={cartItems}
            onClose={() => setCartOpen(false)}
            onQty={changeQty}
            onCheckout={checkout}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            shippingName={shippingName}
            setShippingName={setShippingName}
            shippingAddress={shippingAddress}
            setShippingAddress={setShippingAddress}
            shippingPhone={shippingPhone}
            setShippingPhone={setShippingPhone}
            checkoutMessage={checkoutMessage}
          />
        )}
      </div>
    </div>
  );
}
