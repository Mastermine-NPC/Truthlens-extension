window.OverlayManager = {

    results: new Map(),
    activeHost: null,
    activeAnchor: null,
    repositionHandler: null,
    outsideHandler: null,
    keyHandler: null,

    highlightSentences(range, analysisResults) {
        const textNodes = DomUtils.getTextNodesInRange(range.cloneRange());
        if (!textNodes.length) {
            this.clearSelection();
            return;
        }

        const index = this.buildTextIndex(textNodes);
        const piecesByNode = new Map();
        let cursor = 0;

        analysisResults.forEach(result => {
            this.results.set(result.id, result);
            const bounds = this.findResultBounds(index.text, result, cursor);
            if (!bounds) {
                return;
            }
            cursor = bounds.end;
            this.mapBoundsToTextNodes(index.entries, bounds, result).forEach(piece => {
                if (!piecesByNode.has(piece.node)) {
                    piecesByNode.set(piece.node, []);
                }
                piecesByNode.get(piece.node).push(piece);
            });
        });

        piecesByNode.forEach(pieces => {
            pieces.sort((a, b) => b.start - a.start).forEach(piece => this.wrapTextFragment(piece));
        });
        this.clearSelection();
    },

    buildTextIndex(textNodes) {
        let text = "";
        const entries = textNodes.map(item => {
            const absoluteStart = text.length;
            text += item.text;
            return { ...item, absoluteStart, absoluteEnd: text.length };
        });
        return { text, entries };
    },

    findResultBounds(text, result, cursor) {
        const sourceText = `${result.originalText || result.claim || ""}`.trim();
        if (!sourceText) return null;

        const directIndex = text.indexOf(sourceText, cursor);
        if (directIndex >= 0) {
            return { start: directIndex, end: directIndex + sourceText.length };
        }

        const pattern = sourceText.split(/\s+/).filter(Boolean).map(DomUtils.escapeRegex).join("\\s+");
        if (!pattern) return null;
        const match = text.slice(cursor).match(new RegExp(pattern));
        if (!match || match.index === undefined) return null;
        const start = cursor + match.index;
        return { start, end: start + match[0].length };
    },

    mapBoundsToTextNodes(entries, bounds, result) {
        return entries.filter(entry =>
            entry.absoluteStart < bounds.end && entry.absoluteEnd > bounds.start
        ).map(entry => ({
            node: entry.node,
            start: entry.start + Math.max(0, bounds.start - entry.absoluteStart),
            end: entry.start + Math.min(entry.text.length, bounds.end - entry.absoluteStart),
            result
        })).filter(piece => piece.end > piece.start);
    },

    wrapTextFragment({ node, start, end, result }) {
        if (!node.parentNode || start < 0 || end > node.nodeValue.length || end <= start) return;
        if (end < node.nodeValue.length) node.splitText(end);
        const target = start > 0 ? node.splitText(start) : node;
        const wrapper = this.createHighlightSpan(result);
        target.parentNode.insertBefore(wrapper, target);
        wrapper.appendChild(target);
    },

    createHighlightSpan(result) {
        const span = document.createElement("span");
        const palette = result.palette || ColorMapper.getPalette(result.verdict, result.harmRisk);
        const label = result.verdictLabel || ColorMapper.getLabel(result.verdict);
        span.className = "truthlens-highlight";
        span.dataset.truthlensResultId = result.id;
        span.style.setProperty("--truthlens-highlight-bg", palette.background);
        span.style.setProperty("--truthlens-highlight-border", palette.border);
        span.tabIndex = 0;
        span.setAttribute("role", "button");
        span.setAttribute("aria-haspopup", "dialog");
        span.setAttribute("aria-label", `TruthLens: ${label}. Pulsa para ver el análisis.`);
        span.title = `TruthLens: ${label}`;
        span.addEventListener("click", event => {
            event.stopPropagation();
            this.openPopover(span, this.results.get(result.id) || result);
        });
        span.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                this.openPopover(span, this.results.get(result.id) || result);
            }
        });
        return span;
    },

    updateResults(analysisResults) {
        analysisResults.forEach(result => {
            this.results.set(result.id, result);
            document.querySelectorAll(`.truthlens-highlight[data-truthlens-result-id="${CSS.escape(result.id)}"]`)
                .forEach(span => {
                    const palette = result.palette || ColorMapper.getPalette(result.verdict, result.harmRisk);
                    span.style.setProperty("--truthlens-highlight-bg", palette.background);
                    span.style.setProperty("--truthlens-highlight-border", palette.border);
                    span.setAttribute("aria-label", `TruthLens: ${result.verdictLabel}. Pulsa para ver el análisis.`);
                    span.title = `TruthLens: ${result.verdictLabel}`;
                });
        });
    },

    openPopover(anchor, result) {
        this.closePopover(false);
        const host = document.createElement("div");
        host.id = "truthlens-popover-host";
        host.setAttribute("data-truthlens-ui", "true");
        const shadow = host.attachShadow({ mode: "open" });
        shadow.append(this.createPanelStyles(), this.createPanel(result));
        document.documentElement.appendChild(host);

        this.activeHost = host;
        this.activeAnchor = anchor;
        anchor.setAttribute("aria-expanded", "true");
        this.positionPopover();

        this.repositionHandler = () => this.positionPopover();
        this.outsideHandler = event => {
            const path = event.composedPath();
            if (!path.includes(host) && !path.includes(anchor)) this.closePopover();
        };
        this.keyHandler = event => {
            if (event.key === "Escape") this.closePopover();
        };
        window.addEventListener("scroll", this.repositionHandler, true);
        window.addEventListener("resize", this.repositionHandler);
        document.addEventListener("pointerdown", this.outsideHandler, true);
        document.addEventListener("keydown", this.keyHandler, true);
        requestAnimationFrame(() => shadow.querySelector(".panel-close")?.focus());
    },

    createPanel(result) {
        const panel = document.createElement("section");
        panel.className = "panel";
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "false");
        panel.setAttribute("aria-labelledby", "truthlens-panel-title");

        const header = document.createElement("header");
        const heading = document.createElement("div");
        const brand = document.createElement("strong");
        brand.id = "truthlens-panel-title";
        brand.textContent = "TruthLens";
        const badge = document.createElement("span");
        badge.className = `badge verdict-${result.verdict}`;
        badge.textContent = result.verdictLabel;
        heading.append(brand, badge);

        const close = document.createElement("button");
        close.type = "button";
        close.className = "panel-close";
        close.setAttribute("aria-label", "Cerrar análisis");
        close.textContent = "×";
        close.addEventListener("click", () => this.closePopover());
        header.append(heading, close);

        const summary = document.createElement("div");
        summary.className = "summary";
        [
            ["Veredicto", result.verdictLabel],
            ["Confianza del análisis", result.verdict === "service_error" ? "No disponible" : `${Math.round(result.confidence * 100)} %`],
            ["Nivel de evidencia", result.evidenceLabel],
            ["Riesgo de daño", result.riskLabel]
        ].forEach(([key, value]) => summary.append(this.summaryItem(key, value)));

        const why = this.section("¿Por qué?", result.reason);
        panel.append(header, summary, why);

        if (result.misleadingBecause) {
            panel.append(this.section("Qué puede inducir a error", result.misleadingBecause));
        }
        if (result.missingEvidence?.length) {
            const section = document.createElement("section");
            const title = document.createElement("h3");
            title.textContent = "Qué falta comprobar";
            const list = document.createElement("ul");
            result.missingEvidence.forEach(value => {
                const item = document.createElement("li");
                item.textContent = value;
                list.appendChild(item);
            });
            section.append(title, list);
            panel.append(section);
        }

        const details = document.createElement("details");
        const detailsTitle = document.createElement("summary");
        detailsTitle.textContent = "Detalles técnicos";
        const detailsBody = document.createElement("div");
        detailsBody.className = "technical";
        detailsBody.append(
            this.summaryItem("Tipo de afirmación", result.claimTypeLabel),
            this.summaryItem("Dominio", result.domainLabel),
            this.summaryItem("Verificabilidad", this.verifiabilityLabel(result.verifiability))
        );
        details.append(detailsTitle, detailsBody);

        const limitation = document.createElement("p");
        limitation.className = "limitation";
        limitation.textContent = result.limitations || "Sin verificación externa.";

        const actions = document.createElement("div");
        actions.className = "actions";
        if (result.verdict === "service_error") {
            const retry = document.createElement("button");
            retry.type = "button";
            retry.className = "retry";
            retry.textContent = "Reintentar";
            retry.addEventListener("click", () => {
                this.closePopover(false);
                window.TruthLensRetryLastAnalysis?.();
            });
            actions.appendChild(retry);
        }
        const share = document.createElement("button");
        share.type = "button";
        share.textContent = "Compartir";
        share.addEventListener("click", () => this.shareResult(result, share));
        actions.appendChild(share);
        panel.append(details, limitation, actions);
        return panel;
    },

    summaryItem(key, value) {
        const item = document.createElement("div");
        item.className = "summary-item";
        const label = document.createElement("span");
        label.textContent = key;
        const content = document.createElement("strong");
        content.textContent = value || "No disponible";
        item.append(label, content);
        return item;
    },

    section(titleText, bodyText) {
        const section = document.createElement("section");
        const title = document.createElement("h3");
        title.textContent = titleText;
        const body = document.createElement("p");
        body.textContent = bodyText || "No disponible.";
        section.append(title, body);
        return section;
    },

    verifiabilityLabel(value) {
        return {
            verifiable: "Verificable",
            partially_verifiable: "Parcialmente verificable",
            non_verifiable: "No verificable"
        }[value] || "No disponible";
    },

    createPanelStyles() {
        const style = document.createElement("style");
        style.textContent = `
            :host{position:fixed;z-index:2147483647;pointer-events:none;inset:0 auto auto 0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
            *{box-sizing:border-box}.panel{pointer-events:auto;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#fff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 18px 60px rgba(15,23,42,.28);padding:16px;font-size:13px;line-height:1.45}
            header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding-bottom:12px;border-bottom:1px solid #e2e8f0}header>div{display:flex;flex-direction:column;gap:7px}header strong{font-size:17px}.badge{width:max-content;max-width:290px;border-radius:999px;padding:4px 9px;font-weight:750;font-size:12px}.verdict-supported{background:#dcfce7;color:#166534}.verdict-insufficient_evidence{background:#fef9c3;color:#854d0e}.verdict-misleading{background:#ffedd5;color:#9a3412}.verdict-contradicted{background:#fee2e2;color:#991b1b}.verdict-opinion{background:#dbeafe;color:#1e40af}.verdict-service_error{background:#e2e8f0;color:#334155}
            button{font:inherit}.panel-close{border:0;background:#f1f5f9;color:#334155;border-radius:8px;width:32px;height:32px;font-size:24px;line-height:1;cursor:pointer}.panel-close:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
            .summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.summary-item{display:flex;flex-direction:column;gap:2px;padding:9px;background:#f8fafc;border-radius:8px}.summary-item span{font-size:11px;color:#64748b}.summary-item strong{font-size:12px;overflow-wrap:anywhere}
            section{margin:14px 0}h3{font-size:13px;margin:0 0 5px}p{margin:0;overflow-wrap:anywhere}ul{margin:6px 0 0;padding-left:20px}li+li{margin-top:5px}
            details{border-top:1px solid #e2e8f0;padding-top:10px}details>summary{cursor:pointer;font-weight:700}.technical{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.limitation{margin:12px 0 0;padding:9px 10px;background:#fff7ed;color:#9a3412;border-radius:8px}
            .actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}.actions button{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;padding:7px 11px;cursor:pointer}.actions .retry{background:#0f172a;color:#fff;border-color:#0f172a}
            @media(max-width:520px){:host{inset:auto 0 0 0!important}.panel{width:100vw;max-height:min(78vh,720px);border-radius:18px 18px 0 0;border-bottom:0;padding-bottom:max(16px,env(safe-area-inset-bottom))}.summary,.technical{grid-template-columns:1fr 1fr}}
            @media(max-width:340px){.summary,.technical{grid-template-columns:1fr}}
        `;
        return style;
    },

    positionPopover() {
        if (!this.activeHost || !this.activeAnchor || window.innerWidth <= 520) return;
        const panel = this.activeHost.shadowRoot.querySelector(".panel");
        const anchorRect = this.activeAnchor.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const gap = 8;
        const margin = 12;
        let top;
        let left = Math.min(Math.max(margin, anchorRect.left), window.innerWidth - panelRect.width - margin);

        if (anchorRect.bottom + gap + panelRect.height <= window.innerHeight - margin) {
            top = anchorRect.bottom + gap;
        } else if (anchorRect.top - gap - panelRect.height >= margin) {
            top = anchorRect.top - gap - panelRect.height;
        } else {
            top = margin;
            left = window.innerWidth - panelRect.width - margin;
        }
        this.activeHost.style.left = `${Math.max(margin, left)}px`;
        this.activeHost.style.top = `${Math.max(margin, top)}px`;
    },

    closePopover(returnFocus = true) {
        if (!this.activeHost) return;
        const anchor = this.activeAnchor;
        this.activeHost.remove();
        anchor?.setAttribute("aria-expanded", "false");
        window.removeEventListener("scroll", this.repositionHandler, true);
        window.removeEventListener("resize", this.repositionHandler);
        document.removeEventListener("pointerdown", this.outsideHandler, true);
        document.removeEventListener("keydown", this.keyHandler, true);
        this.activeHost = null;
        this.activeAnchor = null;
        if (returnFocus) anchor?.focus();
    },

    async shareResult(result, button) {
        const text = `TruthLens — ${result.verdictLabel}\n${result.originalText}\n${result.reason}\nSin verificación externa.`;
        try {
            if (navigator.share) {
                await navigator.share({ title: "Análisis de TruthLens", text });
            } else {
                await navigator.clipboard.writeText(text);
                button.textContent = "Copiado";
            }
        } catch {
            button.textContent = "No disponible";
        }
    },

    clearHighlights() {
        this.closePopover(false);
        document.querySelectorAll(".truthlens-highlight").forEach(span => span.replaceWith(...span.childNodes));
        document.normalize();
        this.results.clear();
    },

    clearSelection() {
        window.getSelection()?.removeAllRanges();
    }
};
