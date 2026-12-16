// Pictogramas lineales. Se dibujan localmente para no depender de una CDN.
const trazos={
  up:'<path d="m6 15 6-6 6 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.5 5.5"/>',
  heart:'<path d="M12 21 3.5 12.5C-2.1 6.9 6-1.4 12 5.1c6-6.5 14.1 1.8 8.5 7.4Z"/>',
  bag:'<path d="M5 7h14l1.3 13a1.5 1.5 0 0 1-1.5 1.5H5.2A1.5 1.5 0 0 1 3.7 20ZM8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
  shirt:'<path d="m3 5 5.5-2a3.5 3.5 0 0 0 7 0L21 5l2 5.8-4.5 1.5-.5-1V21H6v-9.7l-.5 1L1 10.8Z"/>',
  box:'<path d="M12 1.8 21.4 7v10L12 22.2 2.6 17V7ZM3 7l9 5 9-5m-9 5v10m-4.6-17.5 9.3 5.1"/>',
  wand:'<path d="m3 18 12-12 3 3-12 12-3-3Zm9-9 3 3M6 2v5M3.5 4.5h5M18 15v6M15 18h6M20 1v4M18 3h4"/>',
  message:'<path d="M21.5 11.7a9.3 9.3 0 0 1-14 8L2 21l1.5-5a9.3 9.3 0 1 1 18-4.3Z"/><path d="M8 10h8m-8 4h5"/>',
  lock:'<rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 4v3"/>',
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  left:'<path d="m15 6-6 6 6 6"/>', right:'<path d="m9 6 6 6-6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  whatsapp:'<path stroke="none" fill="currentColor" fill-rule="evenodd" d="M12.05.7A11.18 11.18 0 0 0 2.4 17.51L.82 23.3l5.93-1.56A11.2 11.2 0 1 0 12.05.7Zm0 1.9a9.3 9.3 0 1 1-4.74 17.29l-.34-.2-3.47.91.93-3.39-.22-.35A9.29 9.29 0 0 1 12.05 2.6Zm-4 4.37c-.27 0-.59.06-.92.43-.33.36-1.18 1.15-1.18 2.82s1.22 3.28 1.39 3.51c.17.23 2.38 3.64 5.77 5.09 2.55 1.09 3.52.78 4.19.67.88-.13 2.17-.89 2.48-1.75.31-.85.31-1.58.22-1.75-.08-.17-.32-.26-.66-.43L16.69 14.4c-.32-.11-.57-.17-.8.17-.24.34-.89 1.09-1.08 1.33-.19.22-.39.25-.73.08-1.97-.98-3.29-1.97-4.38-3.99-.18-.32 0-.49.15-.66.37-.38.85-.92.97-1.33.06-.2.03-.39-.06-.56L9.65 7.55c-.2-.49-.37-.57-.74-.58Z" transform="translate(1 0) scale(.94)"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.5" r=".75" fill="currentColor"/>',
  tiktok:'<path d="M13 2h3c.5 3 2.1 4.8 5 5v3c-1.8 0-3.7-.6-5-1.8v7.3a6.5 6.5 0 1 1-7-6.4v3.1a3.4 3.4 0 1 0 4 3.3Z"/>',
  facebook:'<path d="M10 22v-9H7v-3h3V7c0-3 1.4-5 5-5h3v3h-2c-2 0-2.5 1-2.5 2.5V10H18l-.6 3h-3.9v9Z"/>',
  correo:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
  upload:'<path d="M4 16v5h16v-5M12 16V3m-5 5 5-5 5 5"/>',download:'<path d="M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5"/>',
  text:'<path d="M4 8V4h16v4m-8-4v16m-4 0h8"/>',check:'<path d="m4 12 5 5L20 6"/>',
  rotate:'<path d="M3 12a9 9 0 1 1 1.4 5M3 5v7h7"/>',expand:'<path d="M9 3H3v6M15 3h6v6M3 15v6h6m6 0h6v-6"/>',
  edit:'<path d="m4 15 12-12 5 5L9 20l-6 1Zm9-9 5 5"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'
}
function ico(nombre){
 return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(trazos[nombre]||'')+'</svg>'
}
document.querySelectorAll('[data-i]').forEach(n=>n.outerHTML=ico(n.dataset.i))

