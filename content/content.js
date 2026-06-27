let truthLensButton = null;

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