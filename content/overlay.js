window.OverlayManager = {

    highlightSentences(range, analysisResults) {

        const workingRange =
            range.cloneRange();

        const textNodes =
            DomUtils.getTextNodesInRange(
                workingRange
            );

        if (!textNodes.length) {
            console.warn(
                "TruthLens: no safe text nodes found to highlight."
            );
            this.clearSelection();
            return;
        }

        const indexedNodes =
            this.buildTextIndex(
                textNodes
            );

        const piecesByNode =
            new Map();

        let cursor = 0;

        analysisResults.forEach(
            result => {

                const sentence =
                    (result.sentence || "")
                        .trim();

                if (!sentence) {
                    return;
                }

                const bounds =
                    this.findSentenceBounds(
                        indexedNodes.text,
                        sentence,
                        cursor
                    );

                if (!bounds) {
                    console.warn(
                        "TruthLens: could not map analyzed sentence to selected DOM text.",
                        sentence
                    );
                    return;
                }

                cursor =
                    bounds.end;

                this.mapBoundsToTextNodes(
                    indexedNodes.entries,
                    bounds,
                    result
                ).forEach(piece => {

                    if (!piecesByNode.has(piece.node)) {
                        piecesByNode.set(
                            piece.node,
                            []
                        );
                    }

                    piecesByNode
                        .get(piece.node)
                        .push(piece);
                });
            }
        );

        piecesByNode.forEach(
            pieces => {

                pieces
                    .sort((a, b) =>
                        b.start - a.start
                    )
                    .forEach(piece =>
                        this.wrapTextFragment(
                            piece
                        )
                    );
            }
        );

        this.clearSelection();
    },

    buildTextIndex(textNodes) {

        let text = "";

        const entries =
            textNodes.map(item => {

                const absoluteStart =
                    text.length;

                text +=
                    item.text;

                return {
                    ...item,
                    absoluteStart,
                    absoluteEnd:
                        text.length
                };
            });

        return {
            text,
            entries
        };
    },

    findSentenceBounds(text, sentence, cursor) {

        const directIndex =
            text.indexOf(
                sentence,
                cursor
            );

        if (directIndex !== -1) {
            return {
                start: directIndex,
                end:
                    directIndex
                    + sentence.length
            };
        }

        const pattern =
            sentence
                .split(/\s+/)
                .map(part =>
                    DomUtils.escapeRegex(part)
                )
                .join("\\s+");

        try {

            const match =
                text
                    .slice(cursor)
                    .match(
                        new RegExp(pattern)
                    );

            if (!match || match.index === undefined) {
                return null;
            }

            const start =
                cursor + match.index;

            return {
                start,
                end:
                    start + match[0].length
            };

        } catch (err) {

            console.warn(
                "TruthLens: sentence mapping regex failed.",
                err
            );
            return null;
        }
    },

    mapBoundsToTextNodes(entries, bounds, result) {

        return entries
            .filter(entry =>
                entry.absoluteStart < bounds.end
                && entry.absoluteEnd > bounds.start
            )
            .map(entry => ({
                node:
                    entry.node,
                start:
                    entry.start
                    + Math.max(
                        0,
                        bounds.start
                        - entry.absoluteStart
                    ),
                end:
                    entry.start
                    + Math.min(
                        entry.text.length,
                        bounds.end
                        - entry.absoluteStart
                    ),
                result
            }))
            .filter(piece =>
                piece.end > piece.start
            );
    },

    wrapTextFragment(piece) {

        const {
            node,
            start,
            end,
            result
        } = piece;

        if (
            !node.parentNode
            || end > node.nodeValue.length
            || start < 0
            || end <= start
        ) {
            console.warn(
                "TruthLens: skipped stale text fragment."
            );
            return;
        }

        if (end < node.nodeValue.length) {
            node.splitText(end);
        }

        const target =
            start > 0
                ? node.splitText(start)
                : node;

        const wrapper =
            this.createHighlightSpan(
                result
            );

        target.parentNode.insertBefore(
            wrapper,
            target
        );

        wrapper.appendChild(
            target
        );

        wrapper.appendChild(
            this.createTooltip(
                result
            )
        );
    },

    createHighlightSpan(result) {

        const span =
            document.createElement(
                "span"
            );

        const color =
            ColorMapper.getColor(
                result.risk
            );

        span.className =
            "truthlens-highlight";

        span.style.backgroundColor =
            `${color}30`;

        span.style.borderBottom =
            `2px solid ${color}`;

        return span;
    },

    createTooltip(result) {

        const tooltip =
            document.createElement(
                "span"
            );

        tooltip.className =
            "truthlens-tooltip";

        const content =
            document.createElement(
                "span"
            );

        content.className =
            "truthlens-tooltip-content";

        const header =
            document.createElement(
                "span"
            );

        header.className =
            "truthlens-header";

        const verdict =
            document.createElement(
                "strong"
            );

        verdict.textContent =
            result.verdict;

        const risk =
            document.createElement(
                "span"
            );

        risk.className =
            "truthlens-risk";
        risk.textContent =
            result.risk;

        header.append(
            verdict,
            risk
        );

        const confidence =
            document.createElement(
                "span"
            );

        confidence.className =
            "truthlens-confidence";
        confidence.textContent =
            `Confianza: ${Math.round(
                result.confidence * 100
            )}%`;

        const explanation =
            document.createElement(
                "span"
            );

        explanation.className =
            "truthlens-explanation";
        explanation.textContent =
            result.explanation;

        const shareButton =
            document.createElement(
                "button"
            );

        shareButton.type =
            "button";
        shareButton.className =
            "truthlens-share-btn";
        shareButton.textContent =
            "Compartir";

        shareButton.addEventListener(
            "click",
            event => {

                event.stopPropagation();

                const shareUrl =
                    "https://logan-pediatric-marshall-biodiversity.trycloudflare.com"
                    + `?text=${encodeURIComponent(
                        result.sentence || ""
                    )}`;

                window.open(
                    shareUrl,
                    "_blank"
                );
            }
        );

        content.append(
            header,
            confidence,
            explanation,
            shareButton
        );

        tooltip.appendChild(
            content
        );

        return tooltip;
    },

    clearSelection() {

        const selection =
            window.getSelection();

        if (selection) {
            selection.removeAllRanges();
        }
    }
};
