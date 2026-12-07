(function (global) {
  'use strict';

  var NS = global.DSAPortal = global.DSAPortal || {};

  var PREVIEWS = {
    'linked-list': function () {
      return (
        '<svg viewBox="0 0 320 124" aria-hidden="true">' +
          '<defs>' +
            '<marker id="ll-head" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">' +
              '<polygon points="0 0, 7 3.5, 0 7" fill="var(--accent-primary)"/>' +
            '</marker>' +
          '</defs>' +
          '<text x="36" y="18" class="pv-subtext" text-anchor="middle">HEAD</text>' +
          '<line x1="36" y1="24" x2="36" y2="41" class="pv-ll-arrow" marker-end="url(#ll-head)"/>' +
          '<g>' +
            '<rect x="14" y="46" width="60" height="32" rx="7" class="pv-node pv-ll-pulse-1"/>' +
            '<line x1="50" y1="46" x2="50" y2="78" stroke="var(--preview-edge)" stroke-width="1.5"/>' +
            '<text x="32" y="62" class="pv-text">10</text>' +
            '<circle cx="62" cy="62" r="3" fill="var(--accent-primary)"/>' +
          '</g>' +
          '<line x1="74" y1="62" x2="104" y2="62" class="pv-ll-arrow" marker-end="url(#ll-head)"/>' +
          '<g>' +
            '<rect x="108" y="46" width="60" height="32" rx="7" class="pv-node pv-ll-pulse-2"/>' +
            '<line x1="144" y1="46" x2="144" y2="78" stroke="var(--preview-edge)" stroke-width="1.5"/>' +
            '<text x="126" y="62" class="pv-text">20</text>' +
            '<circle cx="156" cy="62" r="3" fill="var(--accent-primary)"/>' +
          '</g>' +
          '<line x1="168" y1="62" x2="198" y2="62" class="pv-ll-arrow" marker-end="url(#ll-head)"/>' +
          '<g>' +
            '<rect x="202" y="46" width="60" height="32" rx="7" class="pv-node pv-ll-pulse-3"/>' +
            '<line x1="238" y1="46" x2="238" y2="78" stroke="var(--preview-edge)" stroke-width="1.5"/>' +
            '<text x="220" y="62" class="pv-text">30</text>' +
            '<circle cx="250" cy="62" r="3" fill="var(--accent-primary)"/>' +
          '</g>' +
          '<line x1="262" y1="62" x2="282" y2="62" class="pv-ll-arrow" marker-end="url(#ll-head)"/>' +
          '<text x="301" y="62" class="pv-subtext" text-anchor="middle">NULL</text>' +
          '<text x="160" y="106" class="pv-subtext" text-anchor="middle">node-&gt;next pointer traversal</text>' +
        '</svg>'
      );
    },

    'sparse-matrix': function () {
      return (
        '<div class="pv-sparse-wrap" aria-hidden="true">' +
          '<div class="pv-dense-3x3">' +
            '<span class="pv-m-cell">0</span><span class="pv-m-cell is-nz">8</span><span class="pv-m-cell">0</span>' +
            '<span class="pv-m-cell is-nz d2">5</span><span class="pv-m-cell">0</span><span class="pv-m-cell">0</span>' +
            '<span class="pv-m-cell">0</span><span class="pv-m-cell">0</span><span class="pv-m-cell is-nz d3">4</span>' +
          '</div>' +
          '<span class="pv-transfer-arrow">→</span>' +
          '<div class="pv-triplet-mini">' +
            '<div class="pv-triplet-row">[3, 3, 3]</div>' +
            '<div class="pv-triplet-row is-active">(0, 1, 8)</div>' +
            '<div class="pv-triplet-row is-active d2">(1, 0, 5)</div>' +
            '<div class="pv-triplet-row is-active d3">(2, 2, 4)</div>' +
          '</div>' +
        '</div>'
      );
    },

    'binary-tree': function () {
      return (
        '<svg viewBox="0 0 280 124" aria-hidden="true">' +
          '<line x1="140" y1="24" x2="84" y2="62" class="pv-edge"/>' +
          '<line x1="140" y1="24" x2="196" y2="62" class="pv-edge"/>' +
          '<line x1="84" y1="62" x2="52" y2="100" class="pv-edge"/>' +
          '<line x1="84" y1="62" x2="114" y2="100" class="pv-edge"/>' +
          '<line x1="196" y1="62" x2="168" y2="100" class="pv-edge"/>' +
          '<line x1="196" y1="62" x2="228" y2="100" class="pv-edge"/>' +
          '<line x1="140" y1="24" x2="84" y2="62" class="pv-bt-edge"/>' +
          '<line x1="140" y1="24" x2="196" y2="62" class="pv-bt-edge d2"/>' +
          '<line x1="84" y1="62" x2="52" y2="100" class="pv-bt-edge d3"/>' +
          '<line x1="196" y1="62" x2="228" y2="100" class="pv-bt-edge d3"/>' +
          '<circle cx="140" cy="24" r="14" class="pv-node"/><text x="140" y="24" class="pv-text">1</text>' +
          '<circle cx="84" cy="62" r="13" class="pv-node"/><text x="84" y="62" class="pv-text">2</text>' +
          '<circle cx="196" cy="62" r="13" class="pv-node"/><text x="196" y="62" class="pv-text">3</text>' +
          '<circle cx="52" cy="100" r="12" class="pv-node"/><text x="52" y="100" class="pv-text">4</text>' +
          '<circle cx="114" cy="100" r="12" class="pv-node"/><text x="114" y="100" class="pv-text">5</text>' +
          '<circle cx="168" cy="100" r="12" class="pv-node"/><text x="168" y="100" class="pv-text">6</text>' +
          '<circle cx="228" cy="100" r="12" class="pv-node"/><text x="228" y="100" class="pv-text">7</text>' +
        '</svg>'
      );
    },

    'binary-search-tree': function () {
      return (
        '<svg viewBox="0 0 280 124" aria-hidden="true">' +
          '<text x="228" y="18" class="pv-subtext" text-anchor="middle">Find: 40</text>' +
          '<line x1="140" y1="24" x2="84" y2="62" class="pv-edge"/>' +
          '<line x1="140" y1="24" x2="196" y2="62" class="pv-edge"/>' +
          '<line x1="84" y1="62" x2="52" y2="100" class="pv-edge"/>' +
          '<line x1="84" y1="62" x2="116" y2="100" class="pv-edge"/>' +
          '<line x1="196" y1="62" x2="228" y2="100" class="pv-edge"/>' +
          '<circle cx="140" cy="24" r="14" class="pv-node pv-bst-step-1"/><text x="140" y="24" class="pv-text">50</text>' +
          '<circle cx="84" cy="62" r="13" class="pv-node pv-bst-step-2"/><text x="84" y="62" class="pv-text">30</text>' +
          '<circle cx="196" cy="62" r="13" class="pv-node"/><text x="196" y="62" class="pv-text">70</text>' +
          '<circle cx="52" cy="100" r="12" class="pv-node"/><text x="52" y="100" class="pv-text">20</text>' +
          '<circle cx="116" cy="100" r="12" class="pv-node pv-bst-step-3"/><text x="116" y="100" class="pv-text">40</text>' +
          '<circle cx="228" cy="100" r="12" class="pv-node"/><text x="228" y="100" class="pv-text">80</text>' +
        '</svg>'
      );
    },

    'avl-tree': function () {
      return (
        '<svg viewBox="0 0 280 124" aria-hidden="true">' +
          '<g class="pv-avl-unbalanced">' +
            '<text x="56" y="20" class="pv-subtext" text-anchor="middle">BF = -2</text>' +
            '<text x="56" y="32" class="pv-subtext" text-anchor="middle">RR Rotate</text>' +
            '<line x1="120" y1="24" x2="152" y2="60" class="pv-edge"/>' +
            '<line x1="152" y1="60" x2="184" y2="96" class="pv-edge"/>' +
            '<circle cx="120" cy="24" r="13" class="pv-node" style="stroke:#d97706"/><text x="120" y="24" class="pv-text">10</text>' +
            '<circle cx="152" cy="60" r="13" class="pv-node"/><text x="152" y="60" class="pv-text">20</text>' +
            '<circle cx="184" cy="96" r="13" class="pv-node"/><text x="184" y="96" class="pv-text">30</text>' +
          '</g>' +
          '<g class="pv-avl-balanced">' +
            '<text x="56" y="20" class="pv-subtext" text-anchor="middle">Balanced</text>' +
            '<text x="56" y="32" class="pv-subtext" text-anchor="middle">BF = 0</text>' +
            '<line x1="145" y1="30" x2="104" y2="86" class="pv-edge"/>' +
            '<line x1="145" y1="30" x2="186" y2="86" class="pv-edge"/>' +
            '<circle cx="145" cy="30" r="14" class="pv-node" style="stroke:#059669"/><text x="145" y="30" class="pv-text">20</text>' +
            '<circle cx="104" cy="86" r="13" class="pv-node"/><text x="104" y="86" class="pv-text">10</text>' +
            '<circle cx="186" cy="86" r="13" class="pv-node"/><text x="186" y="86" class="pv-text">30</text>' +
          '</g>' +
        '</svg>'
      );
    },

    'bst-traversal': function () {
      return (
        '<svg viewBox="0 0 280 124" aria-hidden="true">' +
          '<text x="228" y="18" class="pv-subtext" text-anchor="middle">Inorder</text>' +
          '<line x1="140" y1="24" x2="86" y2="62" class="pv-edge"/>' +
          '<line x1="140" y1="24" x2="194" y2="62" class="pv-edge"/>' +
          '<line x1="86" y1="62" x2="54" y2="100" class="pv-edge"/>' +
          '<line x1="86" y1="62" x2="118" y2="100" class="pv-edge"/>' +
          '<circle cx="54" cy="100" r="12" class="pv-node pv-trav-1"/><text x="54" y="100" class="pv-text">15</text>' +
          '<circle cx="86" cy="62" r="13" class="pv-node pv-trav-2"/><text x="86" y="62" class="pv-text">30</text>' +
          '<circle cx="118" cy="100" r="12" class="pv-node pv-trav-3"/><text x="118" y="100" class="pv-text">40</text>' +
          '<circle cx="140" cy="24" r="14" class="pv-node pv-trav-4"/><text x="140" y="24" class="pv-text">50</text>' +
          '<circle cx="194" cy="62" r="13" class="pv-node pv-trav-5"/><text x="194" y="62" class="pv-text">70</text>' +
        '</svg>'
      );
    },

    'stack': function () {
      return (
        '<div class="pv-stack-stage" aria-hidden="true">' +
          '<div class="pv-stack-well">' +
            '<div class="pv-stack-item">10</div>' +
            '<div class="pv-stack-item">20</div>' +
            '<div class="pv-stack-item is-moving">30</div>' +
          '</div>' +
          '<div class="pv-stack-meta">' +
            '<span><strong>LIFO</strong></span>' +
            '<span>push(30)</span>' +
            '<span>pop() → 30</span>' +
            '<span>top = 2</span>' +
          '</div>' +
        '</div>'
      );
    },

    'queue': function () {
      return (
        '<div class="pv-queue-stage" aria-hidden="true">' +
          '<div class="pv-queue-labels">' +
            '<span>FRONT (Dequeue)</span>' +
            '<span>REAR (Enqueue)</span>' +
          '</div>' +
          '<div class="pv-queue-track">' +
            '<div class="pv-q-block is-leave">10</div>' +
            '<div class="pv-q-block">20</div>' +
            '<div class="pv-q-block">30</div>' +
            '<div class="pv-q-block is-enter">40</div>' +
          '</div>' +
        '</div>'
      );
    },

    'tower-of-hanoi': function () {
      return (
        '<svg viewBox="0 0 280 124" aria-hidden="true">' +
          '<rect x="24" y="106" width="232" height="7" rx="3" fill="var(--border-strong)"/>' +
          '<rect x="58" y="42" width="6" height="64" rx="3" fill="var(--preview-edge)"/>' +
          '<rect x="137" y="42" width="6" height="64" rx="3" fill="var(--preview-edge)"/>' +
          '<rect x="216" y="42" width="6" height="64" rx="3" fill="var(--preview-edge)"/>' +
          '<text x="61" y="121" class="pv-subtext" text-anchor="middle">A</text>' +
          '<text x="140" y="121" class="pv-subtext" text-anchor="middle">B</text>' +
          '<text x="219" y="121" class="pv-subtext" text-anchor="middle">C</text>' +
          '<rect x="33" y="92" width="56" height="12" rx="5" fill="#2563eb"/>' +
          '<rect x="39" y="78" width="44" height="12" rx="5" fill="#0d9488" class="pv-hanoi-disk-mid"/>' +
          '<rect x="45" y="64" width="32" height="12" rx="5" fill="#d97706" class="pv-hanoi-disk-top"/>' +
        '</svg>'
      );
    }
  };

  NS.renderPreview = function (moduleId) {
    var fn = PREVIEWS[moduleId];
    return fn ? fn() : '';
  };
})(window);
