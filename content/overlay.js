window.OverlayManager = {

    highlightSentences(
        range,
        analysisResults
    ) {

        const fragment =
            range.extractContents();

        const container =
            document.createElement(
                "span"
            );

        analysisResults.forEach(
            result => {

            const span =
                document.createElement(
                    "span"
                );

            const color =
                ColorMapper
                .getColor(
                    result.risk
                );

            span.className =
                "truthlens-highlight";

            span.style.backgroundColor =
                color + "30";

            span.style.borderBottom =
                `2px solid ${color}`;

            span.textContent =
                result.sentence + " ";

            const tooltip =
                document.createElement(
                    "div"
                );

            tooltip.className =
                "truthlens-tooltip";

            tooltip.innerHTML = `
    <div class="truthlens-tooltip-content">

        <div class="truthlens-header">

            <strong>
                ${result.verdict}
            </strong>

            <span class="truthlens-risk">
                ${result.risk}
            </span>

        </div>

        <div class="truthlens-confidence">

            Confianza:
            ${Math.round(
                result.confidence * 100
            )}%

        </div>

        <div class="truthlens-explanation">

            ${result.explanation}

        </div>

        <button
            class="truthlens-share-btn"
            data-text="${encodeURIComponent(result.sentence)}"
        >
            Compartir
        </button>

    </div>
`;

            span.appendChild(
                tooltip
            );

            let hideTimeout;

span.addEventListener(
    "mouseenter",
    () => {

        clearTimeout(
            hideTimeout
        );

        tooltip.style.opacity =
            "1";

        tooltip.style.visibility =
            "visible";

        tooltip.style.pointerEvents =
            "auto";
    }
);

span.addEventListener(
    "mouseleave",
    () => {

        hideTimeout =
            setTimeout(() => {

                if (
                    !tooltip.matches(
                        ":hover"
                    )
                ) {

                    tooltip.style.opacity =
                        "0";

                    tooltip.style.visibility =
                        "hidden";

                    tooltip.style.pointerEvents =
                        "none";
                }

            }, 120);
    }
);

tooltip.addEventListener(
    "mouseleave",
    () => {

        tooltip.style.opacity =
            "0";

        tooltip.style.visibility =
            "hidden";

        tooltip.style.pointerEvents =
            "none";
    }
);

            const shareButton =
    tooltip.querySelector(
        ".truthlens-share-btn"
    );

shareButton.addEventListener(
    "click",
    (e) => {

        e.stopPropagation();

        const sentence =
            shareButton.dataset.text;

        const shareUrl =
`https://logan-pediatric-marshall-biodiversity.trycloudflare.com?text=${sentence}`;

        window.open(
            shareUrl,
            "_blank"
        );
    }
);

            container.appendChild(
                span
            );
        });

        range.insertNode(
            container
        );
    }
};