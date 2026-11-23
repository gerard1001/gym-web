/** The desktop sidebar's collapsed state (see components/app-shell/sidebar-state.ts), before first paint. */
export const sidebarInitScript = `try{if(localStorage.getItem('gympin-sidebar')==='collapsed')document.documentElement.dataset.sidebar='collapsed'}catch(e){}`;
