// src/pages/Home.jsx
import React, {useState, useEffect} from "react";
import {
    Menu, User, ShoppingBag, X,
    Grid, Layers, Frame, Star, TrendingUp, Tag,
    Palette, UserCircle, Package, Heart, Settings,
    HelpCircle, Mail, MessageCircle, MapPin, Truck
} from "lucide-react";
import {useCart} from "../Context/CartContext";
import {useNavigate} from "react-router-dom";
import "./Home.css";
import Navbar from "../components/Navbar";

const Home = () => {
    const {addToCart, getCartItemsCount} = useCart();
    const navigate = useNavigate();

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ADD SHIPPING STATE
    const [shippingInfo, setShippingInfo] = useState({
        minShippingPrice: 0,
        freeShippingThreshold: 0,
        isLoaded: false
    });

    // Backend API base URL - Use the same URL as in your controllers
    const BACKEND_URL = 'http://192.168.0.100:3000';

    // Fetch products and categories on component mount
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);

                console.log('🔍 Fetching data from backend...');
                console.log('📍 Backend URL:', BACKEND_URL);

                // Test if API is accessible first - use a public endpoint
                console.log('🏥 Testing public endpoint...');
                const healthResponse = await fetch(`${BACKEND_URL}/api/posters?limit=1`);
                console.log('🏥 Health check status:', healthResponse.status);

                if (!healthResponse.ok && healthResponse.status !== 401) {
                    throw new Error(`Backend server not reachable. Status: ${healthResponse.status}`);
                }

                // Fetch posters from the main posters endpoint (should be public)
                console.log('📚 Fetching posters from main endpoint...');
                const postersResponse = await fetch(`${BACKEND_URL}/api/posters?limit=20`);

                console.log('📡 Posters response status:', postersResponse.status);

                if (!postersResponse.ok) {
                    // If main endpoint fails, try public endpoint structure
                    console.log('🔄 Trying alternative endpoint structure...');
                    const altResponse = await fetch(`${BACKEND_URL}/api/public/posters`);

                    if (!altResponse.ok) {
                        const errorText = await postersResponse.text();
                        console.error('❌ Poster endpoints failed:', errorText);

                        // Check if it's an authentication issue
                        if (postersResponse.status === 401) {
                            throw new Error('API requires authentication. Please check your backend routes are properly configured for public access.');
                        } else {
                            throw new Error(`Failed to fetch posters: ${postersResponse.status} ${postersResponse.statusText}`);
                        }
                    }

                    const altData = await altResponse.json();
                    console.log('✅ Alternative posters data received:', altData);
                    processPostersData(altData);
                } else {
                    const postersData = await postersResponse.json();
                    console.log('✅ Main posters data received:', postersData);
                    processPostersData(postersData);
                }

                // Fetch categories
                console.log('📂 Fetching categories...');
                const categoriesResponse = await fetch(`${BACKEND_URL}/api/categories`);
                if (categoriesResponse.ok) {
                    const categoriesData = await categoriesResponse.json();
                    console.log('✅ Categories data received:', categoriesData);
                    setCategories(categoriesData);
                } else {
                    console.warn('⚠️ Categories endpoint not available');
                }

                // ADD: Fetch shipping information
                await fetchShippingInfo();

            } catch (err) {
                console.error('❌ Error fetching data:', err);
                setError(`Failed to load products: ${err.message}. Make sure: 1) Backend is running, 2) CORS is configured, 3) API routes are public.`);
            } finally {
                setLoading(false);
            }
        };

        // Helper function to process posters data
        const processPostersData = (postersData) => {
            // Handle different response formats
            let postersArray = postersData;
            if (postersData.posters) {
                postersArray = postersData.posters;
            } else if (postersData.results) {
                postersArray = postersData.results;
            }

            console.log('🎨 Raw posters array:', postersArray);

            if (!Array.isArray(postersArray)) {
                console.error('❌ Posters data is not an array:', postersArray);
                setProducts([]);
                return;
            }

            // Filter out any custom poster that might be in the database (id 999)
            const filteredPosters = postersArray.filter(poster => poster.id !== 999);

            console.log('🎨 Filtered posters (excluding custom):', filteredPosters);

            // Transform poster data to match your component structure WITH DISCOUNT SUPPORT
            const transformedProducts = filteredPosters.map(poster => {
                const originalPrice = parseFloat(poster.price) || 0;
                const discountPrice = poster.discount_price ? parseFloat(poster.discount_price) : null;
                const finalPrice = discountPrice && discountPrice < originalPrice ? discountPrice : originalPrice;
                const discountPercentage = discountPrice ? Math.round(((originalPrice - discountPrice) / originalPrice) * 100) : 0;
                const hasDiscount = discountPrice && discountPrice < originalPrice;

                // Get the full image URL
                const imageUrl = getImageUrl(poster.image_url);

                console.log(`🖼️ Poster ${poster.id}:`, {
                    title: poster.title,
                    originalPrice,
                    discountPrice,
                    finalPrice,
                    imageUrl,
                    rawImageUrl: poster.image_url
                });

                return {
                    id: poster.id,
                    title: poster.title,
                    description: poster.description || "No description available",
                    type: poster.category_name ? `${poster.category_name} • 30×40 cm` : 'Standard Frame • 30×40 cm',
                    price: finalPrice,
                    originalPrice: originalPrice,
                    discountPrice: discountPrice,
                    discountPercentage: discountPercentage,
                    hasDiscount: hasDiscount,
                    isText: false, // All regular posters are image posters
                    image: imageUrl,
                    category_name: poster.category_name,
                    content: null,
                    originalData: poster
                };
            });

            // Add custom poster as a special product - ONLY ONE CUSTOM POSTER
            const customPoster = {
                id: 999,
                title: "Custom Poster - Upload Your Design",
                description: "Upload your own image and create a custom poster. We'll print your design on high-quality poster paper.",
                type: "Custom Design • Multiple Sizes",
                price: 250.00,
                originalPrice: 350.00,
                discountPrice: 250.00,
                discountPercentage: 29,
                hasDiscount: true,
                isText: true, // This is explicitly a text poster for homepage display
                image: null,
                category_name: "Custom",
                content: {
                    title: "UPLOAD",
                    subtitle: "YOUR",
                    title2: "DESIGN",
                    subtitle2: "HERE!"
                },
                originalData: {
                    id: 999,
                    title: "Custom Poster - Upload Your Design",
                    description: "Upload your own image and create a custom poster. We'll print your design on high-quality poster paper.",
                    price: 250.00,
                    image_url: null,
                    stock: 9999,
                    category_name: "Custom",
                    is_custom: true
                }
            };

            // Add custom poster to the beginning of the products array
            transformedProducts.unshift(customPoster);

            console.log('🎨 Final transformed products:', transformedProducts);
            setProducts(transformedProducts);
        };

        // ADD THIS FUNCTION TO FETCH SHIPPING INFORMATION
        const fetchShippingInfo = async () => {
            try {
                console.log("🚚 Fetching shipping info for home page...");
                const response = await fetch(`${BACKEND_URL}/api/delivery-pricing`);

                if (response.ok) {
                    const data = await response.json();
                    console.log("✅ Shipping info loaded:", data);

                    // Calculate minimum shipping price from all governorates
                    const shippingPrices = Object.values(data.pricing || {});
                    const minShippingPrice = shippingPrices.length > 0 ? Math.min(...shippingPrices) : 0;

                    setShippingInfo({
                        minShippingPrice: minShippingPrice,
                        freeShippingThreshold: data.freeShippingThreshold || 2500,
                        isLoaded: true
                    });
                } else {
                    console.warn("⚠️ Using default shipping info");
                    setShippingInfo({
                        minShippingPrice: 50, // Default minimum
                        freeShippingThreshold: 2500,
                        isLoaded: true
                    });
                }
            } catch (error) {
                console.error("❌ Error fetching shipping info:", error);
                setShippingInfo({
                    minShippingPrice: 50,
                    freeShippingThreshold: 2500,
                    isLoaded: true
                });
            }
        };

        fetchData();
    }, []);

    // Helper function for image URLs - IMPROVED VERSION
    const getImageUrl = (url) => {
        if (!url) {
            console.log('🖼️ No URL provided, using fallback');
            return getFallbackImage(0);
        }

        if (url.startsWith('http')) {
            console.log('🖼️ Using absolute URL:', url);
            return url;
        }

        // Handle different URL formats
        let cleanPath = url;
        if (!url.startsWith('/')) {
            cleanPath = `/${url}`;
        }

        // Remove any double slashes
        cleanPath = cleanPath.replace(/\/\//g, '/');

        const fullUrl = `${BACKEND_URL}${cleanPath}`;
        console.log('🖼️ Constructed full URL:', fullUrl);
        return fullUrl;
    };

    // Helper function for fallback images
    const getFallbackImage = (id) => {
        const images = [
            "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80",
            "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80",
            "https://images.unsplash.com/photo-1541961017774-22349e4a1262?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80"
        ];
        return images[id % images.length];
    };

    // Rest of your component remains the same...
    const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

    const handleAddToCart = (product, e) => {
        e.stopPropagation(); // Prevent navigation when clicking add to cart

        // For custom poster, navigate to custom poster page instead of adding to cart directly
        if (product.id === 999) {
            navigate('/poster/999');
            return;
        }

        const cartItem = {
            id: product.id,
            title: product.title,
            price: product.price,
            image_url: product.image,
            quantity: 1,
            originalPrice: product.originalPrice,
            hasDiscount: product.hasDiscount,
            discountPercentage: product.discountPercentage
        };

        addToCart(cartItem);
        alert(`${product.title} added to cart!`);
    };

    const handlePosterClick = (poster) => {
        console.log('🖱️ Clicked poster:', poster.id, poster.title);
        // Navigate to product detail page
        navigate(`/poster/${poster.id}`);
    };

    // Get frame style class based on product - HOME SPECIFIC
    const getHomeFrameStyle = (product, index) => {
        const frameStyles = [
            'home-frame-modern-black',
            'home-frame-gallery',
            'home-frame-floating',
            'home-frame-minimal',
            'home-frame-luxury',
            'home-frame-text-poster',
            'home-frame-text-poster-2',
            'home-frame-text-poster-3'
        ];

        if (product.isText) {
            // For custom poster, use a specific style
            if (product.id === 999) {
                return 'home-frame-custom-poster';
            }
            return frameStyles[5 + (index % 3)]; // Use text poster frames
        }
        return frameStyles[index % 5]; // Use regular frames
    };

    return (
        <div className="home-page">
            <Navbar/>

            {/* UPDATE MARQUEE TO INCLUDE SHIPPING PRICE */}
            <div className="home-marquee">
                {shippingInfo.isLoaded ? (
                    <span>
                        SHIPPING FROM LE {shippingInfo.minShippingPrice} •
                        FREE SHIPPING OVER LE {shippingInfo.freeShippingThreshold} •
                        LIMITED EDITION DESIGNS AVAILABLE NOW
                    </span>
                ) : (
                    <span>SHIPPING ALL OVER EGYPT • FREE SHIPPING ABOVE 2500 EGP • LIMITED EDITION DESIGNS AVAILABLE NOW</span>
                )}
            </div>

            {/* ADD SHIPPING INFO BANNER BELOW HERO - ONLY SHOW IF MIN SHIPPING PRICE > 0 */}
            {shippingInfo.isLoaded && shippingInfo.minShippingPrice > 0 && (
                <div className="home-shipping-banner">
                    <div className="home-container">
                        <div className="home-shipping-content">
                            <Truck size={20} />
                            <div className="home-shipping-text">
                                <strong>Shipping starts from LE {shippingInfo.minShippingPrice}</strong>
                                <span>Free shipping on orders over LE {shippingInfo.freeShippingThreshold}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section
                className="home-hero-header"
                style={{
                    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.7)), url("/BackGroundImage.jpg")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat'
                }}
            >
                <div className="home-hero-content">
                    <h1>FLXR STUDIOS</h1>
                    <p>Expressing what words can't through bold, loud designs</p>
                    <button
                        className="home-hero-btn"
                        onClick={() => document.getElementById('products').scrollIntoView({ behavior: 'smooth' })}
                    >
                        Shop Now
                    </button>
                </div>
            </section>

            {/* Products Section */}
            <section className="home-products home-section" id="products">
                <div className="home-container">
                    <h2 className="home-section-title">FEATURED POSTERS</h2>

                    {loading && (
                        <div className="home-loading" style={{textAlign: 'center', padding: '60px', fontSize: '18px'}}>
                            <div style={{display: 'inline-block', marginRight: '10px'}}>⏳</div>
                            Loading products from server...
                            <div style={{fontSize: '14px', marginTop: '10px', color: '#666'}}>
                                Backend: {BACKEND_URL}
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="home-error" style={{
                            textAlign: 'center',
                            padding: '40px',
                            color: '#dc3545',
                            background: '#ffeaea',
                            borderRadius: '8px',
                            margin: '20px 0',
                            border: '1px solid #dc3545'
                        }}>
                            <strong>❌ Error Loading Products:</strong>
                            <div style={{marginTop: '10px', fontSize: '14px'}}>{error}</div>
                            <div style={{marginTop: '10px', fontSize: '12px', color: '#666'}}>
                                Please ensure:
                                <ul style={{textAlign: 'left', margin: '10px 0'}}>
                                    <li>Backend server is running on port 3000</li>
                                    <li>API routes are configured for public access</li>
                                    <li>CORS is properly configured</li>
                                    <li>Check browser console for detailed errors</li>
                                </ul>
                            </div>
                            <button
                                onClick={() => window.location.reload()}
                                style={{
                                    marginTop: '15px',
                                    padding: '8px 16px',
                                    background: '#dc3545',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {!loading && !error && products.length === 0 && (
                        <div className="home-no-products" style={{textAlign: 'center', padding: '60px', color: '#666'}}>
                            <p style={{fontSize: '18px', marginBottom: '10px'}}>📭 No posters found in database</p>
                            <p style={{fontSize: '14px'}}>Please check if your server is running and has poster data.</p>
                            <button
                                onClick={() => window.location.reload()}
                                style={{
                                    marginTop: '15px',
                                    padding: '8px 16px',
                                    background: '#007bff',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Refresh
                            </button>
                        </div>
                    )}

                    {!loading && !error && products.length > 0 && (
                        <>
                            <p style={{textAlign: 'center', marginBottom: '30px', color: '#666'}}>
                                Found {products.length} posters • Backend: {BACKEND_URL}
                            </p>
                            <div className="home-product-grid">
                                {products.map((product, index) => (
                                    <div
                                        key={product.id}
                                        className="home-product-card"
                                        onClick={() => handlePosterClick(product)}
                                        style={{cursor: 'pointer'}}
                                    >
                                        <div className="home-product-frame">
                                            <div className={`home-frame-inner ${getHomeFrameStyle(product, index)}`}>
                                                {/* DISCOUNT BADGE */}
                                                {product.hasDiscount && (
                                                    <div className="home-discount-badge">
                                                        {product.discountPercentage}% OFF
                                                    </div>
                                                )}

                                                {product.isText ? (
                                                    <div className="home-poster-content">
                                                        <div className="home-poster-title">{product.content?.title}</div>
                                                        <div
                                                            className="home-poster-subtitle">{product.content?.subtitle}</div>
                                                        {product.content?.title2 && (
                                                            <>
                                                                <div
                                                                    className="home-poster-title">{product.content.title2}</div>
                                                                <div
                                                                    className="home-poster-subtitle">{product.content.subtitle2}</div>
                                                            </>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={product.image}
                                                        alt={product.title}
                                                        className="home-poster-image"
                                                        onError={(e) => {
                                                            console.warn(`🖼️ Image failed to load: ${product.image}`);
                                                            console.log(`🖼️ Original URL: ${product.originalData?.image_url}`);
                                                            e.target.src = getFallbackImage(product.id);
                                                        }}
                                                        onLoad={() => console.log(`✅ Image loaded: ${product.image}`)}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                        <div className="home-product-info">
                                            <h3 className="home-product-title">{product.title}</h3>
                                            <p className="home-product-frame-type">{product.type}</p>

                                            {/* PRICE SECTION WITH DISCOUNT */}
                                            <div className="home-product-price-section">
                                                <span className="home-product-current-price">
                                                    LE {product.price.toFixed(2)}
                                                </span>
                                                {product.hasDiscount && (
                                                    <span className="home-product-original-price">
                                                        LE {product.originalPrice.toFixed(2)}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                className={`home-add-to-cart-btn ${product.hasDiscount ? 'home-discount-btn' : ''}`}
                                                onClick={(e) => handleAddToCart(product, e)}
                                            >
                                                {product.id === 999 ? 'Customize Now' : '+ Add to Cart'}
                                                {product.hasDiscount && (
                                                    <span className="home-cart-discount-badge">
                                                        {product.discountPercentage}% OFF
                                                    </span>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </section>

            {/* Side Menu */}
            {isMenuOpen && (
                <>
                    <div className="home-menu-overlay" onClick={toggleMenu}></div>
                    <div className="home-side-menu">
                        <header style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '20px',
                            borderBottom: '2px solid #333'
                        }}>
                            <h2 style={{margin: 0, color: 'white'}}>MENU</h2>
                            <button
                                onClick={toggleMenu}
                                aria-label="Close Menu"
                                style={{background: 'none', border: 'none', color: 'white', cursor: 'pointer'}}
                            >
                                <X size={20}/>
                            </button>
                        </header>
                        <div className="home-menu-content">
                            {/* Categories Section */}
                            <div className="home-menu-section">
                                <h3><Grid size={18}/> Categories</h3>
                                <ul className="home-menu-list">
                                    <li><a href="#products"><Layers size={16}/> All Collections</a></li>
                                    {categories.map(category => (
                                        <li key={category.id}>
                                            <a href={`/category/${category.id}`}>
                                                <Frame size={16}/> {category.name}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Shop Section */}
                            <div className="home-menu-section">
                                <h3><ShoppingBag size={18}/> Shop</h3>
                                <ul className="home-menu-list">
                                    <li><a href="#products"><Star size={16}/> New Arrivals</a></li>
                                    <li><a href="#products"><TrendingUp size={16}/> Best Sellers</a></li>
                                    <li><a href="#products"><Tag size={16}/> On Sale</a></li>
                                    <li><a href="/poster/999"><Palette size={16}/> Custom Design</a></li>
                                </ul>
                            </div>

                            {/* ADD SHIPPING INFO IN SIDEBAR - ONLY SHOW IF MIN SHIPPING PRICE > 0 */}
                            {shippingInfo.minShippingPrice > 0 && (
                                <div className="home-menu-section">
                                    <h3><Truck size={18}/> Shipping</h3>
                                    <div className="home-shipping-sidebar-info">
                                        <div className="home-shipping-sidebar-item">
                                            <strong>From LE {shippingInfo.minShippingPrice}</strong>
                                            <span>Standard delivery</span>
                                        </div>
                                        <div className="home-shipping-sidebar-item">
                                            <strong>Free Shipping</strong>
                                            <span>Over LE {shippingInfo.freeShippingThreshold}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Account Section */}
                            <div className="home-menu-section">
                                <h3><User size={18}/> Account</h3>
                                <ul className="home-menu-list">
                                    <li><a href="/profile"><UserCircle size={16}/> My Profile</a></li>
                                    <li><a href="/orders"><Package size={16}/> My Orders</a></li>
                                    <li><a href="/wishlist"><Heart size={16}/> Wishlist</a></li>
                                    <li><a href="/settings"><Settings size={16}/> Settings</a></li>
                                </ul>
                            </div>

                            {/* Help Section */}
                            <div className="home-menu-section">
                                <h3><HelpCircle size={18}/> Help</h3>
                                <ul className="home-menu-list">
                                    <li><a href="/contact"><Mail size={16}/> Contact Us</a></li>
                                    <li><a href="/faq"><MessageCircle size={16}/> FAQ</a></li>
                                    <li><a href="/track-order"><MapPin size={16}/> Track Order</a></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Footer */}
            <footer className="home-footer">
                <div className="home-footer-content">
                    <div className="home-footer-section">
                        <h3>FLXR STUDIOS</h3>
                        <p>Expressing what words can't through bold, loud designs that make a statement in any space.</p>
                    </div>

                    {/* ADD SHIPPING INFO IN FOOTER - ONLY SHOW IF MIN SHIPPING PRICE > 0 */}
                    {shippingInfo.minShippingPrice > 0 && (
                        <div className="home-footer-section">
                            <h4><Truck size={16} /> Shipping Info</h4>
                            <p>Delivery across Egypt</p>
                            <p>From LE {shippingInfo.minShippingPrice}</p>
                            <p>Free shipping over LE {shippingInfo.freeShippingThreshold}</p>
                        </div>
                    )}
                </div>
                <div className="home-footer-bottom">
                    <p>&copy; {new Date().getFullYear()} FLXR STUDIOS. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
};

export default Home;