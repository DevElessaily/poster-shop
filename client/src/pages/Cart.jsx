// src/pages/Cart.jsx - COMPLETE WITH ORDER NOTE FUNCTIONALITY
import React, {useState} from "react";
import {Minus, Plus, Trash2, MessageCircle} from "lucide-react";
import {useCart} from "../Context/CartContext";
import "./Cart.css";
import {useNavigate, Link} from "react-router-dom";
import Navbar from "../components/Navbar";

const Cart = () => {
    const {cartItems, removeFromCart, updateQuantity, getCartTotal, clearCart} = useCart();
    const [orderNote, setOrderNote] = useState("");

    const [showEmptyCartModal, setShowEmptyCartModal] = useState(false);
    const [showRemoveModal, setShowRemoveModal] = useState(false);
    const [itemToRemove, setItemToRemove] = useState(null);

    const subtotal = getCartTotal();
    const total = subtotal; // No shipping cost in cart

    const navigate = useNavigate();

    const increaseQuantity = (itemId) => {
        const item = cartItems.find(item => item.id === itemId);
        if (item && item.quantity < 99) {
            updateQuantity(itemId, item.quantity + 1);
        }
    };

    const decreaseQuantity = (itemId) => {
        const item = cartItems.find(item => item.id === itemId);
        if (item && item.quantity > 1) {
            updateQuantity(itemId, item.quantity - 1);
        }
    };

    const handleRemoveItem = (itemId, itemName) => {
        setItemToRemove({ id: itemId, name: itemName });
        setShowRemoveModal(true);
    };

    const confirmRemoveItem = () => {
        if (itemToRemove) {
            removeFromCart(itemToRemove.id);
            setShowRemoveModal(false);
            setItemToRemove(null);
        }
    };

    const handleCheckout = () => {
        if (cartItems.length === 0) {
            setShowEmptyCartModal(true);
            return;
        }

        // Pass order note to checkout page via navigation state
        navigate("/checkout", {
            state: { orderNote }
        });
    };

    const handleClearCart = () => {
        if (cartItems.length === 0) return;

        setShowRemoveModal(true);
        setItemToRemove({ id: 'all', name: 'all items' });
    };

    const confirmClearCart = () => {
        clearCart();
        setShowRemoveModal(false);
        setItemToRemove(null);
        setOrderNote(""); // Clear order note when cart is cleared
    };

    // Format frame color for display
    const formatFrameColor = (frameColor) => {
        if (!frameColor) return '';
        return frameColor.replace('-frame', '').replace(/([A-Z])/g, ' $1').trim();
    };

    // Character counter for order note
    const noteCharacterCount = orderNote.length;
    const noteMaxCharacters = 500;

    if (cartItems.length === 0) {
        return (
            <>
                <Navbar/>
                <div className="cart-page">
                    <div className="empty-cart">
                        <h2>Your cart is empty</h2>
                        <p>Start shopping to add items to your cart</p>

                        <Link to="/shop" className="shop-btn">Start Shopping</Link>
                    </div>
                </div>
            </>
        );
    }

    return (
        <div className="cart-page">
            <Navbar/>
            <div className="cart-header">
                <h1>Shopping Cart</h1>
                <div className="cart-header-actions">
                    <span className="cart-count">{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</span>
                    <button onClick={handleClearCart} className="clear-cart-btn">
                        <Trash2 size={16}/>
                        Clear Cart
                    </button>
                </div>
            </div>

            <div className="cart-content">
                <div className="cart-items">
                    {cartItems.map(item => (
                        <div key={item.id} className="cart-item">
                            <img
                                src={item.image_url || item.image}
                                alt={item.title || item.name}
                                className="cart-item-image"
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/100x120/4A90E2/FFFFFF?text=Poster';
                                }}
                            />

                            <div className="item-details">
                                <h3>{item.title || item.name}</h3>
                                <p className="item-price">LE {(item.price || 0).toFixed(2)}</p>

                                {/* IMPROVED VARIANT DISPLAY */}
                                <div className="item-variants">
                                    {item.frameStyle && (
                                        <p className="item-variant">Frame Style: {item.frameStyle}</p>
                                    )}
                                    {item.frameSize && (
                                        <p className="item-variant">Size: {item.frameSize}</p>
                                    )}
                                    {item.frameColor && (
                                        <p className="item-variant">Frame Type: {formatFrameColor(item.frameColor)}</p>
                                    )}
                                    {/* Fallback for old data structure */}
                                    {!item.frameStyle && item.style && (
                                        <p className="item-variant">Style: {item.style}</p>
                                    )}
                                    {!item.frameSize && item.size && (
                                        <p className="item-variant">Size: {item.size}</p>
                                    )}
                                </div>

                                {item.isCustom && (
                                    <p className="item-variant custom-badge">
                                        🎨 Custom Poster
                                    </p>
                                )}
                            </div>

                            <div className="quantity-controls">
                                <button
                                    onClick={() => decreaseQuantity(item.id)}
                                    className="quantity-btn"
                                    disabled={item.quantity <= 1}
                                >
                                    <Minus size={16}/>
                                </button>
                                <span className="quantity">{item.quantity}</span>
                                <button
                                    onClick={() => increaseQuantity(item.id)}
                                    className="quantity-btn"
                                    disabled={item.quantity >= 99}
                                >
                                    <Plus size={16}/>
                                </button>
                            </div>

                            <div className="item-total">
                                LE {((item.price || 0) * item.quantity).toFixed(2)}
                            </div>

                            <button
                                onClick={() => handleRemoveItem(item.id, item.title || item.name)}
                                className="remove-btn"
                                title="Remove item"
                            >
                                <Trash2 size={18}/>
                            </button>
                        </div>
                    ))}
                </div>

                <div className="cart-summary">
                    <div className="summary-card">
                        <h3>Order Summary</h3>

                        <div className="summary-line">
                            <span>Subtotal ({cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}):</span>
                            <span>LE {subtotal.toFixed(2)}</span>
                        </div>

                        <div className="summary-line total">
                            <span>Total:</span>
                            <span className="total-amount">LE {total.toFixed(2)}</span>
                        </div>

                        {/* Enhanced Order Note Section */}
                        <div className="order-note-section">
                            <div className="order-note-header">
                                <MessageCircle size={18} />
                                <label>Order Note (Optional)</label>
                                <span className="character-count">
                                    {noteCharacterCount}/{noteMaxCharacters}
                                </span>
                            </div>
                            <textarea
                                value={orderNote}
                                onChange={(e) => {
                                    if (e.target.value.length <= noteMaxCharacters) {
                                        setOrderNote(e.target.value);
                                    }
                                }}
                                placeholder="Add special instructions, delivery notes, or any comments for your order..."
                                className="order-note-textarea"
                                rows="4"
                            />
                            {noteCharacterCount > 0 && (
                                <div className="note-preview">
                                    <small>Your note: "{orderNote}"</small>
                                </div>
                            )}
                        </div>

                        <button onClick={handleCheckout} className="checkout-btn">
                            Proceed to Checkout
                        </button>

                        <div className="checkout-info">
                            <p>📦 Shipping calculated at checkout</p>
                            <p>💰 Cash on Delivery available</p>
                        </div>

                        <Link to="/shop" className="continue-shopping">
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </div>

            {/* Empty Cart Modal */}
            {showEmptyCartModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Empty Cart</h3>
                            <button className="close-btn" onClick={() => setShowEmptyCartModal(false)}>
                                <Trash2 size={20}/>
                            </button>
                        </div>
                        <div style={{ padding: '24px', textAlign: 'center' }}>
                            <p style={{ fontSize: '16px', color: '#333', marginBottom: '24px' }}>
                                Your cart is empty! Please add some items before proceeding to checkout.
                            </p>
                            <div className="modal-actions">
                                <button
                                    className="btn btn-primary"
                                    onClick={() => setShowEmptyCartModal(false)}
                                >
                                    OK
                                </button>
                                <button
                                    className="btn btn-outline"
                                    onClick={() => navigate('/shop')}
                                >
                                    Continue Shopping
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Remove Item Modal */}
            {showRemoveModal && itemToRemove && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Confirm Removal</h3>
                            <button className="close-btn" onClick={() => setShowRemoveModal(false)}>
                                <Trash2 size={20}/>
                            </button>
                        </div>
                        <div style={{ padding: '24px', textAlign: 'center' }}>
                            <p style={{ fontSize: '16px', color: '#333', marginBottom: '24px' }}>
                                {itemToRemove.id === 'all'
                                    ? 'Are you sure you want to remove all items from your cart?'
                                    : `Are you sure you want to remove "${itemToRemove.name}" from your cart?`
                                }
                            </p>
                            {itemToRemove.id === 'all' && orderNote && (
                                <p style={{ fontSize: '14px', color: '#666', marginBottom: '16px', fontStyle: 'italic' }}>
                                    Your order note will also be cleared.
                                </p>
                            )}
                            <div className="modal-actions">
                                <button
                                    className="btn btn-outline"
                                    onClick={() => setShowRemoveModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="btn btn-primary"
                                    onClick={itemToRemove.id === 'all' ? confirmClearCart : confirmRemoveItem}
                                    style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Cart;