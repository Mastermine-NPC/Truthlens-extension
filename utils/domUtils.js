window.DomUtils = {

    BLOCKED_HIGHLIGHT_TAGS: new Set([
        "SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE",
        "BUTTON", "SVG", "CANVAS"
    ]),

    splitSentences(text, language = "es") {
        return this.segmentSentences(text, language).map(item => item.text);
    },

    segmentSentences(text, language = "es") {
        const input = `${text || ""}`;
        if (!input.trim()) {
            return [];
        }

        if (typeof Intl?.Segmenter === "function") {
            const segmenter = new Intl.Segmenter(language, { granularity: "sentence" });
            const segments = Array.from(segmenter.segment(input))
                .map(item => this.trimSegment(item.segment, item.index))
                .filter(item => item.text);
            return this.mergeAbbreviatedSegments(segments, input);
        }

        return this.fallbackSentenceSegments(input);
    },

    mergeAbbreviatedSegments(segments, source) {
        const abbreviation = /\b(?:Sr|Sra|Dr|Dra|Lic|Ing|Prof|Ud|Uds|etc|p\.?ej)\.$/i;
        const merged = [];
        segments.forEach(segment => {
            const previous = merged[merged.length - 1];
            if (previous && abbreviation.test(previous.text.trim())) {
                previous.end = segment.end;
                previous.text = source.slice(previous.start, segment.end).trim();
            } else {
                merged.push({ ...segment });
            }
        });
        return merged;
    },

    fallbackSentenceSegments(text) {
        const segments = [];
        const abbreviation = /\b(?:Sr|Sra|Dr|Dra|Lic|Ing|Prof|Ud|Uds|etc|p\.?ej)\.$/i;
        let start = 0;

        for (let index = 0; index < text.length; index += 1) {
            if (!".!?".includes(text[index])) {
                continue;
            }
            const before = text.slice(Math.max(start, index - 12), index + 1);
            const decimal = text[index] === "." && /\d$/.test(text[index - 1] || "") && /^\d/.test(text[index + 1] || "");
            if (decimal || abbreviation.test(before.trim())) {
                continue;
            }
            let end = index + 1;
            while (end < text.length && ".!?".includes(text[end])) {
                end += 1;
            }
            segments.push(this.trimSegment(text.slice(start, end), start));
            start = end;
        }

        if (start < text.length) {
            segments.push(this.trimSegment(text.slice(start), start));
        }
        return segments.filter(item => item.text);
    },

    trimSegment(segment, absoluteStart) {
        const leading = segment.match(/^\s*/)?.[0].length || 0;
        const trailing = segment.match(/\s*$/)?.[0].length || 0;
        return {
            text: segment.slice(leading, segment.length - trailing),
            start: absoluteStart + leading,
            end: absoluteStart + segment.length - trailing
        };
    },

    escapeRegex(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    },

    canHighlightTextNode(node) {
        if (!node || node.nodeType !== Node.TEXT_NODE || !node.nodeValue.trim()) {
            return false;
        }
        let current = node.parentElement;
        while (current) {
            if (current.classList?.contains("truthlens-highlight")
                || current.id === "truthlens-popover-host"
                || this.BLOCKED_HIGHLIGHT_TAGS.has(current.tagName)) {
                return false;
            }
            current = current.parentElement;
        }
        return true;
    },

    getTextNodesInRange(range) {
        const root = range.commonAncestorContainer.nodeType === Node.TEXT_NODE
            ? range.commonAncestorContainer.parentNode
            : range.commonAncestorContainer;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: node => {
                if (!this.canHighlightTextNode(node)) {
                    return NodeFilter.FILTER_REJECT;
                }
                try {
                    return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                } catch {
                    return NodeFilter.FILTER_REJECT;
                }
            }
        });
        const nodes = [];
        let node;
        while ((node = walker.nextNode())) {
            let start = node === range.startContainer ? range.startOffset : 0;
            let end = node === range.endContainer ? range.endOffset : node.nodeValue.length;
            if (end > start) {
                nodes.push({ node, start, end, text: node.nodeValue.slice(start, end) });
            }
        }
        return nodes;
    }
};
