window.SelectionManager = {

    getSelection() {

        const selection =
            window.getSelection();

        if (!selection.rangeCount) {
            return null;
        }

        const text =
            selection.toString().trim();

        if (!text) {
            return null;
        }

        return {
            text,
            range:
                selection.getRangeAt(0)
        };
    }
};