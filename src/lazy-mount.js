export function lazyMount(load) {
  return (root, context) => {
    const loading = document.createElement('p');
    loading.dataset.editorLoading = '';
    loading.setAttribute('role', 'status');
    loading.textContent = 'Loading editor…';
    root.append(loading);
    let active = true;
    let cleanup;
    load().then(mount => {
      if (!active || !root.isConnected) return;
      loading.remove();
      cleanup = mount(root, context);
    }).catch(error => {
      if (!active || !root.isConnected) return;
      loading.remove();
      context.setError(error.message || 'Could not load this editor.');
    });
    return () => {
      active = false;
      if (typeof cleanup === 'function') cleanup();
    };
  };
}
