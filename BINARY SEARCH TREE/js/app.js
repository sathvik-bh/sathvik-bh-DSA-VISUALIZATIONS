/**
 * app.js
 * Main application controller wiring the BST engine, traversal engine,
 * 2D/3D renderer, animation controller, panels, C code viewer, memory inspector,
 * analytics dashboard, JSON/PNG/SVG/C exports, keyboard shortcuts, and all tabs.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function downloadTextFile(filename, content, mimeType) {
        var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function App() {
        this.tree = new NS.BSTree();
        this.tree.loadDefault(true);

        this.currentAlgo = 'inorder_recursive';
        this.activeTab = 'explorer';
        this.selectedNode = null;
        this.isDestructionDemo = false;
        this.destructionTree = null;
        this.codeViewMode = 'c'; // 'c' | 'pseudo'
        this.groupLevelOrder = false;

        this.mainRenderer = null;
        this.anim = null;
        this.recursionPanel = null;
        this.dsPanel = null;
        this.fourWayStudio = null;
        this.comparisonLabs = null;
        this.morrisStudio = null;
        this.reconStudio = null;
        this.challengeArena = null;
        this.presentationMode = null;
    }

    App.prototype.init = function () {
        this._initComponents();
        this._bindHeaderAndTabs();
        this._bindTreeControls();
        this._bindTraversalAndPlayback();
        this._bindExportsAndToggles();
        this._bindKeyboardShortcuts();

        this._populateExamples();
        this._populateAlgorithmSelect();
        this._renderHistory();
        this._refreshAllViews(true);
    };

    App.prototype._initComponents = function () {
        var self = this;

        var mainSvg = document.getElementById('main-tree-svg');
        this.mainRenderer = new NS.TreeRenderer(mainSvg, {
            mode3D: true,
            interactive: true,
            nodeRadius: 24,
            xSpacing: 76,
            ySpacing: 92,
            padding: 64,
            onNodeClick: function (nodeInfo) {
                self._handleExplorerNodeClick(nodeInfo);
            }
        });

        this.anim = new NS.AnimationController({
            baseDelayMs: 740,
            onUpdate: function (snap, idx, total) {
                self._onAnimationStep(snap, idx, total);
            },
            onPlayStateChange: function (playing) {
                var playBtn = document.getElementById('anim-play-btn');
                if (playBtn) playBtn.textContent = playing ? 'Pause' : 'Play';
                self._syncMutationLock();
            },
            onComplete: function () {
                self._syncMutationLock();
            }
        });

        this.recursionPanel = new NS.RecursionStackPanel(document.getElementById('recursion-stack-body'));
        this.dsPanel = new NS.StackQueuePanel(document.getElementById('stack-queue-body'));

        this.fourWayStudio = new NS.FourWayStudio(document.getElementById('tab-comparison'));
        this.comparisonLabs = new NS.ComparisonLabs(document.getElementById('tab-comparison'));
        this.morrisStudio = new NS.MorrisStudio(document.getElementById('tab-morris'));
        this.reconStudio = new NS.ReconstructionStudio(document.getElementById('tab-reconstruction'), function (newRoot) {
            self._applyReconstructedRoot(newRoot);
        });
        this.challengeArena = new NS.ChallengeArena(document.getElementById('tab-challenge'));
        this.presentationMode = new NS.PresentationMode(document.getElementById('presentation-overlay'));
    };

    App.prototype._bindHeaderAndTabs = function () {
        var self = this;

        // Tab Switching
        document.querySelectorAll('[data-tab-target]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                self.switchTab(btn.getAttribute('data-tab-target'));
            });
        });

        // Theme Toggle (Light projector-friendly by default)
        var themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) {
            themeBtn.addEventListener('click', function () {
                var html = document.documentElement;
                var isDark = html.getAttribute('data-theme') === 'dark';
                html.setAttribute('data-theme', isDark ? 'light' : 'dark');
                themeBtn.textContent = isDark ? 'Dark Theme' : 'Light Theme';
            });
        }

        // 2D / 3D Visual Mode Toggle
        var mode3DBtn = document.getElementById('mode-3d-toggle');
        if (mode3DBtn) {
            mode3DBtn.addEventListener('click', function () {
                var next3D = !self.mainRenderer.options.mode3D;
                self.mainRenderer.setOption('mode3D', next3D);
                self.fourWayStudio.setMode3D(next3D);
                self.morrisStudio.setMode3D(next3D);
                mode3DBtn.textContent = next3D ? '3D Spheres: ON' : '2D Flat Mode';
                mode3DBtn.setAttribute('aria-pressed', String(next3D));
            });
        }

        // College Presentation Mode
        var presBtn = document.getElementById('open-presentation-btn');
        if (presBtn) {
            presBtn.addEventListener('click', function () {
                self.anim.pause();
                self.presentationMode.open();
            });
        }
    };

    App.prototype.switchTab = function (tabId) {
        this.activeTab = tabId;
        this.anim.pause();

        document.querySelectorAll('[data-tab-target]').forEach(function (btn) {
            var active = btn.getAttribute('data-tab-target') === tabId;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.bst-tab-panel').forEach(function (panel) {
            panel.classList.toggle('is-active', panel.id === 'tab-' + tabId);
        });

        if (tabId === 'explorer') {
            this.mainRenderer.fitToScreen();
        } else if (tabId === 'comparison') {
            this.fourWayStudio.mount(this.tree.root);
            this.comparisonLabs.renderRecursiveVsIterative(this.tree.root);
            this.comparisonLabs.mountInorderVsReverse(this.tree.root);
            var shapeAlgoSel = document.getElementById('shape-algo-select');
            this.comparisonLabs.mountBalancedVsSkewed(shapeAlgoSel ? shapeAlgoSel.value : 'inorder_recursive');
        } else if (tabId === 'morris') {
            this.morrisStudio.mount(this.tree.root);
        } else if (tabId === 'reconstruction') {
            this.reconStudio.mount();
        } else if (tabId === 'complexity') {
            NS.ComplexityDashboard.render(document.getElementById('tab-complexity'));
            var self = this;
            NS.LearningAcademy.render(document.getElementById('learning-academy-body'), function (algoId) {
                self.currentAlgo = algoId;
                var sel = document.getElementById('algo-select');
                if (sel) sel.value = algoId;
                self.switchTab('explorer');
                self._rebuildTraversalTrace(true);
            });
        } else if (tabId === 'challenge') {
            this.challengeArena.mount();
        }
    };

    App.prototype._bindTreeControls = function () {
        var self = this;

        // Insert single or comma-separated values
        var insertForm = document.getElementById('insert-form');
        var insertInput = document.getElementById('insert-input');
        if (insertForm && insertInput) {
            insertForm.addEventListener('submit', function (e) {
                e.preventDefault();
                if (!self._ensureTreeEditable()) return;
                var raw = insertInput.value.trim();
                if (!raw) {
                    self._showToast('Enter one or more comma-separated integers to insert.', 'err');
                    return;
                }
                if (/[\s,;]+/.test(raw)) {
                    var res = self.tree.insertMany(raw, true);
                    if (res.inserted.length > 0 && res.rejected.length === 0) {
                        self._showToast('Inserted ' + res.inserted.length + ' value(s): ' + res.inserted.join(', '), 'ok');
                    } else if (res.inserted.length > 0) {
                        self._showToast('Inserted [' + res.inserted.join(', ') + ']. Rejected: ' + res.rejected[0].reason, 'warn');
                    } else {
                        self._showToast(res.error || 'Insert failed.', 'err');
                    }
                } else {
                    var single = self.tree.insert(raw, true);
                    if (single.ok) {
                        self._showToast(single.message, 'ok');
                    } else {
                        self._showToast(single.error, 'err');
                    }
                }
                insertInput.value = '';
                self._onTreeMutated();
            });
        }

        // Delete value
        var deleteBtn = document.getElementById('delete-btn');
        var deleteInput = document.getElementById('delete-input');
        if (deleteBtn && deleteInput) {
            deleteBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                var val = deleteInput.value.trim();
                if (!val && self.selectedNode) val = String(self.selectedNode.data);
                if (!val) {
                    self._showToast('Enter a key or click a node on the canvas to delete.', 'err');
                    return;
                }
                var res = self.tree.delete(val, true);
                if (res.ok) {
                    self.selectedNode = null;
                    self.mainRenderer.setSelectedNode(null);
                    deleteInput.value = '';
                    self._showToast(res.message, 'ok');
                    self._onTreeMutated();
                } else {
                    self._showToast(res.error, 'err');
                }
            });
        }

        // Generate Random / Balanced / Left-Skewed / Right-Skewed BST
        var genBtn = document.getElementById('generate-btn');
        if (genBtn) {
            genBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                var shape = document.getElementById('gen-shape').value;
                var count = parseInt(document.getElementById('gen-count').value, 10);
                var minV = parseInt(document.getElementById('gen-min').value, 10);
                var maxV = parseInt(document.getElementById('gen-max').value, 10);
                var res = self.tree.generate(shape, count, minV, maxV);
                if (res.ok) {
                    self._showToast('Generated ' + shape + ' BST with ' + count + ' unique keys.', 'ok');
                    self._onTreeMutated();
                } else {
                    self._showToast(res.error, 'err');
                }
            });
        }

        // Load Predefined Example
        var exSel = document.getElementById('example-select');
        var exBtn = document.getElementById('load-example-btn');
        if (exBtn && exSel) {
            exBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                var found = NS.PREDEFINED_EXAMPLES.find(function (x) { return x.id === exSel.value; });
                if (found) {
                    self.tree.loadSequence(found.values, 'Example: ' + found.name, true);
                    self._showToast('Loaded "' + found.name + '".', 'ok');
                    self._onTreeMutated();
                }
            });
        }

        // Clear & Reset Default
        var clearBtn = document.getElementById('clear-tree-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                self.tree.clear(true);
                self.selectedNode = null;
                self.mainRenderer.setSelectedNode(null);
                self._showToast('Tree cleared (empty BST).', 'ok');
                self._onTreeMutated();
            });
        }

        var resetDefaultBtn = document.getElementById('reset-default-btn');
        if (resetDefaultBtn) {
            resetDefaultBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                self.tree.loadDefault(true);
                self.selectedNode = null;
                self.mainRenderer.setSelectedNode(null);
                self._showToast('Restored default 7-node BST (50, 30, 70, 20, 40, 60, 80).', 'ok');
                self._onTreeMutated();
            });
        }

        // Undo & Redo
        var undoBtn = document.getElementById('undo-btn');
        if (undoBtn) {
            undoBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                var res = self.tree.undo();
                if (res.ok) {
                    self._showToast('Undid to: ' + res.label, 'ok');
                    self._onTreeMutated();
                }
            });
        }
        var redoBtn = document.getElementById('redo-btn');
        if (redoBtn) {
            redoBtn.addEventListener('click', function () {
                if (!self._ensureTreeEditable()) return;
                var res = self.tree.redo();
                if (res.ok) {
                    self._showToast('Redid: ' + res.label, 'ok');
                    self._onTreeMutated();
                }
            });
        }

        // Canvas Viewport Controls
        document.getElementById('zoom-in-btn').addEventListener('click', function () { self.mainRenderer.zoomIn(); });
        document.getElementById('zoom-out-btn').addEventListener('click', function () { self.mainRenderer.zoomOut(); });
        document.getElementById('fit-view-btn').addEventListener('click', function () { self.mainRenderer.fitToScreen(); });
        document.getElementById('reset-view-btn').addEventListener('click', function () { self.mainRenderer.resetView(); });

        var fsBtn = document.getElementById('fullscreen-canvas-btn');
        if (fsBtn) {
            fsBtn.addEventListener('click', function () {
                var stage = document.getElementById('explorer-stage');
                if (!stage) return;
                if (document.fullscreenElement) {
                    document.exitFullscreen().catch(function () {});
                } else if (stage.requestFullscreen) {
                    stage.requestFullscreen().catch(function () {});
                } else {
                    stage.classList.toggle('is-css-fullscreen');
                }
                setTimeout(function () { self.mainRenderer.fitToScreen(); }, 180);
            });
        }
    };

    App.prototype._bindTraversalAndPlayback = function () {
        var self = this;

        var algoSel = document.getElementById('algo-select');
        if (algoSel) {
            algoSel.addEventListener('change', function () {
                self.currentAlgo = algoSel.value;
                self.isDestructionDemo = (self.currentAlgo === 'tree_destruction');
                self._toggleRangeControls();
                self._rebuildTraversalTrace(true);
            });
        }

        // Range controls
        var applyRangeBtn = document.getElementById('apply-range-btn');
        if (applyRangeBtn) {
            applyRangeBtn.addEventListener('click', function () {
                self._rebuildTraversalTrace(true);
            });
        }

        // Level-order grouping toggle
        var groupLevelChk = document.getElementById('group-levels-toggle');
        if (groupLevelChk) {
            groupLevelChk.addEventListener('change', function () {
                self.groupLevelOrder = groupLevelChk.checked;
                self._renderOutputPanel(self.anim.getCurrentSnapshot());
            });
        }

        // Special Tree Destruction demo button (runs safely on cloned BST!)
        var destroyDemoBtn = document.getElementById('destruction-demo-btn');
        if (destroyDemoBtn) {
            destroyDemoBtn.addEventListener('click', function () {
                self.currentAlgo = 'tree_destruction';
                if (algoSel) algoSel.value = 'tree_destruction';
                self.isDestructionDemo = true;
                self._toggleRangeControls();
                self._rebuildTraversalTrace(true);
                self.anim.play();
                self._showToast('Running Postorder Tree Destruction on an isolated BST copy — your original BST remains safe!', 'ok');
            });
        }

        // Playback Controls
        document.getElementById('anim-play-btn').addEventListener('click', function () { self.anim.togglePlay(); });
        document.getElementById('anim-prev-btn').addEventListener('click', function () { self.anim.prev(); });
        document.getElementById('anim-next-btn').addEventListener('click', function () { self.anim.next(); });
        document.getElementById('anim-restart-btn').addEventListener('click', function () { self.anim.restart(); self._syncMutationLock(); });
        document.getElementById('anim-finish-btn').addEventListener('click', function () { self.anim.finish(); self._syncMutationLock(); });
        document.getElementById('anim-reset-btn').addEventListener('click', function () {
            self.anim.restart();
            self._syncMutationLock();
            self._showToast('Traversal reset to initial step — BST editing unlocked.', 'ok');
        });

        var speedSel = document.getElementById('anim-speed-select');
        if (speedSel) {
            speedSel.addEventListener('change', function () {
                self.anim.setSpeed(speedSel.value);
            });
        }

        var scrubber = document.getElementById('anim-scrubber');
        if (scrubber) {
            scrubber.addEventListener('input', function () {
                self.anim.seek(scrubber.value);
                self._syncMutationLock();
            });
        }

        // Output panel toggles & actions
        document.getElementById('toggle-badges-chk').addEventListener('change', function (e) {
            self.mainRenderer.setOption('showVisitationNumbers', e.target.checked);
        });
        document.getElementById('toggle-paths-chk').addEventListener('change', function (e) {
            self.mainRenderer.setOption('showTraversalPaths', e.target.checked);
        });
        document.getElementById('toggle-completed-chk').addEventListener('change', function (e) {
            self.mainRenderer.setOption('showCompletedHighlights', e.target.checked);
        });
        document.getElementById('toggle-addr-chk').addEventListener('change', function (e) {
            self.mainRenderer.setOption('showAddresses', e.target.checked);
        });

        document.getElementById('copy-output-btn').addEventListener('click', function () {
            var snap = self.anim.getCurrentSnapshot();
            var txt = snap ? snap.output.map(function (o) { return o.value; }).join(', ') : '';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(function () {
                    self._showToast('Copied traversal output: [' + txt + ']', 'ok');
                });
            }
        });
        document.getElementById('clear-output-btn').addEventListener('click', function () {
            self.anim.restart();
            self._syncMutationLock();
        });
        document.getElementById('export-output-btn').addEventListener('click', function () {
            var snap = self.anim.getCurrentSnapshot();
            var vals = snap ? snap.output.map(function (o) { return o.value; }) : [];
            downloadTextFile('bst-' + self.currentAlgo + '-output.json', JSON.stringify({
                algorithm: self.currentAlgo,
                insertionOrder: self.tree.insertionOrder,
                output: vals
            }, null, 2), 'application/json');
        });

        // C Code vs Pseudocode toggle + Copy + Download
        document.getElementById('code-view-c').addEventListener('click', function () {
            self.codeViewMode = 'c';
            self._renderCodePanel(self.anim.getCurrentSnapshot());
        });
        document.getElementById('code-view-pseudo').addEventListener('click', function () {
            self.codeViewMode = 'pseudo';
            self._renderCodePanel(self.anim.getCurrentSnapshot());
        });
        document.getElementById('copy-code-btn').addEventListener('click', function () {
            var entry = NS.CCodeLibrary.ALGORITHMS[self.currentAlgo];
            if (entry && navigator.clipboard) {
                var full = NS.CCodeLibrary.NODE_STRUCT_LINES.join('\n') + '\n\n' + entry.lines.join('\n');
                navigator.clipboard.writeText(full).then(function () {
                    self._showToast('Copied C implementation for ' + entry.title + '.', 'ok');
                });
            }
        });
        document.getElementById('download-code-btn').addEventListener('click', function () {
            var prog = NS.CCodeLibrary.generateCompleteCProgram(self.tree.insertionOrder);
            downloadTextFile('bst_traversals.c', prog, 'text/x-c');
            self._showToast('Downloaded complete compilable C program (bst_traversals.c).', 'ok');
        });

        // Panel visibility toggles
        document.querySelectorAll('[data-toggle-panel]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var target = document.getElementById(btn.getAttribute('data-toggle-panel'));
                if (!target) return;
                var hidden = target.classList.toggle('is-hidden');
                btn.classList.toggle('is-active', !hidden);
            });
        });

        // 4-Way Studio Controls
        var fwPlay = document.getElementById('fourway-play-btn');
        if (fwPlay) fwPlay.addEventListener('click', function () {
            if (self.fourWayStudio.isPlaying) self.fourWayStudio.pause();
            else self.fourWayStudio.play();
        });
        var fwPrev = document.getElementById('fourway-prev-btn');
        if (fwPrev) fwPrev.addEventListener('click', function () { self.fourWayStudio.prevStep(); });
        var fwNext = document.getElementById('fourway-next-btn');
        if (fwNext) fwNext.addEventListener('click', function () { self.fourWayStudio.nextStep(); });
        var fwRestart = document.getElementById('fourway-restart-btn');
        if (fwRestart) fwRestart.addEventListener('click', function () { self.fourWayStudio.restart(); });
        var fwSpeed = document.getElementById('fourway-speed-select');
        if (fwSpeed) fwSpeed.addEventListener('change', function () { self.fourWayStudio.setSpeed(fwSpeed.value); });
        var fwFs = document.getElementById('fourway-fullscreen-btn');
        if (fwFs) fwFs.addEventListener('click', function () {
            var wrap = document.getElementById('fourway-stage');
            if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
            else if (wrap && wrap.requestFullscreen) wrap.requestFullscreen().catch(function () {});
        });
        document.querySelectorAll('[data-fourway-expand]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                self.fourWayStudio.toggleExpand(btn.getAttribute('data-fourway-expand'));
            });
        });

        // Balanced vs Skewed algorithm selector
        var shapeAlgoSel = document.getElementById('shape-algo-select');
        if (shapeAlgoSel) {
            shapeAlgoSel.addEventListener('change', function () {
                self.comparisonLabs.mountBalancedVsSkewed(shapeAlgoSel.value);
            });
        }

        // Morris Studio controls
        var morrisModeSel = document.getElementById('morris-mode-select');
        if (morrisModeSel) morrisModeSel.addEventListener('change', function () { self.morrisStudio.setMode(morrisModeSel.value); });
        var morrisPlay = document.getElementById('morris-play-btn');
        if (morrisPlay) morrisPlay.addEventListener('click', function () { self.morrisStudio.anim.togglePlay(); });
        var morrisPrev = document.getElementById('morris-prev-btn');
        if (morrisPrev) morrisPrev.addEventListener('click', function () { self.morrisStudio.anim.prev(); });
        var morrisNext = document.getElementById('morris-next-btn');
        if (morrisNext) morrisNext.addEventListener('click', function () { self.morrisStudio.anim.next(); });
        var morrisRestart = document.getElementById('morris-restart-btn');
        if (morrisRestart) morrisRestart.addEventListener('click', function () { self.morrisStudio.anim.restart(); });
        var morrisScrub = document.getElementById('morris-scrubber');
        if (morrisScrub) morrisScrub.addEventListener('input', function () { self.morrisStudio.anim.seek(morrisScrub.value); });
    };

    App.prototype._bindExportsAndToggles = function () {
        var self = this;

        document.getElementById('export-svg-btn').addEventListener('click', function () {
            self.mainRenderer.exportSVG('bst-visualization.svg');
            self._showToast('Exported crisp vector SVG.', 'ok');
        });
        document.getElementById('export-png-btn').addEventListener('click', function () {
            self.mainRenderer.exportPNG('bst-visualization.png');
            self._showToast('Exported high-resolution PNG.', 'ok');
        });
        document.getElementById('export-json-btn').addEventListener('click', function () {
            var json = JSON.stringify(self.tree.exportJSON(), null, 2);
            downloadTextFile('bst-data.json', json, 'application/json');
            self._showToast('Exported BST structure as JSON.', 'ok');
        });

        var importInput = document.getElementById('import-json-file');
        document.getElementById('import-json-btn').addEventListener('click', function () {
            if (!self._ensureTreeEditable()) return;
            if (importInput) importInput.click();
        });
        if (importInput) {
            importInput.addEventListener('change', function (e) {
                var file = e.target.files && e.target.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = function (ev) {
                    var res = self.tree.importJSON(ev.target.result, true);
                    if (res.ok) {
                        self._showToast('Imported valid BST with ' + res.count + ' node(s).', 'ok');
                        self._onTreeMutated();
                    } else {
                        self._showToast(res.error, 'err');
                    }
                    importInput.value = '';
                };
                reader.readAsText(file);
            });
        }
    };

    App.prototype._bindKeyboardShortcuts = function () {
        var self = this;
        document.addEventListener('keydown', function (e) {
            if (self.presentationMode && self.presentationMode.isOpen) return;
            var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

            if (self.activeTab === 'explorer') {
                if (e.code === 'Space') {
                    e.preventDefault();
                    self.anim.togglePlay();
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    self.anim.next();
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    self.anim.prev();
                } else if (e.key === 'r' || e.key === 'R') {
                    self.anim.restart();
                    self._syncMutationLock();
                } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                    e.preventDefault();
                    if (self._ensureTreeEditable() && self.tree.undo().ok) self._onTreeMutated();
                } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
                    e.preventDefault();
                    if (self._ensureTreeEditable() && self.tree.redo().ok) self._onTreeMutated();
                }
            }
        });
    };

    App.prototype._populateExamples = function () {
        var sel = document.getElementById('example-select');
        if (!sel) return;
        sel.innerHTML = NS.PREDEFINED_EXAMPLES.map(function (ex) {
            return '<option value="' + escapeHtml(ex.id) + '">' + escapeHtml(ex.name) + '</option>';
        }).join('');
    };

    App.prototype._populateAlgorithmSelect = function () {
        var sel = document.getElementById('algo-select');
        if (!sel) return;
        var groups = {};
        NS.TraversalEngine.CATALOG.forEach(function (item) {
            if (!groups[item.category]) groups[item.category] = [];
            groups[item.category].push(item);
        });
        sel.innerHTML = Object.keys(groups).map(function (cat) {
            return '<optgroup label="' + escapeHtml(cat) + '">' +
                groups[cat].map(function (it) {
                    return '<option value="' + escapeHtml(it.id) + '">' + escapeHtml(it.name) + '</option>';
                }).join('') +
                '</optgroup>';
        }).join('');
        sel.value = this.currentAlgo;
        this._toggleRangeControls();
    };

    App.prototype._toggleRangeControls = function () {
        var box = document.getElementById('range-controls-box');
        if (box) box.style.display = this.currentAlgo === 'range_inorder' ? 'flex' : 'none';
        var lvlOpt = document.getElementById('level-group-opt');
        if (lvlOpt) lvlOpt.style.display = (this.currentAlgo === 'level_order' || this.currentAlgo === 'zigzag' || this.currentAlgo === 'reverse_level_order') ? 'inline-flex' : 'none';
    };

    App.prototype._ensureTreeEditable = function () {
        if (this.anim.isActiveRun()) {
            this._showToast('Traversal animation is currently in progress. Click "Reset" to unlock BST editing.', 'warn');
            return false;
        }
        return true;
    };

    App.prototype._syncMutationLock = function () {
        var locked = this.anim.isActiveRun();
        var ids = ['insert-btn', 'delete-btn', 'generate-btn', 'load-example-btn', 'clear-tree-btn', 'reset-default-btn', 'import-json-btn'];
        ids.forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.disabled = locked;
        });
        var undoBtn = document.getElementById('undo-btn');
        var redoBtn = document.getElementById('redo-btn');
        if (undoBtn) undoBtn.disabled = locked || !this.tree.canUndo();
        if (redoBtn) redoBtn.disabled = locked || !this.tree.canRedo();

        var lockBanner = document.getElementById('mutation-lock-banner');
        if (lockBanner) lockBanner.style.display = locked ? 'flex' : 'none';
    };

    App.prototype._handleExplorerNodeClick = function (nodeInfo) {
        this.selectedNode = nodeInfo;
        this.mainRenderer.setSelectedNode(nodeInfo.id);
        var delInput = document.getElementById('delete-input');
        if (delInput) delInput.value = String(nodeInfo.data);
        var selBadge = document.getElementById('selected-node-badge');
        if (selBadge) {
            selBadge.textContent = 'Selected: ' + nodeInfo.data + ' (' + nodeInfo.addr + ', depth ' + nodeInfo.depth + ')';
        }
    };

    App.prototype._applyReconstructedRoot = function (newRoot) {
        this.anim.reset();
        var seq = [];
        (function pre(n) {
            if (!n) return;
            seq.push(n.data);
            pre(n.left);
            pre(n.right);
        })(newRoot);
        this.tree.loadSequence(seq, 'Applied Reconstructed BST', true);
        this.switchTab('explorer');
        this._onTreeMutated();
        this._showToast('Applied reconstructed BST (' + seq.length + ' nodes) to main Explorer.', 'ok');
    };

    App.prototype._onTreeMutated = function () {
        this._renderHistory();
        this._refreshAllViews(true);
    };

    App.prototype._refreshAllViews = function (resetTrace) {
        this._rebuildTraversalTrace(resetTrace);
        this._renderAnalytics(this.anim.getCurrentSnapshot());
        this._syncMutationLock();
        if (this.activeTab === 'comparison') {
            this.fourWayStudio.mount(this.tree.root);
            this.comparisonLabs.renderRecursiveVsIterative(this.tree.root);
            this.comparisonLabs.mountInorderVsReverse(this.tree.root);
        } else if (this.activeTab === 'morris') {
            this.morrisStudio.mount(this.tree.root);
        }
    };

    App.prototype._rebuildTraversalTrace = function (resetToZero) {
        var rMin = parseInt((document.getElementById('range-min-input') || {}).value, 10);
        var rMax = parseInt((document.getElementById('range-max-input') || {}).value, 10);
        var sourceRoot = this.tree.root;
        if (this.currentAlgo === 'tree_destruction') {
            this.destructionTree = NS.BSTree.cloneSubtree(this.tree.root);
            sourceRoot = this.destructionTree;
        }
        var steps = NS.TraversalEngine.generateTrace(sourceRoot, this.currentAlgo, {
            rangeMin: Number.isNaN(rMin) ? 30 : rMin,
            rangeMax: Number.isNaN(rMax) ? 65 : rMax
        });
        this.anim.loadSteps(steps, resetToZero !== false);
        this.mainRenderer.fitToScreen();
        this._syncMutationLock();
    };

    App.prototype._onAnimationStep = function (snap, idx, total) {
        var activeRoot = this.currentAlgo === 'tree_destruction' && this.destructionTree
            ? this.destructionTree
            : this.tree.root;
        this.mainRenderer.render(activeRoot, snap);

        var stepLbl = document.getElementById('anim-step-counter');
        if (stepLbl) stepLbl.textContent = 'Step ' + (idx + 1) + ' / ' + Math.max(1, total);

        var scrubber = document.getElementById('anim-scrubber');
        if (scrubber) {
            scrubber.max = Math.max(0, total - 1);
            scrubber.value = Math.max(0, idx);
        }

        var pct = total > 1 ? Math.round((idx / (total - 1)) * 100) : 100;
        var pBar = document.getElementById('anim-progress-fill');
        if (pBar) pBar.style.width = pct + '%';

        var explainBox = document.getElementById('step-explanation-text');
        if (explainBox) explainBox.textContent = snap ? snap.explanation : 'Ready.';

        this.recursionPanel.render(snap);
        this.dsPanel.render(snap);
        this._renderCodePanel(snap);
        this._renderMemoryPanel(snap);
        this._renderOutputPanel(snap);
        this._renderAnalytics(snap);
        this._renderEducationalNote();
        this._syncMutationLock();
    };

    App.prototype._renderCodePanel = function (snap) {
        var algoEntry = NS.CCodeLibrary.ALGORITHMS[this.currentAlgo];
        var codeBody = document.getElementById('c-code-body');
        var varBody = document.getElementById('c-variables-body');
        var titleEl = document.getElementById('c-code-title');
        var cxEl = document.getElementById('c-code-complexity');
        var btnC = document.getElementById('code-view-c');
        var btnP = document.getElementById('code-view-pseudo');

        if (btnC) btnC.classList.toggle('is-active', this.codeViewMode === 'c');
        if (btnP) btnP.classList.toggle('is-active', this.codeViewMode === 'pseudo');
        if (!algoEntry || !codeBody) return;

        if (titleEl) titleEl.textContent = algoEntry.title;
        if (cxEl) cxEl.textContent = 'Time: ' + algoEntry.timeComplexity + ' · Aux Space: ' + algoEntry.spaceComplexity;

        if (this.codeViewMode === 'pseudo') {
            codeBody.innerHTML = algoEntry.pseudocode.map(function (line, i) {
                return '<div class="bst-code-line"><span class="bst-ln">' + (i + 1) + '</span><span>' + escapeHtml(line) + '</span></div>';
            }).join('');
        } else {
            var activeLn = snap ? snap.cLine : 1;
            codeBody.innerHTML = algoEntry.lines.map(function (line, i) {
                var ln = i + 1;
                var cls = 'bst-code-line' + (activeLn === ln ? ' is-active' : '');
                return '<div class="' + cls + '"><span class="bst-ln">' + ln + '</span><span>' + NS.CCodeLibrary.highlightCLine(line) + '</span></div>';
            }).join('');
        }

        if (varBody) {
            var vars = snap && snap.variables ? snap.variables : {};
            var keys = Object.keys(vars);
            var callDepth = snap && snap.recursionStack ? snap.recursionStack.length : 0;
            var html = '<span class="bst-var-chip"><strong>Call Depth:</strong> ' + callDepth + '</span>';
            html += keys.map(function (k) {
                return '<span class="bst-var-chip"><strong>' + escapeHtml(k) + ':</strong> ' + escapeHtml(vars[k]) + '</span>';
            }).join('');
            varBody.innerHTML = html;
        }
    };

    App.prototype._renderMemoryPanel = function (snap) {
        var box = document.getElementById('memory-panel-body');
        if (!box) return;
        var nodes = NS.BSTree.collectNodes(this.tree.root);
        var activeNodeId = snap ? snap.currentNodeId : null;
        var ptr = snap && snap.pointerState ? snap.pointerState : null;

        var ptrHeader = ptr
            ? '<div class="bst-ptr-banner">' +
              '<div><strong>curr:</strong> <code>' + escapeHtml(ptr.currentAddr) + '</code> · ' +
              '<strong>left:</strong> <code>' + escapeHtml(ptr.leftAddr) + '</code> · ' +
              '<strong>right:</strong> <code>' + escapeHtml(ptr.rightAddr) + '</code></div>' +
              '<div class="bst-muted-text">' + escapeHtml(ptr.note) + '</div>' +
              '</div>'
            : '';

        if (nodes.length === 0) {
            box.innerHTML = ptrHeader + '<div class="bst-empty-panel">No heap nodes allocated (root == NULL).</div>';
            return;
        }

        var rows = nodes.map(function (n) {
            var isAct = n.id === activeNodeId;
            return (
                '<tr class="' + (isAct ? 'is-active-mem' : '') + '">' +
                '<td><code>' + escapeHtml(n.addr) + '</code></td>' +
                '<td><strong>' + n.data + '</strong></td>' +
                '<td><code>' + escapeHtml(n.leftAddr) + '</code></td>' +
                '<td><code>' + escapeHtml(n.rightAddr) + '</code></td>' +
                '</tr>'
            );
        }).join('');

        box.innerHTML =
            ptrHeader +
            '<div class="bst-mem-disclaimer">Simulated heap addresses for educational pointer tracing (not real browser memory).</div>' +
            '<div class="bst-table-scroll"><table class="bst-table bst-table-compact">' +
            '<thead><tr><th>Addr (sim)</th><th>data</th><th>*left</th><th>*right</th></tr></thead>' +
            '<tbody>' + rows + '</tbody></table></div>';
    };

    App.prototype._renderOutputPanel = function (snap) {
        var seqBox = document.getElementById('output-sequence-box');
        var metaBox = document.getElementById('output-meta-label');
        if (!seqBox) return;

        var out = snap ? snap.output : [];
        if (metaBox) {
            metaBox.textContent = 'Length: ' + out.length + ' / ' + this.tree.getMetrics().totalNodes;
        }

        if (out.length === 0) {
            seqBox.innerHTML = '<span class="bst-muted-text">Output sequence empty — play or step traversal to visit nodes.</span>';
            return;
        }

        if (this.groupLevelOrder && snap && snap.levelGroups && Object.keys(snap.levelGroups).length > 0) {
            var levelsHtml = Object.keys(snap.levelGroups).sort(function (a, b) { return Number(a) - Number(b); }).map(function (lvl) {
                return (
                    '<div class="bst-level-group-row">' +
                    '<span class="bst-lvl-label">Level ' + lvl + ':</span>' +
                    snap.levelGroups[lvl].map(function (v) {
                        return '<span class="bst-out-chip">' + v + '</span>';
                    }).join('') +
                    '</div>'
                );
            }).join('');
            seqBox.innerHTML = levelsHtml;
            return;
        }

        if (this.currentAlgo === 'vertical_order' && snap && snap.verticalGroups && Object.keys(snap.verticalGroups).length > 0) {
            var colsHtml = Object.keys(snap.verticalGroups).sort(function (a, b) { return Number(a) - Number(b); }).map(function (hd) {
                return (
                    '<div class="bst-level-group-row">' +
                    '<span class="bst-lvl-label">HD ' + hd + ':</span>' +
                    snap.verticalGroups[hd].map(function (it) {
                        return '<span class="bst-out-chip">' + it.value + ' <small>(d' + it.depth + ')</small></span>';
                    }).join('') +
                    '</div>'
                );
            }).join('');
            seqBox.innerHTML = '<div class="bst-vertical-cols">' + colsHtml + '</div>';
            return;
        }

        seqBox.innerHTML = out.map(function (item, i) {
            return (
                '<span class="bst-out-chip' + (i === out.length - 1 ? ' is-newest' : '') + '">' +
                '<small class="bst-chip-idx">#' + (i + 1) + '</small> ' +
                escapeHtml(item.value) +
                '</span>'
            );
        }).join('');
    };

    App.prototype._renderAnalytics = function (snap) {
        var tm = this.tree.getMetrics();
        var sm = snap && snap.metrics ? snap.metrics : {};
        var catalogEntry = NS.TraversalEngine.CATALOG.find(function (c) { return c.id === this.currentAlgo; }, this);

        var visited = sm.nodesVisited || 0;
        var remaining = Math.max(0, tm.totalNodes - visited);
        var pct = tm.totalNodes > 0 ? Math.round((visited / tm.totalNodes) * 100) : 100;

        var setTxt = function (id, val) {
            var el = document.getElementById(id);
            if (el) el.textContent = String(val);
        };

        setTxt('stat-total-nodes', tm.totalNodes);
        setTxt('stat-total-edges', tm.totalEdges);
        setTxt('stat-height', tm.height);
        setTxt('stat-levels', tm.levels);
        setTxt('stat-leaves', tm.leafNodes);
        setTxt('stat-internal', tm.internalNodes);
        setTxt('stat-bst-valid', tm.isValidBST ? 'Valid BST' : 'Invalid');

        setTxt('stat-curr-algo', catalogEntry ? catalogEntry.name : this.currentAlgo);
        setTxt('stat-curr-node', snap && snap.pointerState ? snap.pointerState.currentAddr : '—');
        setTxt('stat-visited', visited + ' / ' + tm.totalNodes + ' (' + pct + '%)');
        setTxt('stat-remaining', remaining);

        // Operation-specific counters
        var aux = snap ? snap.auxType : 'none';
        var op1Lbl = document.getElementById('stat-op1-label');
        var op2Lbl = document.getElementById('stat-op2-label');
        var op3Lbl = document.getElementById('stat-op3-label');
        if (aux === 'none') {
            if (op1Lbl) op1Lbl.textContent = 'Function Calls (NULL)';
            setTxt('stat-op1-val', (sm.functionCalls || 0) + ' (' + (sm.nullCalls || 0) + ')');
            if (op2Lbl) op2Lbl.textContent = 'Max Recursion Depth';
            setTxt('stat-op2-val', sm.maxRecursionDepth || 0);
            if (op3Lbl) op3Lbl.textContent = this.currentAlgo === 'range_inorder' ? 'Pruned Nodes' : 'BST Min / Max';
            setTxt('stat-op3-val', this.currentAlgo === 'range_inorder'
                ? (sm.nodesSkipped || 0)
                : (tm.minVal !== null ? tm.minVal + ' / ' + tm.maxVal : '—'));
        } else if (aux === 'queue') {
            if (op1Lbl) op1Lbl.textContent = 'Queue Enqueues';
            setTxt('stat-op1-val', sm.queueEnqueues || 0);
            if (op2Lbl) op2Lbl.textContent = 'Queue Dequeues';
            setTxt('stat-op2-val', sm.queueDequeues || 0);
            if (op3Lbl) op3Lbl.textContent = 'Max Queue Size';
            setTxt('stat-op3-val', sm.maxQueueSize || 0);
        } else if (aux === 'morris') {
            if (op1Lbl) op1Lbl.textContent = 'Threads Created';
            setTxt('stat-op1-val', sm.threadsCreated || 0);
            if (op2Lbl) op2Lbl.textContent = 'Threads Removed';
            setTxt('stat-op2-val', sm.threadsRemoved || 0);
            if (op3Lbl) op3Lbl.textContent = 'Aux Space';
            setTxt('stat-op3-val', 'O(1)');
        } else {
            if (op1Lbl) op1Lbl.textContent = 'Stack Pushes / Pops';
            setTxt('stat-op1-val', (sm.stackPushes || 0) + ' / ' + (sm.stackPops || 0));
            if (op2Lbl) op2Lbl.textContent = 'Max Stack Size';
            setTxt('stat-op2-val', sm.maxStackSize || 0);
            if (op3Lbl) op3Lbl.textContent = aux === 'queue-stack' ? 'Max Queue Size' : 'Recursion Calls';
            setTxt('stat-op3-val', aux === 'queue-stack' ? (sm.maxQueueSize || 0) : '0 (Iterative)');
        }
    };

    App.prototype._renderEducationalNote = function () {
        var box = document.getElementById('algo-insight-banner');
        if (!box) return;
        var notes = {
            inorder_recursive: 'Why Sorted? Because every key in node->left < node->data < every key in node->right, visiting Left -> Root -> Right always yields ascending order! Notice how entering a node differs from visiting it after its left subtree returns.',
            inorder_iterative: 'Iterative Inorder walks down the left spine pushing ancestors onto an explicit stack, pops to visit, and pivots to curr->right — matching recursive output with zero call-stack frames.',
            preorder_recursive: 'Preorder visits Root -> Left -> Right. Because roots precede children, a BST with distinct keys can be uniquely reconstructed from its Preorder sequence alone!',
            preorder_iterative: 'Why push RIGHT child before LEFT child? A stack is LIFO (Last-In, First-Out). Pushing right first puts left on top so left is popped and processed next!',
            postorder_recursive: 'Postorder visits Left -> Right -> Root. Both child subtrees finish before the parent is touched — critical for safely freeing tree nodes.',
            postorder_one_stack: 'Single-stack Postorder tracks lastVisited to distinguish returning from a left child versus returning from a finished right child.',
            postorder_two_stack: 'Two-stack Postorder computes Root -> Right -> Left on Stack 1 and reverses it via Stack 2 to emit Left -> Right -> Root.',
            level_order: 'Level Order (BFS) uses a FIFO Queue to visit level 0, then level 1, etc. Peak queue size equals maximum tree width w.',
            reverse_inorder: 'Reverse Inorder (Right -> Root -> Left) visits the largest keys first, producing strictly descending output in any valid BST.',
            reverse_level_order: 'Reverse Level Order enqueues right before left into a Queue and pushes to a Stack so popping yields bottom-to-top, left-to-right levels.',
            zigzag: 'Zigzag (Spiral) Traversal alternates direction on each level: Level 0 L->R, Level 1 R->L, Level 2 L->R, etc.',
            morris_inorder: 'Morris Inorder achieves O(1) auxiliary algorithm space using temporary predecessor threads (visualization snapshots store history separately). All threads are removed before exit.',
            morris_preorder: 'Morris Preorder visits a node when creating its predecessor thread, rather than when removing it, achieving O(1) space.',
            boundary: 'Boundary Traversal visits Root, Left Boundary (top-down, non-leaf), Leaves (left-to-right), and Reversed Right Boundary (bottom-up, non-leaf) without duplicates.',
            vertical_order: 'Vertical Order assigns HD=0 to root, HD-1 left, HD+1 right, sorting columns by (HD ASC, Depth ASC, Left-to-Right/Key ASC).',
            range_inorder: 'BST-Pruned Range Traversal skips entire subtrees when root <= low or root >= high, running in O(h + k) instead of O(n).',
            tree_destruction: 'Running Postorder Destruction on an isolated BST copy: child nodes are freed strictly before their parent so pointers are never dereferenced after free().'
        };
        box.textContent = notes[this.currentAlgo] || '';
    };

    App.prototype._renderHistory = function () {
        var box = document.getElementById('history-list');
        if (!box) return;
        var hist = this.tree.getHistory();
        if (hist.entries.length === 0) {
            box.innerHTML = '<div class="bst-muted-text">No operations yet.</div>';
            return;
        }
        box.innerHTML = hist.entries.slice().reverse().slice(0, 12).map(function (h) {
            var isCur = h.index === hist.currentIndex;
            return '<div class="bst-history-item' + (isCur ? ' is-current' : '') + '">' +
                '<span>' + escapeHtml(h.label) + '</span>' +
                '<small>' + escapeHtml(h.timestamp) + '</small>' +
                '</div>';
        }).join('');
    };

    App.prototype._showToast = function (message, type) {
        var el = document.getElementById('status-toast');
        if (!el) return;
        el.textContent = message;
        el.className = 'bst-toast is-visible is-' + (type || 'ok');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(function () {
            el.classList.remove('is-visible');
        }, 4200);
    };

    document.addEventListener('DOMContentLoaded', function () {
        var app = new App();
        NS.app = app;
        app.init();
    });
})(typeof window !== 'undefined' ? window : globalThis);
