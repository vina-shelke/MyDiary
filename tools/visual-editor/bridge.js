/**
 * Antigravity Universal Visual Editor - Client Bridge
 * Injected into the target website frame to enable Figma/Webflow-style visual manipulation.
 * Zero external dependencies. Reusable with any framework (React, Vue, HTML, Angular, etc.).
 */

(function () {
  if (window.__ANTIGRAVITY_VISUAL_BRIDGE__) return;
  window.__ANTIGRAVITY_VISUAL_BRIDGE__ = true;

  console.log('[Antigravity Visual Editor] Client bridge initialized.');

  let mode = 'design'; // 'design' | 'live'
  let currentTool = 'select'; // 'select' | 'move' | 'resize' | 'add'
  let selectedElement = null;
  let hoveredElement = null;
  let dragSourceElement = null;
  let dropIndicator = null;
  const initialStylesCache = new WeakMap();

  // Highlight Overlay Elements
  const hoverOverlay = document.createElement('div');
  hoverOverlay.id = '__ag_hover_overlay';
  hoverOverlay.style.cssText = `
    position: fixed; pointer-events: none; z-index: 999998;
    border: 2px dashed #3b82f6; background-color: rgba(59, 130, 246, 0.08);
    display: none; transition: all 0.08s ease-out;
  `;
  document.documentElement.appendChild(hoverOverlay);

  const hoverBadge = document.createElement('div');
  hoverBadge.id = '__ag_hover_badge';
  hoverBadge.style.cssText = `
    position: absolute; top: -22px; left: -2px; pointer-events: none;
    background: #2563eb; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 3px;
    box-shadow: 0 2px 6px rgba(0,0,0,0.25); white-space: nowrap; line-height: 1.2;
  `;
  hoverOverlay.appendChild(hoverBadge);

  // Drop Marker for Drag-and-Drop
  dropIndicator = document.createElement('div');
  dropIndicator.id = '__ag_drop_indicator';
  dropIndicator.style.cssText = `
    position: fixed; pointer-events: none; z-index: 999999;
    height: 4px; background-color: #8b5cf6; border-radius: 2px;
    box-shadow: 0 0 10px #8b5cf6, 0 0 4px #c4b5fd; display: none;
  `;
  document.documentElement.appendChild(dropIndicator);

  // In-Frame Selection Overlay with 8 Visual Resize Handles
  const selectionOverlay = document.createElement('div');
  selectionOverlay.id = '__ag_selection_overlay';
  selectionOverlay.style.cssText = `
    position: fixed; pointer-events: none; z-index: 999990;
    border: 2px solid #8b5cf6; border-radius: 4px; display: none;
    box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.5), 0 4px 16px rgba(0,0,0,0.15);
  `;
  document.documentElement.appendChild(selectionOverlay);

  // Floating Selection Badge with Quick Actions
  const selectionBadge = document.createElement('div');
  selectionBadge.id = '__ag_selection_badge';
  selectionBadge.style.cssText = `
    position: absolute; top: -30px; left: -2px; pointer-events: auto;
    background: #8b5cf6; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.25); white-space: nowrap; line-height: 1.2;
    display: flex; align-items: center; gap: 6px;
  `;
  selectionOverlay.appendChild(selectionBadge);

  // In-Frame 8 Resize Handles
  const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  handles.forEach(pos => {
    const h = document.createElement('div');
    h.className = `__ag_handle __ag_handle_${pos}`;
    h.style.cssText = `
      position: absolute; width: 10px; height: 10px; background: #ffffff;
      border: 2px solid #8b5cf6; border-radius: 2px; pointer-events: auto;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3); z-index: 999995;
    `;
    if (pos === 'nw') { h.style.top = '-6px'; h.style.left = '-6px'; h.style.cursor = 'nwse-resize'; }
    if (pos === 'n')  { h.style.top = '-6px'; h.style.left = 'calc(50% - 5px)'; h.style.cursor = 'ns-resize'; }
    if (pos === 'ne') { h.style.top = '-6px'; h.style.right = '-6px'; h.style.cursor = 'nesw-resize'; }
    if (pos === 'e')  { h.style.top = 'calc(50% - 5px)'; h.style.right = '-6px'; h.style.cursor = 'ew-resize'; }
    if (pos === 'se') { h.style.bottom = '-6px'; h.style.right = '-6px'; h.style.cursor = 'nwse-resize'; }
    if (pos === 's')  { h.style.bottom = '-6px'; h.style.left = 'calc(50% - 5px)'; h.style.cursor = 'ns-resize'; }
    if (pos === 'sw') { h.style.bottom = '-6px'; h.style.left = '-6px'; h.style.cursor = 'nesw-resize'; }
    if (pos === 'w')  { h.style.top = 'calc(50% - 5px)'; h.style.left = '-6px'; h.style.cursor = 'ew-resize'; }

    h.addEventListener('mousedown', (e) => startInFrameResize(e, pos));
    selectionOverlay.appendChild(h);
  });

  // Global Quick Action Triggers for Badge Buttons
  window.__ag_triggerDup = function(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!selectedElement || selectedElement === document.body) return;
    const clone = selectedElement.cloneNode(true);
    if (clone.id) clone.id = `${clone.id}-copy`;
    selectedElement.parentNode.insertBefore(clone, selectedElement.nextSibling);
    selectTarget(clone);
    sendLayersTree();
  };

  window.__ag_triggerDel = function(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!selectedElement || selectedElement === document.body) return;
    const parent = selectedElement.parentElement;
    selectedElement.remove();
    selectionOverlay.style.display = 'none';
    selectedElement = null;
    if (parent && parent !== document.body) selectTarget(parent);
    sendLayersTree();
  };

  // In-Frame Drag Resize Engine
  let isResizingInFrame = false;
  let activeResizeHandle = null;
  let rStartX = 0, rStartY = 0, rStartW = 0, rStartH = 0;

  function startInFrameResize(e, pos) {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedElement) return;

    isResizingInFrame = true;
    activeResizeHandle = pos;
    rStartX = e.clientX;
    rStartY = e.clientY;
    const rect = selectedElement.getBoundingClientRect();
    rStartW = rect.width;
    rStartH = rect.height;

    window.addEventListener('mousemove', onInFrameResizeMove, true);
    window.addEventListener('mouseup', onInFrameResizeEnd, true);
  }

  function onInFrameResizeMove(e) {
    if (!isResizingInFrame || !selectedElement) return;
    e.preventDefault();
    const dx = e.clientX - rStartX;
    const dy = e.clientY - rStartY;

    let newW = rStartW;
    let newH = rStartH;

    if (activeResizeHandle.includes('e')) newW = Math.max(30, rStartW + dx);
    if (activeResizeHandle.includes('w')) newW = Math.max(30, rStartW - dx);
    if (activeResizeHandle.includes('s')) newH = Math.max(20, rStartH + dy);
    if (activeResizeHandle.includes('n')) newH = Math.max(20, rStartH - dy);

    if (activeResizeHandle.includes('e') || activeResizeHandle.includes('w')) {
      selectedElement.style.setProperty('width', `${Math.round(newW)}px`, 'important');
    }
    if (activeResizeHandle.includes('s') || activeResizeHandle.includes('n')) {
      selectedElement.style.setProperty('height', `${Math.round(newH)}px`, 'important');
    }

    updateSelectionOverlayPosition();

    // Broadcast updated dimensions to studio inspector
    const rect = selectedElement.getBoundingClientRect();
    window.parent.postMessage({
      type: 'BOUNDS_UPDATED',
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      styles: extractStyles(selectedElement)
    }, '*');
  }

  function onInFrameResizeEnd() {
    if (isResizingInFrame) {
      isResizingInFrame = false;
      activeResizeHandle = null;
      window.removeEventListener('mousemove', onInFrameResizeMove, true);
      window.removeEventListener('mouseup', onInFrameResizeEnd, true);
      updateSelectionOverlayPosition();
    }
  }

  function updateSelectionOverlayPosition() {
    if (!selectedElement || mode !== 'design') {
      selectionOverlay.style.display = 'none';
      return;
    }
    const r = selectedElement.getBoundingClientRect();
    selectionOverlay.style.display = 'block';
    selectionOverlay.style.top = `${r.top}px`;
    selectionOverlay.style.left = `${r.left}px`;
    selectionOverlay.style.width = `${r.width}px`;
    selectionOverlay.style.height = `${r.height}px`;

    const tag = selectedElement.tagName.toLowerCase();
    const id = selectedElement.id ? `#${selectedElement.id}` : '';
    selectionBadge.innerHTML = `<span>&lt;${tag}${id}&gt; ${Math.round(r.width)}×${Math.round(r.height)}</span>` +
      `<button onclick="window.__ag_triggerDup(event)" style="background:rgba(255,255,255,0.25); border:none; color:white; border-radius:3px; padding:2px 5px; cursor:pointer; font-size:11px;" title="Duplicate">📄</button>` +
      `<button onclick="window.__ag_triggerDel(event)" style="background:rgba(255,255,255,0.25); border:none; color:white; border-radius:3px; padding:2px 5px; cursor:pointer; font-size:11px;" title="Delete">🗑️</button>`;
  }

  // Keep selection overlay perfectly positioned on page scroll or resize
  window.addEventListener('scroll', updateSelectionOverlayPosition, true);
  window.addEventListener('resize', updateSelectionOverlayPosition);

  // Utility: Generate Unique CSS Selector for any DOM node
  function getUniqueSelector(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return '';
    if (el === document.body) return 'body';
    if (el.id) return `#${CSS.escape(el.id)}`;

    let path = [];
    while (el && el.nodeType === Node.ELEMENT_NODE && el !== document.body) {
      let selector = el.tagName.toLowerCase();
      if (el.id) {
        selector = `#${CSS.escape(el.id)}`;
        path.unshift(selector);
        break;
      } else {
        let sibling = el;
        let nth = 1;
        while ((sibling = sibling.previousElementSibling)) {
          if (sibling.tagName.toLowerCase() === selector) nth++;
        }
        if (nth !== 1) selector += `:nth-of-type(${nth})`;
      }
      path.unshift(selector);
      el = el.parentElement;
    }
    return path.join(' > ');
  }

  // Utility: Build Breadcrumbs
  function getBreadcrumbs(el) {
    const list = [];
    let cur = el;
    while (cur && cur !== document.documentElement && cur !== document.body) {
      const tag = cur.tagName.toLowerCase();
      const id = cur.id ? `#${cur.id}` : '';
      const name = cur.getAttribute('data-name') || `${tag}${id}`;
      list.unshift({ tag, id: cur.id || '', name, selector: getUniqueSelector(cur) });
      cur = cur.parentElement;
    }
    return list;
  }

  // Utility: Extract Computed Styles for Inspector
  function extractStyles(el) {
    const comp = window.getComputedStyle(el);
    return {
      width: el.style.width || comp.width,
      height: el.style.height || comp.height,
      minWidth: el.style.minWidth || comp.minWidth,
      maxWidth: el.style.maxWidth || comp.maxWidth,
      display: comp.display,
      flexDirection: comp.flexDirection,
      justifyContent: comp.justifyContent,
      alignItems: comp.alignItems,
      gap: el.style.gap || comp.gap,
      flexWrap: comp.flexWrap,
      // Margins
      marginTop: el.style.marginTop || parseInt(comp.marginTop) || 0,
      marginRight: el.style.marginRight || parseInt(comp.marginRight) || 0,
      marginBottom: el.style.marginBottom || parseInt(comp.marginBottom) || 0,
      marginLeft: el.style.marginLeft || parseInt(comp.marginLeft) || 0,
      // Padding
      paddingTop: el.style.paddingTop || parseInt(comp.paddingTop) || 0,
      paddingRight: el.style.paddingRight || parseInt(comp.paddingRight) || 0,
      paddingBottom: el.style.paddingBottom || parseInt(comp.paddingBottom) || 0,
      paddingLeft: el.style.paddingLeft || parseInt(comp.paddingLeft) || 0,
      // Colors & Surfaces
      backgroundColor: el.style.backgroundColor || comp.backgroundColor,
      color: el.style.color || comp.color,
      borderColor: el.style.borderColor || comp.borderColor,
      borderWidth: el.style.borderWidth || comp.borderWidth,
      borderStyle: comp.borderStyle,
      borderRadius: el.style.borderRadius || comp.borderRadius,
      boxShadow: el.style.boxShadow || comp.boxShadow,
      opacity: el.style.opacity || comp.opacity,
      // Typography
      fontFamily: comp.fontFamily,
      fontSize: el.style.fontSize || comp.fontSize,
      fontWeight: comp.fontWeight,
      lineHeight: el.style.lineHeight || comp.lineHeight,
      textAlign: comp.textAlign,
      letterSpacing: el.style.letterSpacing || comp.letterSpacing,
      textTransform: comp.textTransform
    };
  }

  // Update hover overlay
  function showHover(el) {
    if (!el || el === document.body || el === document.documentElement) {
      hoverOverlay.style.display = 'none';
      return;
    }
    const r = el.getBoundingClientRect();
    hoverOverlay.style.display = 'block';
    hoverOverlay.style.top = `${r.top}px`;
    hoverOverlay.style.left = `${r.left}px`;
    hoverOverlay.style.width = `${r.width}px`;
    hoverOverlay.style.height = `${r.height}px`;

    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    hoverBadge.textContent = `<${tag}${id}> ${Math.round(r.width)}×${Math.round(r.height)}`;
  }

  // Broadcast Layer Tree
  function buildLayersTree(node = document.body, depth = 0) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return null;
    if (node.id === '__ag_hover_overlay' || node.id === '__ag_drop_indicator') return null;

    const tag = node.tagName.toLowerCase();
    if (['script', 'style', 'noscript', 'svg', 'path'].includes(tag)) return null;

    const selector = getUniqueSelector(node);
    const id = node.id || '';
    const name = node.getAttribute('data-name') || (id ? `#${id}` : tag);
    const children = [];

    for (let i = 0; i < node.children.length; i++) {
      const childTree = buildLayersTree(node.children[i], depth + 1);
      if (childTree) children.push(childTree);
    }

    return {
      selector,
      tag,
      id,
      name,
      hasChildren: children.length > 0,
      children
    };
  }

  // Event Interception in Design Mode
  document.addEventListener('mouseover', (e) => {
    if (mode !== 'design') return;
    if (e.target.id === '__ag_hover_overlay' || e.target.id === '__ag_drop_indicator') return;
    hoveredElement = e.target;
    showHover(hoveredElement);
  }, true);

  document.addEventListener('mouseout', (e) => {
    if (mode !== 'design') return;
    if (e.target === hoveredElement) {
      hoverOverlay.style.display = 'none';
      hoveredElement = null;
    }
  }, true);

  document.addEventListener('click', (e) => {
    if (mode !== 'design') return;
    if (e.target.id === '__ag_hover_overlay' || e.target.id === '__ag_drop_indicator') return;

    e.preventDefault();
    e.stopPropagation();

    selectTarget(e.target);
  }, true);

  // Drag and Drop element moving between containers
  document.addEventListener('dragstart', (e) => {
    if (mode !== 'design') return;
    dragSourceElement = e.target;
    e.dataTransfer.setData('text/plain', getUniqueSelector(dragSourceElement));
    dragSourceElement.style.opacity = '0.4';
  }, true);

  document.addEventListener('dragover', (e) => {
    if (mode !== 'design' || !dragSourceElement) return;
    e.preventDefault();

    const target = e.target.closest('*');
    if (!target || target === dragSourceElement || target === document.body || target === document.documentElement) return;

    const rect = target.getBoundingClientRect();
    const isAfter = e.clientY > rect.top + rect.height / 2;

    dropIndicator.style.display = 'block';
    dropIndicator.style.left = `${rect.left}px`;
    dropIndicator.style.width = `${rect.width}px`;
    dropIndicator.style.top = isAfter ? `${rect.bottom}px` : `${rect.top}px`;
  }, true);

  document.addEventListener('dragleave', (e) => {
    if (mode !== 'design') return;
    dropIndicator.style.display = 'none';
  }, true);

  document.addEventListener('drop', (e) => {
    if (mode !== 'design' || !dragSourceElement) return;
    e.preventDefault();
    e.stopPropagation();

    dropIndicator.style.display = 'none';
    dragSourceElement.style.opacity = '1';

    const dropTarget = e.target.closest('*');
    if (dropTarget && dropTarget !== dragSourceElement && dropTarget !== document.body) {
      const rect = dropTarget.getBoundingClientRect();
      const isAfter = e.clientY > rect.top + rect.height / 2;

      if (isAfter) {
        dropTarget.parentNode.insertBefore(dragSourceElement, dropTarget.nextSibling);
      } else {
        dropTarget.parentNode.insertBefore(dragSourceElement, dropTarget);
      }

      // Notify parent studio
      window.parent.postMessage({
        type: 'ELEMENT_REORDERED',
        sourceSelector: getUniqueSelector(dragSourceElement),
        targetSelector: getUniqueSelector(dropTarget),
        position: isAfter ? 'after' : 'before'
      }, '*');

      selectTarget(dragSourceElement);
      sendLayersTree();
    }

    dragSourceElement = null;
  }, true);

  document.addEventListener('dragend', () => {
    if (dragSourceElement) {
      dragSourceElement.style.opacity = '1';
      dragSourceElement = null;
    }
    dropIndicator.style.display = 'none';
  }, true);

  function selectTarget(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    selectedElement = el;

    // Cache original styles before first edit
    if (!initialStylesCache.has(el)) {
      initialStylesCache.set(el, el.getAttribute('style') || '');
    }

    // Make element draggable
    el.setAttribute('draggable', 'true');

    updateSelectionOverlayPosition();

    const rect = el.getBoundingClientRect();
    const selector = getUniqueSelector(el);
    const styles = extractStyles(el);
    const breadcrumbs = getBreadcrumbs(el);

    hoverOverlay.style.display = 'none';

    window.parent.postMessage({
      type: 'ELEMENT_SELECTED',
      selector,
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      name: el.getAttribute('data-name') || (el.id ? `#${el.id}` : el.tagName.toLowerCase()),
      classes: el.className || '',
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      styles,
      breadcrumbs
    }, '*');
  }

  function sendLayersTree() {
    const tree = buildLayersTree();
    window.parent.postMessage({
      type: 'LAYERS_TREE',
      tree
    }, '*');
  }

  // Component Templates for Instant Insertion
  const COMPONENT_TEMPLATES = {
    card: {
      html: `
        <div data-name="New Card" style="background-color: #FFFFFF; border: 1px solid #E8E2D9; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin: 12px 0;">
          <h3 data-name="Card Title" style="font-size: 1.25rem; font-weight: 600; margin: 0 0 8px 0; color: #2A2523;">New Card Title</h3>
          <p data-name="Card Description" style="font-size: 0.9rem; line-height: 1.5; color: #524B46; margin: 0 0 16px 0;">Write custom memory details, notes, or thoughts here.</p>
          <button data-name="Card Action" style="background-color: #946F7A; color: #FFFFFF; border: none; border-radius: 8px; padding: 8px 16px; font-size: 0.85rem; font-weight: 600; cursor: pointer;">Action</button>
        </div>
      `
    },
    button: {
      html: `
        <button data-name="New Button" style="background-color: #946F7A; color: #FFFFFF; border: none; border-radius: 8px; padding: 10px 20px; font-size: 0.875rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; margin: 4px;">
          <span>+</span> Action Button
        </button>
      `
    },
    metric: {
      html: `
        <div data-name="KPI Metric Card" style="background-color: #FFFFFF; border: 1px solid #E8E2D9; border-radius: 12px; padding: 16px; min-width: 180px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin: 8px;">
          <div data-name="Metric Label" style="font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #8C827A; margin-bottom: 4px;">Total Memories</div>
          <div data-name="Metric Value" style="font-size: 1.85rem; font-weight: 700; color: #2A2523; line-height: 1;">128</div>
          <div data-name="Metric Indicator" style="font-size: 0.75rem; color: #16A34A; margin-top: 6px; font-weight: 600;">↑ +14% this month</div>
        </div>
      `
    },
    badge: {
      html: `
        <span data-name="Pill Badge" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; background-color: rgba(148, 111, 122, 0.12); color: #946F7A; font-size: 0.75rem; font-weight: 600; border: 1px solid rgba(148, 111, 122, 0.25); margin: 2px;">
          ★ Keepsake Badge
        </span>
      `
    },
    heading: {
      html: `
        <h2 data-name="Section Heading" style="font-size: 1.75rem; font-weight: 700; color: #2A2523; margin: 16px 0 8px 0; letter-spacing: -0.01em;">
          New Section Heading
        </h2>
      `
    },
    text: {
      html: `
        <p data-name="Paragraph Text" style="font-size: 0.95rem; line-height: 1.6; color: #4A423D; margin: 8px 0;">
          A quiet paragraph of thoughts, reflections, or instructions written in clear typography.
        </p>
      `
    },
    divider: {
      html: `
        <hr data-name="Divider Line" style="border: none; border-top: 1px solid #E8E2D9; margin: 20px 0; width: 100%;" />
      `
    }
  };

  // Message Handler: Commands from Studio Parent Window
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || !data.type) return;

    switch (data.type) {
      case 'SET_MODE':
        mode = data.mode || 'design';
        currentTool = data.tool || 'select';
        if (mode === 'live') {
          hoverOverlay.style.display = 'none';
          selectionOverlay.style.display = 'none';
        } else if (selectedElement) {
          updateSelectionOverlayPosition();
        }
        break;

      case 'NAVIGATE_VIEW': {
        selectionOverlay.style.display = 'none';
        selectedElement = null;
        window.dispatchEvent(new CustomEvent('antigravity:navigate', { detail: { view: data.view } }));
        setTimeout(sendLayersTree, 400);
        break;
      }

      case 'SELECT_BY_SELECTOR': {
        const el = document.querySelector(data.selector);
        if (el) selectTarget(el);
        break;
      }

      case 'UPDATE_STYLES': {
        if (!selectedElement) return;
        const styles = data.styles || {};
        for (const [prop, val] of Object.entries(styles)) {
          const cssName = prop.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
          selectedElement.style.setProperty(cssName, val, 'important');
        }
        updateSelectionOverlayPosition();
        // Notify parent of updated bounding rect
        const rect = selectedElement.getBoundingClientRect();
        window.parent.postMessage({
          type: 'BOUNDS_UPDATED',
          rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
        }, '*');
        break;
      }

      case 'INSERT_COMPONENT': {
        const tpl = COMPONENT_TEMPLATES[data.componentType];
        if (!tpl) return;
        const temp = document.createElement('div');
        temp.innerHTML = tpl.html.trim();
        const newEl = temp.firstElementChild;

        const parent = selectedElement ? (selectedElement.parentElement || document.body) : document.body;
        if (selectedElement && selectedElement !== document.body) {
          parent.insertBefore(newEl, selectedElement.nextSibling);
        } else {
          parent.appendChild(newEl);
        }

        selectTarget(newEl);
        sendLayersTree();
        break;
      }

      case 'DUPLICATE_ELEMENT': {
        if (!selectedElement || selectedElement === document.body) return;
        const clone = selectedElement.cloneNode(true);
        if (clone.id) clone.id = `${clone.id}-copy`;
        clone.setAttribute('data-name', `${selectedElement.getAttribute('data-name') || 'Element'} (Copy)`);
        selectedElement.parentNode.insertBefore(clone, selectedElement.nextSibling);
        selectTarget(clone);
        sendLayersTree();
        break;
      }

      case 'DELETE_ELEMENT': {
        if (!selectedElement || selectedElement === document.body) return;
        const parent = selectedElement.parentElement;
        selectedElement.remove();
        hoverOverlay.style.display = 'none';
        selectedElement = null;
        if (parent && parent !== document.body) selectTarget(parent);
        sendLayersTree();
        break;
      }

      case 'REORDER_ELEMENT': {
        if (!selectedElement || selectedElement === document.body) return;
        const parent = selectedElement.parentElement;
        if (!parent) return;

        if (data.direction === 'up' && selectedElement.previousElementSibling) {
          parent.insertBefore(selectedElement, selectedElement.previousElementSibling);
        } else if (data.direction === 'down' && selectedElement.nextElementSibling) {
          parent.insertBefore(selectedElement.nextElementSibling, selectedElement);
        }
        selectTarget(selectedElement);
        sendLayersTree();
        break;
      }

      case 'REPLACE_ELEMENT': {
        if (!selectedElement || selectedElement === document.body) return;
        const tpl = COMPONENT_TEMPLATES[data.newComponentType];
        if (!tpl) return;
        const temp = document.createElement('div');
        temp.innerHTML = tpl.html.trim();
        const replacement = temp.firstElementChild;

        selectedElement.replaceWith(replacement);
        selectTarget(replacement);
        sendLayersTree();
        break;
      }

      case 'RESET_ELEMENT': {
        if (!selectedElement) return;
        if (initialStylesCache.has(selectedElement)) {
          const orig = initialStylesCache.get(selectedElement);
          if (orig) {
            selectedElement.setAttribute('style', orig);
          } else {
            selectedElement.removeAttribute('style');
          }
        }
        selectTarget(selectedElement);
        break;
      }

      case 'RESET_ALL': {
        // Reset all modified elements
        document.querySelectorAll('*').forEach(el => {
          if (initialStylesCache.has(el)) {
            const orig = initialStylesCache.get(el);
            if (orig) el.setAttribute('style', orig);
            else el.removeAttribute('style');
          }
        });
        if (selectedElement) selectTarget(selectedElement);
        sendLayersTree();
        break;
      }

      case 'GET_LAYERS_TREE': {
        sendLayersTree();
        break;
      }
    }
  });

  // Initial handshake with Studio
  window.addEventListener('load', () => {
    sendLayersTree();
    window.parent.postMessage({ type: 'BRIDGE_READY' }, '*');
  });

  // Periodic DOM check for dynamic single-page applications
  setTimeout(sendLayersTree, 1000);
})();
