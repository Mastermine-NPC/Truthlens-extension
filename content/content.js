let truthLensButton = null;
let truthLensMediaPanel = null;

document.addEventListener(
    "mouseup",
    () => {

        setTimeout(() => {

            const selected =
                SelectionManager
                .getSelection();

            if (!selected) {
                removeButton();
                return;
            }

            createButton(selected);

        }, 40);
    }
);

chrome.runtime.onMessage.addListener(
    (message, _sender, sendResponse) => {

        if (
            message?.type !== "CHECK_MEDIA_METADATA"
        ) {
            return false;
        }

        handleMediaMetadataCheck(
            message
        );

        sendResponse({
            ok: true
        });

        return false;
    }
);

function createButton(selected) {

    removeButton();

    truthLensButton =
        document.createElement(
            "button"
        );

    truthLensButton.innerText =
        "Comprobar";

    truthLensButton.className =
        "truthlens-button";

    const rect =
        selected.range
        .getBoundingClientRect();

    truthLensButton.style.top =
        `${window.scrollY +
        rect.bottom + 10}px`;

    truthLensButton.style.left =
        `${window.scrollX +
        rect.left}px`;

    truthLensButton.onclick =
        async () => {

        truthLensButton
            .innerText =
            "Analizando...";

        truthLensButton
            .disabled = true;

        const sentences =
            DomUtils
            .splitSentences(
                selected.text
            );

        const analysis =
            await AIService
            .analyze(
                sentences
            );

        OverlayManager
            .highlightSentences(
                selected.range,
                analysis
            );

        removeButton();
    };

    document.body.appendChild(
        truthLensButton
    );
}

function removeButton() {

    if (truthLensButton) {

        truthLensButton.remove();

        truthLensButton = null;
    }
}

async function handleMediaMetadataCheck(message) {

    showMediaPanel({
        mediaType:
            message.mediaType,
        shortUrl:
            MediaMetadataService.shortenUrl(
                message.mediaUrl
            ),
        result:
            "Analizando...",
        confidence:
            0,
        sizeLabel:
            "No disponible",
        mime:
            "No disponible",
        extension:
            "No disponible",
        lastModified:
            "No disponible",
        signals: [
            "Intentando leer metadatos accesibles desde el navegador."
        ],
        explanation:
            "TruthLens no sube este archivo a servidores externos."
    });

    const metadata =
        await MediaMetadataService.analyze(
            message.mediaType,
            message.mediaUrl
        );

    showMediaPanel(
        metadata
    );
}

function showMediaPanel(metadata) {

    if (truthLensMediaPanel) {
        truthLensMediaPanel.remove();
    }

    truthLensMediaPanel =
        document.createElement(
            "section"
        );

    truthLensMediaPanel.className =
        "truthlens-media-panel";

    const header =
        document.createElement(
            "div"
        );

    header.className =
        "truthlens-media-header";

    const title =
        document.createElement(
            "h2"
        );

    title.textContent =
        "TruthLens Media Check";

    const closeButton =
        document.createElement(
            "button"
        );

    closeButton.type =
        "button";
    closeButton.className =
        "truthlens-media-close";
    closeButton.textContent =
        "Cerrar";

    closeButton.addEventListener(
        "click",
        () => {
            truthLensMediaPanel?.remove();
            truthLensMediaPanel = null;
        }
    );

    header.append(
        title,
        closeButton
    );

    const result =
        document.createElement(
            "div"
        );

    result.className =
        "truthlens-media-result";
    result.textContent =
        metadata.result;

    const confidence =
        document.createElement(
            "div"
        );

    confidence.className =
        "truthlens-media-confidence";
    confidence.textContent =
        `Confianza: ${metadata.confidence}%`;

    const details =
        document.createElement(
            "dl"
        );

    details.className =
        "truthlens-media-details";

    [
        ["Tipo", metadata.mediaType],
        ["URL", metadata.shortUrl],
        ["Origen", metadata.origin],
        ["Tamaño", metadata.sizeLabel],
        ["MIME", metadata.mime],
        ["Extensión", metadata.extension],
        ["Last-Modified", metadata.lastModified],
        ["Fecha aproximada", metadata.approximateDate]
    ].forEach(([label, value]) => {
        const dt =
            document.createElement(
                "dt"
            );
        const dd =
            document.createElement(
                "dd"
            );

        dt.textContent =
            label;
        dd.textContent =
            value || "No disponible";

        details.append(
            dt,
            dd
        );
    });

    const signalsTitle =
        document.createElement(
            "h3"
        );

    signalsTitle.textContent =
        "Señales encontradas";

    const signals =
        document.createElement(
            "ul"
        );

    signals.className =
        "truthlens-media-signals";

    metadata.signals.forEach(signal => {
        const item =
            document.createElement(
                "li"
            );
        item.textContent =
            signal;
        signals.appendChild(
            item
        );
    });

    const explanation =
        document.createElement(
            "p"
        );

    explanation.className =
        "truthlens-media-explanation";
    explanation.textContent =
        metadata.explanation;

    truthLensMediaPanel.append(
        header,
        result,
        confidence,
        details,
        signalsTitle,
        signals,
        explanation
    );

    document.body.appendChild(
        truthLensMediaPanel
    );
}
