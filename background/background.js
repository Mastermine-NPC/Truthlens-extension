const TRUTHLENS_MEDIA_MENUS = [
    {
        id: "truthlens-analyze-image",
        title: "TruthLens: analizar imagen",
        contexts: ["image"],
        mediaType: "image"
    },
    {
        id: "truthlens-analyze-video",
        title: "TruthLens: analizar video",
        contexts: ["video"],
        mediaType: "video"
    },
    {
        id: "truthlens-analyze-audio",
        title: "TruthLens: analizar audio",
        contexts: ["audio"],
        mediaType: "audio"
    }
];

chrome.runtime.onInstalled.addListener(() => {

    console.log("TruthLens iniciado");

    chrome.contextMenus.removeAll(() => {

        TRUTHLENS_MEDIA_MENUS.forEach(menu => {
            chrome.contextMenus.create({
                id: menu.id,
                title: menu.title,
                contexts: menu.contexts
            });
        });
    });
});

chrome.contextMenus.onClicked.addListener(
    (info, tab) => {

        const menu =
            TRUTHLENS_MEDIA_MENUS.find(item =>
                item.id === info.menuItemId
            );

        if (!menu || !tab?.id) {
            return;
        }

        const mediaUrl =
            info.srcUrl
            || info.linkUrl
            || info.pageUrl
            || "";

        chrome.tabs.sendMessage(
            tab.id,
            {
                type: "CHECK_MEDIA_METADATA",
                mediaType: menu.mediaType,
                mediaUrl
            },
            () => {
                if (chrome.runtime.lastError) {
                    console.warn(
                        "TruthLens: could not send media metadata message.",
                        chrome.runtime.lastError.message
                    );
                }
            }
        );
    }
);
