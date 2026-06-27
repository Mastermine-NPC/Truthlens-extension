window.ColorMapper = {

    getColor(risk) {

        const colors = {

            low:
                "#22c55e",

            medium:
                "#facc15",

            high:
                "#f97316",

            critical:
                "#ef4444",

            manipulation:
                "#3b82f6"
        };

        return colors[risk]
            || "#9ca3af";
    }
};