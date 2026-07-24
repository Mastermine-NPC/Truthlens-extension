let truthLensButton = null;
let truthLensMediaPanel = null;
let truthLensLastRequest = null;

document.addEventListener("mouseup", event => {
    if (event.target?.closest?.("[data-truthlens-ui], .truthlens-highlight")) return;
    setTimeout(() => {
        const selected = SelectionManager.getSelection();
        if (!selected) {
            removeButton();
            return;
        }
        createButton(selected);
    }, 40);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") removeButton();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "CHECK_MEDIA_METADATA") return false;
    handleMediaMetadataCheck(message);
    sendResponse({ ok: true });
    return false;
});

function createButton(selected) {
    removeButton();
    truthLensButton = document.createElement("button");
    truthLensButton.type = "button";
    truthLensButton.textContent = selected.text.length > TextAnalyzer.MAX_SELECTION_CHARS
        ? "Comprobar primeros 8.000 caracteres"
        : "Comprobar";
    truthLensButton.className = "truthlens-button";
    truthLensButton.setAttribute("data-truthlens-ui", "true");
    truthLensButton.setAttribute("aria-label", "Analizar afirmaciones seleccionadas con TruthLens");

    const rect = selected.range.getBoundingClientRect();
    const top = window.scrollY + rect.bottom + 10;
    const left = Math.min(
        window.scrollX + Math.max(8, rect.left),
        window.scrollX + window.innerWidth - 300
    );
    truthLensButton.style.top = `${top}px`;
    truthLensButton.style.left = `${Math.max(window.scrollX + 8, left)}px`;
    truthLensButton.addEventListener("click", () => runTextAnalysis(selected));
    document.body.appendChild(truthLensButton);
}

async function runTextAnalysis(selected, force = false) {
    const language = document.documentElement.lang || navigator.language || "es";
    const text = selected.text.slice(0, TextAnalyzer.MAX_SELECTION_CHARS);
    const claims = TextAnalyzer.extractClaims(text, { language });

    if (!claims.length) {
        showButtonStatus("No se detectaron afirmaciones evaluables");
        return;
    }

    const payload = {
        text,
        paragraph: getParagraphContext(selected.range, text),
        claims,
        language,
        url: location.href,
        title: document.title
    };
    truthLensLastRequest = { selected, payload };
    setLoadingState(true);

    try {
        const analysis = await AIService.analyze(payload, { force });
        if (force) {
            OverlayManager.updateResults(analysis);
        } else {
            OverlayManager.highlightSentences(selected.range, analysis);
        }
    } finally {
        setLoadingState(false);
        removeButton();
    }
}

window.TruthLensRetryLastAnalysis = async function () {
    if (!truthLensLastRequest) return;
    const { payload } = truthLensLastRequest;
    const analysis = await AIService.analyze(payload, { force: true });
    OverlayManager.updateResults(analysis);
};

function getParagraphContext(range, fallbackText) {
    const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE
        ? range.startContainer
        : range.startContainer.parentElement;
    const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE
        ? range.endContainer
        : range.endContainer.parentElement;
    const startBlock = startElement?.closest?.("p, li, blockquote, figcaption");
    const endBlock = endElement?.closest?.("p, li, blockquote, figcaption");
    if (startBlock && startBlock === endBlock) {
        return `${startBlock.innerText || startBlock.textContent || fallbackText}`
            .replace(/\s+/g, " ").trim().slice(0, TextAnalyzer.MAX_SELECTION_CHARS);
    }
    return fallbackText;
}

function setLoadingState(loading) {
    if (!truthLensButton) return;
    truthLensButton.disabled = loading;
    truthLensButton.setAttribute("aria-busy", `${loading}`);
    if (loading) truthLensButton.textContent = "Analizando…";
}

function showButtonStatus(message, remove = true) {
    if (!truthLensButton) return;
    truthLensButton.textContent = message;
    truthLensButton.disabled = true;
    if (remove) setTimeout(removeButton, 1800);
}

function removeButton() {
    truthLensButton?.remove();
    truthLensButton = null;
}

async function handleMediaMetadataCheck(message) {
    showMediaPanel({
        mediaType: message.mediaType,
        shortUrl: MediaMetadataService.shortenUrl(message.mediaUrl),
        origin: "No disponible",
        result: "Inspeccionando metadatos…",
        confidence: null,
        sizeLabel: "No disponible",
        mime: "No disponible",
        extension: "No disponible",
        lastModified: "No disponible",
        approximateDate: "No disponible",
        signals: ["Intentando leer únicamente metadatos técnicos accesibles."],
        explanation: "TruthLens no descarga ni envía el archivo a servicios externos."
    });
    const metadata = await MediaMetadataService.analyze(message.mediaType, message.mediaUrl);
    showMediaPanel(metadata);
}

function showMediaPanel(metadata) {
    truthLensMediaPanel?.remove();
    const panel = document.createElement("section");
    truthLensMediaPanel = panel;
    panel.className = "truthlens-media-panel";
    panel.setAttribute("data-truthlens-ui", "true");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "truthlens-media-title");

    const header = document.createElement("div");
    header.className = "truthlens-media-header";
    const title = document.createElement("h2");
    title.id = "truthlens-media-title";
    title.textContent = "Inspección técnica de metadatos";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "truthlens-media-close";
    close.textContent = "Cerrar";
    close.addEventListener("click", () => {
        panel.remove();
        truthLensMediaPanel = null;
    });
    header.append(title, close);

    const result = document.createElement("div");
    result.className = "truthlens-media-result";
    result.textContent = metadata.result;
    panel.append(header, result);

    if (Number.isFinite(metadata.confidence) && metadata.confidence > 0) {
        const confidence = document.createElement("div");
        confidence.className = "truthlens-media-confidence";
        confidence.textContent = `Confianza de la señal técnica: ${metadata.confidence} %`;
        panel.appendChild(confidence);
    }

    const details = document.createElement("dl");
    details.className = "truthlens-media-details";
    [
        ["Tipo", metadata.mediaType],
        ["URL", metadata.shortUrl],
        ["Origen", metadata.origin],
        ["Tamaño", metadata.sizeLabel],
        ["MIME", metadata.mime],
        ["Extensión", metadata.extension],
        ["Última modificación", metadata.lastModified]
    ].forEach(([label, value]) => {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value || "No disponible";
        details.append(dt, dd);
    });

    const signalsTitle = document.createElement("h3");
    signalsTitle.textContent = "Señales técnicas";
    const signals = document.createElement("ul");
    signals.className = "truthlens-media-signals";
    (metadata.signals || []).forEach(signal => {
        const item = document.createElement("li");
        item.textContent = signal;
        signals.appendChild(item);
    });
    const explanation = document.createElement("p");
    explanation.className = "truthlens-media-explanation";
    explanation.textContent = metadata.explanation;
    panel.append(details, signalsTitle, signals, explanation);
    document.body.appendChild(panel);
    close.focus();
}
