(function() {
    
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
    // Ana sayfa değilse wrong page
    if (!checkHomePage()) {
        console.log("wrong page");
        return;
    }

    // Fiyatları sayıya çevir ve formatla
    function parsePrice(price) {
        if (price === null || price === undefined) return null;
        var cleanPrice = typeof price === "number" ? price : parseFloat(String(price).replace(/[^\d.,-]/g, "").replace(",", "."));
        return isNaN(cleanPrice) ? null : cleanPrice;
    }

    function formatPrice(price) {
        var parsedPrice = parsePrice(price);
        if (parsedPrice === null) return "0,00 ₺";
        return parsedPrice.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
    }

    // Eksik URL'yi tamamla, domain ekle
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

    // Verileri LocalStorage'den oku 
    function getFromStorage(key, defaultValue) {
        try {
            var data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    // Verileri LocalStorage'e kaydet
    function saveToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // Hata durumunda sessiz kal
        }
    }

    // Cache temizleme fonksiyonu
    window.clearCarouselCache = function() {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        localStorage.removeItem(FAVORITES_KEY);
        console.log("🗑️ Carousel cache temizlendi. Sayfayı yenileyin.");
    };

    // Favoriler
    var favorites = getFromStorage(FAVORITES_KEY, []);
    if (!Array.isArray(favorites)) favorites = [];

    function addToFavorites(key, isAdd) {
        var favoriteSet = new Set(favorites);
        if (isAdd) {
            favoriteSet.add(key);
        } else {
            favoriteSet.delete(key);
        }
        favorites = Array.from(favoriteSet);
        saveToStorage(FAVORITES_KEY, favorites);
    }
    // Favori mi
    function isFavorite(key) {
        return favorites.includes(key);
    }

    // CSS stilleri ekle
    function addCarouselStyles() {
        if (document.getElementById("carousel-styles")) return;
        
        var styleElement = document.createElement("style");
        styleElement.id = "carousel-styles";
        styleElement.textContent = `
            #custom-carousel { 
                margin: 20px 0; 
                font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif; 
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

            @media (max-width: 768px) {
                #custom-carousel .carousel-title { padding: 0 12px; font-size: 20px; }
                .carousel-wrapper { padding: 0 12px; }
                .product-card { min-width: 160px; max-width: 160px; padding: 12px; }
                .product-image { height: 140px; }
            }
            @media (max-width: 480px) {
                .carousel-container { gap: 10px; }
                .product-card { min-width: 140px; max-width: 140px; padding: 10px; }
                .product-image { height: 120px; }
                .heart-icon { width: 28px; height: 28px; font-size: 16px; }
            }
        `;
        document.head.appendChild(styleElement);
    }

    // Ürünlerin kartını oluştur
    function createProductCard(product) {
        var productKey = getProductKey(product);
        var productUrl = makeFullUrl(product && product.url);
        var productName = product && product.name ? product.name : "Ürün adı mevcut değil";

        var currentPrice = parsePrice(product && product.price);
        var originalPrice = parsePrice(product && product.original_price);

        // Ana kart
        var cardElement = document.createElement("div");
        cardElement.className = "product-card";
        cardElement.setAttribute("role", "button");
        cardElement.setAttribute("tabindex", "0");
        
        // Tıklayınca yeni sekmede aç
        cardElement.onclick = function(e) {
            if (e.target.closest(".heart-icon")) return;
            if (productUrl) window.open(productUrl, "_blank");
        };

        // Ürün resmi
        var imageElement = document.createElement("div");
        imageElement.className = "product-image placeholder";
        imageElement.textContent = "Ürün Resmi";
        
        // Resmi yükle
        if (product && product.img) {
            var realImage = new Image();
            realImage.onload = function() {
                var imgTag = document.createElement("img");
                imgTag.className = "product-image";
                imgTag.src = this.src;
                imgTag.loading = "lazy";
                imgTag.alt = productName;
                imageElement.replaceWith(imgTag);
            };
            realImage.onerror = function() {
                // Hata olursa placeholder kalsın
            };
            realImage.src = makeFullUrl(product.img);
        }

        // Ürün adı
        var nameElement = document.createElement("div");
        nameElement.className = "product-name";
        nameElement.textContent = productName;

        // Fiyat kısmını oluştur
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

        // Kalp ikonu
        var heartIcon = document.createElement("span");
        heartIcon.className = "heart-icon";
        heartIcon.setAttribute("aria-label", "Favorilere ekle");
        heartIcon.innerHTML = "&#10084;";
        
        if (isFavorite(productKey)) {
            heartIcon.classList.add("favorited");
        }

        heartIcon.onclick = function(e) {
            e.stopPropagation();
            var newFavoriteState = !isFavorite(productKey);
            addToFavorites(productKey, newFavoriteState);
            heartIcon.classList.toggle("favorited", newFavoriteState);
        };

        // Elementleri birleştir
        cardElement.appendChild(imageElement);
        cardElement.appendChild(nameElement);
        cardElement.appendChild(priceWrapper);
        cardElement.appendChild(heartIcon);
        
        return cardElement;
    }

    // Carousel'i oluşturma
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

        products.forEach(function(product) {
            containerElement.appendChild(createProductCard(product));
        });

        wrapperElement.appendChild(containerElement);
        carouselRoot.appendChild(titleElement);
        carouselRoot.appendChild(wrapperElement);

        insertCarouselToPage(carouselRoot);
    }

    // Carousel'i sayfaya ekle
    function insertCarouselToPage(carouselElement) {
        var possibleSelectors = [
            ".homepage-slider",
            ".main-banner",
            ".hero-section",
            ".home-hero",
            ".homepage .hero",
            ".main-slider",
            ".swiper-container",
            ".swiper",
            "section[role='banner']"
        ];
        
        var targetElement = null;
        
        for (var i = 0; i < possibleSelectors.length; i++) {
            var element = document.querySelector(possibleSelectors[i]);
            if (element && element.parentElement) {
                targetElement = element.parentElement;
                element.insertAdjacentElement("afterend", carouselElement);
                return;
            }
        }

        // Alternatif yerleştirme
        targetElement = document.querySelector("main") || 
                      document.querySelector(".container") || 
                      document.querySelector("#content") || 
                      document.body;
                      
        if (targetElement.firstChild) {
            targetElement.insertBefore(carouselElement, targetElement.firstChild);
        } else {
            targetElement.appendChild(carouselElement);
        }
    }

    // Ürünleri yükle
    function loadProducts() {
        var cachedData = getFromStorage(LOCAL_STORAGE_KEY);
        
        // Cache'den kontrol et
        if (cachedData && 
            cachedData.version === CACHE_VERSION && 
            Array.isArray(cachedData.items) && 
            cachedData.items.length > 0) {
            renderCarousel(cachedData.items);
            return;
        }

        // API'den yükle
        fetch(API_URL, { 
            method: "GET", 
            cache: "no-store" 
        })
        .then(function(response) {
            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }
            return response.json();
        })
        .then(function(products) {
            saveToStorage(LOCAL_STORAGE_KEY, { 
                version: CACHE_VERSION, 
                items: products 
            });
            renderCarousel(products);
        })
        .catch(function(error) {
            console.error("Ürünler alınamadı:", error);
        });
    }

    // Yükle
    loadProducts();


})();
