const workspaces = {
  'invoice-generator': { path: 'invoice', title: 'Invoice Maker', accept: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'], description: 'Use Invoice Maker to design templates, manage customers, and download invoices as PDFs. Your bills and templates stay in this browser.' },
  'pdf-editor': { path: 'pdf', title: 'PDF Editor', accept: ['application/pdf', '.pdf'], description: 'Open a PDF to edit text, annotate pages, fill forms, add signatures, and export the edited document in your browser.' },
};

export function integratedTool(tool) {
  const config = workspaces[tool.id];
  if (!config) return tool;
  return {
    ...tool, workspace: true, description: config.description, accept: config.accept, fields: [],
    mount(root, context) {
      const system = matchMedia('(prefers-color-scheme: dark)');
      const resolveTheme = () => {
        const preference = document.documentElement.dataset.theme;
        return preference === 'system' ? (system.matches ? 'dark' : 'light') : (preference === 'dark' ? 'dark' : 'light');
      };
      const frame = document.createElement('iframe');
      frame.title = config.title;
      frame.style.opacity = '0';
      frame.style.transition = 'opacity 140ms ease';
      frame.src = '/integrations/' + config.path + '/index.html?theme=' + resolveTheme();
      frame.allowFullscreen = true;
      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      status.textContent = 'Opening ' + config.title + '…';
      let files = context.files;
      let ready = false;
      function reveal() {
        status.remove();
        frame.style.opacity = '1';
      }
      function send(type, data = {}) {
        frame.contentWindow?.postMessage({ type, theme: resolveTheme(), ...data }, location.origin);
      }
      function changeTheme() {
        if (ready) send('vipervoid:theme');
      }
      function openFiles(event) {
        files = event.detail;
        if (ready) send('vipervoid:open', { files });
      }
      function receive(event) {
        if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
        const data = event.data;
        if (data?.type === 'vipervoid:ready') {
          ready = true;
          reveal();
          send('vipervoid:open', { files });
        } else if (data?.type === 'vipervoid:export' && data.blob instanceof Blob && data.blob.size) {
          context.setResult({ blob: data.blob, filename: data.filename || 'document.pdf' });
          context.remember();
        } else if (data?.type === 'vipervoid:error' && typeof data.message === 'string') {
          context.setError(data.message);
        } else if (data?.type === 'vipervoid:spotlight') {
          window.dispatchEvent(new CustomEvent('vipervoid-open-spotlight'));
        }
      }
      frame.addEventListener('load', () => {
        setTimeout(() => {
          if (!ready) reveal();
        }, 350);
      }, { once: true });
      const observer = new MutationObserver(changeTheme);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      system.addEventListener('change', changeTheme);
      window.addEventListener('message', receive);
      root.addEventListener('workspace-files', openFiles);
      root.append(status, frame);
      return () => {
        observer.disconnect();
        system.removeEventListener('change', changeTheme);
        window.removeEventListener('message', receive);
        root.removeEventListener('workspace-files', openFiles);
      };
    },
  };
}
