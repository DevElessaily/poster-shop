import React, { useState, useEffect } from 'react';
import { useCart } from '../Context/CartContext';
import { useNavigate, useLocation } from 'react-router-dom'; // ADD useLocation
import { ArrowLeft, Truck, Package, MapPin, Phone, Mail, User, Ruler, Frame, MessageCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import './Checkout.css';

function Checkout() {
    const { cartItems, clearCart, getCartTotal } = useCart();
    const navigate = useNavigate();
    const location = useLocation(); // ADD THIS
    const [loading, setLoading] = useState(false);
    const [showGovernoratePopup, setShowGovernoratePopup] = useState(false);
    const [deliveryPricing, setDeliveryPricing] = useState({});
    const [freeShippingThreshold, setFreeShippingThreshold] = useState(2500);
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        mobile: '',
        address: '',
        governorate: '',
        city: ''
    });

    // ADD ORDER NOTE STATE
    const [orderNote, setOrderNote] = useState('');

    const BACKEND_URL = 'http://localhost:3000';

    // Egypt governorates list
    const egyptGovernorates = [
        'Cairo', 'Alexandria', 'Giza', 'Qalyubia', 'Port Said', 'Suez',
        'Dakahlia', 'Sharqia', 'Monufia', 'Gharbia', 'Beheira', 'Ismailia',
        'Faiyum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena',
        'Luxor', 'Aswan', 'Red Sea', 'New Valley', 'Matrouh',
        'North Sinai', 'South Sinai', 'Damietta', 'Kafr El Sheikh'
    ].sort();

    // Load delivery pricing on component mount AND get order note
    useEffect(() => {
        loadDeliveryPricing();
        getOrderNoteFromCart(); // ADD THIS
    }, []);

    // ADD THIS FUNCTION TO GET ORDER NOTE FROM CART
    const getOrderNoteFromCart = () => {
        console.log('📍 Location state:', location.state);
        if (location.state && location.state.orderNote) {
            setOrderNote(location.state.orderNote);
            console.log('📝 Order note received from cart:', location.state.orderNote);
        } else {
            console.log('📝 No order note received from cart');
        }
    };

    const loadDeliveryPricing = async () => {
        try {
            console.log('🚚 Loading delivery pricing from:', `${BACKEND_URL}/api/delivery-pricing`);
            const response = await fetch(`${BACKEND_URL}/api/delivery-pricing`);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Delivery pricing loaded:', data);
                setDeliveryPricing(data.pricing || {});
                setFreeShippingThreshold(data.freeShippingThreshold || 2500);
            } else {
                console.warn('⚠️ Using default delivery pricing');
                // Set default pricing as fallback
                const defaultPricing = {
                    'Cairo': 50, 'Giza': 50, 'Alexandria': 70, 'Qalyubia': 60,
                    'Port Said': 80, 'Suez': 80, 'Dakahlia': 70, 'Sharqia': 70,
                    'Monufia': 65, 'Gharbia': 65, 'Beheira': 75, 'Ismailia': 80,
                    'Faiyum': 90, 'Beni Suef': 100, 'Minya': 110, 'Asyut': 120,
                    'Sohag': 130, 'Qena': 140, 'Luxor': 150, 'Aswan': 160,
                    'Red Sea': 180, 'New Valley': 200, 'Matrouh': 190,
                    'North Sinai': 170, 'South Sinai': 170, 'Damietta': 75,
                    'Kafr El Sheikh': 70
                };
                setDeliveryPricing(defaultPricing);
            }
        } catch (error) {
            console.error('❌ Error loading delivery pricing:', error);
            // Set default pricing as fallback
            const defaultPricing = {
                'Cairo': 50, 'Giza': 50, 'Alexandria': 70, 'Qalyubia': 60,
                'Port Said': 80, 'Suez': 80, 'Dakahlia': 70, 'Sharqia': 70,
                'Monufia': 65, 'Gharbia': 65, 'Beheira': 75, 'Ismailia': 80,
                'Faiyum': 90, 'Beni Suef': 100, 'Minya': 110, 'Asyut': 120,
                'Sohag': 130, 'Qena': 140, 'Luxor': 150, 'Aswan': 160,
                'Red Sea': 180, 'New Valley': 200, 'Matrouh': 190,
                'North Sinai': 170, 'South Sinai': 170, 'Damietta': 75,
                'Kafr El Sheikh': 70
            };
            setDeliveryPricing(defaultPricing);
        }
    };

    // Form validation
    const isFormValid = formData.fullName &&
                       formData.email &&
                       formData.mobile &&
                       formData.address &&
                       formData.governorate &&
                       formData.city;

    // Calculate delivery cost based on selected governorate
    const calculateDeliveryCost = () => {
        if (!formData.governorate) return 0;

        const subtotal = getCartTotal();

        // Free shipping if above threshold
        if (subtotal >= freeShippingThreshold) {
            return 0;
        }

        // Get delivery cost from admin pricing
        const deliveryCost = deliveryPricing[formData.governorate] || 0;
        console.log(`📦 Delivery cost for ${formData.governorate}: LE ${deliveryCost}`);
        return deliveryCost;
    };

    // Calculate total including delivery
    const calculateTotal = () => {
        const subtotal = getCartTotal();
        const deliveryCost = calculateDeliveryCost();
        const finalTotal = subtotal + deliveryCost;

        console.log(`💰 Total calculation: ${subtotal} + ${deliveryCost} = ${finalTotal}`);
        return finalTotal;
    };

    const getImageUrl = (url) => {
        if (!url) {
            return 'https://via.placeholder.com/75x95/4A90E2/FFFFFF?text=Poster';
        }

        if (url.startsWith('http')) {
            return url;
        }

        const cleanPath = url.startsWith('/') ? url : `/${url}`;
        const fullUrl = `${BACKEND_URL}${cleanPath}`;
        return fullUrl;
    };

    // Recalculate totals whenever governorate changes or cart updates
    const subtotal = getCartTotal();
    const deliveryCost = calculateDeliveryCost();
    const finalTotal = calculateTotal();

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleGovernorateSelect = (governorate) => {
        console.log(`📍 Governorate selected: ${governorate}`);
        console.log(`🚚 Delivery cost will be: LE ${deliveryPricing[governorate] || 0}`);
        setFormData({ ...formData, governorate });
        setShowGovernoratePopup(false);

        // Force re-render to update totals
        setTimeout(() => {
            const updatedDeliveryCost = calculateDeliveryCost();
            const updatedTotal = subtotal + updatedDeliveryCost;
            console.log(`🔄 Updated totals - Delivery: LE ${updatedDeliveryCost}, Total: LE ${updatedTotal}`);
        }, 100);
    };

    const handleCheckout = async (e) => {
        e.preventDefault();

        console.log('🔄 Starting checkout process...');
        console.log('📦 Cart items:', cartItems);
        console.log('👤 Form data:', formData);
        console.log('📝 Order note:', orderNote); // ADD THIS LOG
        console.log('💰 Subtotal:', subtotal);
        console.log('🚚 Delivery cost:', deliveryCost);
        console.log('💳 Final total:', finalTotal);
        console.log('🔑 Token exists:', !!localStorage.getItem('token'));

        // Validate form
        if (!isFormValid) {
            alert('Please fill in all required fields');
            return;
        }

        // Validate delivery pricing
        if (!deliveryPricing[formData.governorate]) {
            alert('Delivery pricing not available for selected governorate. Please contact support.');
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                alert('Please login to checkout');
                navigate('/login');
                return;
            }

            // Verify token validity
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                if (Date.now() >= payload.exp * 1000) {
                    alert('Session expired. Please login again.');
                    localStorage.removeItem('token');
                    navigate('/login');
                    return;
                }
            } catch (error) {
                console.error('Invalid token:', error);
                localStorage.removeItem('token');
                navigate('/login');
                return;
            }

            // Prepare order data with delivery cost AND ORDER NOTE
            const orderData = {
                items: cartItems.map(item => ({
                    poster_id: item.id,
                    quantity: item.quantity,
                    price: item.price,
                    frameStyle: item.frameStyle || item.style || 'standard',
                    frameSize: item.frameSize || item.size || 'medium'
                })),
                total: finalTotal,
                delivery_cost: deliveryCost,
                customerInfo: {
                    name: formData.fullName,
                    phone: formData.mobile,
                    address: formData.address,
                    governorate: formData.governorate,
                    city: formData.city,
                    email: formData.email
                },
                orderNote: orderNote // ADD THIS LINE - SEND ORDER NOTE TO BACKEND
            };

            console.log('📦 Final order data being sent:', orderData);

            const response = await fetch(`${BACKEND_URL}/api/orders`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            const result = await response.json();
            console.log('📨 Backend response:', result);

            if (!response.ok) {
                throw new Error(result.message || `HTTP error! status: ${response.status}`);
            }

            if (result.success) {
                console.log('✅ Order created successfully, clearing cart...');
                clearCart();
                alert('Order placed successfully!');
                navigate('/orders');
            } else {
                alert(`Order failed: ${result.message}`);
            }
        } catch (error) {
            console.error('❌ Checkout error:', error);
            alert(`Checkout failed: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    if (cartItems.length === 0) {
        return (
            <>
                <Navbar />
                <div className="co-empty">
                    <div className="co-empty-card">
                        <Package size={64} />
                        <h2>Your cart is empty</h2>
                        <p>Add some posters before checking out</p>
                        <button onClick={() => navigate('/shop')} className="co-btn co-btn-primary">
                            Browse Posters
                        </button>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />
            <div className="co-page">
                <div className="co-container">
                    <button onClick={() => navigate('/cart')} className="co-back-btn">
                        <ArrowLeft size={20} />
                        Back to Cart
                    </button>

                    <div className="co-layout">
                        {/* Form Section */}
                        <div className="co-form-wrapper">
                            <h1>Checkout</h1>

                            {/* ADD ORDER NOTE DISPLAY SECTION */}
                            {orderNote && (
                                <div className="co-order-note-section">
                                    <h4>
                                        <MessageCircle size={18} style={{ marginRight: '8px' }} />
                                        Your Order Note
                                    </h4>
                                    <div className="co-order-note-preview">
                                        <p>"{orderNote}"</p>
                                        <small>This note will be included with your order</small>
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleCheckout} className="co-form">
                                <div className="co-section">
                                    <h3>
                                        <User size={20} />
                                        Personal Information
                                    </h3>

                                    <div className="co-row">
                                        <div className="co-group">
                                            <label>Full Name *</label>
                                            <div className="co-input-icon">
                                                <User size={18} className="co-icon" />
                                                <input
                                                    type="text"
                                                    name="fullName"
                                                    value={formData.fullName}
                                                    onChange={handleInputChange}
                                                    required
                                                    placeholder="Enter your full name"
                                                />
                                            </div>
                                        </div>
                                        <div className="co-group">
                                            <label>Email *</label>
                                            <div className="co-input-icon">
                                                <Mail size={18} className="co-icon" />
                                                <input
                                                    type="email"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    required
                                                    placeholder="your@email.com"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="co-group">
                                        <label>Mobile Number *</label>
                                        <div className="co-input-icon">
                                            <Phone size={18} className="co-icon" />
                                            <input
                                                type="tel"
                                                name="mobile"
                                                placeholder="01XXXXXXXXX"
                                                value={formData.mobile}
                                                onChange={handleInputChange}
                                                required
                                                pattern="01[0-9]{9}"
                                                title="Please enter a valid Egyptian mobile number (11 digits starting with 01)"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="co-section">
                                    <h3>
                                        <MapPin size={20} />
                                        Shipping Address
                                    </h3>

                                    <div className="co-row">
                                        <div className="co-group">
                                            <label>Governorate *</label>
                                            <div
                                                className="co-select"
                                                onClick={() => setShowGovernoratePopup(true)}
                                            >
                                                <div className="co-input-icon">
                                                    <MapPin size={18} className="co-icon" />
                                                    <input
                                                        type="text"
                                                        name="governorate"
                                                        value={formData.governorate}
                                                        placeholder="Select Governorate"
                                                        readOnly
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            {formData.governorate && (
                                                <div className="co-delivery-info">
                                                    {deliveryCost === 0 ? (
                                                        <span className="co-free-badge">
                                                            🎉 Free shipping! (Order over LE {freeShippingThreshold})
                                                        </span>
                                                    ) : (
                                                        <span>
                                                            Delivery cost: LE {deliveryCost}
                                                            {subtotal < freeShippingThreshold && (
                                                                <span className="co-shipping-note-small">
                                                                    {' '} - Free shipping on orders over LE {freeShippingThreshold}
                                                                </span>
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="co-group">
                                            <label>City *</label>
                                            <input
                                                type="text"
                                                name="city"
                                                value={formData.city}
                                                onChange={handleInputChange}
                                                required
                                                placeholder="Enter your city"
                                            />
                                        </div>
                                    </div>

                                    <div className="co-group">
                                        <label>Full Address *</label>
                                        <div className="co-input-icon">
                                            <MapPin size={18} className="co-icon" />
                                            <textarea
                                                name="address"
                                                placeholder="Street address, building, apartment, floor, landmarks, etc."
                                                value={formData.address}
                                                onChange={handleInputChange}
                                                required
                                                rows="3"
                                                className="co-textarea"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="co-submit-btn"
                                    disabled={loading || !isFormValid}
                                >
                                    {loading ? (
                                        <>
                                            <div className="co-spinner"></div> Processing...
                                        </>
                                    ) : (
                                        `Place Order - LE ${finalTotal.toFixed(2)}`
                                    )}
                                </button>

                                {!isFormValid && (
                                    <div className="co-validation-message">
                                        Please fill in all required fields marked with *
                                    </div>
                                )}
                            </form>
                        </div>

                        {/* Premium Order Summary */}
<div className="co-summary-wrapper">
    <div className="co-summary">
        <div className="co-summary-header">
            <div className="co-header-content">
                <h3>Order Summary</h3>
                <span className="co-items-badge">{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</span>
            </div>
            <div className="co-order-progress">
                <div className="co-progress-step active">
                    <div className="co-step-icon">🛒</div>
                    <span>Cart</span>
                </div>
                <div className="co-progress-step active">
                    <div className="co-step-icon">📝</div>
                    <span>Checkout</span>
                </div>
                <div className="co-progress-step">
                    <div className="co-step-icon">✅</div>
                    <span>Complete</span>
                </div>
            </div>
        </div>

        {/* Order Items with Enhanced Design */}
        <div className="co-items-enhanced">
            {cartItems.map((item, index) => (
                <div key={`${item.id}-${item.frameStyle}-${item.frameSize}`} className="co-item-enhanced">
                    <div className="co-item-main">
                        <img
                            src={getImageUrl(item.image_url)}
                            alt={item.title}
                            className="co-item-img-enhanced"
                            onError={(e) => {
                                console.error('Failed to load image:', item.image_url);
                                e.target.src = 'https://via.placeholder.com/80x100/4A90E2/FFFFFF?text=Poster';
                            }}
                        />
                        <div className="co-item-details-enhanced">
                            <h4 className="co-item-title-enhanced">{item.title}</h4>

                            {/* Item Specifications */}
                            <div className="co-item-specs-enhanced">
                                {item.frameStyle && (
                                    <div className="co-spec-item">
                                        <Frame size={14} />
                                        <span>{item.frameStyle}</span>
                                    </div>
                                )}
                                {item.frameSize && (
                                    <div className="co-spec-item">
                                        <Ruler size={14} />
                                        <span>{item.frameSize}</span>
                                    </div>
                                )}
                                {item.isCustom && (
                                    <div className="co-spec-item custom">
                                        <span>🎨 Custom Design</span>
                                    </div>
                                )}
                            </div>

                            {/* Quantity Controls */}
                            <div className="co-item-quantity">
                                <span className="co-quantity-label">Quantity:</span>
                                <div className="co-quantity-badge">{item.quantity}</div>
                            </div>
                        </div>
                    </div>

                    <div className="co-item-pricing">
                        <div className="co-unit-price">LE {item.price} each</div>
                        <div className="co-item-total-enhanced">LE {(item.quantity * item.price).toFixed(2)}</div>
                    </div>
                </div>
            ))}
        </div>

        {/* Enhanced Pricing Breakdown */}
        <div className="co-pricing-breakdown">
            <div className="co-price-row">
                <div className="co-price-label">
                    <span>Subtotal</span>
                    <small>{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</small>
                </div>
                <span className="co-price-value">LE {subtotal.toFixed(2)}</span>
            </div>

            <div className="co-price-row">
                <div className="co-price-label">
                    <span>Shipping</span>
                    <small>{formData.governorate || 'Select location'}</small>
                </div>
                <span className={`co-price-value ${deliveryCost === 0 ? 'co-free-shipping' : ''}`}>
                    {deliveryCost === 0 ? 'FREE' : `LE ${deliveryCost}`}
                </span>
            </div>

            {subtotal < freeShippingThreshold && deliveryCost > 0 && (
                <div className="co-shipping-progress">
                    <div className="co-progress-bar">
                        <div
                            className="co-progress-fill"
                            style={{ width: `${(subtotal / freeShippingThreshold) * 100}%` }}
                        ></div>
                    </div>
                    <div className="co-progress-text">
                        Add LE {(freeShippingThreshold - subtotal).toFixed(2)} more for free shipping!
                    </div>
                </div>
            )}

            <div className="co-price-divider"></div>

            <div className="co-price-row co-grand-total-enhanced">
                <div className="co-price-label">
                    <span>Total Amount</span>
                    <small>Including all charges</small>
                </div>
                <div className="co-total-amount">
                    <span className="co-currency">LE</span>
                    <span className="co-final-price">{finalTotal.toFixed(2)}</span>
                </div>
            </div>
        </div>

        {/* Enhanced Delivery Information */}
        <div className="co-delivery-enhanced">
            <div className="co-delivery-header">
                <Truck size={20} />
                <h4>Delivery Information</h4>
            </div>
            <div className="co-delivery-details">
                <div className="co-delivery-item">
                    <div className="co-delivery-icon">📅</div>
                    <div>
                        <strong>Estimated Delivery</strong>
                        <span>3-5 business days</span>
                    </div>
                </div>
                <div className="co-delivery-item">
                    <div className="co-delivery-icon">🚚</div>
                    <div>
                        <strong>Shipping Method</strong>
                        <span>Standard Delivery</span>
                    </div>
                </div>
                <div className="co-delivery-item">
                    <div className="co-delivery-icon">💰</div>
                    <div>
                        <strong>Payment Method</strong>
                        <span>Cash on Delivery</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Security & Trust Badges */}
        <div className="co-trust-badges">
            <div className="co-badge">
                <div className="co-badge-icon">🔒</div>
                <span>Secure Checkout</span>
            </div>
            <div className="co-badge">
                <div className="co-badge-icon">🔄</div>
                <span>Easy Returns</span>
            </div>
            <div className="co-badge">
                <div className="co-badge-icon">📞</div>
                <span>24/7 Support</span>
            </div>
        </div>
    </div>
</div>
                    </div>
                </div>

                {/* Governorate Popup */}
                {showGovernoratePopup && (
                    <div className="co-overlay" onClick={() => setShowGovernoratePopup(false)}>
                        <div className="co-popup" onClick={(e) => e.stopPropagation()}>
                            <div className="co-popup-header">
                                <h3>Select Governorate</h3>
                                <button className="co-popup-close" onClick={() => setShowGovernoratePopup(false)}>
                                    ×
                                </button>
                            </div>
                            <div className="co-popup-body">
                                <div className="co-list">
                                    {egyptGovernorates.map((gov) => (
                                        <button
                                            key={gov}
                                            type="button"
                                            className={`co-option ${formData.governorate === gov ? 'co-selected' : ''}`}
                                            onClick={() => handleGovernorateSelect(gov)}
                                        >
                                            <div className="co-option-content">
                                                <span className="co-option-name">{gov}</span>
                                                <span className="co-option-price">
                                                    {deliveryPricing[gov] ? `LE ${deliveryPricing[gov]}` : 'N/A'}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Checkout;