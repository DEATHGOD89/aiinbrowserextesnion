(function(){"use strict";function h(){const m=document.createElement("style");m.id="ai-anywhere-custom-styles",m.innerHTML=`
    /* Hide Left Navigation Sidebar */
    aside,
    [data-testid="sidebar"],
    .bg-token-sidebar-surface-primary {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
    }
    
    /* Hide Top Header Bar */
    header,
    .sticky.top-0 {
      display: none !important;
      height: 0 !important;
      min-height: 0 !important;
      padding: 0 !important;
    }

    /* Adjust main frame padding and content alignments for compact popup rendering */
    main, .main, [class*="main-content"] {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    
    /* Hide default scrollbar tracks for cleaner embedded look */
    .scrollbar-thin::-webkit-scrollbar {
      width: 4px;
    }

    /* Scale down the entire document to fit compact popup window */
    body {
      zoom: 0.88 !important;
      overflow-x: hidden !important;
    }

    /* Reduce vertical padding gaps inside chat list */
    .py-10, .py-8, .py-6, .py-4, .py-2 {
      padding-top: 8px !important;
      padding-bottom: 8px !important;
    }

    /* Ensure code blocks don't overflow the container */
    pre {
      max-width: 100% !important;
      overflow-x: auto !important;
    }
  `,document.head.appendChild(m);const w=()=>{var r,d;const l=(()=>{let i=document.querySelector('[data-testid="sidebar"]');if(i||(i=document.querySelector(".bg-token-sidebar-surface-primary"),i))return i;const u=document.querySelectorAll("div");for(const e of u){const t=e.className||"";if((t.includes("sidebar")||t.includes("navigation"))&&e.offsetWidth>200&&e.offsetWidth<300)return e}return null})();l&&(l.style.setProperty("display","none","important"),l.style.setProperty("width","0","important"),l.style.setProperty("max-width","0","important"));const o=document.querySelector('button[aria-label*="Close sidebar"]')||document.querySelector('button[title*="Close sidebar"]')||document.querySelector('button[data-testid="sidebar-toggle"]');if(o){const i=((r=o.getAttribute("aria-label"))==null?void 0:r.toLowerCase())||"",u=((d=o.getAttribute("title"))==null?void 0:d.toLowerCase())||"";(i.includes("close")||u.includes("close"))&&o.click()}const p=[document.querySelector("header"),document.querySelector(".sticky.top-0"),document.querySelector('[data-testid="top-bar"]')];for(const i of p)i&&(i.style.setProperty("display","none","important"),i.style.setProperty("height","0","important"))};w(),setInterval(w,300);let c=null;window.addEventListener("message",async y=>{var l;if(((l=y.data)==null?void 0:l.type)==="PASTE_CAPTURE"){const{text:o,image:p}=y.data;c&&(clearInterval(c),c=null);const r=document.querySelector("#prompt-textarea")||document.querySelector('form [contenteditable="true"]')||document.querySelector("form textarea")||document.querySelector('[contenteditable="true"]')||document.querySelector("textarea");if(!r)return;window.parent&&window.parent!==window&&window.parent.postMessage({type:"PASTE_CAPTURE_ACK"},"*");try{window.focus()}catch(d){console.warn("Failed to focus iframe window:",d)}r.focus(),setTimeout(()=>{var u;try{const e=window.getSelection();if(e){const t=document.createRange();t.selectNodeContents(r),t.collapse(!1),e.removeAllRanges(),e.addRange(t)}}catch(e){console.warn("Failed to set selection range inside ChatGPT input:",e)}if(o){let e=!1;try{e=document.execCommand("insertText",!1,o)}catch(t){console.warn("execCommand insertText failed, trying beforeinput event:",t)}if(!e)try{const t=new DataTransfer;t.setData("text/plain",o);const n=new Event("paste",{bubbles:!0,cancelable:!0});Object.defineProperty(n,"clipboardData",{value:t,writable:!1,configurable:!0,enumerable:!0}),r.dispatchEvent(n),e=!0,console.log("Text inserted via paste event.")}catch(t){console.warn("Text paste event dispatch failed, trying beforeinput event fallback:",t)}if(!e)try{const t=new InputEvent("beforeinput",{bubbles:!0,cancelable:!0,inputType:"insertText",data:o});r.dispatchEvent(t);const n=new InputEvent("input",{bubbles:!0,cancelable:!0,inputType:"insertText",data:o});r.dispatchEvent(n),e=!0,console.log("Text inserted via beforeinput event.")}catch(t){console.warn("beforeinput event dispatch failed, falling back to DOM write:",t)}if(!e){if(r.tagName==="DIV"||r.getAttribute("contenteditable")==="true")r.innerText=o;else{const n=Object.getPrototypeOf(r),a=(u=Object.getOwnPropertyDescriptor(n,"value"))==null?void 0:u.set;a?a.call(r,o):r.value=o}r.dispatchEvent(new Event("input",{bubbles:!0})),r.dispatchEvent(new Event("change",{bubbles:!0})),console.log("Text inserted via absolute DOM fallback.")}}const d=e=>{try{const t=e.split(",");if(t.length<2)return null;const n=t[0].match(/:(.*?);/),a=n?n[1]:"image/png",b=atob(t[1]);let s=b.length;const f=new Uint8Array(s);for(;s--;)f[s]=b.charCodeAt(s);return new Blob([f],{type:a})}catch(t){return console.error("Error converting base64 data URL to Blob:",t),null}};if(p)try{const e=d(p);if(e){const t=new File([e],"screenshot.png",{type:"image/png"}),n=new DataTransfer;n.items.add(t);try{const a=document.querySelector('form input[type="file"]')||document.querySelector('input[type="file"]');a&&(a.files=n.files,a.dispatchEvent(new Event("change",{bubbles:!0})),a.dispatchEvent(new Event("input",{bubbles:!0})),console.log("Screenshot attached successfully via input[type='file'] change event."))}catch(a){console.warn("Failed to upload screenshot via input[type='file']:",a)}try{const a=new Event("paste",{bubbles:!0,cancelable:!0});Object.defineProperty(a,"clipboardData",{value:n,writable:!1,configurable:!0,enumerable:!0}),r.dispatchEvent(a),console.log("Screenshot paste event dispatched successfully.")}catch(a){console.error("Failed to dispatch paste event:",a)}}}catch(e){console.error("Failed to attach image inside ChatGPT iframe:",e)}const i=()=>{var n,a;let e=document.querySelector('button[data-testid*="send-button"]');if(e)return e;const t=document.querySelector("form");if(t){if(e=t.querySelector('button[type="submit"]'),e)return e;const b=t.querySelectorAll("button");for(const s of b){const f=((n=s.getAttribute("aria-label"))==null?void 0:n.toLowerCase())||"",v=((a=s.getAttribute("data-testid"))==null?void 0:a.toLowerCase())||"";if(f.includes("send")||v.includes("send")||s.innerHTML.includes("arrow")||s.querySelector("svg"))return s}}return null};if(o){let e=0;const t=45;c=setInterval(()=>{e++;const n=i();n&&!n.disabled&&!n.hasAttribute("disabled")?(clearInterval(c),c=null,n.click()):e>=t&&(clearInterval(c),c=null,n?n.click():r.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",keyCode:13,bubbles:!0})))},100)}},350)}})}window.self!==window.top&&(document.readyState==="complete"||document.readyState==="interactive"?h():window.addEventListener("DOMContentLoaded",h))})();
