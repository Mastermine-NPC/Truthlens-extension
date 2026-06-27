window.DomUtils = {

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
    }
};