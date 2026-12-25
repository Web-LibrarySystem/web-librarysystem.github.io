// 館内マップ オフライン対応 Service Worker

const CACHE_NAME = "ogk-map-ipad-v1";

// オフラインで使用するファイル
const FILES_TO_CACHE = [
    "./map-ipad.html",

    // 1階
    "./ipad1/sinnkann.png",
    "./ipad1/zassi.png",
    "./ipad1/ikikata.png",
    "./ipad1/ryokou.png",
    "./ipad1/kennkou.png",
    "./ipad1/enngei.png",
    "./ipad1/komi.png",
    "./ipad1/bunnka.png",
    "./ipad1/genngo.png",
    "./ipad1/ryouri.png",
    "./ipad1/fassyonn.png",
    "./ipad1/kosodate.png",

    // 児童室
    "./ipad1/bs.png",
    "./ipad1/ehon.png",
    "./ipad1/zidou.png",
    "./ipad1/gakusyu.png",
    "./ipad1/hatena.png",

    // 2階
    "./ipad1/bunnko.png",
    "./ipad1/sinnri.png",
    "./ipad1/rekisi.png",
    "./ipad1/hukusi.png",
    "./ipad1/kagaku.png",
    "./ipad1/gizyutu.png",
    "./ipad1/geizyutu.png",
    "./ipad1/supotu.png",
    "./ipad1/bunngaku.png",
    "./ipad1/YA.png",
    "./ipad1/PC.png",
    "./ipad1/kinnyuu.png",
    "./ipad1/seizi.png",
    "./ipad1/yousyo.png",

    // 3階
    "./ipad1/kyoudo.png",

    // ボタン画像
    "./btn/btn-new.png",
    "./btn/btn-zassi.png",
    "./btn/btn-ikikata.png",
    "./btn/btn-ryokou.png",
    "./btn/btn-kennkou.png",
    "./btn/btn-enngei.png",
    "./btn/btn-komikku.png",
    "./btn/btn-bunnka.png",
    "./btn/btn-genngo.png",
    "./btn/btn-ryouri.png",
    "./btn/btn-fassyonn.png",
    "./btn/btn-kosodate.png",
    "./btn/btn-bs.png",
    "./btn/btn-ehonn.png",
    "./btn/btn-yomimono.png",
    "./btn/btn-gakusyu.png",
    "./btn/btn-hatena.png",
    "./btn/btn-syousetu.png",
    "./btn/btn-sinnri.png",
    "./btn/btn-rekisi.png",
    "./btn/btn-hukusi.png",
    "./btn/btn-kagaku.png",
    "./btn/btn-gizyutu.png",
    "./btn/btn-geizyutu.png",
    "./btn/btn-supotu.png",
    "./btn/btn-bunngaku.png",
    "./btn/btn-YA.png",
    "./btn/btn-PC.png",
    "./btn/btn-kinnyuu.png",
    "./btn/btn-seizi.png",
    "./btn/btn-yousyo.png",
    "./btn/btn-kyoudo.png"
];

// QRコード生成ライブラリ
const QR_LIBRARY =
    "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

// 初回インストール
self.addEventListener("install", function(event) {
    event.waitUntil(
        (async function() {
            const cache = await caches.open(CACHE_NAME);

            // 必要なHTMLと画像を保存
            await cache.addAll(FILES_TO_CACHE);

            // QRコード用ライブラリも保存
            try {
                await cache.add(QR_LIBRARY);
            } catch (error) {
                console.warn(
                    "QRコードライブラリの保存に失敗",
                    error
                );
            }

            await self.skipWaiting();
        })()
    );
});

// 新しいバージョンへの切り替え
self.addEventListener("activate", function(event) {
    event.waitUntil(
        (async function() {
            const cacheNames = await caches.keys();

            await Promise.all(
                cacheNames
                    .filter(function(name) {
                        return (
                            name.startsWith("ogk-map-ipad-") &&
                            name !== CACHE_NAME
                        );
                    })
                    .map(function(name) {
                        return caches.delete(name);
                    })
            );

            await self.clients.claim();
        })()
    );
});

// 通信の処理
self.addEventListener("fetch", function(event) {

    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    const scopePath =
        new URL(self.registration.scope).pathname;

    const inScope =
        url.origin === self.location.origin &&
        url.pathname.startsWith(scopePath);

    const isMapHtml =
        inScope &&
        url.pathname.endsWith("/map-ipad.html");

    const isImage =
        inScope &&
        (
            url.pathname.includes("/ipad1/") ||
            url.pathname.includes("/btn/")
        );

    const isQrLibrary =
        request.url === QR_LIBRARY;

    // 館内マップ以外の通信には干渉しない
    if (!isMapHtml && !isImage && !isQrLibrary) {
        return;
    }

    event.respondWith(
        (async function() {

            const cache = await caches.open(CACHE_NAME);

            // HTMLはオンライン時に最新版を取得
            if (isMapHtml) {
                try {
                    const response = await fetch(request);

                    if (response.ok) {
                        await cache.put(
                            request,
                            response.clone()
                        );
                    }

                    return response;

                } catch (error) {

                    const cachedResponse =
                        await cache.match(
                            request,
                            { ignoreSearch: true }
                        );
