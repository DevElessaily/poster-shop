import React, {useState, useEffect} from "react";
import {useNavigate} from "react-router-dom";
import {Home, Package, ShoppingCart, Search, Frame, Ruler} from "lucide-react";
import {useCart} from "../Context/CartContext";
import "./Shop.css";
import Navbar from "../components/Navbar";

function Shop() {
    const navigate = useNavigate();
    const {addToCart} = useCart();
    const [posters, setPosters] = useState([]);
    const [filteredPosters, setFilteredPosters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedPoster, setSelectedPoster] = useState(null);
    const [showFrameModal, setShowFrameModal] = useState(false);
    const [frameStyle, setFrameStyle] = useState("black");
    const [frameSize, setFrameSize] = useState("30x40");

    // Frame options
    const frameStyles = [
        { id: "black", name: "Black Frame", price: 50 },
        { id: "white", name: "White Frame", price: 50 },
        { id: "wood", name: "Wood Frame", price: 75 },

        { id: "none", name: "No Frame", price: 0 }
    ];

    const frameSizes = [
        { id: "30x40", name: "30×40 cm", price: 0 },
        { id: "40x50", name: "40×50 cm", price: 25 },
        { id: "50x70", name: "50×70 cm", price: 50 },
        { id: "70x100", name: "70×100 cm", price: 100 }
    ];

    // Image URL helper function
    const getImageUrl = (url) => {
        if (!url) {
            return '/placeholder-poster.jpg';
        }

        // If it's already a full URL, use it
        if (url.startsWith('http')) {
            return url;
        }

        // If it's a local path, construct full URL
        const backendUrl = 'http://192.168.0.100:3000';
        const cleanPath = url.startsWith('/') ? url : `/${url}`;
        return `${backendUrl}${cleanPath}`;
    };

    useEffect(() => {
        fetchAllPosters();
        fetchCategories();
    }, []);

    useEffect(() => {
        filterPosters();
    }, [posters, searchTerm, selectedCategory]);

    const fetchAllPosters = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://192.168.0.100:3000/api/posters');
            const data = await response.json();
            setPosters(data);
            setFilteredPosters(data);
        } catch (err) {
            console.error('Failed to fetch posters:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await fetch('http://192.168.0.100:3000/api/categories');
            if (response.ok) {
                const data = await response.json();
                setCategories(data);
            }
        } catch (err) {
            console.error('Failed to fetch categories:', err);
        }
    };

    const filterPosters = () => {
        let filtered = posters;

        if (searchTerm) {
            filtered = filtered.filter(poster =>
                poster.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                poster.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                poster.category_name?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (selectedCategory !== "all") {
            filtered = filtered.filter(poster =>
                poster.category_id === parseInt(selectedCategory)
            );
        }

        setFilteredPosters(filtered);
    };

    const openFrameModal = (poster) => {
        setSelectedPoster(poster);
        setFrameStyle("black");
        setFrameSize("30x40");
        setShowFrameModal(true);
    };

    const handleAddToCartWithFrame = () => {
        if (!selectedPoster) return;

        const selectedFrame = frameStyles.find(f => f.id === frameStyle);
        const selectedSize = frameSizes.find(s => s.id === frameSize);

        const framePrice = selectedFrame.price + selectedSize.price;
        const totalPrice = parseFloat(selectedPoster.price) + framePrice;

        const cartItem = {
            id: selectedPoster.id,
            title: selectedPoster.title,
            price: totalPrice,
            image_url: selectedPoster.image_url,
            quantity: 1,
            frameStyle: selectedFrame.name,
            frameSize: selectedSize.name,
            framePrice: framePrice,
            originalPrice: parseFloat(selectedPoster.price)
        };

        try {
            addToCart(cartItem);
            setShowFrameModal(false);
            setSelectedPoster(null);
        } catch (error) {
            console.error('Error adding to cart:', error);
            alert('Failed to add item to cart');
        }
    };

    const handleAddToCart = (poster) => {
        if (poster.stock > 0) {
            openFrameModal(poster);
        } else {
            alert('This poster is out of stock!');
        }
    };

    const getTotalPrice = () => {
        if (!selectedPoster) return 0;
        const frame = frameStyles.find(f => f.id === frameStyle);
        const size = frameSizes.find(s => s.id === frameSize);
        return parseFloat(selectedPoster.price) + frame.price + size.price;
    };

    if (loading) {
        return (
            <>
                <Navbar/>
                <div className="shop-page">
                    <div className="shop-loading">
                        <div className="shop-spinner"></div>
                        <p>Loading posters...</p>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar/>
            <div className="shop-page">
                <div className="shop-layout">
                    <div className="shop-sidebar">
                        <nav className="shop-nav">
                            <div className="shop-filters">
                                <h4 className="filters-title">Filters</h4>

                                <div className="filter-group">
                                    <label className="filter-label">Search</label>
                                    <div className="shop-search-container">
                                        <Search size={16}/>
                                        <input
                                            type="text"
                                            placeholder="Search posters..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="shop-search-input"
                                        />
                                    </div>
                                </div>

                                <div className="filter-group">
                                    <label className="filter-label">Category</label>
                                    <select
                                        value={selectedCategory}
                                        onChange={(e) => setSelectedCategory(e.target.value)}
                                        className="shop-category-select"
                                    >
                                        <option value="all">All Categories</option>
                                        {categories.map(category => (
                                            <option key={category.id} value={category.id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="shop-results-count">
                                    <span className="results-number">{filteredPosters.length}</span>
                                    <span className="results-text">posters found</span>
                                </div>
                            </div>
                        </nav>
                    </div>

                    <div className="shop-main">
                        <div className="shop-content">
                            <div className="shop-section-header">
                                <div className="shop-header-info">
                                    <h2>All Posters</h2>
                                    <p>Discover our complete collection</p>
                                </div>
                                <span className="shop-poster-count">{filteredPosters.length} posters</span>
                            </div>

                            {filteredPosters.length === 0 ? (
                                <div className="shop-empty-state">
                                    <Package size={64}/>
                                    <h3>No posters found</h3>
                                    <p>Try adjusting your search or filters</p>
                                    <button
                                        className="shop-btn shop-btn-primary"
                                        onClick={() => {
                                            setSearchTerm("");
                                            setSelectedCategory("all");
                                        }}
                                    >
                                        Clear Filters
                                    </button>
                                </div>
                            ) : (
                                <div className="shop-posters-grid">
                                    {filteredPosters.map(poster => (
                                        <div key={poster.id} className="shop-poster-card">
                                            <div className="shop-poster-image">
                                                <img
                                                    src={getImageUrl(poster.image_url)}
                                                    alt={poster.title}
                                                    className="shop-poster-img"
                                                    onError={(e) => {
                                                        // Fallback to placeholder if image fails to load
                                                        e.target.src = 'https://via.placeholder.com/300x400/eee/999?text=Image+Not+Found';
                                                    }}
                                                />
                                                <div
                                                    className={`shop-stock-badge ${poster.stock === 0 ? 'shop-out-of-stock' : poster.stock < 5 ? 'shop-low-stock' : 'shop-in-stock'}`}>
                                                    {poster.stock === 0 ? 'Out of Stock' : poster.stock < 5 ? `Only ${poster.stock} left` : 'In Stock'}
                                                </div>
                                            </div>

                                            <div className="shop-poster-info">
                                                <h3 className="shop-poster-title">{poster.title}</h3>
                                                {poster.category_name && (
                                                    <p className="shop-poster-category">{poster.category_name}</p>
                                                )}
                                                <p className="shop-poster-price">LE {poster.price}</p>
                                                <div className="shop-poster-actions">
                                                    <button
                                                        className={`shop-btn shop-action-btn ${poster.stock === 0 ? 'shop-btn-disabled' : ''}`}
                                                        onClick={() => handleAddToCart(poster)}
                                                        disabled={poster.stock === 0}
                                                    >
                                                        <ShoppingCart size={16}/>
                                                        Add to Cart
                                                    </button>
                                                    <button
                                                        className="shop-btn shop-btn-outline"
                                                        onClick={() => navigate(`/poster/${poster.id}`)}
                                                    >
                                                        View Details
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Frame Selection Modal */}
                {showFrameModal && selectedPoster && (
                    <div className="modal-overlay">
                        <div className="modal-content frame-modal">
                            <div className="modal-header">
                                <h3>Customize Your Poster</h3>
                                <button
                                    className="close-btn"
                                    onClick={() => setShowFrameModal(false)}
                                >
                                    ×
                                </button>
                            </div>

                            <div className="frame-modal-content">
                                <div className="poster-preview">
                                    <img
                                        src={getImageUrl(selectedPoster.image_url)}
                                        alt={selectedPoster.title}
                                        className="preview-image"
                                        onError={(e) => {
                                            e.target.src = 'https://via.placeholder.com/200x250/eee/999?text=Image+Not+Found';
                                        }}
                                    />
                                    <div className="poster-info">
                                        <h4>{selectedPoster.title}</h4>
                                        <p className="base-price">Base Price: LE {selectedPoster.price}</p>
                                    </div>
                                </div>

                                <div className="frame-options">
                                    <div className="frame-option-group">
                                        <label className="frame-option-label">
                                            <Frame size={16} />
                                            Frame Style
                                        </label>
                                        <div className="frame-style-options">
                                            {frameStyles.map(style => (
                                                <div
                                                    key={style.id}
                                                    className={`frame-style-option ${frameStyle === style.id ? 'selected' : ''}`}
                                                    onClick={() => setFrameStyle(style.id)}
                                                >
                                                    <div className={`frame-preview ${style.id}`}>
                                                        {style.id !== "none" && <div className="frame-visual"></div>}
                                                    </div>
                                                    <span className="frame-name">{style.name}</span>
                                                    <span className="frame-price">+LE {style.price}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="frame-option-group">
                                        <label className="frame-option-label">
                                            <Ruler size={16} />
                                            Size
                                        </label>
                                        <div className="frame-size-options">
                                            {frameSizes.map(size => (
                                                <div
                                                    key={size.id}
                                                    className={`frame-size-option ${frameSize === size.id ? 'selected' : ''}`}
                                                    onClick={() => setFrameSize(size.id)}
                                                >
                                                    <span className="size-name">{size.name}</span>
                                                    <span className="size-price">+LE {size.price}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="price-summary">
                                    <div className="price-breakdown">
                                        <div className="price-item">
                                            <span>Poster:</span>
                                            <span>LE {selectedPoster.price}</span>
                                        </div>
                                        <div className="price-item">
                                            <span>Frame:</span>
                                            <span>+LE {frameStyles.find(f => f.id === frameStyle).price}</span>
                                        </div>
                                        <div className="price-item">
                                            <span>Size:</span>
                                            <span>+LE {frameSizes.find(s => s.id === frameSize).price}</span>
                                        </div>
                                        <div className="price-total">
                                            <span>Total:</span>
                                            <span>LE {getTotalPrice().toFixed(2)}</span>
                                        </div>
                                    </div>

                                    <button
                                        className="shop-btn shop-btn-primary add-to-cart-btn"
                                        onClick={handleAddToCartWithFrame}
                                    >
                                        <ShoppingCart size={16} />
                                        Add to Cart - LE {getTotalPrice().toFixed(2)}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Shop;