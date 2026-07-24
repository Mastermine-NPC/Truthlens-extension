const TRUTHLENS_MEDIA_MENUS = [
    {
        id: "truthlens-analyze-image",
        title: "TruthLens: inspeccionar metadatos de imagen",
        contexts: ["image"],
        mediaType: "image"
    },
    {
        id: "truthlens-analyze-video",
        title: "TruthLens: inspeccionar metadatos de video",
        contexts: ["video"],
        mediaType: "video"
    },
    {
        id: "truthlens-analyze-audio",
        title: "TruthLens: inspeccionar metadatos de audio",
        contexts: ["audio"],
        mediaType: "audio"
    }
];

chrome.runtime.onInstalled.addListener(() => {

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
                void chrome.runtime.lastError;
            }
        );
    }
);
