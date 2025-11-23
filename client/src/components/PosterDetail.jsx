// src/components/PosterDetail.jsx
import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Package, Minus, Plus, Image, X, Tag } from "lucide-react";
import Navbar from "./Navbar";
import { useCart } from "../Context/CartContext";
import "./PosterDetail.css";

function PosterDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { addToCart } = useCart();
    const [poster, setPoster] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedStyle, setSelectedStyle] = useState("Black Frame");
    const [selectedSize, setSelectedSize] = useState("20*30 cm");
    const [quantity, setQuantity] = useState(1);
    const [frameClass, setFrameClass] = useState("black-frame");

    // Custom poster upload
    const [customImage, setCustomImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [uploadError, setUploadError] = useState(null);

    // CRITICAL DEBUGGING
    console.log("=== POSTER DETAIL DEBUG ===");
    console.log("🔍 useParams():", useParams());
    console.log("🎯 Poster ID:", id);
    console.log("📊 ID type:", typeof id);
    console.log("🌐 Current pathname:", location.pathname);
    console.log("🔗 Full URL:", window.location.href);
    console.log("========================");

    const isCustomPoster = id === "999";

    // If ID is invalid or still ":id", show error immediately
    useEffect(() => {
        if (id === ":id" || !id) {
            console.error("❌ ROUTING ERROR: Invalid ID received:", id);
            setError(`Routing error: Invalid poster ID "${id}". Please check your navigation.`);
            setLoading(false);
            return;
        }
    }, [id]);

    // Style & Size options
    const styleOptions = ["Black Frame", "White Frame", "Tableau Wooden NDF", "350 gsm Coated Paper"];
    const sizeOptions = ["20*30 cm", "30*40 cm", "40*50 cm", "50*60 cm", "50*70 cm"];

    // Map style to frame class
    const getFrameClassFromStyle = (style) => {
        switch (style) {
            case "Black Frame": return "black-frame";
            case "White Frame": return "white-frame";
            case "Tableau Wooden NDF": return "wood-frame";
            case "350 gsm Coated Paper": return "no-frame";
            default: return "black-frame";
        }
    };

    const handleStyleSelect = (style) => {
        setSelectedStyle(style);
        setFrameClass(getFrameClassFromStyle(style));
    };

    // Custom image upload
    const handleImageUpload = (event) => {
        const file = event.target.files[0];
        setUploadError(null);

        if (!file) return;

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setUploadError('Please upload a valid image file (JPEG, PNG, GIF, or WebP)');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setUploadError('Image size must be less than 5MB');
            return;
        }

        setCustomImage(file);
        const reader = new FileReader();
        reader.onload = (e) => setImagePreview(e.target.result);
        reader.readAsDataURL(file);
    };

    const removeCustomImage = () => {
        setCustomImage(null);
        setImagePreview(null);
        setUploadError(null);
        const input = document.getElementById('custom-image-upload');
        if (input) input.value = '';
    };

    // Parse price
    const parsePrice = (price) => {
        if (typeof price === 'number') return price;
        if (typeof price === 'string') {
            const numeric = parseFloat(price.replace(/[^\d.]/g, ''));
            return isNaN(numeric) ? 0 : numeric;
        }
        return 0;
    };

    // Calculate discount percentage
    const calculateDiscountPercentage = (originalPrice, discountPrice) => {
        if (!discountPrice || discountPrice >= originalPrice) return 0;
        return Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
    };

    // Image URL helper function with cache busting
    const getImageUrl = (url) => {
        console.log('🖼️ Image URL from backend:', url);

        if (!url) {
            return '/placeholder-poster.jpg';
        }

        // Add cache busting to force refresh
        if (url.includes('?')) {
            return `${url}&v=${Date.now()}`;
        } else {
            return `${url}?v=${Date.now()}`;
        }
    };

    // Fetch poster function
    const fetchPoster = useCallback(async () => {
        try {
            console.log('🔍 Fetching poster with ID:', id);

            // ✅ Use absolute URL with backend port
            const apiUrl = `http://192.168.0.100:3000/api/posters/${id}`;

            console.log('🌐 API URL:', apiUrl);

            const response = await fetch(apiUrl);
            console.log('📡 Response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('✅ Received poster data:', data);

            // Use the actual price data from backend (with discount support)
            const originalPrice = parsePrice(data.price);
            const discountPrice = data.discount_price ? parsePrice(data.discount_price) : null;
            const finalPrice = discountPrice && discountPrice < originalPrice ? discountPrice : originalPrice;
            const discountPercentage = discountPrice ? calculateDiscountPercentage(originalPrice, discountPrice) : 0;
            const hasDiscount = discountPrice && discountPrice < originalPrice;

            setPoster({
                ...data,
                originalPrice,
                discountPrice,
                finalPrice,
                discountPercentage,
                hasDiscount
            });
        } catch (err) {
            console.error('❌ Error fetching poster:', err);
            setError(`Failed to load poster: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        // Only fetch if ID is valid
        if (id && id !== ":id" && !isCustomPoster) {
            fetchPoster();
        } else if (isCustomPoster) {
            console.log('🎨 Setting up custom poster');
            setPoster({
                id: 999,
                title: "Custom Poster - Upload Your Design",
                description: "Upload your own image and create a custom poster. We'll print your design on high-quality poster paper.",
                price: 25.00,
                originalPrice: 35.00,
                discountPrice: 25.00,
                finalPrice: 25.00,
                discountPercentage: 29, // 29% off for custom posters
                hasDiscount: true,
                image_url: "/images/custom-poster-placeholder.jpg",
                stock: 9999,
                category_name: "Custom"
            });
            setLoading(false);
        }
    }, [id, isCustomPoster, fetchPoster]);

    const handleAddToCart = () => {
        if (isCustomPoster) {
            if (!customImage) {
                setUploadError('Please upload your design first');
                return;
            }

            const cartItem = {
                id: `custom-${Date.now()}`,
                title: "Custom Poster - Your Design",
                price: 25.00,
                image_url: imagePreview,
                quantity,
                style: selectedStyle,
                size: selectedSize,
                frameStyle: selectedStyle,
                frameSize: selectedSize,
                frameColor: frameClass,
                customImage,
                isCustom: true
            };

            addToCart(cartItem);
            alert('Custom poster added to cart!');
        } else {
            if (poster && poster.stock > 0) {
                const cartItem = {
                    id: poster.id,
                    title: poster.title,
                    price: poster.finalPrice, // Use final price (with discount if applicable)
                    image_url: poster.image_url,
                    quantity,
                    style: selectedStyle,
                    size: selectedSize,
                    frameStyle: selectedStyle,
                    frameSize: selectedSize,
                    frameColor: frameClass,
                    originalPrice: poster.originalPrice, // Include original price for display
                    hasDiscount: poster.hasDiscount,
                    discountPercentage: poster.discountPercentage
                };

                addToCart(cartItem);
                alert('Poster added to cart!');
            } else {
                alert('Out of stock!');
            }
        }
    };

    const increaseQuantity = () => setQuantity(prev => prev + 1);
    const decreaseQuantity = () => setQuantity(prev => prev > 1 ? prev - 1 : 1);

    const displayPrice = (price) => `LE ${parsePrice(price).toFixed(2)}`;

    // Loading state
    if (loading) {
        return (
            <>
                <Navbar />
                <div className="poster-details-loading-container">
                    <div className="poster-details-spinner"></div>
                    <p>Loading poster details...</p>
                    <p style={{ fontSize: '14px', color: '#666', marginTop: '10px' }}>
                        Poster ID: {id}
                    </p>
                </div>
            </>
        );
    }

    // Error state
    if (error || !poster) {
        return (
            <>
                <Navbar />
                <div className="poster-details-error-container">
                    <h2>Error Loading Poster</h2>
                    <p className="poster-details-error-message">{error}</p>
                    <p style={{ margin: '10px 0' }}>Poster ID: {id}</p>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                        <button onClick={() => navigate('/')} className="poster-details-btn poster-details-btn-primary">
                            Back to Home
                        </button>
                        <button onClick={() => window.location.reload()} className="poster-details-btn poster-details-btn-outline">
                            Retry
                        </button>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />
            <div className="poster-details-page">
                <div className="poster-details-container">
                    <button onClick={() => navigate(-1)} className="poster-details-back-btn">
                        <ArrowLeft size={20} />
                        Back
                    </button>

                    <div className="poster-details-layout">
                        {/* IMAGE SECTION */}
                        <div className="poster-details-image-container">
                            {isCustomPoster ? (
                                <div className="poster-details-custom-upload">
                                    {imagePreview ? (
                                        <div className="poster-details-custom-preview">
                                            <img
                                                src={imagePreview}
                                                alt="Custom design"
                                                className="poster-details-preview-image"
                                            />
                                            <button onClick={removeCustomImage} className="poster-details-remove-image-btn">
                                                <X size={20} />
                                            </button>
                                            <label htmlFor="custom-image-upload" className="poster-details-reupload-btn">
                                                Change Image
                                            </label>
                                        </div>
                                    ) : (
                                        <label htmlFor="custom-image-upload" className="poster-details-upload-placeholder">
                                            <Image size={48} />
                                            <h3>Upload Your Design</h3>
                                            <p>Click to select an image file</p>
                                            <span>JPEG, PNG, GIF, WebP • Max 5MB</span>
                                        </label>
                                    )}
                                    <input
                                        id="custom-image-upload"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                        className="poster-details-file-input"
                                    />
                                    {uploadError && (
                                        <div className="poster-details-upload-error">{uploadError}</div>
                                    )}
                                </div>
                            ) : (
                                <div className={`poster-details-frame ${frameClass}`}>
                                    {/* DISCOUNT BADGE */}
                                    {poster.hasDiscount && (
                                        <div className="poster-details-discount-badge">
                                            <Tag size={14} />
                                            {poster.discountPercentage}% OFF
                                        </div>
                                    )}
                                    <img
                                        src={getImageUrl(poster.image_url)}
                                        alt={poster.title}
                                        className="poster-details-image-with-frame"
                                        onError={(e) => {
                                            console.error('❌ Image failed to load:', poster.image_url);
                                            e.target.src = 'https://via.placeholder.com/400x500/eee/999?text=Image+Not+Found';
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* PRODUCT DETAILS */}
                        <div className="poster-details-product-details">
                            <h1 className="poster-details-title">{poster.title}</h1>

                            {!isCustomPoster && poster.category_name && (
                                <p className="poster-details-category-badge">{poster.category_name}</p>
                            )}

                            {/* PRICE SECTION WITH DISCOUNT */}
                            <div className="poster-details-price-section">
                                <div className="poster-details-price-main">
                                    <span className="poster-details-current-price">
                                        {displayPrice(poster.finalPrice)}
                                    </span>
                                    {poster.hasDiscount && (
                                        <span className="poster-details-discount-percentage">
                                            {poster.discountPercentage}% OFF
                                        </span>
                                    )}
                                </div>

                                {poster.hasDiscount && (
                                    <div className="poster-details-original-price-container">
                                        <span className="poster-details-original-price">
                                            {displayPrice(poster.originalPrice)}
                                        </span>
                                        <span className="poster-details-savings">
                                            Save {displayPrice(poster.originalPrice - poster.finalPrice)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="poster-details-description-section">
                                <p>{poster.description}</p>
                            </div>

                            {/* STYLE OPTIONS */}
                            <div className="poster-details-option-section">
                                <h3>Style Option</h3>
                                <div className="poster-details-options-grid">
                                    {styleOptions.map(style => (
                                        <button
                                            key={style}
                                            className={`poster-details-style-option ${
                                                selectedStyle === style ? 'active' : ''
                                            }`}
                                            onClick={() => handleStyleSelect(style)}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* SIZE OPTIONS */}
                            <div className="poster-details-option-section">
                                <h3>Size</h3>
                                <div className="poster-details-options-grid">
                                    {sizeOptions.map(size => (
                                        <button
                                            key={size}
                                            className={`poster-details-size-option ${selectedSize === size ? 'active' : ''}`}
                                            onClick={() => setSelectedSize(size)}
                                        >
                                            {size}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* QUANTITY */}
                            <div className="poster-details-quantity-section">
                                <h3>Quantity</h3>
                                <div className="poster-details-quantity-selector">
                                    <button
                                        className="poster-details-quantity-btn"
                                        onClick={decreaseQuantity}
                                        disabled={quantity <= 1}
                                    >
                                        <Minus size={16} />
                                    </button>
                                    <span className="poster-details-quantity-display">{quantity}</span>
                                    <button
                                        className="poster-details-quantity-btn"
                                        onClick={increaseQuantity}
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* ACTION BUTTONS */}
                            <div className="poster-details-action-buttons">
                                <button
                                    onClick={handleAddToCart}
                                    disabled={!isCustomPoster && poster.stock === 0}
                                    className={`poster-details-btn poster-details-btn-primary ${
                                        (!isCustomPoster && poster.stock === 0) ? 'disabled' : ''
                                    }`}
                                >
                                    <ShoppingCart size={20} />
                                    {isCustomPoster ? 'Add Custom Poster to Cart' : 'Add to Cart'}
                                    {poster.hasDiscount && (
                                        <span className="poster-details-cart-discount">
                                            &nbsp;•&nbsp;{poster.discountPercentage}% OFF
                                        </span>
                                    )}
                                </button>

                                <button
                                    onClick={() => navigate('/shop')}
                                    className="poster-details-btn poster-details-btn-outline"
                                >
                                    Continue Shopping
                                </button>
                            </div>

                            {/* STOCK INFO */}
                            {!isCustomPoster && (
                                <div className="poster-details-stock-info">
                                    <Package size={16} />
                                    <span className={
                                        poster.stock > 0 ? 'poster-details-in-stock' : 'poster-details-out-of-stock'
                                    }>
                                        {poster.stock > 0 ? 'In stock' : 'Out of stock'}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default PosterDetails;