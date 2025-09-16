(function () {

    // Sabit Keyler ve URL'ler
    const API_URL = "https://gist.githubusercontent.com/sevindi/8bcbde9f02c1d4abe112809c974e1f49/raw/9bf93b58df623a9b16f1db721cd0a7a539296cf0/products.json";
    const EB_DOMAIN = "https://www.e-bebek.com";
    const LOCAL_STORAGE_KEY = "carousel_products";
    const FAVORITES_KEY = "carousel_favorites";
    const CACHE_VERSION = "v1";

    // Ana Sayfada mıyız
    function checkHomePage() {
        var currentPath = window.location.pathname || "/";
        var isHomePage = currentPath === "/" && !/\/[A-Za-z0-9]/.test(currentPath);
        return isHomePage;
    }

    // Ana sayfa değilse çık
    if (!checkHomePage()) {
        console.log("wrong page");
        return;
    }

    // Fiyatları sayıya çevir
    function parsePrice(price) {
        if (price === null || price === undefined) return null;
        var cleanPrice = typeof price === "number"
            ? price
            : parseFloat(String(price).replace(/[^\d.,-]/g, "").replace(",", "."));
        return isNaN(cleanPrice) ? null : cleanPrice;
    }

    function formatPrice(price) {
        var parsedPrice = parsePrice(price);
        if (parsedPrice === null) return "0,00 ₺";
        return parsedPrice.toLocaleString("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }) + " ₺";
    }

    // Eksik URL'yi tamamla
    function makeFullUrl(url) {
        if (!url) return null;
        if (/^https?:\/\//i.test(url)) return url;
        return EB_DOMAIN + (url.startsWith("/") ? url : "/" + url);
    }

    // Product key oluştur
    function getProductKey(product) {
        if (product && (product.id || product.sku)) return String(product.id || product.sku);
        if (product && product.url) return "url:" + makeFullUrl(product.url);
        if (product && product.name) return "name:" + product.name.trim().toLowerCase();
        return "unknown:" + Math.random().toString(36).slice(2);
    }

    // LocalStorage işlemleri
    function getFromStorage(key, defaultValue) {
        try {
            var data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    function saveToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {}
    }

    // Cache temizleme
    window.clearCarouselCache = function () {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        localStorage.removeItem(FAVORITES_KEY);
        console.log("🗑️ Carousel cache temizlendi. Sayfayı yenileyin.");
    };

    // Favoriler
    var favorites = getFromStorage(FAVORITES_KEY, []);
    if (!Array.isArray(favorites)) favorites = [];

    function addToFavorites(key, isAdd) {
        var favoriteSet = new Set(favorites);
        if (isAdd) favoriteSet.add(key);
        else favoriteSet.delete(key);
        favorites = Array.from(favoriteSet);
        saveToStorage(FAVORITES_KEY, favorites);
    }

    function isFavorite(key) {
        return favorites.includes(key);
    }

    // CSS stilleri
    function addCarouselStyles() {
        if (document.getElementById("carousel-styles")) return;
        var styleElement = document.createElement("style");
        styleElement.id = "carousel-styles";
        styleElement.textContent = `
            #custom-carousel {
                margin: 20px 0;
                font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;
                position: relative;
                z-index: 1;
                background: #fff;
                clear: both;
            }
            #custom-carousel .carousel-title {
                font-size: 24px;
                font-weight: 700;
                margin: 0 0 16px 0;
                padding: 0 16px;
                color: #333;
            }
            .carousel-wrapper {
                position: relative;
                overflow: hidden;
                padding: 0 16px;
            }
            .carousel-container {
                display: flex;
                gap: 12px;
                transition: transform .3s ease;
                overflow-x: auto;
                scroll-behavior: smooth;
                padding-bottom: 12px;
                scrollbar-width: thin;
                scrollbar-color: #ccc transparent;
            }
            .carousel-container::-webkit-scrollbar { height: 6px; }
            .carousel-container::-webkit-scrollbar-thumb {
                background: #ccc;
                border-radius: 3px;
            }
            .product-card {
                min-width: 200px;
                max-width: 200px;
                border: 1px solid #eee;
                border-radius: 12px;
                padding: 14px;
                background: #fff;
                position: relative;
                cursor: pointer;
                transition: box-shadow .25s ease, transform .2s ease;
                flex-shrink: 0;
                box-sizing: border-box;
            }
            .product-card:hover {
                box-shadow: 0 6px 18px rgba(0,0,0,.08);
                transform: translateY(-2px);
            }
            .product-image {
                width: 100%;
                height: 170px;
                object-fit: contain;
                border-radius: 8px;
                margin-bottom: 10px;
                background: #fafafa;
            }
            .product-name {
                font-size: 14px;
                line-height: 1.35;
                color: #333;
                margin: 8px 0;
                height: 38px;
                overflow: hidden;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }
            .price-container {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 6px;
            }
            .original-price {
                text-decoration: line-through;
                color: #9aa;
                font-size: 13px;
            }
            .current-price {
                color: #e60012;
                font-weight: 700;
                font-size: 16px;
            }
            .discount-amount {
                color: #27ae60;
                font-size: 12px;
                font-weight: 600;
            }
            .heart-icon {
                position: absolute;
                top: 12px;
                right: 12px;
                font-size: 18px;
                cursor: pointer;
                transition: transform .2s ease;
                z-index: 2;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                background: rgba(255,255,255,.95);
                box-shadow: 0 2px 8px rgba(0,0,0,.08);
                color: #ccc;
            }
            .heart-icon:hover { transform: scale(1.1); }
            .heart-icon.favorited { color: #ff7a00; }
            .product-image.placeholder {
                background: linear-gradient(135deg, #f5f5f5 0%, #eeeeee 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #999;
                font-size: 12px;
                text-align: center;
            }
        `;
        document.head.appendChild(styleElement);
    }

    // Ürün kartı
    function createProductCard(product) {
        var productKey = getProductKey(product);
        var productUrl = makeFullUrl(product && product.url);
        var productName = product?.name || "Ürün adı mevcut değil";

        var currentPrice = parsePrice(product?.price);
        var originalPrice = parsePrice(product?.original_price);

        var cardElement = document.createElement("div");
        cardElement.className = "product-card";
        cardElement.setAttribute("role", "button");
        cardElement.setAttribute("tabindex", "0");

        cardElement.onclick = function (e) {
            if (e.target.closest(".heart-icon")) return;
            if (productUrl) window.open(productUrl, "_blank");
        };

        var imageElement = document.createElement("div");
        imageElement.className = "product-image placeholder";
        imageElement.textContent = "Ürün Resmi";

        if (product?.img) {
            var realImage = new Image();
            realImage.onload = function () {
                var imgTag = document.createElement("img");
                imgTag.className = "product-image";
                imgTag.src = this.src;
                imgTag.loading = "lazy";
                imgTag.alt = productName;
                imageElement.replaceWith(imgTag);
            };
            realImage.src = makeFullUrl(product.img);
        }

        var nameElement = document.createElement("div");
        nameElement.className = "product-name";
        nameElement.textContent = productName;

        var priceWrapper = document.createElement("div");
        priceWrapper.className = "price-container";

        if (currentPrice !== null && originalPrice !== null && currentPrice !== originalPrice) {
            var originalPriceEl = document.createElement("span");
            originalPriceEl.className = "original-price";
            originalPriceEl.textContent = formatPrice(originalPrice);

            var currentPriceEl = document.createElement("span");
            currentPriceEl.className = "current-price";
            currentPriceEl.textContent = formatPrice(currentPrice);

            var discountEl = document.createElement("div");
            discountEl.className = "discount-amount";
            var discountAmount = Math.max(0, originalPrice - currentPrice);
            discountEl.textContent = discountAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺ indirim";

            priceWrapper.appendChild(originalPriceEl);
            priceWrapper.appendChild(currentPriceEl);
            priceWrapper.appendChild(discountEl);
        } else if (currentPrice !== null) {
            var currentPriceEl = document.createElement("span");
            currentPriceEl.className = "current-price";
            currentPriceEl.textContent = formatPrice(currentPrice);
            priceWrapper.appendChild(currentPriceEl);
        } else {
            var noPriceEl = document.createElement("span");
            noPriceEl.className = "current-price";
            noPriceEl.style.color = "#999";
            noPriceEl.textContent = "Fiyat bilgisi yok";
            priceWrapper.appendChild(noPriceEl);
        }

        var heartIcon = document.createElement("span");
        heartIcon.className = "heart-icon";
        heartIcon.innerHTML = "&#10084;";
        if (isFavorite(productKey)) heartIcon.classList.add("favorited");

        heartIcon.onclick = function (e) {
            e.stopPropagation();
            var newState = !isFavorite(productKey);
            addToFavorites(productKey, newState);
            heartIcon.classList.toggle("favorited", newState);
        };

        cardElement.appendChild(imageElement);
        cardElement.appendChild(nameElement);
        cardElement.appendChild(priceWrapper);
        cardElement.appendChild(heartIcon);

        return cardElement;
    }

    // Carousel oluştur
    function renderCarousel(products) {
        var existingCarousel = document.getElementById("custom-carousel");
        if (existingCarousel) existingCarousel.remove();

        addCarouselStyles();

        var carouselRoot = document.createElement("div");
        carouselRoot.id = "custom-carousel";

        var titleElement = document.createElement("h2");
        titleElement.className = "carousel-title";
        titleElement.textContent = "Beğenebileceğinizi düşündüklerimiz";

        var wrapperElement = document.createElement("div");
        wrapperElement.className = "carousel-wrapper";

        var containerElement = document.createElement("div");
        containerElement.className = "carousel-container";

        products.forEach(function (product) {
            containerElement.appendChild(createProductCard(product));
        });

        wrapperElement.appendChild(containerElement);
        carouselRoot.appendChild(titleElement);
        carouselRoot.appendChild(wrapperElement);

        insertCarouselToPage(carouselRoot);
    }

    // Carousel sayfaya ekle
    function insertCarouselToPage(carouselElement) {
        var h2Target = document.querySelector("div.banner__titles > h2");
        if (h2Target) {
            h2Target.parentElement.insertAdjacentElement("beforebegin", carouselElement);
            return;
        }
        var mainContent = document.querySelector('main') || document.querySelector('.container') || document.body;
        mainContent.appendChild(carouselElement);
    }

    // Ürünleri yükle
    function loadProducts() {
        var cachedData = getFromStorage(LOCAL_STORAGE_KEY);
        if (cachedData &&
            cachedData.version === CACHE_VERSION &&
            Array.isArray(cachedData.items) &&
            cachedData.items.length > 0) {
            renderCarousel(cachedData.items);
            return;
        }

        fetch(API_URL, { method: "GET", cache: "no-store" })
            .then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
            })
            .then(function (products) {
                saveToStorage(LOCAL_STORAGE_KEY, { version: CACHE_VERSION, items: products });
                renderCarousel(products);
            })
            .catch(function (error) {
                console.error("Ürünler alınamadı:", error);
            });
    }

    // Başlat
    loadProducts();

})();
