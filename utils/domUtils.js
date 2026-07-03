window.DomUtils = {

    BLOCKED_HIGHLIGHT_TAGS:
        new Set([
            "SCRIPT",
            "STYLE",
            "TEXTAREA",
            "INPUT",
            "SELECT",
            "OPTION",
            "CODE",
            "PRE"
        ]),

    splitSentences(text) {

        return text
            .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
            ?.map(s => s.trim())
            .filter(Boolean)
            || [];
    },

    escapeRegex(text) {

        return text.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );
    },

    canHighlightTextNode(node) {

        if (
            !node
            || node.nodeType !== Node.TEXT_NODE
            || !node.nodeValue.trim()
        ) {
            return false;
        }

        let current =
            node.parentElement;

        while (current) {

            if (
                current.classList?.contains(
                    "truthlens-highlight"
                )
            ) {
                return false;
            }

            if (
                this.BLOCKED_HIGHLIGHT_TAGS
                    .has(current.tagName)
            ) {
                return false;
            }

            current =
                current.parentElement;
        }

        return true;
    },

    getTextNodesInRange(range) {

        const root =
            range.commonAncestorContainer
                .nodeType === Node.TEXT_NODE
                ? range.commonAncestorContainer
                    .parentNode
                : range.commonAncestorContainer;

        const walker =
            document.createTreeWalker(
                root,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode: node => {

                        if (
                            !this.canHighlightTextNode(
                                node
                            )
                        ) {
                            return NodeFilter
                                .FILTER_REJECT;
                        }

                        try {

                            return range
                                .intersectsNode(node)
                                ? NodeFilter.FILTER_ACCEPT
                                : NodeFilter.FILTER_REJECT;

                        } catch {

                            return NodeFilter
                                .FILTER_REJECT;
                        }
                    }
                }
            );

        const nodes = [];
        let node;

        while (
            (node = walker.nextNode())
        ) {

            let start = 0;
            let end =
                node.nodeValue.length;

            if (
                node === range.startContainer
            ) {
                start =
                    range.startOffset;
            }

            if (
                node === range.endContainer
            ) {
                end =
                    range.endOffset;
            }

            if (end > start) {

                nodes.push({
                    node,
                    start,
                    end,
                    text:
                        node.nodeValue
                            .slice(start, end)
                });
            }
        }

        return nodes;
    }
};
